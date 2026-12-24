// Looks after the glasses themselves: a smudge, something in front, or pictures that stopped. It runs on the phone, many times a second, with no internet: a warning that arrives late is no warning.
// A plain table looks as smooth as a smudge. The difference: when the head turns, the world moves across the lens and the smudge stays. So the same thing is looked at through two places of the lens, and a place that keeps losing detail is dirty.
const B = 10, D = 4;                                                                        // detail is measured in squares of 10 pixels; movement in steps of 4
export class Lens {
  constructor() { this.told = {}; this.reset(); }
  reset() { this.past = []; this.at = this.at ?? null; this.X = this.Y = 0; this.small = null; this.bad = this.good = null; this.dark = this.spot = this.long = 0; }
  wiped() { this.told = {}; this.reset(); }
  // g: grey picture, w x h, now in seconds. Returns "smudge", "covered", "back" or null
  see(g, w, h, now) {
    this.at = now; if (this.gone) { this.gone = false; this.reset(); return "back"; } const nx = Math.floor(w / B), ny = Math.floor(h / B), rich = new Float32Array(nx * ny); let sum = 0, top = 0;
    for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) { let e = 0; for (let y = Math.max(1, r * B); y < Math.min(h - 1, (r + 1) * B); y += 2) for (let x = Math.max(1, c * B); x < Math.min(w - 1, (c + 1) * B); x += 2) { const k = y * w + x; e += Math.abs(4 * g[k] - g[k - 1] - g[k + 1] - g[k - w] - g[k + w]); sum += g[k]; } rich[r * nx + c] = e /= B * B / 4; if (e > top) top = e; }
    if (sum / (nx * ny * B * B / 4) < 9 || top < 3) { if (++this.dark == 8) return this.once("covered", now); return null; } this.dark = 0;
    const sw = Math.floor(w / D), sh = Math.floor(h / D), s = new Uint8Array(sw * sh); for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { const k = y * D * w + x * D; s[y * sw + x] = (g[k] + g[k + 2] + g[k + 2 * w] + g[k + 2 * w + 2]) >> 2; }
    if (this.small) { let best = 1e9, bx = 0, by = 0; const M = 9, cost = (dx, dy) => { let c = 0; for (let y = M; y < sh - M; y += 4) for (let x = M; x < sw - M; x += 4) c += Math.abs(s[y * sw + x] - this.small[(y - dy) * sw + x - dx]); return c; }; for (let dy = -M; dy <= M; dy++) for (let dx = -M; dx <= M; dx++) { const c = cost(dx, dy) + .001 * (Math.abs(dx) + Math.abs(dy)); if (c < best) { best = c; bx = dx; by = dy; } } this.X += bx * D; this.Y += by * D; } this.small = s;
    this.bad ??= new Float32Array(nx * ny); this.good ??= new Float32Array(nx * ny); const P = this.past.find(p => { const d = Math.hypot(this.X - p.X, this.Y - p.Y); return d > 3 * B && d < 14 * B; });
    if (P) { const dx = Math.round((this.X - P.X) / B), dy = Math.round((this.Y - P.Y) / B), soft = (e, c, r) => { let m = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) m = Math.max(m, e[(r + j) * nx + c + i] ?? 0); return m; };
      const bad = [], good = []; for (let r = 1; r < ny - 1; r++) for (let c = 1; c < nx - 1; c++) { const r0 = r - dy, c0 = c - dx; if (r0 < 1 || c0 < 1 || r0 >= ny - 1 || c0 >= nx - 1) continue; const was = soft(P.rich, c0, r0), is = soft(rich, c, r), i = r * nx + c, j = r0 * nx + c0; if (Math.max(was, is) < 7) continue; if (is < was * .35) bad.push(i); else if (was < is * .35) bad.push(j); else if (is > was * .6 && was > is * .6) good.push(i, j); }
      // if much of the picture disagrees, the movement was guessed wrong, and that says nothing about the lens
      if (good.length > bad.length * 4) { for (const i of bad) this.bad[i]++; for (const i of good) this.good[i]++; } }
    this.past.push({ rich, X: this.X, Y: this.Y }); if (this.past.length > 24) this.past.shift();
    const spot = []; for (let i = 0; i < this.bad.length; i++) if (this.bad[i] >= 8 && this.bad[i] > this.good[i] * 3) spot.push(i); const near = spot.filter(i => spot.filter(j => Math.max(Math.abs(i % nx - j % nx), Math.abs((i / nx | 0) - (j / nx | 0))) == 1).length >= 3); this.spot = near.length >= 8 ? near.map(i => [i % nx * B, (i / nx | 0) * B]) : null; this.long = this.spot ? this.long + 1 : 0;
    if (this.long < 6) return null; const x = near.reduce((a, i) => a + i % nx, 0) / near.length / (nx - 1), y = near.reduce((a, i) => a + (i / nx | 0), 0) / near.length / (ny - 1), v = y < .36 ? "top" : y > .64 ? "bottom" : "", u = x < .38 ? "left" : x > .62 ? "right" : v ? "" : "middle"; this.where = `${v} ${u}`.trim(); return this.once("smudge", now);
  }
  once(what, now) { if (now - (this.told[what] ?? -99) < 45) return null; this.told[what] = now; return what; }
  // call it often: nothing arriving is news too
  tick(now) { if (this.at != null && !this.gone && now - this.at > 2.5) { this.gone = true; return "gone"; } return null; }
}
export const WARN = { smudge: l => `There's a smudge on the ${l.where} of your lens. Wipe it, please.`, covered: () => "Something is covering your camera.", gone: () => "I lost your glasses. Don't press anything until I'm back.", back: () => "Your glasses are back." };
