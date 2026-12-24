import test from "node:test"; import assert from "node:assert/strict";
import { PANELS, Microwave, show } from "../src/microwave.js"; import { Guide } from "../src/guide.js"; import { play, rng } from "./play.js";
const said = r => r.log.map(s => s.say);
for (const [id, p] of Object.entries(PANELS)) for (const goal of ["230", "45", "1000", "111", "5"])
  test(`${id}: sets ${show(goal)} and starts it`, () => { const r = play(p, goal); assert.ok(r.ok, said(r).join()); assert.equal(r.started, show(goal)); assert.ok(!said(r).includes("wrong")); });
test("a slip is named and cleared, then it still gets there", () => {
  let n = 0; const r = play(PANELS.classic, "230", { rand: () => ++n, slip: 0 }); assert.ok(r.ok);
  const g = new Guide(PANELS.classic, "230"), d = t => [...g.display(t), ...g.display(t), ...g.display(t)];
  d("6:42"); d("0:00"); d("0:02"); assert.deepEqual(d("0:26"), [{ say: "wrong", text: "0:26" }]); assert.equal(g.want, "Stop"); assert.equal(d("6:42")[0].say, "cleared"); assert.equal(g.want, "Time Cook");
});
test("one stray reading changes nothing", () => { const g = new Guide(PANELS.classic, "230"); g.display("6:42"); g.display("6:42"); assert.deepEqual(g.display("0:00"), []); g.display("6:42"); g.display("6:42"); assert.equal(g.want, "Time Cook"); });
test("it never points at Start before the person says yes", () => { const g = new Guide(PANELS.classic, "5"), d = t => [...g.display(t), ...g.display(t)]; d("6:42"); d("0:00"); assert.equal(d("0:05")[0].say, "confirm"); assert.equal(g.want, null); g.yes(); assert.equal(g.want, "Start"); });
test("yes said early is ignored", () => { const g = new Guide(PANELS.classic, "5"); g.yes(); assert.equal(g.confirmed, false); });
test("when it cannot read, it says so and does not move on", () => { const g = new Guide(PANELS.classic, "5"); let out = []; for (let i = 0; i < 8; i++) out.push(...g.display("", false)); assert.deepEqual(out, [{ say: "cant-read" }]); assert.equal(g.state, "look"); });
test("the clock ticking is not a mistake", () => { const g = new Guide(PANELS.classic, "5"); for (const t of ["6:42", "6:42", "6:43", "6:43"]) assert.ok(!g.display(t).some(s => s.say == "wrong")); assert.equal(g.want, "Time Cook"); });
test("bad goals and panels are refused", () => { for (const x of ["0", "", "2:30", "275", "12345"]) assert.throws(() => new Guide(PANELS.classic, x)); assert.throws(() => new Guide({ ...PANELS.classic, keys: {} }, "5")); });
test("keys do not overlap", () => { for (const p of Object.values(PANELS)) { const m = new Microwave(p); for (const k in p.keys) assert.equal(m.at(p.keys[k][0], p.keys[k][1]), k); } });
