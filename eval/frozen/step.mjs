#!/usr/bin/env node
// step.mjs: KHORA'S STEP IN THE FROZEN READING CHECK. The reader leaves its reads of a fixed set of texts on a log (`panini.frozen_read`: its records, and the text as it cuts it into sentences and
// words); this rebuilds each sentence's rows from the records, finds who takes part, and writes `khora.frozen_probe` { read, probe: "spine", value: blob }, one for each read that asks for it and has no
// answer. The cut is the reader's own and stands in the value as it came. It loads no other part; the hub starts it.
//   node eval/frozen/step.mjs <logdir>          env: PHAROS_LIB (the log library's module; no default)
import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url"; import { rowsFromEot } from "../../spine/perceive.mjs"; import { beingsOf } from "../../spine/beings.mjs";
const dir = process.argv[2]; if (!dir || !process.env.PHAROS_LIB) { console.error("refused: set PHAROS_LIB, and name the log's folder"); process.exit(2); }
const P = await import(process.env.PHAROS_LIB), KIND = "khora.frozen_probe", h = P.open("khora", { dir: path.resolve(dir), writer: "khora", members: false }), all = P.entries(h), json = (b) => JSON.parse(P.getBlob(h, b).toString("utf8"));
if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: "EVA·Figure" } });
let commit = null; try { commit = execFileSync("git", ["-C", path.dirname(fileURLToPath(import.meta.url)), "rev-parse", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { /* not a checkout with git: the entry names no commit */ }
const done = new Set(all.filter((e) => e.kind === KIND).map((e) => e.body.read)); let n = 0;
for (const e of all) { if (e.kind !== "panini.frozen_read" || !e.body.wanted.includes("spine") || done.has(e.id)) continue; let value; const cut = json(e.body.cut);
  try { const rows = json(e.body.records).map((r, order) => ({ order, rows: rowsFromEot(r) })); value = cut.threw ?? { sentences: cut.sentences, words: cut.words, rows, beings: beingsOf(rows) }; } catch (x) { value = { threw: x?.name ?? "Error", code: x?.code ?? null, message: String(x?.message ?? x) }; }
  P.weave(h, { cell: "EVA·Figure", kind: KIND, addr: `frozen:${e.body.id}:spine`, of: [e.id], body: { read: e.id, probe: "spine", commit, value: P.putBlob(h, Buffer.from(JSON.stringify(value))) } }); n++; }
console.log(JSON.stringify({ khora: "spine", wrote: n }));
