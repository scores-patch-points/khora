// eval/lang-chat/run.mjs: the ONE run of PREREG-LANG-CHAT.md. Usage: KHORA_PRIORS_DIR=... node eval/lang-chat/run.mjs > RESULTS-RAW.json
import fs from "node:fs"; import { makeLangThread } from "../../native/chat/thread-lang.mjs";
const items = JSON.parse(fs.readFileSync(new URL("./items.json", import.meta.url), "utf8"));
const fold = (x) => { let o = ""; for (const ch of String(x ?? "").normalize("NFD")) { const c = ch.codePointAt(0); if (c < 0x300 || c > 0x36f) o += ch; } return o.toLowerCase().replace(/[.?!]+$/, "").trim(); };   // regex-ok: trailing punctuation of an answer span, not language
const threads = items.map(() => null);
for (let i = 0; i < items.length; i++) { const t = await makeLangThread({ lang: items[i].lang }); if (t.gap) throw new Error(`no parser for ${items[i].lang}`); await t.say(items[i].doc); threads[i] = t; }
const grade = (r, gold) => (r.type === "answer" ? (gold !== null && fold(r.text) === fold(gold) ? "correct" : "wrong") : gold === null ? "correct" : "gap");
const rows = [];
for (let i = 0; i < items.length; i++) {
  const mates = items.map((x, j) => (j !== i && x.lang === items[i].lang ? j : null)).filter((j) => j !== null);
  const other = mates[(mates.findIndex((j) => j > i) + mates.length) % mates.length] ?? mates[0];   // the next document of the same language (wraps)
  for (const { q, gold } of items[i].qs) {
    const real = await threads[i].ask(q), ctl = await threads[other].ask(q);
    rows.push({ lang: items[i].lang, doc: i, q, gold, answer: real.type === "answer" ? real.text : null, gap: real.gap ?? null, real: grade(real, gold), control: grade(ctl, gold), controlAnswer: ctl.type === "answer" ? ctl.text : null });
  }
}
const tally = (f) => { const o = {}; for (const r of rows.filter(f)) { o[r.real] = (o[r.real] ?? 0) + 1; o[`control_${r.control}`] = (o[`control_${r.control}`] ?? 0) + 1; } return o; };
console.log(JSON.stringify({ n: rows.length, pooled: tally(() => true), fra: tally((r) => r.lang === "fra"), deu: tally((r) => r.lang === "deu"), spa: tally((r) => r.lang === "spa"), wrong: rows.filter((r) => r.real === "wrong"), gaps: rows.filter((r) => r.real === "gap").map((r) => ({ lang: r.lang, q: r.q, gap: r.gap })) }, null, 1));
