// The guide for screens that change. It is told what is on the screen now, works out the next button with plain rules,
// checks what every touch really did, reads the whole order back, and never leads to Pay without a yes.
import { Finger } from "./finger.js"; import { plain } from "./steps.js";
const SIZE = /\b(small|medium|large|regular|tall|grande|venti)\b/i, YES = /^(pay|checkout|placeorder|paynow|gotopayment)/, NEXT = /^(next|done|continue|addtoorder|addtocart|ok)$/, BACK = /^(back|change|edit|goback|remove)/, DECLINE = /^(no|nothanks|skip|notnow)$/, HERE = /(still|here|keepgoing|continue|moretime)/;
export function wish(text) {
  let t = " " + String(text).toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\b(i d|i|would|want|like|get|have|give|me|can|could|please|order|a|an|the|one|cup|of|just|um|uh)\b/g, " ").replace(/\s+/g, " ") + " "; const size = SIZE.exec(t)?.[1] ?? null, no = [], yes = []; if (size) t = t.replace(size, " ");
  t = t.replace(/ (?:no|without|hold) (.+?)(?= (?:no|without|hold|with|and|but|plus) | $)/g, (_, x) => { no.push(x.trim()); return " "; }).replace(/ (and|plus|but) (with|add) /g, " with ").replace(/ (?:with|plus|and|add) (?!no )(.+?)(?= (?:no|without|with|and|but|plus) | $)/g, (_, x) => { yes.push(x.trim()); return " "; }).replace(/ (and|but|with|plus) /g, " "); const item = t.replace(/\s+/g, " ").trim(); return item ? { item, size, yes, no } : null;
}
export class Order extends Finger {
  constructor(panel, w) { super({ ratio: panel.ratio, keys: {} }); Object.assign(this, { w, rd: null, sig: "", target: null, why: "", first: {}, screens: 0, told: "", slips: 0, confirmed: false }); if (!w?.item) throw new Error("say what you would like"); }
  get want() { return this.state == "go" ? this.target : null; }
  is(a, b) { a = plain(a); b = plain(b); return a == b || a + "s" == b || a == b + "s"; }
  wrong(rd) { // what is in the order that was not asked for, and what is missing
    const w = this.w, all = [w.item, w.size, ...w.yes].filter(Boolean), extra = rd.order.filter(o => !all.some(a => this.is(a, o)) && !(this.first[plain(o)] && !w.no.some(n => this.is(n, o)))), missing = all.filter(a => !rd.order.some(o => this.is(a, o))); return { extra, missing }; }
  asked(o) { const w = this.w; return [w.item, w.size, ...w.yes].filter(Boolean).some(a => this.is(a, o)); }
  // "No extra shot", said after hearing the order
  drop(x) { const o = this.rd?.order.find(o => this.is(o, x)); if (!o || this.is(o, this.w.item)) return []; this.w.no.push(o); this.w.yes = this.w.yes.filter(y => !this.is(y, o)); this.confirmed = false; return this.state == "go" ? this.decide(this.rd) : []; }
  halt(say = "remap") { this.state = "halt"; this.target = null; return [{ say }]; }
  display(rd, sure = true, at = null) {
    if (!sure || !rd) return ++this.blind % 30 == 6 ? [{ say: "cant-read" }] : []; this.blind = 0; if (at == null) this.fresh++; else if (at > this.lastSay + 2.8) this.fresh += 2;
    const sig = JSON.stringify([rd.title, rd.buttons.map(b => [b.name, b.on]).sort(), rd.order, rd.total]); if (sig != this.seen) { this.seen = sig; this.seenTimes = 1; } else this.seenTimes++;
    if (["done", "halt"].includes(this.state) || this.seenTimes < 2) return []; if (sig == this.last) { this.rd = rd; this.p.keys = Object.fromEntries(rd.buttons.map(b => [b.name, b.box])); return []; }
    const keep = { last: this.last, state: this.state, slips: this.slips, screens: this.screens }, start = this.state == "look"; this.last = sig; this.rd = rd; this.p.keys = Object.fromEntries(rd.buttons.map(b => [b.name, b.box])); this.saidKey = ""; this.lastDir = ""; this.tries = 0; this.state = "go"; if (++this.screens > 60) return this.halt();
    const out = this.decide(rd); if (this.state == "halt" && this.seenTimes < 5) { Object.assign(this, keep, { target: null }); return []; }          // never give up on a screen seen only twice
    return start && this.state == "go" ? [{ say: "screen" }, ...out] : out;
  }
  decide(rd) {
    const w = this.w, B = rd.buttons, find = re => B.find(b => re.test(plain(b.name)))?.name, has = n => n && B.find(b => this.is(b.name, n)), go = (n, why = "") => { this.target = n ?? null; return n ? [] : this.halt("nothere"); }, title = plain(rd.title);
    if (/card|insertyour|tapyour/.test(title)) { if (this.confirmed) { this.state = "done"; this.target = null; return [{ say: "paynow" }]; } this.target = find(BACK) ?? find(/cancel/); return [{ say: "notpaid" }]; }
    if (/still|moretime|timeout/.test(title)) { this.target = B.find(b => HERE.test(plain(b.name)) && !/cancel/i.test(b.name))?.name; return [{ say: "still-there" }]; }
    if (/\?$/.test(rd.title) && find(DECLINE) && !w.yes.some(y => title.includes(plain(y)))) return go(find(DECLINE));
    for (const b of B) if (b.on !== undefined && !(plain(b.name) in this.first)) this.first[plain(b.name)] = b.on;          // what the kiosk adds by itself
    const pay = find(YES), { extra, missing } = this.wrong(rd);
    if (pay) { if (!extra.length && !missing.length) { this.confirmed = false; this.target = null; return [{ say: "order", order: rd.order.filter(o => this.asked(o)), added: rd.order.filter(o => !this.asked(o)), total: rd.total }]; } this.target = find(BACK) ?? find(/cancel/); return ++this.slips > 6 ? this.halt() : [{ say: "oops", value: extra[0] ?? null, missing: missing[0] ?? null }]; }
    const toggles = B.filter(b => b.on !== undefined), strayed = extra.find(o => !toggles.some(b => this.is(b.name, o))) ?? (toggles.length ? missing.find(o => !toggles.some(b => this.is(b.name, o))) : null);
    if (strayed) { this.target = find(BACK); return this.target ? ++this.slips > 6 ? this.halt() : [{ say: "oops", value: rd.order.includes(strayed) ? strayed : null }] : this.halt(); }
    const off = toggles.find(b => b.on && (w.no.some(n => this.is(n, b.name)) || !this.first[plain(b.name)] && !w.yes.some(y => this.is(y, b.name)))); if (off) return go(off.name); const add = toggles.find(b => !b.on && w.yes.some(y => this.is(y, b.name))); if (add) return go(add.name);
    const pick = has(w.item) && !rd.order.some(o => this.is(o, w.item)) ? has(w.item) : has(w.size) && !rd.order.some(o => this.is(o, w.size)) ? has(w.size) : null;
    if (pick) return go(pick.name);
    if (B.some(b => SIZE.test(b.name)) && !w.size) { this.target = null; this.state = "ask"; return [{ say: "whatsize" }]; }
    if (toggles.length) return go(find(NEXT));
    const t = has(rd.toward); if (t && !YES.test(plain(t.name)) && !/cancel/i.test(t.name)) return go(t.name);
    if (find(BACK) && this.screens > 1) { if (++this.slips > 6) return this.halt("nothere"); this.target = find(BACK); return [{ say: "oops", value: null }]; } return this.halt("nothere");
  }
  size(s) { if (this.state != "ask") return []; this.w.size = s; this.state = "go"; return this.decide(this.rd); }
  yes() { if (this.state != "go" || !this.rd || this.target) return; const pay = this.rd.buttons.find(b => YES.test(plain(b.name)))?.name; if (pay) { const { extra, missing } = this.wrong(this.rd); if (!extra.length && !missing.length) { this.confirmed = true; this.target = pay; this.saidKey = ""; } } }
  again(k) { if (this.saidKey == k && ++this.tries >= 5) return this.halt(); }
  after() { return this; }
  finger(f, now) { if (this.saidKey && this.saidKey == this.want && now - this.lastSay < 2.8) return []; return super.finger(f, now); }
}
