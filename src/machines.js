// Other flat panels, working. The simulator and the tests press them; the guide never looks inside.
const w = .24, h = .16;
export const MACHINES = {
  thermostat: { id: "thermostat", name: "Thermostat", kind: "step", ratio: 1, up: "Warmer", down: "Cooler", start: null, clear: null, min: 45, max: 95, goals: ["72", "68", "75", "61"], display: [.5, .27, .7, .3], keys: { "Mode": [.2, .62, w, h], "Warmer": [.5, .62, w, h], "Fan": [.8, .62, w, h], "Hold": [.2, .85, w, h], "Cooler": [.5, .85, w, h] } },
  washer: { id: "washer", name: "Washing machine", kind: "choose", ratio: .75, next: "Cycle", start: "Start", clear: "Pause", goals: ["Delicate", "Quick", "Towels", "Bedding"], options: ["Normal", "Towels", "Delicate", "Quick", "Bedding", "Rinse"], display: [.5, .2, .8, .25], keys: { "Cycle": [.18, .55, w, h], "Temp": [.5, .55, w, h], "Spin": [.82, .55, w, h], "Pause": [.3, .84, .3, h], "Start": [.72, .84, .3, h] } },
  dryer: { id: "dryer", name: "Dryer with lights", kind: "choose", lights: true, busy: "Running", ratio: .9, next: "Cycle", start: "Start", clear: "Pause", goals: ["Delicate", "Quick", "Towels"], options: ["Cotton", "Towels", "Delicate", "Quick", "Bedding"], display: [.7, .36, .5, .62], keys: { "Cycle": [.2, .2, w, h], "Heat": [.2, .42, w, h], "Pause": [.3, .85, .3, .15], "Start": [.72, .85, .3, .15] } },
  printer: { id: "printer", name: "Office printer", kind: "step", busy: "Printing", ratio: .7, up: "More", down: "Fewer", start: "Start", clear: "Stop", min: 1, max: 99, from: 1, goals: ["12", "3", "7", "20"], display: [.5, .24, .7, .3], keys: { "Fewer": [.18, .56, w, h], "Paper": [.5, .56, w, h], "More": [.82, .56, w, h], "Stop": [.3, .84, .3, h], "Start": [.72, .84, .3, h] } },
  coffee: { id: "coffee", name: "Coffee machine", kind: "pick", busy: "Brewing", ratio: 1.15, start: "Start", clear: "Stop", goals: ["Espresso", "Americano", "Hot water"], options: ["Espresso", "Latte", "Americano", "Cappuccino", "Hot water"], display: [.5, .16, .7, .18], keys: { "Espresso": [.27, .4, .4, .13], "Latte": [.73, .4, .4, .13], "Americano": [.27, .57, .4, .13], "Cappuccino": [.73, .57, .4, .13], "Hot water": [.27, .74, .4, .13], "Stop": [.27, .91, .34, .11], "Start": [.73, .91, .34, .11] } },
  japan: { id: "japan", name: "Washer in Japanese", kind: "choose", ratio: .75, next: "コース", start: "スタート", clear: "一時停止", goals: ["Delicate", "Quick", "Bedding"], options: ["標準", "おいそぎ", "デリケート", "毛布", "すすぎ"], means: { "コース": "Cycle", "水量": "Water", "予約": "Timer", "一時停止": "Pause", "スタート": "Start", "標準": "Normal", "おいそぎ": "Quick", "デリケート": "Delicate", "毛布": "Bedding", "すすぎ": "Rinse" }, display: [.5, .2, .8, .25], keys: { "コース": [.18, .55, w, h], "水量": [.5, .55, w, h], "予約": [.82, .55, w, h], "一時停止": [.3, .84, .3, h], "スタート": [.72, .84, .3, h] } },
  dishwasher: { id: "dishwasher", name: "Dishwasher", kind: "pick", ratio: .8, start: "Start", clear: "Cancel", goals: ["Quick", "Heavy", "Light", "Rinse"], options: ["Heavy", "Normal", "Light", "Quick", "Rinse", "Eco"], display: [.5, .16, .7, .2], keys: { "Heavy": [.18, .42, w, h], "Normal": [.5, .42, w, h], "Light": [.82, .42, w, h], "Quick": [.18, .64, w, h], "Rinse": [.5, .64, w, h], "Eco": [.82, .64, w, h], "Cancel": [.3, .87, .3, h], "Start": [.72, .87, .3, h] } },
};
export const METERS = { scale: { id: "scale", name: "Scale", kind: "read", ratio: .8, display: [.5, .4, .8, .4], keys: {}, lines: ["72.4 kg"], say: "read1" }, pressure: { id: "pressure", name: "Blood pressure monitor", kind: "read", ratio: .9, display: [.5, .42, .8, .56], keys: {}, lines: ["128 / 82", "Pulse 71"], say: "read2" }, boiler: { id: "boiler", name: "Boiler", kind: "read", ratio: .8, display: [.5, .4, .8, .4], keys: {}, lines: ["Error E4"], say: "read3" } };
export class Machine {
  constructor(panel, from) { this.p = panel; this.at0 = from; this.reset(); }
  reset() { const p = this.p; this.v = this.at0 ?? (p.kind == "step" ? p.from ?? 66 : p.options[p.kind == "choose" ? 0 : 1]); this.mode = "idle"; this.left = 0; }
  get display() { if (this.mode == "run" && this.p.busy) return this.p.busy.toUpperCase(); return this.mode == "run" ? Math.floor(this.left / 60) + ":" + String(Math.floor(this.left % 60)).padStart(2, "0") : String(this.v).toUpperCase(); }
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
