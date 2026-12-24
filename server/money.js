// Keeps the credits safe. The most a call can cost is set aside before it is made, and the total survives a restart.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs"; import { dirname } from "node:path";
export class Money {
  constructor({ file = null, max = 2, day = .5, today = () => new Date().toISOString().slice(0, 10) } = {}) { Object.assign(this, { file, max, day, today }); this.held = 0; this.s = { total: 0, calls: 0, date: today(), dayUsd: 0 }; this.broken = false;
    if (file && existsSync(file)) try { const s = JSON.parse(readFileSync(file)); if (![s.total, s.calls, s.dayUsd].every(v => typeof v == "number" && v >= 0)) throw 0; this.s = s; } catch { this.broken = true; } }   // a ledger we can't read means we don't know what was spent, so nothing more is
  roll() { const d = this.today(); if (this.s.date != d) { this.s.date = d; this.s.dayUsd = 0; } }
  why(most) { this.roll(); return this.broken ? "The spending record can't be read, so no more calls are made." : this.s.total + this.held + most > this.max ? "The spending limit was reached." : this.s.dayUsd + this.held + most > this.day ? "Today's spending limit was reached." : null; }
  hold(most) { const w = this.why(most); if (w) throw Object.assign(new Error(w), { code: 429 }); this.held += most; let open = true; return usd => { if (!open) return; open = false; this.held = Math.max(0, this.held - most); this.roll(); this.s.total += usd; this.s.dayUsd += usd; this.s.calls++; this.save(); }; }
  save() { if (!this.file) return; mkdirSync(dirname(this.file), { recursive: true }); writeFileSync(this.file + ".new", JSON.stringify(this.s)); renameSync(this.file + ".new", this.file); }
}
