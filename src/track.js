// Keeps the panel in place while the camera moves. It remembers small patches of the panel from the photo the keys were
// found in, looks for each one in the new picture, and keeps the movement most of them agree on. Patches under the hand disagree and drop out.
export const WIDE = 320;
export function gray(rgba, w, h) { const g = new Uint8Array(w * h); for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8; return g; }
const inside = (q, x, y) => { let s = 0; for (let i = 0; i < q.length; i++) { const [a, b] = q[i], [c, d] = q[(i + 1) % q.length], z = (c - a) * (y - b) - (d - b) * (x - a); if (z) { if (s && Math.sign(z) != s) return false; s = Math.sign(z); } } return true; };
const R = 5, N = (2 * R + 1) ** 2;
function solve(p) { // least squares: ref (x,y) to now (u,v)
  let n = 0, x = 0, y = 0, xx = 0, xy = 0, yy = 0, u = 0, v = 0, xu = 0, yu = 0, xv = 0, yv = 0; for (const q of p) { n++; x += q.x; y += q.y; u += q.u; v += q.v; } x /= n; y /= n; u /= n; v /= n;
  for (const q of p) { const a = q.x - x, b = q.y - y, c = q.u - u, d = q.v - v; xx += a * a; xy += a * b; yy += b * b; xu += a * c; yu += b * c; xv += a * d; yv += b * d; }
  const D = xx * yy - xy * xy; if (Math.abs(D) < 1) return null; const a = (xu * yy - yu * xy) / D, b = (yu * xx - xu * xy) / D, d = (xv * yy - yv * xy) / D, e = (yv * xx - xv * xy) / D; return [a, b, u - a * x - b * y, d, e, v - d * x - e * y, 0, 0, 1];
}
export class Tracker {
  // g: grey picture w x h; quad: the panel's corners in it; skip: corners of the display, whose digits change
  constructor(g, w, h, quad, skip) {
    const skips = !skip ? [] : typeof skip[0][0] == "number" ? [skip] : skip;                                // one area to leave out, or several
    Object.assign(this, { w, h, T: [1, 0, 0, 0, 1, 0, 0, 0, 1], lost: 0, seed: 7, fresh: true }); const c = [];
    for (let y = R + 1; y < h - R - 1; y += 3) for (let x = R + 1; x < w - R - 1; x += 3) { if (!inside(quad, x, y) || skips.some(q => inside(q, x, y))) continue; let xx = 0, yy = 0, xy = 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const k = (y + j) * w + x + i, a = g[k + 1] - g[k - 1], b = g[k + w] - g[k - w]; xx += a * a; yy += b * b; xy += a * b; } const s = (xx + yy) / 2 - Math.sqrt(((xx - yy) / 2) ** 2 + xy * xy); if (s > 2500) c.push([s, x, y]); }
    this.p = []; for (const [, x, y] of c.sort((a, b) => b[0] - a[0])) { if (this.p.length > 63) break; if (this.p.some(q => Math.hypot(q.x - x, q.y - y) < 9)) continue; const t = new Float32Array(N); let m = 0, n = 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) m += t[n++] = g[(y + j) * w + x + i]; m /= N; let s = 0; for (n = 0; n < N; n++) { t[n] -= m; s += t[n] * t[n]; } this.p.push({ x, y, t, s: Math.sqrt(s) }); }
    this.ok = this.p.length >= 10;
  }
  score(g, p, u, v) { const { w, h } = this; if (u < R || v < R || u >= w - R || v >= h - R) return -1; let m = 0, mm = 0, d = 0, n = 0; for (let j = -R; j <= R; j++) { let k = (v + j) * w + u - R; for (let i = 0; i <= 2 * R; i++) { const a = g[k++]; m += a; mm += a * a; d += a * p.t[n++]; } } const s = Math.sqrt(Math.max(1, mm - m * m / N)); return d / (s * p.s); }
  update(g) {
    const T = this.T, far = this.lost || this.fresh, reach = far ? 42 : 12, hop = far ? 3 : 2, f = [];
    for (const p of this.p) { const X = Math.round(T[0] * p.x + T[1] * p.y + T[2]), Y = Math.round(T[3] * p.x + T[4] * p.y + T[5]); let b = -1, U = 0, V = 0; for (let v = Y - reach; v <= Y + reach; v += hop) for (let u = X - reach; u <= X + reach; u += hop) { const s = this.score(g, p, u, v); if (s > b) { b = s; U = u; V = v; } } const [cu, cv] = [U, V], e = hop - 1; for (let v = cv - e; v <= cv + e; v++) for (let u = cu - e; u <= cu + e; u++) { const s = this.score(g, p, u, v); if (s > b) { b = s; U = u; V = v; } } if (b > .66) f.push({ x: p.x, y: p.y, u: U, v: V }); }
    const rnd = () => (this.seed = this.seed * 48271 % 2147483647) / 2147483647, near = (M, q, e) => Math.hypot(M[0] * q.x + M[1] * q.y + M[2] - q.u, M[3] * q.x + M[4] * q.y + M[5] - q.v) < e; let best = [];
    if (f.length >= 8) for (let i = 0; i < 160; i++) { const s = [0, 0, 0].map(() => f[Math.floor(rnd() * f.length)]), M = solve(s); if (!M) continue; const z = M[0] * M[4] - M[1] * M[3]; if (z < .4 || z > 2.5) continue; const k = f.filter(q => near(M, q, 2)); if (k.length > best.length) best = k; }
    const M = best.length >= Math.max(8, this.p.length * .18) ? solve(best) : null; this.used = best.length;
    if (!M) { this.lost++; return false; } this.T = M; this.lost = 0; this.fresh = false; return true;
  }
  at(scale) { const t = this.T; return [t[0], t[1], t[2] * scale, t[3], t[4], t[5] * scale, 0, 0, 1]; }      // the same movement in full-size pixels
}
