export const SEG = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"];
const LINE = { a: "M2 0H10", b: "M12 2V10", c: "M12 14V22", d: "M2 24H10", e: "M0 14V22", f: "M0 2V10", g: "M2 12H10" };
export const seven = t => { let x = 0, o = ""; for (const c of t) { if (c == ":") { o += `<circle stroke="none" cx="${x + 1}" cy="7" r="1.6"/><circle stroke="none" cx="${x + 1}" cy="17" r="1.6"/>`; x += 7; continue; } o += [...SEG[c]].map(s => `<path transform="translate(${x})" d="${LINE[s]}"/>`).join(""); x += 19; } return `<svg viewBox="-3 -3 ${x} 30" fill="#8cffb8" stroke="#8cffb8" stroke-width="2.9" stroke-linecap="round" role="img" aria-label="${t}">${o}</svg>`; };
// Reads our own seven-segment display from an upright crop (RGBA). Only for rehearsing without the model, and as the simple thing to beat.
export function readSeven(d, w, h, like = /^\d{1,2}:\d\d$/) {
  let lean = 0; const on = (x, y) => { y = Math.round(y + lean * (x - w / 2)); if (y < 0 || y >= h) return false; const i = (y * w + Math.round(x)) * 4; return d[i + 1] > 110 && d[i + 1] > d[i] * 1.12; };
  const cols = Array.from({ length: w }, (_, x) => { for (let y = 0; y < h; y++) if (on(x, y)) return true; return false; }), runs = [];
  for (let x = 0, s = -1; x <= w; x++) { if (x < w && cols[x]) { if (s < 0) s = x; } else if (s >= 0) { if (x - s > 1) runs.push([s, x - 1]); s = -1; } }
  if (!runs.length) return null;
  // Digits are all as tall as each other. If their middles climb, the photo leans, and it is straightened before reading.
  const mid = runs.map(([a, b]) => { let t = h, u = 0; for (let x = a; x <= b; x++) for (let y = 0; y < h; y++) if (on(x, y)) { t = Math.min(t, y); u = Math.max(u, y); } return [(a + b) / 2, (t + u) / 2, u - t]; }), big = Math.max(...mid.map(m => m[2])), M = mid.filter(m => m[2] > big * .75);
  if (M.length > 1) { const mx = M.reduce((a, m) => a + m[0], 0) / M.length, my = M.reduce((a, m) => a + m[1], 0) / M.length, k = M.reduce((a, m) => a + (m[0] - mx) * (m[1] - my), 0) / M.reduce((a, m) => a + (m[0] - mx) ** 2, 0); if (Math.abs(k) < .25) lean = k; }
  let top = h, bot = 0; for (const [a, b] of runs) for (let x = a; x <= b; x++) for (let y = 0; y < h; y++) if (on(x, y)) { top = Math.min(top, y); bot = Math.max(bot, y); }
  const H = bot - top, W = H * .56; if (H < 8) return null;
  let out = "";
  for (const [a, b] of runs) {
    const fill = (x0, y0, x1, y1) => { let n = 0, c = 0; for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) { c++; n += on(x, y); } return n / c; };
    if (b - a < H * .3) { const m = top + H / 2; out += fill(a, top, b, top + H * .12) > .2 || fill(a, m - H * .3, b, m - H * .22) > .6 && fill(a, top + H * .1, b, top + H * .16) > .4 ? "1" : ":"; continue; }
    if (b - a > W * 1.5) return null;
    const x = q => a + (b - a) * q, y = q => top + H * q, hit = (u, v, du, dv) => fill(Math.round(x(u - du)), Math.round(y(v - dv)), Math.round(x(u + du)), Math.round(y(v + dv))) > .45;
    const s = [["a", .5, .06, .15, .03], ["b", .91, .27, .05, .08], ["c", .91, .73, .05, .08], ["d", .5, .94, .15, .03], ["e", .09, .73, .05, .08], ["f", .09, .27, .05, .08], ["g", .5, .5, .15, .03]].filter(q => hit(...q.slice(1))).map(q => q[0]).join("");
    const n = SEG.findIndex(z => z.length == s.length && [...z].every(c => s.includes(c))); if (n < 0) return null; out += n;
  }
  return like.test(out) ? out : null;
}
