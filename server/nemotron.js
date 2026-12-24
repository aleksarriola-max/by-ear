// NVIDIA Nemotron 3.5 Super VL on Nebius Token Factory, called directly. The key stays on the server.
import { appendFileSync, mkdirSync } from "node:fs";
import { PANEL_PROMPT, DISPLAY_PROMPT, LABELS_PROMPT, LINES_PROMPT, LIGHTS_PROMPT, SCREEN_PROMPT, checkLines, checkScreen, parse, checkPanel, checkDisplay, checkText } from "../src/read.js";
const E = process.env, PRICE = [.30, .90];                    // dollars per million tokens in and out, from Nebius's model page
export const spent = { usd: 0, calls: 0 };
export const ready = () => !!E.NEBIUS_API_KEY;
export async function ask(content, { system, max = 1500, think = false } = {}) {
  if (!ready()) throw Object.assign(new Error("There is no Nebius key yet. Put it in the .env file."), { code: 503 });
  if (spent.usd >= +(E.MAX_USD || 2)) throw Object.assign(new Error("The spending limit for this run was reached."), { code: 429 });
  const body = { model: E.NEMOTRON_MODEL || "nvidia/Nemotron-3.5-Super-VL", temperature: .6, top_p: .95, max_tokens: max, messages: [...(system ? [{ role: "system", content: system }] : []), { role: "user", content }], chat_template_kwargs: { enable_thinking: think } };
  const t = performance.now(), r = await fetch((E.NEBIUS_URL || "https://api.tokenfactory.nebius.com/v1") + "/chat/completions", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + E.NEBIUS_API_KEY }, body: JSON.stringify(body), signal: AbortSignal.timeout(+(E.TIMEOUT_MS || 30000)) });
  const ms = Math.round(performance.now() - t), text = await r.text();
  if (!r.ok) throw Object.assign(new Error(`Nebius answered ${r.status}: ${text.slice(0, 300)}`), { code: 502, status: r.status });
  const d = JSON.parse(text), u = d.usage || {}, usd = ((u.prompt_tokens || 0) * PRICE[0] + (u.completion_tokens || 0) * PRICE[1]) / 1e6;
  spent.usd += usd; spent.calls++;
  mkdirSync("out", { recursive: true }); appendFileSync("out/usage.jsonl", JSON.stringify({ at: new Date().toISOString(), ms, in: u.prompt_tokens, out: u.completion_tokens, usd }) + "\n");
  return { text: d.choices?.[0]?.message?.content ?? "", ms, usd, usage: u };
}
const pic = url => ({ type: "image_url", image_url: { url } });
export async function readPanel(image, w, h) { const a = await ask([pic(image), { type: "text", text: "Read this panel." }], { system: PANEL_PROMPT }); let v; try { v = checkPanel(parse(a.text), w, h); } catch (e) { v = { ok: false, why: [e.message] }; } return { ...v, ms: a.ms, usd: a.usd }; }
export async function readScreen(image, want) { const a = await ask([pic(image), { type: "text", text: `Read this screen. The customer wants: ${String(want ?? "").replace(/[^\p{L}\p{N} ]/gu, " ").slice(0, 60)}` }], { system: SCREEN_PROMPT }); let v; try { v = checkScreen(parse(a.text)); } catch (e) { v = { ok: false, why: [e.message] }; } return { ...v, ms: a.ms, usd: a.usd }; }
export async function readLines(image) { const a = await ask([pic(image), { type: "text", text: "Read this display." }], { system: LINES_PROMPT, max: 300 }); let v; try { v = checkLines(parse(a.text)); } catch { v = { lines: [], sure: false }; } return { ...v, ms: a.ms, usd: a.usd }; }
export async function readDisplay(image, words = false, lights = false) { const a = await ask([pic(image), { type: "text", text: "Read this display." }], { system: lights ? LIGHTS_PROMPT : DISPLAY_PROMPT, max: 120 }); let v; try { v = (words ? checkText : checkDisplay)(parse(a.text)); } catch { v = { text: "", sure: false }; } return { ...v, ms: a.ms, usd: a.usd }; }
export async function readLabels(image) { const a = await ask([pic(image), { type: "text", text: "Read each numbered picture." }], { system: LABELS_PROMPT, max: 600 }); let labels = null; try { const v = parse(a.text).labels; if (Array.isArray(v)) labels = v.slice(0, 60).map(x => String(x ?? "").slice(0, 30)); } catch {} return { labels, ms: a.ms, usd: a.usd }; }
