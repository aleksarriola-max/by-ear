// A café kiosk that works: every press can bring a new screen. Like the real ones it interrupts, times out, and adds sugar unless told not to.
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const MENU = { "Hot drinks": ["Coffee", "Latte", "Tea"], "Cold drinks": ["Iced tea", "Lemonade"], "Food": ["Bagel", "Muffin"] }, SIZES = ["Small", "Medium", "Large"], EXTRAS = ["Sugar", "Oat milk", "Extra shot"], PRICE = { Coffee: 300, Latte: 425, Tea: 275, "Iced tea": 300, Lemonade: 325, Bagel: 350, Muffin: 325 };
export const ORDERS = ["large coffee no sugar", "small latte with oat milk", "medium tea no sugar with oat milk", "large coffee with extra shot"];
export class Kiosk {
  constructor(seed = 1, { ads = true, idle = 45 } = {}) { Object.assign(this, { seed, ads, idle, p: { ratio: 1.5, id: "kiosk", kind: "order" } }); this.reset(); }
  reset() { Object.assign(this, { at0: "home", cat: null, item: null, size: null, on: new Set(["Sugar"]), asked: !this.ads, cookie: false, t: 0, was: null, paid: false }); this.lay(); }
  get total() { return "$" + ((PRICE[this.item] + SIZES.indexOf(this.size) * 50 + (this.on.has("Oat milk") ? 75 : 0) + (this.on.has("Extra shot") ? 100 : 0) + (this.cookie ? 250 : 0)) / 100).toFixed(2); }
  get order() { return [this.size, this.item, ...EXTRAS.filter(e => this.on.has(e) && ["extras", "ad", "review", "card"].includes(this.at0)), this.cookie && "Cookie"].filter(Boolean); }
  list() { return { home: ["Start order"], menu: [...Object.keys(MENU), "Cancel"], items: [...MENU[this.cat] ?? [], "Back"], size: [...SIZES, "Back"], extras: [...EXTRAS, "Back", "Next"], ad: ["Yes, add it", "No, thanks"], review: ["Change", "Pay", "Cancel order"], card: ["Back"], still: ["I'm still here", "Cancel order"] }[this.at0]; }
  get title() { return { home: "Welcome", menu: "What would you like?", items: this.cat, size: "Choose a size", extras: "Make it yours", ad: "Add a cookie for $2.50?", review: "Your order", card: "Tap or insert your card", still: "Are you still there?" }[this.at0]; }
  // Where the buttons sit. Different on every kiosk, so nothing can be learned by heart.
  lay() { const L = this.list(), r = rng(this.seed * 31 + [...this.at0].reduce((s, c) => s * 7 + c.charCodeAt(0), 3)), nav = L.filter(n => /^(Back|Next|Cancel|Cancel order|Change|Pay)$/.test(n)), big = L.filter(n => !nav.includes(n)), cols = big.length > 3 ? 2 : r() < .5 && big.length == 2 ? 2 : 1, rows = Math.ceil(big.length / cols), h = Math.min(.17, .56 / Math.max(rows, 1)); this.b = {}; if (r() < .5) nav.reverse(); big.forEach((n, i) => { this.b[n] = [cols == 1 ? .5 : .28 + .44 * (i % 2), .24 + h * (Math.floor(i / cols) + .5), cols == 1 ? .8 : .4, h * .82]; }); nav.forEach((n, i) => { this.b[n] = [(i + .5) / nav.length, .91, .84 / nav.length, .085]; }); }
  go(s) { this.at0 = s; this.lay(); }
  // What a perfect reader would see on the glass right now
  get display() { return { title: this.title, buttons: Object.entries(this.b).map(([name, box]) => ({ name, box, ...(this.at0 == "extras" && EXTRAS.includes(name) ? { on: this.on.has(name) } : {}) })), order: this.order, total: this.item && this.size && ["extras", "ad", "review", "card"].includes(this.at0) ? this.total : null }; }
  get mode() { return this.at0 == "card" ? "run" : "idle"; }
  press(n) { if (n == null) return; this.t = 0; const s = this.at0;
    if (s == "still") return n == "Cancel order" ? this.reset() : this.go(this.was); if (n == "Cancel" || n == "Cancel order") return this.reset(); if (s == "home") return this.go("menu");
    if (s == "menu") { this.cat = n; return this.go("items"); } if (s == "items") { if (n == "Back") return this.go("menu"); this.item = n; return this.go("size"); }
    if (s == "size") { if (n == "Back") { this.item = null; return this.go("items"); } this.size = n; return this.go("extras"); }
    if (s == "extras") { if (n == "Back") { this.size = null; return this.go("size"); } if (n == "Next") { const ad = !this.asked; this.asked = true; return this.go(ad ? "ad" : "review"); } this.on.has(n) ? this.on.delete(n) : this.on.add(n); return; }
    if (s == "ad") { this.cookie = n == "Yes, add it"; return this.go("review"); } if (s == "review") { if (n == "Change") { this.cookie = false; return this.go("extras"); } return this.go("card"); } if (s == "card") return this.go("review"); }
  tick(dt) { this.t += dt; if (this.t > this.idle && !["home", "still", "card"].includes(this.at0)) { this.was = this.at0; this.t = 0; this.go("still"); } else if (this.at0 == "still" && this.t > 40) this.reset(); }
  at(x, y) { for (const [k, [a, b, c, d]] of Object.entries(this.b)) if (Math.abs(x - a) < c / 2 && Math.abs(y - b) < d / 2) return k; return null; }
  // Stands in for the model's one judgement: which button leads towards the item when the item itself is not on this screen
  toward(item) { const c = Object.keys(MENU).find(c => MENU[c].some(i => i.toLowerCase() == item.toLowerCase())); return this.at0 == "home" ? "Start order" : this.at0 == "menu" ? c ?? null : null; }
}
