// Nobody taught it. There is only a manual, and manuals are often about another model, or wrong. So By Ear keeps several ideas of the machine at once, and every press Nora makes is an experiment that crosses some out.
// It learns only as much as she needs: if all the ideas would press the same key next, that press is the experiment.
import { Taught } from "./taught.js"; import { checkTwin, wish } from "./twin.js"; import { track, diagnose } from "./repair.js"; import { question } from "./question.js";
const all = () => true;
export class Alone extends Taught {
  // ideas: [{ twin, from }] already checked; text: what she wants
  constructor(panel, ideas, text, { known: before = false } = {}) {
    const known = [], out = []; ideas.forEach((i, n) => { const w = wish(i.twin, text); if (w.ok) known.push({ twin: i.twin, want: w.want, may: all, n }); else out.push({ n, why: "wish", ...w }); }); if (!known.length) throw Object.assign(new Error("none of the ideas can do that"), { out });
    super(panel, known[0].twin, new Set(), known[0].want); this.believe(known); this.text = text; this.known = known; this.out = out; this.first = null; this.seen_ = []; this.tests = 0; this.touched = null; this.before = before; this.known.forEach(k => { k.alive = true; });
  }
  get left() { return this.known.filter(k => k.alive); }
  // A manual can be wrong about what it doesn't show. So "it's set" needs more than a state that fits: every value she asked for has to have been on the display, and nothing pressed since may have changed it.
  get sure() { return super.sure && this.maybe.every(m => Object.keys(this.ideas.get(m.t).want).every(n => String(this.read?.[n]) == String(m.v[n]))); }
  witness() { const r = this.read ??= {}, M = this.maybe; if (!M.length) return; for (const n of new Set([...this.ideas.values()].flatMap(i => Object.keys(i.want)))) { const v = M.map(m => String(m.v[n])); if (v.some(x => x != v[0]) || r[n] != null && r[n] != v[0]) delete r[n]; if (M.every(m => m.t.screens[m.s].shows.includes(`{${n}}`))) r[n] = v[0]; } }
  // the shortest way to have it set and to have seen it
  way(m) {
    const { want, may } = this.ideas.get(m.t), N = Object.keys(want), t = m.t, r = this.read ?? {}, at = (x, w) => N.map((n, i) => String(x.v[n]) != String(want[n]) ? "0" : t.screens[x.s].shows.includes(`{${n}}`) ? "1" : w[i]).join(""), typed = N.filter(n => t.vars[n].kind == "typed"), digits = new Set(typed.flatMap(n => [...String(want[n])])), w0 = at(m, N.map(n => String(r[n]) == String(want[n]) && String(m.v[n]) == String(want[n]) ? "1" : "0")), q = [[m.copy(), w0, null, null]], had = new Set([m.id + w0]);
    for (let i = 0; i < q.length && i < 40000; i++) { const [x, w] = q[i]; if (!w.includes("0") && typed.every(n => t.screens[x.s].shows.includes(`{${n}}`))) { const l = []; for (let p = q[i]; p[2]; p = p[2]) l.unshift(p[3]); return l; } for (const [k, ops] of Object.entries(t.screens[x.s].keys)) { if (this.begins.has(k) || !may(x.s, k) || ops.some(o => o[0] == "type" && !digits.has(o[2]))) continue; const n = x.copy().press(k), z = at(n, N.map((v, j) => String(n.v[v]) == String(x.v[v]) ? w[j] : "0")); if (!had.has(n.id + z)) { had.add(n.id + z); q.push([n, z, q[i], k]); } } } return null;
  }
  after(kin) { super.after(kin); this.witness(); }
  // The finger, seen in the picture: which key was it on when it pressed? One name is certain, more are not.
  touch(keys) { this.touched = keys; const k = keys.length == 1 ? keys[0] : null; if (k && k == this.idle?.k && this.last == this.idle.at) this.idle.n++; else this.idle = k && { k, at: this.last, n: 1 }; }
  get certain() { return this.touched?.length == 1; }
  // the finger was between keys: any of them may have been pressed, so an idea is only crossed out if none of them explains it
  get blurred() { const l = this.touched?.length > 1 ? this.touched.filter(k => this.p.keys[k]) : null; return l?.length ? l : null; }
  cross(before, key, saw) { const now = new Set(this.maybe.map(m => m.t)); for (const k of this.known) if (k.alive && !now.has(k.twin)) { k.alive = false; const m = before.find(b => b.t == k.twin), said = m ? (key ? m.copy().press(key) : m).display : null; this.out.push({ n: k.n, why: key ? "press" : "first", key, said, saw }); } }
  display(text, sure = true) {
    if (this.state == "puzzled" || this.state == "asking") return []; if (this.idle?.n >= 3 && this.state == "go" && this.seen == this.last && this.last == this.idle.at && this.seenTimes > 3) { const k = this.idle.k; this.idle = null; this.touched = [k]; const o = this.nothing(k); if (o) { if (this.state != "puzzled") this.note(k, this.last); return o; } }   // three real presses and not a flicker, however much the finger moved in between
    const before = this.maybe, was = this.last, looking = this.state == "look", said = this.saidKey, key = said && this.certain ? this.touched[0] : null; if (key && key != said) this.saidKey = key;
    const o = super.display(text, sure), settled = this.last !== was || said && !this.saidKey; if (this.saidKey && key && this.saidKey == key) this.saidKey = said;
    if (looking && this.state != "look") { if (this.maybe.length) { this.first = this.last; this.cross([], null, this.last); } return o; }
    if (settled && said && !["halt", "puzzled"].includes(this.state)) { this.note(key, this.last); this.cross(before, key ?? said, this.last); this.tests++; this.touched = null;
      // many different presses and the display never moves: it isn't the clock it was taken for
      this.same = this.last === was ? (this.same || 0) + 1 : 0; if (this.same >= 5 && this.state == "go") { this.same = 0; const plain = this.could(this.last).filter(m => !m.display.includes("~")); if (!plain.length || (this.stuck = (this.stuck || 0) + 1) > 2) return this.halt("nomanual"); this.maybe = plain; this.read = {}; this.witness(); this.confirmed = false; return this.tell(this.think(), [{ say: "relook" }]); } if (this.tests > 70) return this.halt("nomanual");
      if (key && key != said) return o.map(x => x.say == "ok" ? { say: "slip", key, value: this.last } : x); } return o;
  }
  note(key, shows) { if (key) this.seen_.push({ key, shows }); else { this.first = shows; this.seen_ = []; } }
  // The machine did something none of the ideas expected. What was seen becomes the lesson: Nemotron gets it, with the manual, and has to do better.
  puzzled(v) { const key = this.touched?.[0]; this.note(key ?? null, v); const before = this.maybe; this.maybe = []; this.cross(before, key, v); this.maybe = []; this.after(v); this.state = "puzzled"; this.had = this.confirmed; this.next = null; this.confirmed = false; this.touched = null; this.tests++; return [{ say: "puzzled", key, value: v }]; }
  get lesson() { return { keys: Object.keys(this.p.keys), first: this.first, seen: this.seen_ }; }
  // Takes new ideas that agree with everything seen since she arrived. Returns what to say, or null if none does.
  take(list, say) {
    const keep = list.flatMap(({ twin, ...more }) => { const c = checkTwin(twin, Object.keys(this.p.keys)); if (!c.ok) return []; const now = track(c.twin, this.first, this.seen_), w = wish(c.twin, this.text); return now.length && w.ok ? [{ twin: c.twin, want: w.want, may: all, now, alive: true, n: this.known.length, ...more }] : []; }); if (!keep.length || (this.rounds = (this.rounds || 0) + 1) > 5) return null; keep.forEach(k => { k.n = this.known.push(k) - 1; }); this.believe(keep);
    // what was really read, under the new ideas
    this.read = {}; const end = keep.flatMap(k => k.now); this.maybe = keep.flatMap(k => track(k.twin, this.first, [])); this.witness(); for (let i = 1; i <= this.seen_.length; i++) { this.maybe = keep.flatMap(k => track(k.twin, this.first, this.seen_.slice(0, i))); this.witness(); } this.maybe = end; const key = this.seen_.at(-1)?.key;
    if (key && this.begins.has(key) && end.every(m => m.s != "home" && !m.t.screens[m.s].keys[key]?.length)) { if (this.had && end.every(m => this.ok(m))) { this.state = "done"; return [{ say }, { say: "running" }]; } this.state = "go"; return this.stop([{ say }, { say: "soon" }]); }
    this.state = "go"; return this.tell(this.think(), [{ say, key }]);
  }
  accept(twin) { return this.take([{ twin, learned: true }], "newidea") ?? this.halt("nomanual"); }
  // It was known, and now it answers differently: which one breakage explains it? Free, and tried before anything is asked of Nemotron.
  repair() { const t = this.known.findLast(k => !k.broken)?.twin; if (!t || !this.seen_.length) return null; const l = diagnose(t, this.first, this.seen_), o = this.take(l.map(b => ({ twin: b.twin, broken: b })), "broken"); if (o) { o[0].text = this.broken?.say ?? "Something on this machine has changed."; return o; } this.cause = l.length == 1 ? l[0] : null; return null; }
  get broken() { const l = new Set(this.maybe.map(m => this.known.find(k => k.twin == m.t)?.broken).filter(Boolean)); return l.size == 1 ? [...l][0] : this.cause ?? null; }
  // The ideas agree about everything she can see, but not about the key that begins. That isn't something to try out.
  tell(how, extra = []) { if (how == "set" && !this.confirmed && this.begin(this.maybe).length > 1) { const q = question(this.maybe, [...this.begins], this.p.name); if (q) { this.q = q; this.state = "asking"; this.next = null; return [...extra, { say: "ask" }]; } } return super.tell(how, extra); }
  answered(option) { if (this.state != "asking") return []; if (option == null) return this.halt("nomanual"); const keep = new Set(this.q.ideas[option]); for (const k of this.known) if (k.alive && !keep.has(k.twin)) { k.alive = false; this.out.push({ n: k.n, why: "person" }); } this.maybe = this.maybe.filter(m => keep.has(m.t)); this.state = "go"; return this.tell(this.think(), [{ say: "thanks" }]); }
  halt(say) { return super.halt(say == "untaught" || say == "unknown" ? "nomanual" : say); }
}
