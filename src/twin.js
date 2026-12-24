// A twin: how a machine behaves, written as data. Nemotron may propose one from a video or a manual; only replaying what was really seen can get it accepted.
export class Twin {
  constructor(t) { this.t = t; this.mode = "idle"; this.v = t.first; this.typed = ""; }
  get display() { return this.mode == "run" ? this.t.running : this.mode == "set" ? (this.typed.padStart(3, "0").replace(/(..)$/, ":$1")) : String(this.v).toUpperCase(); }
  press(k) { const { t } = this, d = t.keys[k]; if (!d) return this; if (d.does == "clear") { if (this.mode == "run" && t.keeps) this.mode = "idle"; else if (!t.keeps) { this.mode = "idle"; this.v = t.first; this.typed = ""; } return this; } if (this.mode == "run") return this;
    if (d.does == "start") { if (t.typed ? this.mode == "set" && +this.typed : true) this.mode = "run"; } else if (d.does == "open") { this.mode = "set"; this.typed = ""; } else if (d.does == "digit") { if (this.mode == "set" || t.direct) { this.mode = "set"; this.typed = (this.typed + d.digit).slice(-4).replace(/^0+/, ""); } }
    else if (d.does == "add") this.v = Math.max(t.min, Math.min(t.max, +this.v + d.by)); else if (d.does == "next") this.v = t.list[(t.list.indexOf(this.v) + 1) % t.list.length]; else if (d.does == "pick") this.v = d.value; return this; }
}
const kind = s => /^\d+:\d\d$/.test(s) ? "time" : s;
// Plays the clip back. seen: [{ key, shows }]. Returns the first thing the twin gets wrong, so it can be sent back to Nemotron.
export function replay(twin, first, seen) { const m = new Twin(twin); if (m.display != first) return { ok: false, at: -1, said: m.display, saw: first }; for (let i = 0; i < seen.length; i++) { m.press(seen[i].key); const said = m.display, saw = seen[i].shows; if (said == "countdown" ? kind(saw) != "time" : said != saw) return { ok: false, at: i, key: seen[i].key, said, saw }; } return { ok: true, proven: [...new Set(seen.map(s => s.key))] }; }
