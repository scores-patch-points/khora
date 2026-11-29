// trail-write.mjs <lang> — PREREG-ROUND33 ADDENDUM-1: khora's two steps on the trail, for every document of COREFUD_FILE, into the pharos log $PHAROS_LOG under $PHAROS.
// Step 1 (the encoding): the-fold/pharos-reading.mjs writeReading leaves the text, its cuts and its rows. Step 2 (the fold): the-fold/pharos-fold.mjs writeFoldReferents reads those three kinds from the log and leaves
// text-referents (the named beings from the rows; pronouns by the presence rung with the canonical options). No reader door runs. With --again the fold step alone is run a second time (the reuse check). Prints counts and times.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const W = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.."); const { parseCorefUD } = await import("../fra/lib-corefud.mjs");
const { writeReading } = await import(W + "/native/the-fold/pharos-reading.mjs"); const { writeFoldReferents } = await import(W + "/native/the-fold/pharos-fold.mjs");
const lang = process.argv[2] ?? "eng", log = process.env.PHAROS_LOG, dir = process.env.PHAROS; if (!log || !dir || !process.env.COREFUD_FILE) { console.error("usage: COREFUD_FILE=<conllu> PHAROS=<dir> PHAROS_LOG=<name> node trail-write.mjs <lang> [--again]"); process.exit(2); }
const out = { log, documents: 0, chars: 0 };
if (!process.argv.includes("--again")) { const docs = parseCorefUD(process.env.COREFUD_FILE); const t0 = performance.now(); for (const doc of docs) { const text = doc.sents.map((s) => s.text).join(" "); const r = await writeReading(text, { language: lang, log, dir }); if (r.gap) { console.error(JSON.stringify(r)); process.exit(1); } out.documents++; out.chars += text.length; } out.encodeMs = Math.round(performance.now() - t0); }
// FOLD_KINDS (PREREG-ROUND34): the kinds of referent the fold nominates beyond names and he/she
const t1 = performance.now(); out.fold = await writeFoldReferents({ log, dir, language: lang, kinds: process.env.FOLD_KINDS ? JSON.parse(process.env.FOLD_KINDS) : null }); out.foldMs = Math.round(performance.now() - t1); console.log(JSON.stringify(out));
