// Moves a finger to a key by voice. Every machine's guide builds on this.
export class Finger {
  constructor(panel) { Object.assign(this, { p: panel, state: "look", confirmed: false, seen: null, seenTimes: 0, last: null, lastSay: -9, lastDir: "", saidKey: "", blind: 0, fresh: 99, misses: {}, tries: 0 }); }
  miss(k) { this.misses[k] = (this.misses[k] || 0) + 1; return this.misses[k] >= 3; }
  again() { }                                     // a chance to say something else when the same key has to be asked for once more
  // The connection to the reader failed.
  lost() { const first = this.blind < 6; this.blind = Math.max(6, this.blind + 1); return first || this.blind % 5 == 0 ? [{ say: "lost" }] : []; }
  // Where the finger is, 0..1 across the panel, or null. now in seconds. Speaks a direction when it changes, or after a pause.
  finger(f, now) {
    const k = this.want;
    if (!k || this.blind >= 6) return [];
    if (!f) { if (now - this.lastSay > 5) { this.lastSay = now; this.lastDir = ""; return [{ say: "finger" }]; } return []; }
    // After "press", say nothing at all until the display has answered. A finger that trembles is not a new try.
    if (this.saidKey == k && (now - this.lastSay < .9 || this.fresh < 4 || this.seenTimes < 2 || this.seen != this.last)) return [];
    const [x, y, w, h] = this.p.keys[k], dx = x - f.x, dy = (y - f.y) * this.p.ratio, near = Math.hypot(dx, dy);
    if (Math.abs(dx) < w * .3 && Math.abs(y - f.y) < h * .3) {
      if (this.saidKey == k && now - this.lastSay < 3) return [];
      const other = this.again(k, now); if (other) return other;
      if (this.saidKey != k) this.tries = 1;
      this.saidKey = k; this.lastSay = now; this.lastDir = ""; this.fresh = 0;
      return [{ say: "press", key: k, ...(this.p.means?.[k] ? { spoken: this.p.means[k] } : {}) }];
    }
    const offX = Math.abs(dx) >= w * .3, offY = Math.abs(y - f.y) >= h * .3;
    // Finish one direction before changing to the other, or a diagonal sounds like left, up, left, up.
    const wasX = /right|left/.test(this.lastDir), wasY = /up|down/.test(this.lastDir), across = offX && (!offY || (wasX ? true : wasY ? false : Math.abs(dx) > Math.abs(dy)));
    const dir = across ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
    if (dir == this.lastDir && now - this.lastSay < 1.7) return [];
    if (now - this.lastSay < .35) return [];
    this.lastDir = dir; this.lastSay = now; this.saidKey = "";
    return [{ say: "move", dir, little: Math.abs(across ? dx : dy) < .16, near }];
  }
}
