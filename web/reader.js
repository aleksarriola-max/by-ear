// Reads the display as little as it has to. Digits are read here, for free. Anything else goes to Nemotron once per new look: a display that hasn't changed is never paid for twice.
const GW = 132, GH = 33, B = 11;
const NEAR = [0, 1, -1, 2, -2].flatMap(x => [0, 1, -1].map(y => [x, y]));
export class Reader {
  constructor(ask) { this.ask = ask; this.known = []; this.asked = 0; this.free = 0; this.busy = false; this.wait = 0; }
  look([d, w, h]) { const o = new Float32Array(GW * GH), n = new Float32Array(GW * GH); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * GH / h | 0) * GW + (i * GW / w | 0), q = (j * w + i) * 4; o[k] += d[q + 1]; n[k]++; } let a = 255, b = 0; for (let i = 0; i < o.length; i++) { o[i] /= n[i] || 1; a = Math.min(a, o[i]); b = Math.max(b, o[i]); } for (let i = 0; i < o.length; i++) o[i] = (o[i] - a) / Math.max(30, b - a); return o; }
  // Nothing lit at all is an answer too: the display is asleep. It is never sent anywhere.
  dark([d, w, h]) { let a = 255, b = 0; for (let j = 2; j < h - 2; j += 2) for (let i = 2; i < w - 2; i += 2) { const q = (j * w + i) * 4, x = Math.max(d[q], d[q + 1], d[q + 2]); a = Math.min(a, x); b = Math.max(b, x); } return b < 70 && b - a < 38; }
  // The worst corner decides: TEMP 70 and TEMP 72 differ in one letter only. A small shift is forgiven.
  far(p, q) { let best = 9; for (const [dx, dy] of NEAR) { let worst = 0; for (let y = 0; y < GH; y += B) for (let x = 0; x < GW; x += B) { let s = 0; for (let j = 1; j < B - 1; j++) for (let i = 1; i < B - 1; i++) s += Math.abs(p[(y + j) * GW + x + i] - (q[Math.min(GH - 1, Math.max(0, y + j + dy)) * GW + Math.min(GW - 1, Math.max(0, x + i + dx))])); worst = Math.max(worst, s / 81); } best = Math.min(best, worst); } return best; }
  // seven: what the free reader said, or null. Returns text, or null while it isn't known yet.
  read(crop, seven, now) {
    if (seven != null) { this.free++; return seven; } if (!crop) return null; if (this.dark(crop)) return ""; const p = this.look(crop); let hit = null, d = .09; for (const k of this.known) { const f = this.far(p, k.p); if (f < d) { d = f; hit = k; } } if (hit) return hit.text;
    if (this.last && this.far(p, this.last) < .16 && !this.busy && now > this.wait) { this.busy = true; this.asked++; const [q, w, h] = crop, c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(q), w, h), 0, 0); this.ask(c).then(o => { if (o.sure && o.text) { this.known.push({ p, text: String(o.text).toUpperCase().trim() }); if (this.known.length > 60) this.known.shift(); } else this.wait = now + .6; }).catch(() => { this.wait = now + 2; }).finally(() => { this.busy = false; }); }
    this.last = p; return null;
  }
}
