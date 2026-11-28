#!/usr/bin/env node
// eval/ocr-reread/build-region-prior.mjs <dir of born-digital PDFs> <out.json> --giver "<who and what>"
// A REGIONAL PRIOR for the rereading: the forms a register uses and what follows what, counted from the text layers of documents of that register that are in NO test split. Counts only; the output is derived
// from third parties' text and is not committed (its size and hash are recorded in the run's FREEZE).
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { tokensOf } from "../../native/the-fold/ocr-reread.mjs";
const [dir, out] = process.argv.slice(2), giver = process.argv[process.argv.indexOf("--giver") + 1], A = new Map([["’", "'"], ["‘", "'"], ["`", "'"]]), norm = (s) => [...s].map((c) => A.get(c) ?? c).join("").toLowerCase();
const forms = {}, pairs = {}; let tokens = 0, documents = 0;
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".pdf")).sort()) { const text = execFileSync("pdftotext", [path.join(dir, f), "-"], { maxBuffer: 256e6 }).toString("utf8"); documents++; let prev = null;
  for (const t of tokensOf(text)) { const k = norm(t.core); if (!k) { prev = null; continue; } forms[k] = (forms[k] ?? 0) + 1; tokens++; if (prev) { (pairs[prev] ??= {})[k] = (pairs[prev][k] ?? 0) + 1; } prev = k; } }
fs.writeFileSync(out, JSON.stringify({ schema: "RegionFormPrior@1", giver, documents, tokens, forms, pairs })); console.log({ documents, tokens, forms: Object.keys(forms).length, contexts: Object.keys(pairs).length });
