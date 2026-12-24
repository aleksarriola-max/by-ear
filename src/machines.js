// Other flat panels, working. The simulator and the tests press them; the guide never looks inside.
const w = .24, h = .16;
export const MACHINES = {
  thermostat: { id: "thermostat", name: "Thermostat", kind: "step", ratio: 1, up: "Warmer", down: "Cooler", start: null, clear: null, min: 45, max: 95, goals: ["72", "68", "75", "61"], display: [.5, .27, .7, .3], keys: { "Mode": [.2, .62, w, h], "Warmer": [.5, .62, w, h], "Fan": [.8, .62, w, h], "Hold": [.2, .85, w, h], "Cooler": [.5, .85, w, h] } },
  washer: { id: "washer", name: "Washing machine", kind: "choose", ratio: .75, next: "Cycle", start: "Start", clear: "Pause", goals: ["Delicate", "Quick", "Towels", "Bedding"], options: ["Normal", "Towels", "Delicate", "Quick", "Bedding", "Rinse"], display: [.5, .2, .8, .25], keys: { "Cycle": [.18, .55, w, h], "Temp": [.5, .55, w, h], "Spin": [.82, .55, w, h], "Pause": [.3, .84, .3, h], "Start": [.72, .84, .3, h] } },
  dishwasher: { id: "dishwasher", name: "Dishwasher", kind: "pick", ratio: .8, start: "Start", clear: "Cancel", goals: ["Quick", "Heavy", "Light", "Rinse"], options: ["Heavy", "Normal", "Light", "Quick", "Rinse", "Eco"], display: [.5, .16, .7, .2], keys: { "Heavy": [.18, .42, w, h], "Normal": [.5, .42, w, h], "Light": [.82, .42, w, h], "Quick": [.18, .64, w, h], "Rinse": [.5, .64, w, h], "Eco": [.82, .64, w, h], "Cancel": [.3, .87, .3, h], "Start": [.72, .87, .3, h] } },
};
export class Machine {
  constructor(panel, from) { this.p = panel; this.at0 = from; this.reset(); }
  reset() { const p = this.p; this.v = this.at0 ?? (p.kind == "step" ? 66 : p.options[p.kind == "choose" ? 0 : 1]); this.mode = "idle"; this.left = 0; }
  get display() { return this.mode == "run" ? Math.floor(this.left / 60) + ":" + String(Math.floor(this.left % 60)).padStart(2, "0") : String(this.v).toUpperCase(); }
  press(k) {
    const p = this.p; if (k == null) return;
    if (this.mode == "run") { if (k == p.clear) this.mode = "idle"; return; }
    if (k == p.start) { this.mode = "run"; this.left = 48 * 60; return; }
    if (p.kind == "step") { if (k == p.up) this.v = Math.min(p.max, this.v + 1); if (k == p.down) this.v = Math.max(p.min, this.v - 1); }
    else if (p.kind == "choose") { if (k == p.next) this.v = p.options[(p.options.indexOf(this.v) + 1) % p.options.length]; }
    else if (p.options.includes(k)) this.v = k;
  }
  tick(dt) { if (this.mode == "run") this.left = Math.max(0, this.left - dt); }
  at(x, y) { for (const [k, [a, b, c, d]] of Object.entries(this.p.keys)) if (Math.abs(x - a) < c / 2 && Math.abs(y - b) < d / 2) return k; return null; }
}
