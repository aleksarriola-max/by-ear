// A pretend person who follows the guide, with slips and a camera that misreads. Shared by the tests and the stress run.
import { Microwave, show } from "../src/microwave.js";
import { Guide } from "../src/guide.js";
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function play(panel, goal, { rand = () => .5, slip = 0, misread = 0, unread = 0, seconds = 180, once = false } = {}) {
  const m = new Microwave(panel), g = new Guide(panel, goal), log = [], f = { x: .5, y: .95 };
  let go = null, heard = [], press = -1, yesAt = -1, started = null, startedAt = 0, door = 0; const wrongs = [];
  for (let t = 0; t < seconds; t += .1) {
    const said = [];
    if (Math.round(t * 10) % 3 == 0) {                          // the display is read about three times a second
      let d = m.display, sure = true;
      if (rand() < unread) sure = false;
      else if (rand() < misread) { const i = [0, d.length - 1, d.length - 2][Math.floor(rand() * 3) % 3]; d = d.slice(0, i) + Math.floor(rand() * 10) % 10 + d.slice(i + 1); }
      said.push(...g.display(d, sure));
    }
    said.push(...g.finger(f, t));
    for (const s of said) {
      log.push(s);
      if (s.say == "move") heard.push([t + .25, s]);         // a quarter of a second to react
      if (s.say == "press") { heard = [[t + .15, null]]; press = t + .6; }
      if (s.say == "door") { door = t + 1; press = -1; }
      if (s.say == "remap") { for (const w of wrongs) w.noticed ||= t - w.t; return { ok: false, halted: true, wrongs, started, log, t, m, g }; }
      if ((s.say == "wrong" || s.say == "door") && wrongs.length) wrongs.at(-1).noticed ||= t - wrongs.at(-1).t;
      if (s.say == "confirm") yesAt = t + .8;
    }
    if (yesAt > 0 && t > yesAt) { g.yes(); yesAt = -1; }
    while (heard.length && heard[0][0] <= t) go = heard.shift()[1];
    if (go) { const v = go.little ? .012 : .03, d = go.dir; f.x += d == "right" ? v : d == "left" ? -v : 0; f.y += (d == "down" ? v : d == "up" ? -v : 0) / panel.ratio; }
    if (press > 0 && t > press) {
      press = -1; let x = f.x, y = f.y;
      if (rand() < slip) { y += .11; x += rand() * .1 - .05; }
      const was = m.mode; m.press(m.at(x, y));
      if (was != "run" && m.mode == "run") { started = m.display; startedAt = t; if (started != show(goal)) wrongs.push({ t, noticed: false }); }
    }
    if (door && t > door && m.mode != "run") door = 0;
    if (!(door && t > door)) m.tick(.1);       // an open door stops it
    if (g.state == "done") return { ok: true, wrongs, started, log, t, m, g };
  }
  return { ok: false, wrongs, started, log, m, g };
}
