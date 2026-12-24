// The guide. It knows the keys, where the finger is, and what the display says. Nothing else.
// It never assumes a press worked: every step ends when the display changes to what that press should make.
import { show } from "./microwave.js";

const secs = t => { const m = /^(\d{1,2}):(\d\d)$/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; };

export class Guide {
  // panel: {keys, ratio, cook, clear, start}; goal: digits as typed, "230" for 2:30
  constructor(panel, goal) {
    if (!/^[1-9]\d{0,3}$/.test(goal) || goal.slice(-2) > 59) throw new Error("goal must be a cook time such as 230");
    for (const k of [...(panel.cook ? [panel.cook] : []), ...goal, panel.clear, panel.start]) if (!panel.keys[k]) throw new Error("the panel has no key " + k);
    Object.assign(this, { p: panel, goal, idle: null, state: "look", typed: null, confirmed: false, seen: null, seenTimes: 0, last: null, lastSay: -9, lastDir: "", saidKey: "", blind: 0 });
  }
  get want() {
    if (this.state == "clear") return this.p.clear;
    if (this.state != "go") return null;
    if (this.typed == null) return this.p.cook || this.goal[0];
    return this.typed.length < this.goal.length ? this.goal[this.typed.length] : this.confirmed ? this.p.start : null;
  }
  // What the camera read. sure=false means "I could not read it". Two equal readings in a row before anything is believed.
  // While it cannot read, it gives no directions: nobody should press what we cannot check.
  display(text, sure = true) {
    if (!sure || secs(text) == null) return ++this.blind % 30 == 6 ? [{ say: "cant-read" }] : [];
    this.blind = 0;
    if (text != this.seen) { this.seen = text; this.seenTimes = 1; } else this.seenTimes++;
    if (this.seenTimes < 2 || this.state == "done") return [];
    const old = this.last; this.last = text;
    if (this.state == "look") { this.idle = text; this.state = "go"; return [{ say: "ready" }]; }
    if (text == old) return [];
    if (this.isIdle(text)) { // the clock: either it was cleared, or it ticked
      const cleared = this.state == "clear" || this.typed != null;
      this.idle = text; this.state = "go"; this.typed = null; this.confirmed = false;
      return cleared ? [{ say: "cleared" }] : [];
    }
    if (this.state == "clear") return [];
    const total = secs(show(this.goal)), now = secs(text);
    if (this.typed == this.goal && now < total && now >= total - 4) {
      // the time is counting down
      const early = !this.confirmed; this.state = "done"; return [{ say: early ? "running-early" : "running" }];
    }
    const next = this.typed == null && this.p.cook ? "" : (this.typed ?? "") + (this.goal[(this.typed ?? "").length] ?? "");
    if (text == show(next) && next.length <= this.goal.length && next != this.typed) {
      this.typed = next; this.saidKey = "";
      return next == this.goal ? [{ say: "confirm", text }] : [{ say: "ok" }];
    }
    this.state = "clear"; this.typed = null; this.confirmed = false; this.saidKey = "";
    return [{ say: "wrong", text }];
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
    const [x, y, w, h] = this.p.keys[k], dx = x - f.x, dy = (y - f.y) * this.p.ratio, near = Math.hypot(dx, dy);
    if (Math.abs(dx) < w * .3 && Math.abs(y - f.y) < h * .3) {
      if (this.saidKey == k && now - this.lastSay < 3) return [];
      this.saidKey = k; this.lastSay = now; this.lastDir = "";
      return [{ say: "press", key: k }];
    }
    if (this.saidKey == k && now - this.lastSay < .9) return [];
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
