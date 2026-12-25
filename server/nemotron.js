// NVIDIA Nemotron 3.5 Super VL on Nebius Token Factory, called directly. The key stays on the server.
import { TEACH_PROMPT, learn } from "../src/teach.js"; import { appendFileSync, mkdirSync } from "node:fs"; import { createHash } from "node:crypto"; import { Money } from "./money.js";
import { PANEL_PROMPT, DISPLAY_PROMPT, LABELS_PROMPT, LINES_PROMPT, LIGHTS_PROMPT, SCREEN_PROMPT, checkLines, checkScreen, parse, checkPanel, checkDisplay, checkText } from "../src/read.js";
const E = process.env, PRICE = [.30, .90], REAL = "https://api.tokenfactory.nebius.com/v1";   // dollars per million tokens in and out, from Nebius's model page
const url = () => E.NEBIUS_URL || REAL, local = () => /^http:\/\/(127\.0\.0\.1|localhost|\[::1\])[:/]/.test(url() + "/");
// off: nothing is called. pretend: a stand-in on this computer answers, for free. live: real credits, and only when NEBIUS_LIVE=yes says so.
export const mode = () => !E.NEBIUS_API_KEY ? "off" : local() ? "pretend" : E.NEBIUS_LIVE == "yes" ? "live" : "off";
export const ready = () => mode() != "off";
let purse = null; const money = () => purse ??= new Money({ file: local() ? null : E.LEDGER || "out/ledger.json", max: +(E.MAX_USD || 2), day: +(E.MAX_USD_DAY || E.MAX_USD || .5) });
export const spent = { get usd() { return money().s.total; }, get calls() { return money().s.calls; } };
const seen = new Map(), wait = ms => new Promise(ok => setTimeout(ok, ms)), fail = (code, message, more = {}) => Object.assign(new Error(message), { code, ...more }); let bad = 0, rest = 0, busy = 0;
export const forget = () => { seen.clear(); bad = rest = 0; };
const note = o => { mkdirSync("out", { recursive: true }); appendFileSync("out/usage.jsonl", JSON.stringify({ at: new Date().toISOString(), mode: mode(), ...o }) + "\n"); };
export async function ask(content, { system, max = 1500, think = false, tries = 2, before = [], patience = 0 } = {}) {
  if (!E.NEBIUS_API_KEY) throw fail(503, "There is no Nebius key yet. Put it in the .env file."); if (!ready()) throw fail(503, "The key is there, but real calls are switched off. Set NEBIUS_LIVE=yes in the .env file to spend credits.");
  const body = JSON.stringify({ model: E.NEMOTRON_MODEL || "nvidia/Nemotron-3.5-Super-VL", temperature: .6, top_p: .95, max_tokens: max, messages: [...(system ? [{ role: "system", content: system }] : []), ...before, { role: "user", content }], chat_template_kwargs: { enable_thinking: think } });
  // the same picture and question is paid for once
  const id = createHash("sha256").update(body).digest("hex"); if (seen.has(id)) return { ...seen.get(id), usd: 0, ms: 0, again: true };
  if (Date.now() < rest) throw fail(503, "Nemotron isn't answering. By Ear will try again shortly."); if (busy >= +(E.AT_ONCE || 6)) throw fail(503, "Too many people at once. Try again in a moment.");
  busy++; try {
    for (let n = 1; ; n++) {
      const inn = Math.max(4000, Math.ceil(body.replace(/data:image[^"]+/g, "").length / 3) + 1600 * (body.match(/data:image/g) || []).length), settle = money().hold((inn * PRICE[0] + max * PRICE[1]) / 1e6), most = (inn * PRICE[0] + max * PRICE[1]) / 1e6, t = performance.now(); let r = null, text = "", again = 0;
      try { r = await fetch(url() + "/chat/completions", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + E.NEBIUS_API_KEY }, body, signal: AbortSignal.timeout(+(E.TIMEOUT_MS || patience || 30000)) }); text = await r.text(); }
      catch (e) { settle(most); note({ error: e.name }); }   // no answer: we can't know if it was charged, so count it
      const ms = Math.round(performance.now() - t);
      if (r?.ok) { let d; try { d = JSON.parse(text); } catch { d = {}; } const u = d.usage || {}, usd = u.prompt_tokens == null ? most : (u.prompt_tokens * PRICE[0] + (u.completion_tokens || 0) * PRICE[1]) / 1e6; settle(usd); bad = 0; note({ ms, in: u.prompt_tokens, out: u.completion_tokens, usd }); const a = { text: d.choices?.[0]?.message?.content ?? "", ms, usd, usage: u, cut: d.choices?.[0]?.finish_reason == "length" }; if (a.text) { seen.set(id, a); if (seen.size > 80) seen.delete(seen.keys().next().value); } return a; }
      if (r) { settle(0); note({ ms, status: r.status, error: text.slice(0, 300) }); const why = { 401: "Nebius didn't accept the key.", 402: "The Nebius credits have run out.", 403: "This key isn't allowed to use the model.", 404: "Nebius doesn't have a model with that name.", 400: "Nebius didn't understand the request.", 413: "The picture was too large." }[r.status]; if (why) throw fail(502, why, { status: r.status }); again = Math.min(5, +r.headers.get("retry-after") || 0) * 1000; }
      if (n >= tries) { if (++bad >= 3) { rest = Date.now() + +(E.REST_MS || 20000); bad = 0; } throw fail(502, r ? `Nebius is having trouble (${r.status}).` : "Nebius didn't answer in time.", { status: r?.status }); }
      await wait(again || +(E.RETRY_MS || 600) * n);
    } } finally { busy--; }
}
const pic = url => ({ type: "image_url", image_url: { url } });
// Watches a lesson: up to 12 pictures of it, and the list of presses. At most four proposals are paid for.
export async function teach({ pictures = [], ...lesson }) { let usd = 0, ms = 0; const v = await learn(async talk => { const last = talk.at(-1), a = await ask(talk.length == 1 ? [...pictures.map(pic), { type: "text", text: last.text }] : last.text, { system: TEACH_PROMPT, max: 6000, think: true, tries: 1, patience: 90000, before: talk.slice(0, -1).map((m, i) => ({ role: m.role, content: i ? m.text : [...pictures.map(pic), { type: "text", text: m.text }] })) }); usd += a.usd; ms += a.ms; return a.text; }, lesson, parse); return { ...v, usd, ms }; }
export async function readPanel(image, w, h) { const a = await ask([pic(image), { type: "text", text: "Read this panel." }], { system: PANEL_PROMPT }); let v; try { v = checkPanel(parse(a.text), w, h); } catch (e) { v = { ok: false, why: [e.message] }; } return { ...v, ms: a.ms, usd: a.usd }; }
export async function readScreen(image, want) { const a = await ask([pic(image), { type: "text", text: `Read this screen. The customer wants: ${String(want ?? "").replace(/[^\p{L}\p{N} ]/gu, " ").slice(0, 60)}` }], { system: SCREEN_PROMPT }); let v; try { v = checkScreen(parse(a.text)); } catch (e) { v = { ok: false, why: [e.message] }; } return { ...v, ms: a.ms, usd: a.usd }; }
export async function readLines(image) { const a = await ask([pic(image), { type: "text", text: "Read this display." }], { system: LINES_PROMPT, max: 300, tries: 1 }); let v; try { v = checkLines(parse(a.text)); } catch { v = { lines: [], sure: false }; } return { ...v, ms: a.ms, usd: a.usd }; }
export async function readDisplay(image, words = false, lights = false) { const a = await ask([pic(image), { type: "text", text: "Read this display." }], { system: lights ? LIGHTS_PROMPT : DISPLAY_PROMPT, max: 120, tries: 1 }); let v; try { v = (words ? checkText : checkDisplay)(parse(a.text)); } catch { v = { text: "", sure: false }; } return { ...v, ms: a.ms, usd: a.usd }; }
export async function readLabels(image) { const a = await ask([pic(image), { type: "text", text: "Read each numbered picture." }], { system: LABELS_PROMPT, max: 600 }); let labels = null; try { const v = parse(a.text).labels; if (Array.isArray(v)) labels = v.slice(0, 60).map(x => String(x ?? "").slice(0, 30)); } catch {} return { labels, ms: a.ms, usd: a.usd }; }
