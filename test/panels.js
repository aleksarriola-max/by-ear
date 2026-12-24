// Microwaves nobody designed the guide for: different shapes, key names, sizes and extra keys.
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function makePanel(seed) {
  const r = rng(seed * 101 + 9), pick = a => a[Math.floor(r() * a.length)], wide = r() < .3, ratio = wide ? .35 + r() * .3 : 1.1 + r() * 1.5, keys = {}, x0 = wide ? .45 : .08, x1 = .94, top = wide ? .1 : .22;
  const cols = pick(wide ? [5, 4] : [3, 3, 4, 2]), D = cols == 3 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, null, 0, null] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 0], digitRows = Math.ceil(D.length / cols), extra = [...new Set([pick(["Popcorn", "Potato", "Pizza"]), pick(["Defrost", "Power Level", "Timer"]), pick(["+30 Sec", "Beverage", "Reheat"])])].slice(0, Math.floor(r() * 4));
  const cook = pick([null, "Time Cook", "Cook Time", "Micro Cook"]), clear = pick(["Stop", "Clear", "Cancel", "Clear/Off", "Stop/Clear"]), start = pick(["Start", "Start/+30", "Go"]), above = [cook, ...extra].filter(Boolean), aRows = Math.ceil(above.length / 2), n = aRows + digitRows + 1, rh = (.95 - top) / n, h = rh * (.6 + r() * .2);
  above.forEach((k, i) => { const w = (x1 - x0) / 2; keys[k] = [x0 + w * (i % 2 + .5), top + rh * (Math.floor(i / 2) + .5), w * .8, h]; });
  D.forEach((k, i) => { if (k == null) return; const w = (x1 - x0) / cols; keys[k] = [x0 + w * (i % cols + .5), top + rh * (aRows + Math.floor(i / cols) + .5), w * .75, h]; });
  const flip = r() < .3, w = (x1 - x0) / 2; keys[clear] = [x0 + w * (flip ? 1.5 : .5), top + rh * (n - .5), w * .8, h]; keys[start] = [x0 + w * (flip ? .5 : 1.5), top + rh * (n - .5), w * .8, h];
  return { name: "made " + seed, ratio, cook, clear, start, clock: `${1 + Math.floor(r() * 12)}:${String(Math.floor(r() * 60)).padStart(2, "0")}`, keys, display: wide ? [.22, .5, .3, .4] : [.5, .1, .7, .1] };
}
