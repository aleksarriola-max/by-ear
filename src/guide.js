// The guide. It knows the keys, where the finger is, and what the display says. Nothing else.
// It never assumes a press worked: every step ends when the display changes to what that press should make.
import { show } from "./microwave.js";

const secs = t => { const m = /^(\d{1,2}):(\d\d)$/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; };

export class Guide {
  // panel: {keys, ratio, cook, clear, start}; goal: digits as typed, "230" for 2:30
  constructor(panel, goal) {
    if (!/^[1-9]\d{0,3}$/.test(goal) || goal.slice(-2) > 59) throw new Error("goal must be a cook time such as 230");
    for (const k of [...(panel.cook ? [panel.cook] : []), ...goal, panel.clear, panel.start]) if (!panel.keys[k]) throw new Error("the panel has no key " + k);
    Object.assign(this, { p: panel, goal, idle: null, state: "look", typed: null, confirmed: false, seen: null, seenTimes: 0, last: null, lastSay: -9, lastDir: "", saidKey: "", blind: 0, fresh: 99, prev: null, fell: 0, ran: false, misses: {}, trouble: 0, tries: 0, back: null });
  }
  get want() {
    if (this.state == "clear") return this.p.clear;
    if (this.state != "go") return null;
    if (this.typed == null) return this.p.cook || this.goal[0];
    return this.typed.length < this.goal.length ? this.goal[this.typed.length] : this.confirmed ? this.p.start : null;
  }
  // What the camera read. sure=false means "I could not read it". Two equal readings in a row before anything is believed.
  // While it cannot read, it gives no directions: nobody should press what we cannot check.
  display(text, sure = true, at = null) {
    if (!sure || secs(text) == null) return ++this.blind % 30 == 6 ? [{ say: "cant-read" }] : [];
    const n = secs(text), was = secs(this.prev), drop = was == null ? 0 : was - n; this.blind = 0; if (at == null) this.fresh++; else if (at > this.lastSay + 2.5) this.fresh += 2;
    this.prev = text;                                  // above: a picture from before the finger could press says nothing
    this.fell = drop > 0 && drop <= 12 && this.last != null && n < secs(this.last) ? this.fell + 1 : 0;      // a countdown never shows the same time twice to a slow reader
    if (text != this.seen) { this.seen = text; this.seenTimes = 1; } else this.seenTimes++;
    const over = ["done", "halt"].includes(this.state), total = secs(show(this.goal)); if (over) return [];
    if (this.state != "look" && this.fell && drop > 0 && !this.isIdle(text)) {
      if (this.fell >= 3 && this.typed == this.goal && was < total && n >= total - 30) { const early = !this.confirmed; this.state = "done"; return [{ say: early ? "running-early" : "running" }]; }
      if (this.fell >= 3) return this.runaway();
    }
    // Exactly what the last press should give is believed at once, except the full time. Anything else needs two equal readings.
    const hoped = this.typed == null && this.p.cook ? "" : (this.typed ?? "") + (this.goal[(this.typed ?? "").length] ?? "");
    if (this.state == "go" && this.saidKey && this.seenTimes == 1 && this.last != text && hoped != this.goal && hoped.length < this.goal.length && text == show(hoped)) { this.typed = hoped; this.last = text; this.saidKey = ""; return [{ say: "ok" }]; }
    if (this.seenTimes < 2) return [];
    const old = this.last; this.last = text;
    if (this.state == "look") { this.idle = text; this.state = "go"; return [{ say: "ready" }]; }
    if (text == old && !(this.state == "clear" && this.isIdle(text))) return [];
    if (this.state == "clear" && this.back != null && text == show(this.back)) { Object.assign(this, { typed: this.back, back: null, state: "go", saidKey: "" }); return [{ say: "ok" }]; }   // it was a bad reading, not a bad press
    const due = this.typed != null && this.state == "go" && !this.confirmed && text == show(this.typed + (this.goal[this.typed.length] ?? "")) && this.typed != this.goal;   // the clock may happen to show the very time we are typing
    if (!due && this.isIdle(text)) { // the clock: either it was cleared, or it ticked
      const cleared = this.state == "clear" || this.typed != null, lostIt = this.confirmed;
      Object.assign(this, { back: null, idle: text, state: "go", typed: null, confirmed: false, ran: false, saidKey: "", fell: 0 });
      if (lostIt && this.miss("start")) return this.halt();
      return cleared ? [{ say: "cleared" }] : [];
    }
    if (this.typed == this.goal && n < total && n >= total - 4) { const early = !this.confirmed; this.state = "done"; return [{ say: early ? "running-early" : "running" }]; }
    const small = secs(old) - n > 0 && secs(old) - n <= 12 && (this.state == "clear" || this.typed);
    if (small) return this.runaway();                                             // it is counting down from a time nobody wanted
    if (this.state == "clear") return [];
    const next = this.typed == null && this.p.cook ? "" : (this.typed ?? "") + (this.goal[(this.typed ?? "").length] ?? "");
    if (text == show(this.goal) && this.typed != null && this.typed != this.goal) { this.typed = this.goal; this.saidKey = ""; return [{ say: "confirm", text }]; }   // however it got there, it is the right time
    if (text == show(next) && next.length <= this.goal.length && next != this.typed) {
      this.typed = next; this.saidKey = "";
      return next == this.goal ? [{ say: "confirm", text }] : [{ say: "ok" }];
    }
    if (this.seenTimes < 3) { this.last = old; return []; }                         // bad news needs a third look
    // Which digit went in instead? The same wrong one three times means our map of the keys is wrong, not the finger.
    const d = this.typed ?? "", other = [..."0123456789"].find(k => k != this.goal[d.length] && show(d + k) == text);
    Object.assign(this, { back: this.typed, state: "clear", typed: null, confirmed: false, saidKey: "" });
    if (++this.trouble >= 6 || (other && this.miss(d + ">" + other))) return this.halt();
    return [{ say: "wrong", text }];
  }
  miss(k) { this.misses[k] = (this.misses[k] || 0) + 1; return this.misses[k] >= 3; }
  halt() { Object.assign(this, { state: "halt", typed: null, confirmed: false }); return [{ say: "remap" }]; }
  // Running with a time nobody wanted. Opening the door always stops a microwave and needs no key.
  runaway() {
    const pressedClear = this.state == "clear" && !this.ran; this.fell = 0;
    if (pressedClear) { this.state = "halt"; return [{ say: "door" }, { say: "remap" }]; }    // the key we called Clear started it
    const again = this.ran; Object.assign(this, { state: "clear", typed: null, confirmed: false, saidKey: "", ran: true });
    if (again && ++this.trouble % 4) return [];
    return [{ say: "door" }];
  }
  // Takes over from a guide that already typed something: that has to be cleared first.
  after(old) { if (old && old.idle != null && old.state != "done" && (old.typed != null || old.state == "clear")) Object.assign(this, { idle: old.idle, last: old.last, seen: old.seen, seenTimes: 2, state: "clear" }); return this; }
  // The connection to the reader failed.
  lost() { const first = this.blind < 6; this.blind = Math.max(6, this.blind + 1); return first || this.blind % 5 == 0 ? [{ say: "lost" }] : []; }
  isIdle(t) { const a = secs(this.idle), b = secs(t); return a != null && (t == this.idle || (this.typed == null && b - a == 1 && this.state != "clear") || (this.state == "clear" && b - a == 1)); }
  yes() { if (this.typed == this.goal && this.state == "go") this.confirmed = true; }
  // Where the finger is, 0..1 across the panel, or null. now in seconds. Speaks a direction when it changes, or after a pause.
  finger(f, now) {
    const k = this.want;
    if (!k || this.blind >= 6) return [];
    if (!f) { if (now - this.lastSay > 5) { this.lastSay = now; this.lastDir = ""; return [{ say: "finger" }]; } return []; }
    // After "press", say nothing at all until the display has answered. A finger that trembles is not a new try.
    if (this.saidKey == k && (now - this.lastSay < .9 || this.fresh < 4 || this.seenTimes < 2 || this.seen != this.last)) return [];
    const [x, y, w, h] = this.p.keys[k], dx = x - f.x, dy = (y - f.y) * this.p.ratio, near = Math.hypot(dx, dy);
    if (Math.abs(dx) < w * .3 && Math.abs(y - f.y) < h * .3) {
      if (this.saidKey == k && now - this.lastSay < 3) return [];
      // Clear was pressed three times and the display stays the same: then that is the clock, and we read it wrong before.
      if (this.state == "clear" && this.saidKey == k && (!this.ran || this.seenTimes >= 6) && ++this.tries >= 3) { Object.assign(this, { tries: 0, idle: this.last, state: "go", typed: null, back: null, saidKey: "", lastSay: now }); return [{ say: "cleared" }]; }
      if (this.saidKey != k) this.tries = 1;
      this.saidKey = k; this.lastSay = now; this.lastDir = ""; this.fresh = 0;
      return [{ say: "press", key: k }];
    }
    const offX = Math.abs(dx) >= w * .3, offY = Math.abs(y - f.y) >= h * .3;
    // Finish one direction before changing to the other, or a diagonal sounds like left, up, left, up.
    const wasX = /right|left/.test(this.lastDir), wasY = /up|down/.test(this.lastDir), across = offX && (!offY || (wasX ? true : wasY ? false : Math.abs(dx) > Math.abs(dy)));
    const dir = across ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
    if (dir == this.lastDir && now - this.lastSay < 1.7) return [];
    if (now - this.lastSay < .35) return [];
    this.lastDir = dir; this.lastSay = now; this.saidKey = "";
    return [{ say: "move", dir, little: Math.abs(across ? dx : dy) < .16, near }];
  }
}
