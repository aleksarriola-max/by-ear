// Practice on the table. By Ear already has a copy of the machine that behaves the same, so she can rehearse it at home with nothing to break. The voice says less each time she gets it right alone, and comes back as soon as she hesitates.
export const LEVELS = ["every step", "only the name of the key", "nothing, unless you wait"], PATIENCE = [0, 3, 4];
export class Practice {
  constructor(level = 0) { this.level = level; this.alone = 0; this.row = 0; this.slips = 0; this.presses = 0; this.since = 0; this.helped = false; this.gave = false; }
  // should this be said aloud now?
  allow(say, t) { if (!/^(move|press|finger)$/.test(say)) return true; if (this.level == 0) { this.helped = true; return true; } const waited = t - this.since > PATIENCE[this.level]; if (waited) this.helped = true; return waited; }
  // a new key is wanted: at the middle level its name is all she gets
  next(key, t) { this.since = t; this.helped = false; return this.level == 1 ? key : null; }
  pressed(right, t) { this.presses++; this.since = t; if (!right) { this.slips++; this.row = 0; this.level = Math.max(0, this.level - 1); return "down"; } if (!this.helped) this.alone++; if (this.level == 0 || !this.helped) this.row++; else this.row = 0; if (this.row >= 3 && this.level < 2) { this.level++; this.row = 0; return "up"; } return null; }
  get report() { return `${this.alone} of ${this.presses} presses without help.`; }
}
