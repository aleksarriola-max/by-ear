// The same pretend person, using a thermostat, a washing machine or a dishwasher.
import { MACHINES, Machine } from "../src/machines.js"; import { Steps, plain } from "../src/steps.js";
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function use({ id, lat = 0, gap = .2, flow = 1, misread = 0, slip = 0, believed = null, goal = null, seed = 1, limit = 400 }) {
  const r = rng(seed), p = MACHINES[id]; goal ??= p.goals[seed % p.goals.length]; const m = new Machine(p, p.from ?? (p.kind == "step" ? 58 + Math.floor(r() * 25) : p.options[Math.floor(r() * p.options.length)])), g = new Steps(believed || p, goal), f = { x: .1 + .8 * r(), y: .4 + .5 * r() }, said = [];
  let t = 0, ask = 0, move = null, press = [], pend = [], lied = false; const right = () => (plain(m.v) == plain(goal) || p.means?.[m.v] == goal) && (!p.start || m.mode == "run");
  const bend = d => /^\d+$/.test(d) ? String(+d + 1 + Math.floor(r() * 8)) : /:|RUNNING|PRINTING|BREWING/.test(d) ? d : p.options[Math.floor(r() * p.options.length)].toUpperCase();
  const hear = l => { for (const s of l) { said.push(s.say); move = null; if (s.say == "move") move = { d: { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[s.dir], v: s.little ? .11 : .3, t: t + .28 }; if (s.say == "press") { let at = t + .4 + r() * 1.6 * (s.times > 1 ? .5 : 1); press = Array.from({ length: s.times || 1 }, () => at += .3 + r() * .2); } if (s.say == "confirm") g.yes(); if ((s.say == "set" || s.say == "running") && !right()) lied = true; } };
  while (t < limit && !["done", "halt"].includes(g.state)) { t += .05; m.tick(.05);
    if (pend.length < flow && t > ask) { ask = t + gap; pend.push({ from: t, at: t + lat, text: r() < misread ? bend(m.display) : m.display }); }
    if (pend.length && t >= pend[0].at) { const q = pend.shift(); hear(g.display(q.text, true, q.from)); if (flow == 1) ask = t + gap; }
    if (!press.length) hear(g.finger(f, t));
    if (move && t > move.t) { f.x = Math.min(.98, Math.max(.02, f.x + move.d[0] * move.v * .05)); f.y = Math.min(.98, Math.max(.02, f.y + move.d[1] * move.v * .05 / p.ratio)); }
    if (press.length && t > press[0]) { press.shift(); for (let i = 0; i < (r() < slip ? 2 : 1); i++) m.press(m.at(f.x, f.y)); } }
  return { ok: g.state == "done" && right(), halted: g.state == "halt", lied, t, said };
}
export const crowd = (n, o) => Array.from({ length: n }, (_, i) => use({ ...o, seed: i + 1 }));
