// Guides a finger on a machine By Ear was taught. It keeps every state the machine could be in, crosses out the ones the display contradicts, and says "it's set" only when all that are left agree.
import { Finger } from "./finger.js"; import { Twin, plan, reach, trusted, explain, clock } from "./twin.js";
export class Taught extends Finger {
  constructor(panel, twin, proven, want) { super(panel); this.t = twin; this.may = trusted(twin, proven); this.goal = want; this.all = reach(twin); this.maybe = []; this.path = []; this.then = []; for (const n in want) if (!twin.vars[n]) throw new Error("this machine has no " + n); }
  ok(m) { return Object.entries(this.goal).every(([n, x]) => String(m.v[n]) == String(x)); }
  get sure() { return this.maybe.length > 0 && this.maybe.every(m => this.ok(m)); }
  get want() { return this.state == "go" && !this.unsettled ? this.next : null; }
  // the display just said something new and it hasn't been understood yet: no key is offered until it is
  get unsettled() { return this.seen !== this.last && !(clock(this.seen) && this.maybe.length && this.maybe.every(m => m.display.includes("~"))); }
  // Which key now? If it still isn't clear where the machine is, the press that tells most comes first.
  think() {
    this.next = null; if (this.sure) { const shown = this.maybe[0].t.screens[this.maybe[0].s].shows, typed = Object.keys(this.goal).filter(n => this.t.vars[n].kind == "typed"); if (typed.every(n => shown.includes(`{${n}}`))) { this.next = this.confirmed ? this.go() : null; return "set"; } }
    const some = this.maybe.filter(m => !this.ok(m)), from = some[0] ?? this.maybe[0]; if (some.length && some.length < this.maybe.length || this.maybe.length > 1) { const p = this.probe(); if (p) { this.next = p; return "look"; } }
    const l = plan(this.t, from, this.goal, this.may); if (!l) return "stuck"; this.next = l[0] ?? null; this.path = l; return l.length ? "go" : "stuck";
  }
  probe() { let best = null, worst = this.maybe.length; for (const k of Object.keys(this.p.keys)) { if (this.t.commit.includes(k) || !this.maybe.every(m => !this.t.screens[m.s].keys[k] || this.may(m.s, k))) continue; const c = {}; for (const m of this.maybe) { const n = m.copy().press(k), d = this.quiet(m, n) ? "same" : n.display; c[d] = (c[d] || 0) + 1; } const w = Math.max(...Object.entries(c).map(([d, x]) => x + (/^\d{1,3}:\d\d$/.test(d) && d != "~" && d == this.last ? (c["~"] || 0) + (c.same || 0) : 0))); if (w < worst) { worst = w; best = k; } } if (best) return best; for (const k of Object.keys(this.p.keys)) { if (this.t.commit.includes(k) || !this.maybe.every(m => !this.t.screens[m.s].keys[k] || this.may(m.s, k)) || this.dull?.has(this.maybe[0].s + k)) continue; const a = this.maybe.map(m => m.copy().press(k)); if (a[0].s != this.maybe[0].s && Object.keys(this.p.keys).some(j => !this.t.commit.includes(j) && new Set(a.map(m => m.copy().press(j).display)).size > 1) || new Set(a.map(m => m.display)).size > 1) return k; } return null; }
  typing(m) { return Object.keys(this.t.vars).some(n => this.t.vars[n].kind == "typed" && this.t.screens[m.s].shows.includes(`{${n}}`)); }
  // pressing it would change nothing anybody could see
  quiet(m, n) { return n.display == m.display && (m.display != "~" || n.s == m.s); }
  // every state that fits a display, with typed digits read back from it
  could(v) { const out = this.all.filter(m => m.shows(v)); if (/^\d{1,3}:\d\d$/.test(v)) for (const m of this.all) for (const n in this.t.vars) if (this.t.vars[n].kind == "typed" && this.t.screens[m.s].shows.includes(`{${n}}`)) { const c = m.copy(); c.v[n] = v.replace(":", "").replace(/^0+/, ""); if (c.shows(v)) out.push(c); } return dedupe(out); }
  go() { return Object.entries(this.t.screens[this.maybe[0].s].keys).find(([k, ops]) => this.t.commit.includes(k) && ops.some(q => q[0] == "go") && Object.keys(this.t.screens).some(s => this.may(s, k)))?.[0] ?? null; }
  halt(say = "remap") { this.state = "halt"; this.confirmed = false; this.next = null; return [{ say }]; }
  tell(how, extra = []) { if (how == "stuck") return [...extra, ...this.halt("untaught")]; if (how == "set") { if (this.go()) return this.confirmed ? extra : [...extra, { say: "confirm", value: this.maybe[0].display }]; this.state = "done"; return [...extra, { say: "set", value: this.maybe[0].display }]; } return extra; }
  // What the display shows. Two equal readings count; one that changes everything needs three.
  display(text, sure = true) {
    const v = sure ? String(text ?? "").toUpperCase().replace(/\s+/g, " ").trim() : ""; if (!v) return ++this.blind % 30 == 6 ? [{ say: "cant-read" }] : []; this.blind = 0; this.fresh++; const kin = v; if (kin !== this.seen) { this.seen = kin; this.seenTimes = 1; } else this.seenTimes++; if (this.state == "watch") return this.watch(v); if (["done", "halt"].includes(this.state) || this.seenTimes < 2) return [];
    if (kin !== this.last && clock(v) && clock(this.last) && this.maybe.length && this.maybe.every(m => m.display.includes("~")) && [1, 2, 3, -60].includes(secs(this.last) - secs(v))) { this.last = kin; return []; }   // a clock that ticked, not an answer
    if (this.state == "look") { this.maybe = this.could(v); if (!this.maybe.length) return this.seenTimes < 4 ? [] : this.halt("unknown"); this.state = "go"; this.last = kin; return this.tell(this.think(), [{ say: "seen", value: v }]); }
    const pressed = this.saidKey, moved = this.pressedAt; if (!this.saidKey && (kin === this.last || this.maybe.length && this.maybe.every(m => m.display.includes("~") && m.shows(v)))) { this.last = kin; return []; }   // a clock ticks by itself
    const exp = pressed ? this.maybe.map(m => m.copy().press(pressed)) : [], others = pressed ? Object.keys(this.p.keys).filter(k => k != pressed && this.maybe.some(m => { const n = m.copy().press(k); return n.id != m.id && !n.display.includes("~") && n.shows(v); })) : [];
    let hit = exp.filter(m => m.shows(v)); if (others.length && hit.every(m => m.display.includes("~")) && kin !== this.last) hit = [];   // "52:00" is digits somebody typed before it is a countdown
    if (kin === this.last && !(hit.length && this.felt)) return [];
    if (kin !== this.last && hit.some(m => !m.display.includes("~"))) hit = hit.filter(m => !m.display.includes("~"));   // exactly what was expected: no clock does that by chance
    if (hit.length && (kin !== this.last || this.felt)) { const before = this.maybe; this.maybe = dedupe(hit); this.odd = 0; if (this.sure && !begunBy(this, pressed) && (this.doubts = this.doubts || 0) < 2) { const alt = before.flatMap(b => Object.keys(this.p.keys).filter(k => k != pressed && !this.t.commit.includes(k) && this.far(pressed, k) < .8).map(k => b.copy().press(k))).filter(n => n.shows(v) && !this.ok(n)); if (alt.length) { this.doubts++; this.maybe = dedupe([...hit, ...alt]); } }   // the key beside it would look the same: make sure before saying it is set
      this.after(kin); const begun = this.t.commit.includes(pressed); if (begun) { const m = this.maybe[0], like = before.flatMap(b => Object.keys(this.p.keys).filter(k => k != pressed).map(k => b.copy().press(k))).filter(n => n.s != m.s && n.shows(v)); if (like.length) { this.state = "watch"; this.like = dedupe(like); this.low = secs(v); this.count = 0; return []; } this.state = "done"; return [{ say: "running" }]; } return this.tell(this.think(), [{ say: "ok" }]); }
    // Not what the right key would do. Which other key would? That is the one that was hit.
    if (this.seenTimes < 3) return []; const slip = Object.keys(this.p.keys).filter(k => k != pressed).map(k => [k, this.maybe.map(m => m.copy().press(k)).filter(m => m.shows(v) && !(clock(v) && m.display.includes("~") && this.t.screens[this.maybe[0].s].shows.match(/\{(\w+)\}/) && this.maybe.some(b => this.typing(b))))]).filter(([, l]) => l.length), near = slip.length > 1 && pressed ? slip.sort((a, b) => this.far(pressed, a[0]) - this.far(pressed, b[0])) : slip;
    this.odd = (this.odd || 0) + 1; const exact = this.odd > 2 && near.length && near.every(x => x[1].every(m => m.display.includes("~"))) ? this.could(v).filter(m => !m.display.includes("~")) : []; if (exact.length) { this.odd = 0; this.maybe = exact; this.after(kin); this.confirmed = false; return this.tell(this.think(), [{ say: "slip", key: null, value: v }]); }
    if (near.length) { const [k] = near[0]; this.maybe = dedupe(near.flatMap(x => x[1])); this.after(kin); this.confirmed = false; if (this.t.commit.includes(k) && near.length == 1) return this.stop([{ say: "soon" }]); return this.tell(this.think(), [{ say: "slip", key: near.length == 1 ? k : null, value: v }]); }
    // Two presses at once, or somebody else touched it: start again from the display alone
    const all = this.could(v); if (all.length && (this.surprises = (this.surprises || 0) + 1) < 4) { this.maybe = all; this.after(kin); this.confirmed = false; return this.tell(this.think(), [{ say: "slip", key: null, value: v }]); } return this.halt();
  }
  // The time of day and a countdown look the same for a moment. Only a countdown goes down, so nothing is claimed until it does.
  watch(v) { if (!clock(v)) return []; const s = secs(v), d = this.low - s; this.count++; if (d > 0 && d < 30 && (this.downs = (this.downs || 0) + 1) >= 2) { this.state = "done"; return [{ say: "running" }]; } if (d > 0 && d < 30) this.low = s; if (this.count < 40) return []; this.maybe = this.like; this.last = v; this.confirmed = false; this.state = "go"; this.downs = 0; return this.tell(this.think(), [{ say: "not-started" }]); }
  stop(out) { const s = this.maybe[0]; const k = Object.keys(this.t.screens[s.s].keys).find(k => /stop|cancel|clear|pause|back|off/i.test(k) && this.may(s.s, k)); if (k) { this.next = k; return out; } return [...out, ...this.halt("stopit")]; }
  after(kin) { this.last = kin; this.saidKey = ""; this.tries = 0; this.felt = false; }
  far(a, b) { const [x, y] = this.p.keys[a], [u, v] = this.p.keys[b]; return Math.hypot(x - u, (y - v) * this.p.ratio); }
  // the machine beeped or the finger was seen to press: useful when the right key doesn't change the display
  beep() { if (this.saidKey) { this.felt = true; this.seenTimes = Math.min(this.seenTimes, 1); } }
  again(k) {
    if (this.saidKey != k) return; if (++this.tries == 3 && !this.unsettled) { const l = this.could(this.last).filter(m => this.quiet(m, m.copy().press(k))); if (l.length) { this.maybe = l; this.saidKey = ""; this.tries = 0; if ((this.surprises = (this.surprises || 0) + 1) > 4) return this.halt(); return this.tell(this.think(), [{ say: "relook" }]); } }   // it does nothing: so it must be somewhere where it does nothing
    if (this.tries >= 6) return this.halt(); }
  yes() { if (this.state == "go" && this.sure && !this.unsettled) { this.confirmed = true; this.next = this.go(); } }
  what(key) { return this.maybe.length ? explain(this.t, this.maybe[0], key, this.may) : `I don't know where the machine is yet.`; }
  // back to how it was before
  aim(want) { this.goal = want; this.confirmed = false; if (this.state != "look") { this.state = "go"; return this.tell(this.think()); } return []; }
}
const begunBy = (g, k) => g.t.commit.includes(k), secs = v => { const [a, b] = v.split(":"); return a * 60 + +b; };
const dedupe = l => [...new Map(l.map(m => [m.id, m])).values()];
