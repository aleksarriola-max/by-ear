// The guide for machines that are not a microwave. Three ways of using a panel:
// step: press up or down until the display shows a number. choose: press one key until the word you want comes up. pick: every choice has its own key.
// Same promise as the microwave guide: nothing counts until the display shows it.
import { Finger } from "./finger.js";
export const plain = t => String(t ?? "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
export class Steps extends Finger {
  constructor(panel, goal) {
    super(panel); goal = Object.keys(panel.means || {}).find(k => panel.means[k] == goal && (panel.options || []).includes(k)) ?? goal;      // asked for in our language, found in the panel's
    const need = { step: [panel.up, panel.down], choose: [panel.next], pick: [goal] }[panel.kind];
    if (!need) throw new Error("I don't know how to use this kind of machine"); for (const k of [...need, panel.start, panel.start && panel.clear].filter(k => k !== null)) if (!panel.keys[k]) throw new Error("the panel has no key " + k);
    if (panel.kind == "step" && !(Number.isInteger(+goal) && +goal >= (panel.min ?? 0) && +goal <= (panel.max ?? 999))) throw new Error("that number is out of range"); if (panel.kind != "step" && panel.options && !panel.options.some(o => plain(o) == plain(goal))) throw new Error("this machine doesn't have that choice");
    Object.assign(this, { goal: panel.kind == "step" ? +goal : plain(goal), key: goal, visited: [], grace: 2.5, side: null, laps: 0, names: {} });
  }
  value(t) { const s = String(t ?? "").trim(); if (this.p.start && (/^\d{1,2}:\d\d$/.test(s) || /^(running|printing|brewing|washing|drying|inprogress)/.test(plain(s)))) return "running"; if (this.p.kind == "step") { const m = /^(\d{1,3})\s*(?:°|º|degrees)?\s*[FC]?$/i.exec(s), n = m && +m[1]; return m && n >= (this.p.min ?? 0) && n <= (this.p.max ?? 999) ? n : null; } const v = plain(s); return v && /\p{L}/u.test(v) && v.length < 24 && (!this.p.options || this.p.options.some(o => plain(o) == v)) ? v : null; }
  name(v) { const o = this.p.options?.find(o => plain(o) == v); return (o && this.p.means?.[o]) ?? o ?? this.names[v] ?? String(v); }
  get want() { const p = this.p; if (this.state == "clear") return p.clear; if (this.state != "go") return null; if (this.last == this.goal) return this.confirmed ? p.start : null; return p.kind == "step" ? this.last < this.goal ? p.up : p.down : p.kind == "choose" ? p.next : this.key; }
  halt(say = "remap") { this.state = "halt"; this.confirmed = false; return [{ say }]; }
  display(text, sure = true, at = null) {
    const v = sure ? this.value(text) : null; if (v == null) return ++this.blind % 30 == 6 ? [{ say: "cant-read" }] : [];
    if (typeof v == "string") this.names[v] = String(text).trim().toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase());
    this.blind = 0; if (at == null) this.fresh++; else if (at > this.lastSay + this.grace) this.fresh += 2;
    if (at != null && at < this.lastSay + this.grace && this.saidKey && this.p.kind == "step") return [];           // still pressing: a number on the way is not the answer
    if (v !== this.seen) { this.seen = v; this.seenTimes = 1; } else this.seenTimes++;
    if (["done", "halt"].includes(this.state) || this.seenTimes < 2) return [];
    const old = this.last; if (v === old && this.state != "look") return [];
    // Arriving is good news that ends the job, and starting by itself is bad news: both need a third look.
    if (this.seenTimes < 3 && (v == this.goal || v == "running")) return [];
    const first = this.state == "look", p = this.p;
    if (v == "running") { if (first) return []; if (this.confirmed && old == this.goal) { this.last = v; this.state = "done"; return [{ say: "running" }]; } this.last = v; this.state = "clear"; this.confirmed = false; this.saidKey = ""; return [{ say: "soon" }]; }
    this.last = v; this.saidKey = ""; this.tries = 0; this.confirmed = false; const was = this.state; this.state = "go"; const here = { value: this.name(v) };
    if (v == this.goal) { if (!p.start) this.state = "done"; return [...(first ? [{ say: "seen", ...here }] : []), p.start ? { say: "confirm", ...here } : { say: "set", ...here }]; }
    if (first) { this.visited = [v]; return [{ say: "seen", ...here }]; }
    if (was == "clear" || old == "running") return [{ say: "now", ...here }];
    if (p.kind == "step") { if (this.side && Math.sign(v - old) != this.side && this.miss("way" + this.side)) return this.halt(); return [{ say: "ok" }]; }
    if (p.kind == "choose") { if (this.visited.includes(v)) { if (v == this.visited[0] && this.visited.length > 2 && ++this.laps >= (p.options ? 4 : 2)) return this.halt("nothere"); } else this.visited.push(v); return [{ say: "now", ...here }]; }
    return this.miss("pick" + v) ? this.halt() : [{ say: "now", ...here }];
  }
  again(k) { if (this.saidKey == k && ++this.tries >= 5) return this.halt(); }                                       // five tries and nothing changed: not the key we think
  yes() { if (this.state == "go" && this.last == this.goal && this.p.start) this.confirmed = true; }
  after() { return this; }
  finger(f, now) {
    if (this.saidKey && this.saidKey == this.want && now - this.lastSay < this.grace) return [];
    const out = super.finger(f, now); for (const s of out) if (s.say == "press") { const n = this.p.kind == "step" && this.state == "go" && this.last != this.goal ? Math.min(5, Math.abs(this.goal - this.last)) : 1; this.side = this.want == this.p.up ? 1 : -1; this.grace = 2.8 + .55 * (n - 1); if (n > 1) s.times = n; } return out;
  }
}
