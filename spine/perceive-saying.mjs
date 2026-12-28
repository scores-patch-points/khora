#!/usr/bin/env node
// khora/spine/perceive-saying.mjs — A SAYING IS PERCEIVED OFF THE LOG (owner, 2026-12-25: "repos should never call each other and all just write to an instances shared
// pharos"). The reader writes each sentence of a saying as it read it alone (`panini.sentence_read`, with `saying` and `n`); Penelope writes what each is for and what a word never
// met is taken for (`penelope.before`, resting on that read). Khôra takes both off the log and perceives each sentence through her one door (perceive.mjs): the text held,
// the observation, the sentences and who takes part. She loads no reader and no other part, and is handed nothing but the log's folder and which saying to fold.
//   perceiveSaying({ dir, saying, pharos })                      every read of that saying that no text of hers rests on yet, in the saying's order; run again it adds nothing
//   node spine/perceive-saying.mjs <logdir> perceive <saying>    the same, once, as her own step
//   node spine/perceive-saying.mjs --stay                        the same for every line `{ "dir", "stage": "perceive", "saying" }` on stdin; answers one line each:
//                                                                `{ "done": true }` or `{ "refused": true, "why" }`. The line names what to fold and carries no hand-off.
// env: PHAROS_LIB (the log library's module) or PHAROS_REPO (its checkout); no default.
// The observation is the one the instance's door wrote before this step existed (the act and what a word was taken for inside it): only what the text held rests on (`of`)
// is new, the read and Penelope's entry. TYPED GAP: she admits by her own rule alone and says so (no_admission_habit), as perceive-read.mjs does.
import { existsSync, realpathSync } from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath, pathToFileURL } from "node:url";
import { perceive } from "./perceive.mjs";
import { ownRule } from "./admit.mjs";
import { openReadingLog } from "./record.mjs";
import { startleSaying } from "./startle.mjs";

/** perceiveSaying({ dir, saying, pharos }) → [{ read, ...perceive's answer }] for the reads of that saying not yet perceived */
export async function perceiveSaying({ dir, saying, pharos = null }) {
  if (!saying) throw new TypeError("perceiveSaying: which saying (the id of its entry on the log) is needed");
  const { P, h } = await openReadingLog({ dir, pharos }), all = P.entries(h), gone = P.takenBack(all);
  const reads = all.filter((e) => e.kind === "panini.sentence_read" && e.body.saying === saying && !gone.has(e.id)).sort((a, b) => a.body.n - b.body.n);
  const before = new Map(all.filter((e) => e.kind === "penelope.before" && e.body.saying === saying && !gone.has(e.id)).map((e) => [e.body.read, e]));
  const done = new Set(all.filter((e) => e.kind === "held_text").flatMap((e) => e.of ?? [])), out = [];
  for (const e of reads) {
    if (done.has(e.id)) continue;
    const b = before.get(e.id); if (!b) throw new Error(`sentence ${e.body.n} of the saying has no penelope.before on the log: what it is for was not written, so it is not taken in`);
    const bytes = P.getBlob(h, e.body.records); if (!bytes) throw new Error(`the records of sentence ${e.body.n} are not in the log`);
    const records = JSON.parse(bytes.toString("utf8")); records.forEach((r, i) => { const t = b.body.taken?.[i]; if (t) r.taken = t; });
    const got = await perceive({ dir, text: e.body.text, source: e.body.source, language: e.body.language, codec: e.body.codec, admitter: ownRule(e.body.language), pharos: P, act: b.body.act, from: [e.id, b.id],
      reading: { eot: records, gaps: e.body.detail ?? (e.body.gaps ?? []).map((gap) => ({ gap })) } }); out.push({ read: e.id, ...got });
    // SIG·Pattern: the kind of signal this sentence is, recognized from the reader's marks (what it is for, the asking mark's lemma, the language) and how many of
    // that kind the log already holds: a kind noticed, and habituation when the same kind keeps coming. Provisional, counted, never a verdict.
    const m = records[0]?.meaning ?? { nodes: [], markers: [] }, ask = [...new Set([...m.nodes, ...m.markers].filter((n) => (n.feats ?? []).some((f) => (f.name === "PronType" || f.name === "PartType") && f.value === "Int")).map((n) => String(n.lemma ?? "")))].sort();
    const kind = `${b.body.act}:${ask.length ? ask.join("+") : "-"}:${e.body.language ?? "und"}`, kAddr = `signal_kind:${saying}:${e.body.n}`, now = P.entries(h);
    if (!now.some((x) => x.kind === "khora.signal_kind" && x.addr === kAddr)) {
      if (!P.hasKind(h, "khora.signal_kind")) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:khora.signal_kind", body: { name: "khora.signal_kind", cell: "SIG·Pattern" } });
      const seen = now.filter((x) => x.kind === "khora.signal_kind" && x.body.kind === kind && x.body.saying !== saying).length;
      P.weave(h, { cell: "SIG·Pattern", kind: "khora.signal_kind", addr: kAddr, of: [got.observation], body: { saying, observation: got.observation, act: b.body.act, language: e.body.language ?? "und", kind, asks: ask, seen, repeated: seen > 0 } });
    }
  }
  return out;
}

// HER STAGE AND WHAT IT NEEDS, hers to say (`--watch <logdir>`: she takes it up whenever the log holds what it needs, and nobody tells her; pharos lib/tend.mjs reads the marks)
export const STAGES = Object.freeze([{ stage: "perceive", needs: ["penelope.before"] }, { stage: "startle", needs: ["reader.heard"], optional: "a change of language is not noticed:" }]);
async function watch(fold) {
  const at = process.env.PHAROS_LIB.startsWith("file:") ? process.env.PHAROS_LIB : pathToFileURL(path.resolve(process.env.PHAROS_LIB)).href;
  const P = await import(at), { tend } = P; let over = false; process.stdin.resume(); process.stdin.on("end", () => { over = true; });
  await tend({ P, dir: path.resolve(process.argv[3]), part: "khora", stages: STAGES, fold, stop: () => over }); process.exit(0);
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) { // run as a command, by whatever path
  const fold = async ({ dir, stage, saying }) => { if (stage !== "perceive" && stage !== "startle") throw new Error(`khôra has no stage "${stage}"`); if (!dir) throw new Error("no log folder named");
    if (stage === "startle") { const { P, h } = await openReadingLog({ dir: path.resolve(dir) }); startleSaying({ P, h, saying }); return; }
    await perceiveSaying({ dir: path.resolve(dir), saying }); };
  if (process.argv[2] === "--watch") await watch(fold);
  else if (process.argv[2] === "--stay") {
    for await (const line of readline.createInterface({ input: process.stdin })) { if (!line.trim()) continue; let out; try { await fold(JSON.parse(line)); out = { done: true }; } catch (e) { out = { refused: true, why: String(e?.message ?? e).slice(0, 400) }; } process.stdout.write(JSON.stringify(out) + "\n"); }
    process.exit(0); // the instance closed the line: nothing is left to fold
  } else {
    const [dir, stage, saying] = process.argv.slice(2); if (!dir || !stage || !saying) { console.error("refused: usage: node spine/perceive-saying.mjs <logdir> perceive <saying> | --stay"); process.exit(2); }
    try { await fold({ dir, stage, saying }); console.log(JSON.stringify({ done: true })); } catch (e) { console.log(JSON.stringify({ refused: true, why: String(e?.message ?? e).slice(0, 400) })); process.exit(2); }
  }
}
