// A pretend person who does what they hear, with a reader as slow as a real one. Used by the tests.
import { PANELS, Microwave } from "../src/microwave.js"; import { Guide } from "../src/guide.js";
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const swapped = (a, b, n = "classic") => { const p = structuredClone(PANELS[n]); [p.keys[a], p.keys[b]] = [p.keys[b], p.keys[a]]; return p; };
export function run({ lat = 0, gap = lat ? .6 : .2, name = "classic", believed = null, slip = 0, misread = 0, seed = 1, limit = 300, panel = null, goal = "230", flow = 1, delay = [.7, .7] } = {}) {
  const r = rng(seed), real = panel || PANELS[name], mw = new Microwave(real), g = new Guide(believed || real, goal), h = { x: .2 + .6 * r(), y: .3 + .6 * r() };
  let t = 0, move = null, pressAt = 0, ask = 0, pend = [], prev = "", door = 0, badAt = 0, worst = 0; const o = { ok: false, halted: false, repeats: 0, bad: 0, lied: false };
  const hear = l => { for (const s of l) { move = null; if (s.say == "move") move = { d: { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[s.dir], v: s.little ? .11 : .3, t: t + .28 }; if (s.say == "press") pressAt = t + delay[0] + r() * (delay[1] - delay[0]); if (s.say == "confirm") g.yes(); if (s.say == "door" || s.say == "remap") { door = t + 1.5; pressAt = 0; } if (/^running/.test(s.say) && !o.good) o.lied = true; } };
  while (t < limit && g.state != "done" && g.state != "halt") {
    t += .05; if (!(door && t > door)) mw.tick(.05); else if (badAt) { worst = Math.max(worst, t - badAt); badAt = 0; }
    if (pend.length < flow && t > ask) { ask = t + gap; pend.push({ from: t, at: t + lat, text: r() < misread ? mw.display.replace(/\d$/, d => (+d + 1 + Math.floor(r() * 9)) % 10) : mw.display }); }
    if (pend.length && t >= pend[0].at) { const p = pend.shift(); hear(g.display(p.text, true, p.from)); if (flow == 1) ask = t + gap; }
    if (!pressAt) hear(g.finger(h, t));
    if (move && t > move.t) { h.x = Math.min(.98, Math.max(.02, h.x + move.d[0] * move.v * .05)); h.y = Math.min(.98, Math.max(.02, h.y + move.d[1] * move.v * .05 / real.ratio)); }
    if (pressAt && t > pressAt) { pressAt = 0; const k = mw.at(h.x, h.y); for (let i = 0; i < (slip && r() < slip ? 2 : 1); i++) { const was = mw.mode, d = mw.digits; mw.press(k); if (was == "run" && mw.mode != "run") { if (badAt) worst = Math.max(worst, t - badAt); badAt = door = 0; } if (was != "run" && mw.mode == "run") { door = 0; if (d == goal) o.good = true; else { o.bad++; badAt = t; } } } if (k && k == prev && /[1-9]/.test(k) && !slip) o.repeats++; prev = k; }
  }
  if (badAt) worst = Math.max(worst, g.state == "halt" ? 1.5 : t - badAt);
  return { ...o, ok: g.state == "done" && !!o.good, halted: g.state == "halt", t, worst };
}
export const many = (n, o) => Array.from({ length: n }, (_, i) => run({ ...o, seed: i + 1 }));
