// What the person said, as one of a few things By Ear can do. Anything else is null and it asks again.
const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" "), TENS = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
// "twenty five" -> 25, "oh five" -> 0 5, "2:30" -> 2 30
function numbers(t) {
  const out = []; let tens = false;
  for (const w of t.split(" ")) {
    const n = /^\d+$/.test(w) ? +w : w == "oh" ? 0 : TENS[w] ?? (ONES.includes(w) ? ONES.indexOf(w) : null);
    if (n == null) { out.push(w); tens = false; } else if (tens && n > 0 && n < 10) { out[out.length - 1] += n; tens = false; } else { out.push(n); tens = !!TENS[w]; }
  }
  return out;
}
export const MAX = 30 * 60;                        // nobody needs half an hour in a microwave by voice alone
export function seconds(text) {
  let t = " " + text.toLowerCase().replace(/\ba couple( of)? minutes\b/, "2 minutes").replace(/\b(three quarters|3 quarters) of a minute\b/, "45 seconds").replace(/\b(a|one|1) quarter of a minute\b/, "15 seconds").replace(/\b(an|one|1) hour\b/, "60 minutes").replace(/\b(?:a|one) hundred(?: and)? (twenty|thirty|forty|fifty|ten)\b/, (_, w) => 100 + ({ ten: 10 }[w] ?? TENS[w])).replace(/\b(?:a|one) hundred\b/, "100").replace(/[-:]/g, " ").replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim() + " ", more = 0;
  if (/ (and|or) a half /.test(t)) { if (!/ minutes? /.test(t)) return null; more = 30; t = t.replace(/ and a half /, " "); }
  t = t.replace(/ half a minute | half minute /, " 30 seconds ").replace(/ (a|an) minute /, " 1 minute ").replace(/ and /g, " ").replace(/ mins? /g, " minutes ").replace(/ secs? /g, " seconds ").replace(/ minute /g, " minutes ").replace(/ second /g, " seconds ");
  const n = numbers(t.trim()), num = n.filter(v => typeof v == "number"), im = n.indexOf("minutes"), is = n.indexOf("seconds");
  if (!num.length || num.length > 3 || n.includes("hundred")) return null;
  if (im > 0) { const m = n[im - 1], rest = n.slice(im + 1).filter(v => typeof v == "number"); if (typeof m != "number" || num.length > 2 || rest.length > 1 || rest[0] > 59 || (num.length == 2 && !rest.length)) return null; return m * 60 + (rest[0] ?? 0) + more; }
  if (is > 0) return num.length == 1 ? num[0] : null;
  if (num.length == 3) return num[1] == 0 && num[2] < 10 ? num[0] * 60 + num[2] : null;   // two oh five
  if (num.length == 2) return num[1] < 60 && num[1] > 9 || / \d{1,2} 0\d /.test(t) ? num[0] * 60 + num[1] : null;
  return num[0] > 99 && num[0] < 10000 && num[0] % 100 < 60 ? Math.floor(num[0] / 100) * 60 + num[0] % 100 : null;   // 230
}
export const asGoal = s => String(Math.floor(s / 60) * 100 + s % 60);
// What to set another machine to: a number for a thermostat, one of the choices for a washer
export function choice(text, panel) {
  if (panel.kind == "step") { const n = numbers(" ".concat(text.toLowerCase().replace(/[^a-z0-9 ]/g, " ")).replace(/\s+/g, " ").trim()).filter(v => typeof v == "number"); return n.length == 1 && n[0] >= (panel.min ?? 0) && n[0] <= (panel.max ?? 999) ? String(n[0]) : null; }
  const w = " " + text.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ") + " ", hit = (panel.options || []).filter(o => w.includes(" " + o.toLowerCase() + " ") || w.includes(" " + o.toLowerCase().replace(/s$/, "") + " ")); return hit.length == 1 ? hit[0] : null;
}
export function understand(text, panel = null) {
  const t = " " + String(text ?? "").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9: ]/g, " ").replace(/\s+/g, " ").trim() + " ", has = r => r.test(t);
  if (t.trim() == "") return null;
  if (has(/ (stop|cancel|quiet|pause) /)) return { do: "stop" };
  if (has(/ (no|nope|nah|not|dont|never|wait|but|hold on) /)) return { do: "no" };
  if (has(/ (find|look|scan) /)) return { do: "find" };
  if (has(/ (repeat|pardon) | say (that|it) | what did you say | sorry |^ (again|what|one more time|come again) $/)) return { do: "again" };
  if (has(/ (keys|buttons) /) && has(/ (read|what|which|tell|list) /)) return { do: "keys" };
  if (has(/ (display|screen|clock|readout) | (what does|whats) it say | what time | how much time /)) return { do: "display" };
  if (has(/ (help|what can) /)) return { do: "help" };
  if (panel?.kind) { const g = choice(t, panel); if (g) return { do: "set", goal: g }; }
  const s = panel?.kind ? null : seconds(t); if (s != null) return s < 1 ? null : s > MAX ? { do: "long" } : { do: "time", goal: asGoal(s) };
  if (/^ (?:(?:yes|yeah|yep|yup|sure|ok|okay|alright|please|go|go ahead|start|start it|do it|thats right|right|correct) )+$/.test(t)) return { do: "yes" };   // the whole sentence, nothing looser
  return null;
}
// "2:30" as clips: Two, thirty
export function spoken(time) { const [m, s] = time.split(":").map(Number), n = v => v < 10 ? String(v) : "n" + v; return m && s ? s < 10 ? [n(m), "oh", n(s)] : [n(m), n(s)] : m ? [n(m), m == 1 ? "minute" : "minutes"] : [n(s), "seconds"]; }
// The keys in reading order, row by row
export function rows(panel) { const out = []; for (const [k, b] of Object.entries(panel.keys).sort((a, b) => a[1][1] - b[1][1])) { const r = out.at(-1); if (r && Math.abs(r.y - b[1]) < b[3] * .6) r.k.push([k, b[0]]); else out.push({ y: b[1], k: [[k, b[0]]] }); } return out.map(r => r.k.sort((a, b) => a[1] - b[1]).map(v => v[0])); }
