// Speaks with recorded clips when there is one, and with the browser's own voice when there isn't.
export class Voice {
  constructor(clips) { this.clips = clips; this.queue = []; this.playing = null; this.bufs = {}; this.onword = () => {}; }
  async open() {
    this.ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    await this.ctx.resume();
    await Promise.all(Object.entries(this.clips).map(async ([k, [, b]]) => { if (!this.bufs[k]) this.bufs[k] = await this.ctx.decodeAudioData(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer); }));
  }
  get busy() { return !!this.playing || this.queue.length > 0; }
  say(keys, cut = false, shown = null) { if (cut) this.stop(); this.queue.push(...keys); this.onword(shown ?? keys.map(k => this.clips[k]?.[0] ?? k).join(" ").replace(/(says|has|Dice|Tiene) \p{Lu}/u, t => t.slice(0, -1) + t.at(-1).toLowerCase())); if (!this.playing) this.next(); }
  stop() { this.queue = []; const p = this.playing; this.playing = null; if (p) { p.onended = null; try { p.stop(); } catch {} } }
  next() {
    const k = this.queue.shift(); this.playing = null;
    if (k == null) return;
    if (this.bufs[k]) { const s = this.ctx.createBufferSource(); s.buffer = this.bufs[k]; s.connect(this.ctx.destination); s.onended = () => this.next(); this.playing = s; s.start(); }
    else if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(k); u.lang = this.lang ?? "en-US"; u.onend = u.onerror = () => this.next(); this.playing = { stop: () => speechSynthesis.cancel() }; speechSynthesis.speak(u); }
    else this.next();
  }
  tone(hz, len = .1, gain = .15, pan = 0) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), p = this.ctx.createStereoPanner(), t = this.ctx.currentTime;
    o.frequency.value = hz; p.pan.value = Math.max(-1, Math.min(1, pan)); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(p).connect(this.ctx.destination); o.start(); o.stop(t + len);
  }
}
const digits = t => t.replace(":", "").replace(/^0+(?=\d\d)/, "").split("");
const val = v => /^\d$/.test(v) ? String(v) : /^\d+$/.test(v) ? "n" + v : v;
const money = t => { const m = /(\d+)(?:[.,](\d\d))?/.exec(t || ""); return m ? [val(m[1]), "dollars", ...(+m[2] ? [+m[2] < 10 ? "oh" : null, val(String(+m[2]))].filter(Boolean) : [])] : []; };
// Turns what the guide decided into words
export function words(s, goal) {
  if (s.say == "move") return [[s.dir + (s.little ? "-" : "")], true];
  if (s.say == "order") return [["order", ...s.order, ...(s.added.length ? ["added", ...s.added] : []), ...money(s.total), "right?"], true];
  if (s.say == "oops") return [[...(s.value ? ["has", s.value] : []), "oops"], true];
  if (s.say == "press") return [[/^(up|down|left|right)$/i.test(s.spoken ?? s.key) ? "k-" + (s.spoken ?? s.key).toLowerCase() : s.spoken ?? s.key, "press", ...(s.times > 1 ? ["x" + s.times] : [])], true];
  if (s.say == "seen") return [["seen", val(s.value), "put"], true];
  if (s.say == "now") return [[val(s.value)], true];
  if (s.say == "confirm" && s.value) return [["says", val(s.value), "start?"], true];
  if (s.say == "wrong") return [["wait", ...digits(s.text), "clear"], true];
  if (s.say == "confirm") return [["says", "goal:" + goal, "start?"], true];
  if (s.say == "running-early") return [["early"], true];
  if (s.say == "ok") return [[], false];
  return [[s.say], true];
}
