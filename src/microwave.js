// A microwave that works. The simulator and the tests press it; the guide never looks inside.
export const PANELS = {
  classic: { name: "Classic", ratio: 1.55, cook: "Time Cook", clear: "Stop", start: "Start", clock: "6:42", keys: {
    "Time Cook": [.27, .235, .4, .075], "Power": [.73, .235, .4, .075],
    1: [.2, .36], 2: [.5, .36], 3: [.8, .36], 4: [.2, .47], 5: [.5, .47], 6: [.8, .47], 7: [.2, .58], 8: [.5, .58], 9: [.8, .58], 0: [.5, .69],
    "Stop": [.27, .84, .4, .09], "Start": [.73, .84, .4, .09] } },
  wide: { name: "Digits first", ratio: 1.2, cook: null, clear: "Clear", start: "Cook", clock: "12:05", keys: {
    1: [.18, .34], 2: [.42, .34], 3: [.66, .34], 4: [.18, .49], 5: [.42, .49], 6: [.66, .49], 7: [.18, .64], 8: [.42, .64], 9: [.66, .64], 0: [.42, .79],
    "Clear": [.18, .79, .2, .1], "Cook": [.87, .74, .2, .16], "Defrost": [.87, .36, .2, .1] } },
  tower: { name: "Two columns", ratio: 2.3, cook: "Cook Time", clear: "Cancel", start: "Start", clock: "9:17", keys: {
    "Cook Time": [.3, .19, .5, .055], "Popcorn": [.76, .19, .34, .055],
    1: [.28, .29], 2: [.72, .29], 3: [.28, .37], 4: [.72, .37], 5: [.28, .45], 6: [.72, .45], 7: [.28, .53], 8: [.72, .53], 9: [.28, .61], 0: [.72, .61],
    "Cancel": [.28, .75, .42, .08], "Start": [.72, .75, .42, .08] } },
};
for (const p of Object.values(PANELS)) for (const k in p.keys) if (p.keys[k].length == 2) p.keys[k].push(.17, .17 / p.ratio * .8);

export const show = d => { d = d.padStart(3, "0"); return +d.slice(0, -2) + ":" + d.slice(-2); };

export class Microwave {
  constructor(panel) { this.p = panel; this.reset(); }
  reset() { this.mode = "idle"; this.digits = ""; this.left = 0; this.power = false; }
  get display() {
    if (this.mode == "idle") return this.p.clock;
    if (this.mode == "run") return Math.floor(this.left / 60) + ":" + String(Math.floor(this.left % 60)).padStart(2, "0");
    return show(this.digits);
  }
  press(k) {
    const p = this.p;
    if (k == null) return;
    if (k == p.clear) return this.reset();
    if (this.mode == "run") return;
    if (k == p.cook) { this.mode = "set"; this.digits = ""; }
    else if (/^\d$/.test(k)) {
      if (this.mode == "idle") { if (p.cook) return; this.mode = "set"; }
      this.digits = (this.digits + k).slice(-4).replace(/^0+/, "");
    } else if (k == p.start && this.mode == "set" && +this.digits) {
      this.mode = "run"; this.left = +this.digits.slice(0, -2) * 60 + +this.digits.slice(-2);
    }
  }
  tick(s) { if (this.mode == "run" && (this.left -= s) <= 0) this.reset(); }
  at(x, y) { for (const k in this.p.keys) { const [cx, cy, w, h] = this.p.keys[k]; if (Math.abs(x - cx) < w / 2 && Math.abs(y - cy) < h / 2) return k; } return null; }
}
