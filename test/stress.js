// node test/stress.js   How often does the microwave start with the wrong time when the camera misreads and the finger slips?
import { PANELS } from "../src/microwave.js"; import { show } from "../src/microwave.js"; import { play, rng } from "./play.js";
import { writeFileSync } from "node:fs";
const N = 1000, rows = [];
for (const misread of [0, .02, .05, .1, .2]) {
  let good = 0, never = 0, lied = 0, bad = 0, noticed = 0; const waits = [];
  for (let i = 0; i < N; i++) {
    const rand = rng(i * 7919 + 13), p = Object.values(PANELS)[i % 3], goal = ["230", "45", "1000", "130", "315"][i % 5];
    const r = play(p, goal, { rand, slip: .08, misread, unread: .05 });
    if (r.ok && r.started == show(goal)) good++; else if (r.ok) lied++; else never++;
    for (const w of r.wrongs) { bad++; if (w.noticed) { noticed++; waits.push(w.noticed); } }
  }
  waits.sort((a, b) => a - b);
  rows.push({ misread, "ended right": good, "gave up": never, "said running, wrong time": lied, "finger slipped onto Start": bad, "noticed": noticed, "seconds to notice, worst": +(waits.at(-1) ?? 0).toFixed(1) });
}
console.table(rows); if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ runs: N, slip: .08, unread: .05, rows }, null, 1));
