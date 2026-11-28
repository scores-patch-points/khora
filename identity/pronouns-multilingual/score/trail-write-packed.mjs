// trail-write-packed.mjs <lang> — PREREG-ROUND34 ADDENDUM-1: khora's two steps on the trail in the PACKED form, for every document of COREFUD_FILE, into the pharos log $PHAROS_LOG under $PHAROS (set PHAROS_FORMAT=phb for the binary log).
// Step 1: the-fold/pharos-fold.mjs writeMarks leaves one text-marks entry and a blob per document (no text, no JSON rows). Step 2: writeFoldReferents folds each from its marks, opened against the document's text (held here by the scorer's own key
// file, standing in for the source), and leaves text-referents. With --again only step 2 runs. Prints counts, milliseconds and the bytes touched of the bytes the backward questions could have read.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const W = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.."); const { parseCorefUD } = await import("../fra/lib-corefud.mjs");
const { writeMarks, writeFoldReferents } = await import(W + "/native/the-fold/pharos-fold.mjs"); const { sha16 } = await import(W + "/native/the-fold/pharos-reading.mjs");
const lang = process.argv[2] ?? "eng", log = process.env.PHAROS_LOG, dir = process.env.PHAROS; if (!log || !dir || !process.env.COREFUD_FILE) { console.error("usage: COREFUD_FILE=<conllu> PHAROS=<dir> PHAROS_LOG=<name> node trail-write-packed.mjs <lang> [--again]"); process.exit(2); }
const docs = parseCorefUD(process.env.COREFUD_FILE), texts = new Map(docs.map((d) => { const t = d.sents.map((s) => s.text).join(" "); return [sha16(t), t]; })), out = { log, format: process.env.PHAROS_FORMAT ?? "jsonl", documents: 0, chars: 0, rows: 0, packBytes: 0 };
if (!process.argv.includes("--again")) { const t0 = performance.now(); for (const [, text] of texts) { const r = await writeMarks(text, { language: lang, log, dir, codec: { clitics: process.env.FOLD_CLITICS === "1", lexicon: process.env.FOLD_LEXICON === "1" } }); if (r.gap) { console.error(JSON.stringify(r)); process.exit(1); } out.documents++; out.chars += text.length; out.rows += r.rows; out.packBytes += r.bytes; } out.encodeMs = Math.round(performance.now() - t0); }
const t1 = performance.now();
out.compact = process.env.TRAIL_COMPACT === "1";
out.fold = await writeFoldReferents({ log, dir, language: lang, only: [...texts.keys()], textOf: (sha) => texts.get(sha) ?? null, kinds: process.env.FOLD_KINDS ? JSON.parse(process.env.FOLD_KINDS) : null, compact: process.env.TRAIL_COMPACT === "1" });   // TRAIL_COMPACT=1 (ADDENDUM-2): the referents as a Referents@1 blob, the held spectrum not stored
out.foldMs = Math.round(performance.now() - t1); out.logBytes = fs.readdirSync(dir).reduce((n, f) => n + fs.statSync(path.join(dir, f)).size, 0);
console.log(JSON.stringify(out));
