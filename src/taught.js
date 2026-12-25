// Guides a finger on a machine By Ear was taught. It keeps every state the machine could be in, crosses out the ones the display contradicts, and says "it's set" only when all that are left agree.
import { Finger } from "./finger.js"; import { Twin, plan, reach, trusted, explain, clock, late, ticks, RISKY } from "./twin.js";
export { dedupe }; export class Taught extends Finger {
  constructor(panel, twin, proven, want) { super(panel); this.darkness = 0; this.maybe = []; this.path = []; this.believe([{ twin, want, may: trusted(twin, proven) }]); }
  // ideas: [{ twin, want, may(screen, key) }]. One, when it was taught. Several, when it only has a manual that may be wrong.
  believe(ideas) { for (const { twin, want } of ideas) for (const n in want) if (!Object.hasOwn(twin.vars, n)) throw new Error("this machine has no " + n); this.ideas = new Map(ideas.map(i => [i.twin, i])); this.all = ideas.flatMap(i => reach(i.twin)); this.begins = new Set(ideas.flatMap(i => i.twin.commit)); }
  get t() { return this.maybe[0]?.t ?? this.ideas.keys().next().value; }
  get goal() { return this.ideas.get(this.t).want; }
  may(m, k) { return this.ideas.get(m.t).may(m.s, k); }
  keysAt(m) { return m.t.screens[m.s].keys; }
  // a key that is safe to press wherever the machine may be
  safe(k) { return !this.begins.has(k) && this.maybe.every(m => !this.keysAt(m)[k] || this.may(m, k)); }
  ok(m) { return Object.entries(this.ideas.get(m.t).want).every(([n, x]) => String(m.v[n]) == String(x)); }
  get sure() { return this.maybe.length > 0 && this.maybe.every(m => this.ok(m)); }
  get want() { if (this.asleep && /^(go|look)$/.test(this.state)) return this.waker(); return this.state == "go" && !this.unsettled ? this.next : null; }
  // Dark: any harmless key wakes it, and it may or may not act on that press
  waker() { return Object.keys(this.p.keys).filter(k => this.safe(k) && this.maybe.every(m => this.keysAt(m)[k])).sort((a, b) => /back|home|ok/i.test(b) - /back|home|ok/i.test(a))[0] ?? Object.keys(this.p.keys).find(k => this.safe(k) && !RISKY.test(k)) ?? null; }
  woke(v) { const k = this.saidKey, l = this.maybe.flatMap(m => [m.copy(), m.idle()].flatMap(x => k ? [x, x.copy().press(k)] : [x])).filter(m => m.shows(v)); this.asleep = false; this.maybe = dedupe(l.length ? l : this.could(v)); if (!this.maybe.length) return this.certain ? this.puzzled(v) : this.halt(); this.after(v); this.confirmed = false; return this.tell(this.think(), [{ say: "awake", value: v }]); }
  // the display just said something new and it hasn't been understood yet: no key is offered until it is
  get unsettled() { return this.seen !== this.last && !(clock(this.seen) && this.maybe.length && this.maybe.every(m => m.display.includes("~"))); }
  // Which key now? If it still isn't clear where the machine is, the press that tells most comes first.
  think() {
    this.next = null; if (this.sure) { const shown = this.maybe[0].t.screens[this.maybe[0].s].shows, typed = Object.keys(this.goal).filter(n => this.t.vars[n].kind == "typed"); if (typed.every(n => shown.includes(`{${n}}`))) { this.next = this.confirmed ? this.go() : null; return "set"; } }
    const some = this.maybe.filter(m => !this.ok(m)), from = some[0] ?? this.maybe[0]; if (this.maybe.length > 1) {
      // if every idea would press the same key next, that press is the experiment
      if ((!some.length || some.length == this.maybe.length) && this.maybe.length <= 12) { const l = this.maybe.map(m => this.way(m)?.[0]); if (l[0] && l.every(k => k == l[0])) { this.next = l[0]; return "go"; } }
       const p = this.probe(); if (p) { this.next = p; return "look"; } }
    let l = this.way(from); if (!l && !this.sure) for (const m of this.maybe) if (m.t != from.t && (l = this.way(m))) break; if (!l) return "stuck"; this.next = l[0] ?? null; this.path = l; return l.length ? "go" : "stuck";
  }
  way(m) { const i = this.ideas.get(m.t); return plan(m.t, m, i.want, (s, k) => i.may(s, k) && !this.begins.has(k)); }
  // The safe press that tells most about where the machine is, and about which idea of it is right
  told(m, n) { return this.quiet(m, n) ? "same" : n.display; }
  probe() {
    const keys = Object.keys(this.p.keys).filter(k => this.safe(k) && this.maybe.some(m => this.keysAt(m)[k])); let best = null, worst = this.maybe.length; for (const k of keys) { const c = {}; for (const m of this.maybe) { const d = this.told(m, m.copy().press(k)); c[d] = (c[d] || 0) + 1; } const w = Math.max(...Object.entries(c).map(([d, x]) => x + (d != "~" && clock(d) && d == this.last ? (c["~"] || 0) + (c.same || 0) : 0))); if (w < worst) { worst = w; best = k; } } if (best) return best;
    // nothing tells yet: the shortest way to a press that does
    const q = [[this.maybe.slice(0, 30), null]], had = new Set([this.maybe.slice(0, 30).map(key).join()]); for (let i = 0; i < q.length && i < 250; i++) { const [l, first] = q[i]; for (const k of keys) { if (!l.every(m => !this.keysAt(m)[k] || this.may(m, k))) continue; const a = l.map(m => m.copy().press(k)); if (new Set(a.map((n, x) => this.told(l[x], n))).size > 1) return first ?? k; const id = a.map(key).join(); if (!had.has(id)) { had.add(id); q.push([a, first ?? k]); } } } return null;
  }
  typing(m) { return Object.keys(m.t.vars).some(n => m.t.vars[n].kind == "typed" && m.t.screens[m.s].shows.includes(`{${n}}`)); }
  // pressing it would change nothing anybody could see
  quiet(m, n) { return n.display == m.display && (m.display != "~" || n.s == m.s); }
  // every state that fits a display, with typed digits read back from it
  could(v) { const out = this.all.filter(m => m.shows(v)); if (/^\d{1,3}:\d\d$/.test(v)) for (const m of this.all) for (const n in m.t.vars) if (m.t.vars[n].kind == "typed" && m.t.screens[m.s].shows.includes(`{${n}}`)) { const c = m.copy(); c.v[n] = v.replace(":", "").replace(/^0+/, ""); if (c.shows(v)) out.push(c); } return dedupe(out); }
  go() { const m = this.maybe[0], { may } = this.ideas.get(m.t); return Object.entries(this.keysAt(m)).find(([k, ops]) => m.t.commit.includes(k) && ops.some(q => q[0] == "go") && Object.keys(m.t.screens).some(s => may(s, k)))?.[0] ?? null; }
  halt(say = "remap") { this.state = "halt"; this.confirmed = false; this.next = null; return [{ say }]; }
  begin(l) { return [...new Set(l.map(m => { const i = this.maybe; this.maybe = [m]; const k = this.go(); this.maybe = i; return k; }))]; }
  tell(how, extra = []) { if (how == "stuck") return [...extra, ...this.halt("untaught")]; if (how == "set") { if (this.go()) return this.confirmed ? extra : [...extra, { say: "confirm", value: this.maybe[0].display }]; this.state = "done"; return [...extra, { say: "set", value: this.maybe[0].display }]; } return extra; }
  // What the display shows. Two equal readings count; one that changes everything needs three.
  display(text, sure = true) {
    const v = sure ? String(text ?? "").toUpperCase().replace(/\s+/g, " ").trim() : ""; if (!v && sure && /^(go|look|watch)$/.test(this.state)) { this.blind = 0; this.fresh++; if (++this.darkness == 4 && !this.asleep) { if (this.state == "watch") { this.state = "go"; this.maybe = this.like; this.downs = 0; this.confirmed = false; } this.asleep = true; const k = this.touched ? this.blurred ?? this.touched : this.saidKey ? [this.saidKey] : []; if (k.length) { this.maybe = dedupe([...this.maybe, ...this.maybe.flatMap(m => k.map(x => m.copy().press(x)))]); this.witness("?"); } this.saidKey = ""; this.touched = null; this.confirmed = false; return [{ say: "asleep" }]; } return []; } if (v) this.darkness = 0; if (!v) return ++this.blind % 30 == 6 ? [{ say: "cant-read" }] : []; this.blind = 0; this.fresh++; const kin = v; if (kin !== this.seen) { this.seen = kin; this.seenTimes = 1; } else this.seenTimes++; if (this.state == "watch") return this.watch(v); if (["done", "halt"].includes(this.state) || this.seenTimes < 2) return [];
    if (this.asleep && this.state == "go") return this.woke(v); if (this.asleep) { this.asleep = false; this.saidKey = ""; this.touched = null; }
    if (kin !== this.last && clock(v) && clock(this.last) && this.maybe.length && this.maybe.every(m => m.display.includes("~")) && [1, 2, 3, -60].includes(secs(this.last) - secs(v))) { this.last = kin; return []; }   // a clock that ticked, not an answer
    if (this.state == "look") { this.maybe = this.could(v); if (!this.maybe.length) return this.seenTimes < 4 ? [] : this.halt("unknown"); this.state = "go"; this.last = kin; this.witness(); return this.tell(this.think(), [{ say: "seen", value: v }]); }
    const pressed = this.saidKey, moved = this.pressedAt; if (!this.saidKey && (kin === this.last || this.maybe.length && this.maybe.every(m => m.display.includes("~") && m.shows(v)))) { this.last = kin; return []; }   // a clock ticks by itself
    // A screen that showed the time of day a moment ago can't show just any digits now
    const real = m => !(m.display == "~" && clock(v) && this.clocks?.[m.s] && !this.running(m) && !ticks(this.clocks[m.s], v)); if (clock(this.last ?? "") && this.maybe.length && this.maybe.every(m => m.display == "~" && m.s == this.maybe[0].s && !this.running(m)) && ticks(this.clocks?.[this.maybe[0].s] ?? this.last, this.last)) (this.clocks ??= {})[this.maybe[0].s] = this.last;
    // nobody was asked to press, and the display changed: it went back by itself
    if (!pressed && !this.touched) { const l = this.maybe.map(m => m.idle()).filter(m => m.shows(v) && real(m)); if (l.length) { this.maybe = dedupe(l); this.after(kin); this.confirmed = false; return this.tell(this.think(), [{ say: "back", value: v }]); } }
    const exp = pressed ? (this.blurred ?? [pressed]).flatMap(k => this.maybe.map(m => Object.assign(m.copy().press(k), { by: k }))) : [], others = pressed && !this.certain && !this.blurred ? Object.keys(this.p.keys).filter(k => k != pressed && this.maybe.some(m => { const n = m.copy().press(k); return n.id != m.id && !n.display.includes("~") && n.shows(v); })) : [];
    let hit = exp.filter(m => m.shows(v) && real(m)); if (others.length && hit.every(m => m.display.includes("~")) && kin !== this.last) hit = [];   // "52:00" is digits somebody typed before it is a countdown
    // the machine answered a press, and yet the display is the same: it may have changed and gone back before anybody looked
    if (kin === this.last && this.felt && this.certain && !hit.length && this.seenTimes >= 3) { const l = this.maybe.map(m => m.copy().press(pressed).idle()).filter(m => m.shows(v)); if (l.length) { this.maybe = dedupe([...this.maybe, ...l]); this.after(kin); this.confirmed = false; return this.tell(this.think(), [{ say: "ok" }]); } }
    if (kin === this.last && !(hit.length && this.felt)) return [];
    if (kin !== this.last && hit.some(m => !m.display.includes("~"))) hit = hit.filter(m => !m.display.includes("~"));   // exactly what was expected: no clock does that by chance
    // it had gone back just before the finger landed
    if (pressed && !hit.length && !others.length && kin !== this.last && this.seenTimes >= 3) { const l = this.maybe.flatMap(m => (this.blurred ?? [pressed]).flatMap(k => late(m, k).map((x, i) => Object.assign(x, { by: i == 1 ? "" : k })))).filter(m => m.shows(v) && real(m)); if (l.length) hit = l; }
    // its first screen can look just like this one: then it may be there already
    if (hit.length && !clock(v) && pressed && !this.begins.has(pressed)) { const had = new Set(hit.map(key)), more = this.maybe.flatMap(m => (this.blurred ?? [pressed]).flatMap(k => [m.idle().press(k), m.copy().press(k).idle()].map(x => Object.assign(x, { by: k })))).filter(m => m.display == v && !had.has(key(m))); hit = [...hit, ...more]; }
    if (hit.length && (kin !== this.last || this.felt)) { const before = this.maybe; this.maybe = dedupe(hit); this.odd = 0; if (!this.certain && this.sure && !begunBy(this, pressed) && (this.doubts = this.doubts || 0) < 2) { const alt = before.flatMap(b => Object.keys(this.p.keys).filter(k => k != pressed && !this.begins.has(k) && this.far(pressed, k) < .8).map(k => b.copy().press(k))).filter(n => n.shows(v) && !n.display.includes("~") && !this.ok(n)); if (alt.length) { this.doubts++; this.maybe = dedupe([...hit, ...alt]); } }   // the key beside it would look the same: make sure before saying it is set
      this.after(kin); const begun = hit.every(m => this.begins.has(m.by)); if (!begun) this.confirmed = false; if (begun && !this.confirmed) return this.stop([{ say: "soon" }]);   // it began without a yes: a finger landed there
      if (begun) { const m = this.maybe[0], like = before.flatMap(b => this.certain ? [] : Object.keys(this.p.keys).filter(k => k != pressed).map(k => b.copy().press(k))).filter(n => key(n) != key(m) && n.shows(v)); if (like.length && clock(v)) { this.state = "watch"; this.like = dedupe(like); this.low = secs(v); this.count = 0; return []; } this.state = "done"; return [{ say: "running" }]; } return this.tell(this.think(), [{ say: "ok" }]); }
    if (this.certain) return this.seenTimes < 3 ? [] : this.puzzled(v);
    // Not what the right key would do. Which other key would? That is the one that was hit.
    if (this.seenTimes < 3) return []; const slip = Object.keys(this.p.keys).filter(k => k != pressed).map(k => [k, this.maybe.map(m => m.copy().press(k)).filter(m => m.shows(v) && !(clock(v) && m.display.includes("~") && this.maybe.some(b => this.typing(b))))]).filter(([, l]) => l.length), near = slip.length > 1 && pressed ? slip.sort((a, b) => this.far(pressed, a[0]) - this.far(pressed, b[0])) : slip;
    this.odd = (this.odd || 0) + 1; const exact = this.odd > 2 && near.length && near.every(x => x[1].every(m => m.display.includes("~"))) ? this.could(v).filter(m => !m.display.includes("~")) : []; if (exact.length) { this.odd = 0; this.maybe = exact; this.after(kin); this.confirmed = false; return this.tell(this.think(), [{ say: "slip", key: null, value: v }]); }
    if (near.length) { const [k] = near[0]; this.maybe = dedupe(near.flatMap(x => x[1])); this.after(kin); this.confirmed = false; if (this.begins.has(k) && near.length == 1) return this.stop([{ say: "soon" }]); return this.tell(this.think(), [{ say: "slip", key: near.length == 1 ? k : null, value: v }]); }
    // Two presses at once, or somebody else touched it: start again from the display alone
    const all = this.could(v); if (all.length && (this.surprises = (this.surprises || 0) + 1) < 4) { this.maybe = all; this.after(kin); this.confirmed = false; return this.tell(this.think(), [{ say: "slip", key: null, value: v }]); } return this.halt();
  }
  // The time of day and a countdown look the same for a moment. Only a countdown goes down, so nothing is claimed until it does.
  watch(v) { if (!clock(v)) return []; const s = secs(v), d = this.low - s; this.count++; if (d > 0 && d < 30 && (this.downs = (this.downs || 0) + 1) >= 2) { this.state = "done"; return [{ say: "running" }]; } if (d > 0 && d < 30) this.low = s; if (this.count < 40) return []; const plain = this.like.filter(m => !m.display.includes("~")); this.maybe = plain.length ? plain : this.like; this.last = v; this.confirmed = false; this.state = "go"; this.downs = 0; return this.tell(this.think(), [{ say: "not-started" }]); }
  stop(out) { const s = this.maybe[0]; const k = Object.keys(this.t.screens[s.s].keys).find(k => /stop|cancel|clear|pause|back|off/i.test(k) && this.may(s, k)); if (k) { this.next = k; return out; } return [...out, ...this.halt("stopit")]; }
  after(kin) { this.last = kin; this.saidKey = ""; this.tries = 0; this.felt = false; }
  far(a, b) { const [x, y] = this.p.keys[a], [u, v] = this.p.keys[b]; return Math.hypot(x - u, (y - v) * this.p.ratio); }
  // the machine beeped or the finger was seen to press: useful when the right key doesn't change the display
  beep() { if (this.saidKey) { this.felt = true; this.seenTimes = Math.min(this.seenTimes, 1); } }
  again(k) { if (this.saidKey != k) return; if (++this.tries == 3 && !this.unsettled) { const o = this.nothing(k); if (o) return o; } if (this.tries >= 6) return this.halt(); }
  // Pressed, and nothing happens: so it must be somewhere where that key does nothing
  nothing(k) { const calm = m => this.quiet(m, m.copy().press(k)), now = this.maybe.filter(calm); let l = now; if (!l.length) { if (this.certain) return this.puzzled(this.last); l = this.could(this.last).filter(calm); } if (!l.length) return null; this.maybe = l; this.saidKey = ""; this.tries = 0; if (!now.length && (this.surprises = (this.surprises || 0) + 1) > 4) return this.halt(); this.fruitless = now.length ? (this.fruitless || 0) + 1 : 0; if (this.fruitless > 6) return this.halt(); return this.tell(this.think(), [{ say: "relook" }]); }
  yes() { if (this.state == "go" && this.sure && !this.unsettled) { this.confirmed = true; this.next = this.go(); } }
  what(key) { return this.maybe.length ? explain(this.t, this.maybe[0], key, this.ideas.get(this.t).may) : `I don't know where the machine is yet.`; }
  running(m) { return Object.values(m.t.screens).some(s => m.t.commit.some(k => s.keys[k]?.some(q => q[0] == "go" && q[1] == m.s))); }
  witness() {}
  puzzled() { return this.halt(); }
  aim(want) { this.ideas.get(this.t).want = want; this.confirmed = false; if (this.state != "look") { this.state = "go"; return this.tell(this.think()); } return []; }
}
const begunBy = (g, k) => g.begins.has(k), secs = v => { const [a, b] = v.split(":"); return a * 60 + +b; };
const names = new WeakMap(); let last = 0; function key(m) { if (!names.has(m.t)) names.set(m.t, ++last); return names.get(m.t) + "#" + m.id; }
function dedupe(l) { return [...new Map(l.map(m => [key(m), m])).values()]; }
