// Scores Nemotron on the drawn exam, next to two simple readers. npm run bench [-- --only 10] [-- --baselines]
import { readFileSync, writeFileSync } from "node:fs"; import { save } from "./save.js"; import { execFileSync } from "node:child_process";
import { readDisplay, readPanel, ready, spent } from "../server/nemotron.js";
const T = JSON.parse(readFileSync("bench/truth.json")), arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1] ?? true; }, only = +(arg("--only") || 0), url = f => "data:image/jpeg;base64," + readFileSync("bench/img/" + f).toString("base64");
const time = s => { const m = /^\D*(\d{1,2}):([0-5]\d)\D*$/.exec(s.trim()); return m ? `${+m[1]}:${m[2]}` : null; };
const readers = { tesseract: f => { try { return { text: time(execFileSync("tesseract", ["bench/img/" + f, "-", "--psm", "7"], { stdio: ["ignore", "pipe", "ignore"] }).toString()) }; } catch (e) { if (e.code == "ENOENT") throw new Error("tesseract is not installed"); return { text: null }; } } };
if (ready() && !process.argv.includes("--baselines")) readers.nemotron = async f => { const r = await readDisplay(url(f)); return { text: r.sure ? r.text : null, ms: r.ms }; };
else console.log("No key, or --baselines: only the simple reader runs.");
const mid = a => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : null, out = { at: new Date().toISOString(), pictures: "drawn by bench/make.py, not real kitchens", displays: {}, rows: [] };
const pick = only ? T.displays.filter((_, i) => i % Math.ceil(T.displays.length / only) == 0) : T.displays;
for (const [name, read] of Object.entries(readers)) {
  const by = {}, ms = []; let stop;
  for (const d of pick) {
    const c = by[d.how] ??= { right: 0, wrong: 0, unsure: 0, failed: 0 }; let r; try { r = await read(d.file); } catch (e) { if (e.code == 429 || /installed|key/.test(e.message)) { stop = e.message; break; } c.failed++; out.rows.push({ reader: name, file: d.file, error: e.message.slice(0, 160) }); continue; }
    if (r.ms) ms.push(r.ms); const s = r.text == null ? "unsure" : r.text === d.text ? "right" : "wrong"; c[s]++; out.rows.push({ reader: name, file: d.file, truth: d.text, said: r.text, s });
  }
  out.displays[name] = { ...by, ms: mid(ms), ...(stop ? { stopped: stop } : {}) }; console.log("\n" + name + (stop ? "  stopped: " + stop : "")); console.table(by);
}
console.log('"wrong" is the dangerous one. On "hidden" a digit is covered, so "unsure" is the right answer.');
if (readers.nemotron) { out.panels = []; for (const p of T.panels) { try {
  const r = await readPanel(url(p.file), p.w, p.h), k = r.ok ? Object.entries(p.keys).filter(([n, [x, y, w, h]]) => { const b = r.panel.keys[n]; return b && Math.abs(b[0] - x) < w / 2 && Math.abs(b[1] - y) < h / 2; }).length : 0;
  out.panels.push({ file: p.file, accepted: r.ok, why: r.why?.join("; ").slice(0, 200), keys: `${k}/${Object.keys(p.keys).length}`, roles: r.ok && ["cook", "clear", "start"].every(q => r.panel[q] === p[q]), ms: r.ms }); } catch (e) { out.panels.push({ file: p.file, error: e.message.slice(0, 160) }); if (e.code == 429) break; } } console.table(out.panels); }
out.usd = spent.usd; const file = readers.nemotron ? save("bench", out) : "docs/bench-baseline.json"; if (!readers.nemotron) writeFileSync(file, JSON.stringify(out, null, 1)); console.log(`Spent about $${spent.usd.toFixed(4)}. Saved ${file}`);
