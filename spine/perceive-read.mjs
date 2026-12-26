#!/usr/bin/env node
// khora/spine/perceive-read.mjs — A READ ON THE LOG IS PERCEIVED. The reader writes what it read as an entry of its own (`panini.read`: the EOT records of one text, as a
// blob); khôra takes that entry off the log and perceives it through the one door (perceive.mjs): the text held, the observation, the sentences and who takes part.
// She loads no reader and no other part: the read reaches her as an entry, and the text she holds rests (`of`) on it.
//   perceiveRead(e, { P, h, dir, admitter })   one read entry (her member on a shared log answers with this: pharos-member.mjs)
//   perceiveReads({ dir, pharos })             every read on the log that no observation of hers descends from yet; run again it adds nothing
//   node spine/perceive-read.mjs <logdir>      the same, as her own step: started by whoever runs the instance, after the reader's step
//   node spine/perceive-read.mjs <logdir> --habits     by the language's admission habit: the first run asks the reader which words are mentions (admit.mjs), the reader's
//                                              chain/admit-read.mjs answers, and the next run perceives by the answer. A read whose ask has no answer yet waits, and says so
// env for the command: PHAROS_LIB (the log library's module) or PHAROS_REPO (its checkout); no default.
// Without --habits she admits by her own rule alone, and says so on the record (no_admission_habit).
import { existsSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { perceive, rowsFromEot } from "./perceive.mjs";
import { admitterOf, askAdmission, askedFor, ownRule } from "./admit.mjs";
import { openReadingLog } from "./record.mjs";

/** perceiveRead(e, { P, h, dir, admitter }) → perceive's answer, or { quiet } when the read's records are not in the log. `e` is a `panini.read` entry. */
export async function perceiveRead(e, { P, h, dir, admitter = null }) {
  const bytes = P.getBlob(h, e.body.records), source = e.body.source;
  if (!bytes) return { quiet: "the read's records are not in the log" };
  const records = JSON.parse(bytes.toString("utf8"));
  const text = records.map((r) => r.surface?.text ?? "").join(" ");
  return perceive({ dir, text, source, language: e.body.language, codec: e.body.codec ?? "panini:readDocument", admitter: admitter ?? ownRule(e.body.language), pharos: P, from: [e.id],
    read: async () => ({ eot: records, gaps: (e.body.gaps ?? []).map((gap) => ({ gap })) }) });
}

/** one read's sentences, as perceive.mjs makes them of the records */
const sentencesOf = (bytes) => JSON.parse(bytes.toString("utf8")).map((r, order) => ({ order, text: r.surface.text, rows: rowsFromEot(r) }));

/** perceiveReads({ dir, pharos, habits }) → [{ read, ...perceive's answer }]: the newest read of each address that nothing of hers descends from yet, in the log's order.
 *  With `habits`: { read, asked } where the reader was just asked which words are mentions, { read, waits } where it has not answered, and perceive's answer where it has */
export async function perceiveReads({ dir, pharos = null, habits = false } = {}) {
  const { P, h } = await openReadingLog({ dir, pharos }), all = P.entries(h), gone = P.takenBack(all), byId = new Map(all.map((e) => [e.id, e])), done = new Set(), newest = new Map();
  for (const e of all) if (e.kind === "observation" && !gone.has(e.id)) for (const id of byId.get(e.body.held)?.of ?? []) done.add(id);
  for (const e of all) if (e.kind === "panini.read" && !gone.has(e.id) && !(newest.get(e.addr)?.at > e.at)) newest.set(e.addr, e);
  const out = [];
  for (const e of newest.values()) if (!done.has(e.id)) {
    let admitter = null;
    if (habits) { const { ask, answer } = askedFor(all, e.id, gone), bytes = ask ? null : P.getBlob(h, e.body.records);
      if (bytes) { const sentences = sentencesOf(bytes); if (sentences.length) { out.push({ read: e.id, asked: askAdmission({ P, h }, { sentences, language: e.body.language, of: e.id }).id }); continue; } }
      if (ask && !answer) { out.push({ read: e.id, waits: ask.id }); continue; }
      if (answer) admitter = admitterOf({ P, h }, ask, answer); }
    out.push({ read: e.id, ...(await perceiveRead(e, { P, h, dir, admitter })) });
  }
  return out;
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) { // run as a command, by whatever path
  const [dir, how] = process.argv.slice(2); if (!dir || (how && how !== "--habits")) { console.error("refused: usage: node spine/perceive-read.mjs <logdir> [--habits]"); process.exit(2); }
  try { const out = await perceiveReads({ dir: path.resolve(dir), habits: how === "--habits" });
    for (const o of out) console.log(JSON.stringify(o.asked ? { khora: "asked which words are mentions", read: o.read, ask: o.asked } : o.waits ? { khora: "waits for the reader's answer", read: o.read, ask: o.waits } : o.quiet ? { khora: "quiet", read: o.read, why: o.quiet } : { khora: "perceived", read: o.read, doc: o.doc, sentences: o.sentences, mentions: o.admitted, gaps: [...new Set(o.gaps)] }));
    if (!out.length) console.log(JSON.stringify({ khora: "nothing new", why: "every read on this log is already perceived, or the reader wrote none" }));
  } catch (e) { console.error(`refused: ${String(e?.message ?? e)}`); process.exit(2); }
}
