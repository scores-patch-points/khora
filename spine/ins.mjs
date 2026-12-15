// khora/spine/ins.mjs — INS (Existence · Generate): signs, meaning, record.
// The third operator of khora's read: instantiate what the read makes exist. One action per grain, in helix order:
//   INS·Ground  signs    instantiate the read: parse rows as signs (UD rows + karaka labels), each row addressed
//   INS·Figure  meaning  instantiate each sentence's meaning: who-did-what (referents found from rows)
//   INS·Pattern record   compose the reading (rows + referents + coverage), test it (every row labelled), no pharos write
// Pure orchestration over the codec's organs, handed in by the caller (needs.mjs). The priors folder is handed in too
// (priorsDir, or KHORA_PRIORS_DIR: no default); a model that is not there is a typed gap (no_parser_prior). No log write.
import path from "node:path";
import fs from "node:fs";
import { organ } from "./needs.mjs";

/** parseOf(forms, language, organs, { priorsDir }) -> { rows } | { gap } — INS·Ground. Rows as signs: UD parse + karaka label on every row. */
export async function parseOf(forms, language = "eng", organs, { priorsDir = process.env.KHORA_PRIORS_DIR } = {}) {
  const modelFile = language === "eng" ? "parser-eng-ewt.json" : null;
  const at = modelFile && priorsDir ? path.join(priorsDir, modelFile) : null;
  if (!at || !fs.existsSync(at)) return { gap: { gap: "no_parser_prior", language, tried: at ? [at] : [], ...(modelFile && !priorsDir ? { detail: "no priors folder given: pass priorsDir or set KHORA_PRIORS_DIR" } : {}) } };
  const model = organ(organs, "loadModel")(JSON.parse(fs.readFileSync(at, "utf8")));
  const rows = organ(organs, "analyse")(model, forms.map(String));
  const labeled = organ(organs, "karakaRows")(rows, { stem: language });
  return { rows: labeled };
}

/** meaningOf(labeledRows, order, organs) -> { referents, ... } — INS·Figure. Who-did-what: beings found from rows. */
export function meaningOf(labeledRows, order = 0, organs) {
  return organ(organs, "referentsInOrder")([{ order, rows: labeledRows ?? [] }]);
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
