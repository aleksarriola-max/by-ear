// Everything can be done by voice or with a few keys, without seeing or touching the screen. This decides what a sentence or a key means at each moment.
// asking: what By Ear has just asked, "want" (what do you want?), "start" (shall we start it?), "which" (a list of answers), "after" (another one?), or null while it guides.
import { understand } from "./listen.js";
const WAKE = /\b(?:by|buy|bye|hey|hi)[ -]?(?:ear|year|here|air)\b[ ,.]*/i, NUM = { one: 1, first: 1, two: 2, second: 2, three: 3, third: 3, four: 4, fourth: 4 };
export function order(said, { speaking = false, asking = null } = {}) {
  const raw = String(said ?? "").trim(), woken = WAKE.test(raw), t = raw.replace(WAKE, "").trim(); if (!t || speaking && !woken) return null;   // while it talks it may be hearing itself: only "By Ear, stop" counts
  const s = " " + t.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9: ]/g, " ").replace(/\s+/g, " ").trim() + " ", has = r => r.test(s), u = understand(t);
  if (has(/ (stop|cancel|quit|pause|leave) /)) return { do: "stop" }; if (asking == "start") return u?.do == "yes" ? { do: "yes" } : u?.do == "no" ? { do: "no" } : side(has) ?? { do: "unclear" };
  const more = side(has); if (asking == "want") { if (more?.do == "repeat" || more?.do == "help" || more?.do == "display") return more; if (has(/ (nora|for me|show me) /)) return { do: "nora" }; if (u?.do == "yes" || has(/^ (that one|the example|try it) $/)) return { do: "example" }; if (u?.do == "no") return { do: "repeat" }; return { do: "goal", text: t }; }
  if (asking == "which") { const n = s.trim().split(" ").map(w => /^\d$/.test(w) ? +w : NUM[w]).filter(Boolean); return n.length == 1 && u?.do != "no" ? { do: "pick", n: n[0] } : more ?? { do: "unclear" }; }
  if (asking == "after") return u?.do == "no" ? { do: "stop" } : u?.do == "yes" || has(/ (again|another|more|next|else) /) ? { do: "more" } : more ?? { do: "unclear" }; return more;   // nobody was asked anything: a loose "yes" means nothing
}
const side = has => has(/ (help|what can i|commands) /) ? { do: "help" } : has(/ (display|screen) | (what does|whats) it say /) ? { do: "display" } : has(/ (repeat|again|pardon|sorry) | say that | what did you say |^ what $/) ? { do: "repeat" } : null;
// Letters and arrows. Enter means yes only to a question that was asked.
export function keyed(key, asking) { const k = key.length == 1 ? key.toLowerCase() : key; if (k == "Escape") return { do: "stop" }; if (k == "r") return { do: "repeat" }; if (k == "h" || k == "?") return { do: "help" }; if (k == "v") return { do: "listen" }; if (k == "d") return { do: "display" }; if (k == "n" && asking == "want") return { do: "nora" }; if (k == "n" && asking == "start") return { do: "no" }; if (asking == "which" && /^[1-4]$/.test(k)) return { do: "pick", n: +k }; if (k == "Enter") return { want: { do: "example" }, start: { do: "yes" }, after: { do: "more" } }[asking] ?? null; return null; }
// The browser's own speech recognition. It starts only after somebody chose it, and says so when it can't be used.
export class Mic {
  constructor(Rec, { heard, failed }) { this.on = false; this.Rec = Rec; this.heard = heard; this.failed = failed; this.quick = 0; }
  start() { if (!this.Rec) return this.failed("none"); this.on = true; this.go(); }
  go() { const r = this.rec = new this.Rec(), t0 = Date.now(); r.lang = "en-US"; r.continuous = true; r.interimResults = false; r.maxAlternatives = 1; r.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) this.heard(e.results[i][0].transcript); }; r.onerror = e => { if (/not-allowed|service-not-allowed|audio-capture|language/.test(e.error)) { this.on = false; this.failed(e.error); } }; r.onend = () => { if (!this.on) return; this.quick = Date.now() - t0 < 900 ? this.quick + 1 : 0; if (this.quick > 5) { this.on = false; return this.failed("ended"); } setTimeout(() => this.on && this.go(), 250 * (1 + this.quick)); }; try { r.start(); } catch { this.on = false; this.failed("start"); } }
  stop() { this.on = false; try { this.rec?.abort(); } catch {} }
}
