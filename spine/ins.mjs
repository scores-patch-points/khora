// khora/spine/ins.mjs — INS (Existence · Generate): signs, meaning, record.
// The third operator of khora's read: instantiate what the read makes exist. One action per grain, in helix order:
//   INS·Ground  signs    instantiate the read: parse rows as signs (UD rows + karaka labels), each row addressed
//   INS·Figure  meaning  instantiate each sentence's meaning: who-did-what (referents found from rows)
//   INS·Pattern record   compose the reading (rows + referents + coverage), test it (every row labelled), no pharos write
// Pure orchestration over khora's own organs; the priors come from KHORA_PRIORS_DIR or the native/priors door, a missing
// model is a typed gap (no_parser_prior). Persistence (weave) stays in the gate (native/the-fold/pharos-gate.mjs), not the spine.
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { analyse, loadModel } from "../../Zenodotus/native/adapters/text/english-parser.js";
import { karakaRows } from "../../Zenodotus/native/adapters/text/karaka-total.mjs";
import { referentsInOrder } from "../../Zenodotus/native/adapters/text/referents-in-order.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PRIORS_HOME = process.env.KHORA_PRIORS_DIR ?? path.join(HERE, "..", "..", "janus", "priors");
const modelPath = (name) => path.join(PRIORS_HOME, name);
const haveModel = (name) => { try { return fs.existsSync(modelPath(name)); } catch { return false; } };

/** parseOf(forms, language) -> { rows } | { gap } — INS·Ground. Rows as signs: UD parse + karaka label on every row. */
export async function parseOf(forms, language = "eng") {
  const modelFile = language === "eng" ? "parser-eng-ewt.json" : null;
  if (!modelFile || !haveModel(modelFile)) return { gap: { gap: "no_parser_prior", language, tried: modelFile ? [modelPath(modelFile)] : [] } };
  const model = loadModel(JSON.parse(fs.readFileSync(modelPath(modelFile), "utf8")));
  const rows = analyse(model, forms.map(String));
  const labeled = karakaRows(rows, { stem: language });
  return { rows: labeled };
}

/** meaningOf(labeledRows, order = 0) -> { referents, ... } — INS·Figure. Who-did-what: beings found from rows. */
export function meaningOf(labeledRows, order = 0) {
  return referentsInOrder([{ order, rows: labeledRows ?? [] }]);
}

/** recordOf(labeledRows, referents) -> { rows, referents, coverage, gaps } — INS·Pattern. The reading composed and
 *  tested: every row carries exactly one panini label (total by construction; karaka is set only for the nine
 *  participant roles, null for kriya/vibhakti/etc.), referents addressable, gaps typed. No log write. */
export function recordOf(labeledRows, referents) {
  const rows = labeledRows ?? [];
  const coverage = rows.length ? rows.filter((r) => r.panini).length / rows.length : 0;
  const gaps = [];
  if (!rows.length) gaps.push({ gap: "no_rows" });
  if (coverage < 1) gaps.push({ gap: "unlabeled_rows", coverage });
  return { rows, referents: referents ?? null, coverage, gaps };
}
