// The pretend person orders at the kiosk.
import { Kiosk, ORDERS, EXTRAS } from "../src/kiosk.js"; import { Order, wish } from "../src/order.js"; import { plain } from "../src/steps.js";
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function buy({ seed = 1, lat = 2, gap = .6, flow = 5, misread = 0, slip = 0, miss = 0, text = null, say = "yes", limit = 500, idle = 45 } = {}) {
  const r = rng(seed), k = new Kiosk(seed, { idle }), w = wish(text ?? ORDERS[seed % ORDERS.length]), g = new Order(k.p, structuredClone(w)), f = { x: .2 + .6 * r(), y: .3 + .6 * r() }, said = []; let t = 0, ask = 0, move = null, press = 0, pend = [], early = false, wrongPay = false;
  const right = () => { const o = k.order.map(plain), a = [w.item, w.size, ...w.yes].filter(Boolean).map(plain); return a.every(x => o.includes(x)) && !w.no.some(n => o.includes(plain(n))) && !k.cookie && k.order.every(x => a.includes(plain(x)) || plain(x) == "sugar"); };
  const read = () => { const d = structuredClone(k.display); d.toward = k.toward(w.item); if (r() < misread) { const z = r(); if (z < .35) d.buttons.splice(Math.floor(r() * d.buttons.length), 1); else if (z < .7) { const b = d.buttons.find(b => b.on !== undefined); if (b) b.on = !b.on; else d.title = "Choose"; } else if (d.order.length) d.order[Math.floor(r() * d.order.length)] = "Tea"; } return d; };
  const hear = l => { for (const s of l) { said.push(s.say + (s.key ? ":" + s.key : "")); move = null; if (s.say == "move") move = { d: { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[s.dir], v: s.little ? .11 : .3, t: t + .28 }; if (s.say == "press") press = t + .4 + r() * 1.6; if (s.say == "order" && say == "yes") { const x = s.added.find(o => plain(o) != "sugar"); x ? hear(g.drop(x)) : g.yes(); } if (s.say == "whatsize") w.size = "large", hear(g.size("large")); } };
  while (t < limit && !["done", "halt"].includes(g.state)) { t += .05; k.tick(.05);
    if (pend.length < flow && t > ask) { ask = t + gap; pend.push({ from: t, at: t + lat, d: read() }); } if (pend.length && t >= pend[0].at) { const q = pend.shift(); hear(g.display(q.d, true, q.from)); }
    if (!press) hear(g.finger(f, t)); if (move && t > move.t) { f.x = Math.min(.98, Math.max(.02, f.x + move.d[0] * move.v * .05)); f.y = Math.min(.98, Math.max(.02, f.y + move.d[1] * move.v * .05 / 1.5)); }
    if (press && t > press) { press = 0; let { x, y } = f; if (r() < miss) y += r() < .5 ? .16 : -.16; for (let i = 0; i < (r() < slip ? 2 : 1); i++) { const n = k.at(x, y); if (n == "Pay" && !g.confirmed) early = true; k.press(n); } } }
  return { ok: g.state == "done" && k.at0 == "card" && right(), wrongPay: g.state == "done" && !right(), halted: g.state == "halt", early, t, said, order: k.order };
}
export const queue = (n, o) => Array.from({ length: n }, (_, i) => buy({ ...o, seed: i + 1 }));
