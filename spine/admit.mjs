// khora/spine/admit.mjs — INS·Figure: WHO TAKES PART, with the language's habit where one is kept. khora's ability is beings.mjs (what takes part in a
// predication; the subject a verb carries). Which words a language counts as mentions is a habit, learned in Panini (scripts/admission.mjs) with
// khora's own judgment as one of its clues; khora asks for it by language and says on the record which one it used, or that it had none.
//   PANINI_HABITS_DIR   the folder of kept habits (<corpus>/MANIFEST.json, one gzipped file per habit); PANINI_HOME  the Panini checkout that reads them
// No folder named: khora's own rule alone, and the typed gap no_admission_habit. A folder named but no habit for the language: the same gap.
// A habit that cannot be read as the manifest says (missing, bytes changed, two for one language) is a refusal, never a quiet fall back.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { beingsOf } from "./beings.mjs";

/** ownRule(language, detail) → khora's own rule alone (beings.mjs), with the typed gap that says no habit was used. It loads nothing: a step that folds the log alone uses this one */
export const ownRule = (language, detail = "PANINI_HABITS_DIR is not set: khora's own rule") => ({ habit: null, admit: (sentences) => { const out = beingsOf(sentences); return { mentions: out.mentions, gaps: out.gaps.concat({ gap: "no_admission_habit", language, detail }) }; } });

/** admitterFor(language, { habitsDir, paniniHome }) → { admit(sentences) → { mentions, gaps }, habit: { sha256, treebank, licence } | null } */
export async function admitterFor(language, { habitsDir = process.env.PANINI_HABITS_DIR, paniniHome = process.env.PANINI_HOME } = {}) {
  const alone = (detail) => ownRule(language, detail);
  if (!habitsDir) return ownRule(language);
  if (!existsSync(habitsDir)) throw new Error(`habits folder not found at ${habitsDir}: learn them with Panini's scripts/who-learn.mjs, or unset PANINI_HABITS_DIR`);
  const kept = readdirSync(habitsDir).map((d) => path.join(habitsDir, d, "MANIFEST.json")).filter(existsSync)
    .flatMap((m) => JSON.parse(readFileSync(m, "utf8")).filter((e) => e.habit === "admission" && e.code === language).map((e) => ({ ...e, at: path.join(path.dirname(m), e.file) })));
  if (!kept.length) return alone(`no admission habit for ${language} in the habits folder`);
  if (kept.length > 1) throw new Error(`${kept.length} admission habits for ${language}: ${kept.map((e) => e.treebank).join(", ")}; keep one in PANINI_HABITS_DIR`);
  const [e] = kept, bytes = readFileSync(e.at), sha = createHash("sha256").update(bytes).digest("hex");
  if (sha !== e.sha256) throw new Error(`${e.file}: sha256 differs from its manifest`);
  const reader = paniniHome && path.join(paniniHome, "scripts", "admission.mjs");
  if (!reader || !existsSync(reader)) throw new Error("a habit is kept but Panini is not found: set PANINI_HOME to a Panini checkout");
  const { admission } = await import(pathToFileURL(reader).href);
  const h = admission(beingsOf).load(JSON.parse(gunzipSync(bytes).toString("utf8")));
  return {
    habit: { sha256: sha, treebank: e.treebank, licence: e.licence },
    admit: (sentences) => ({ mentions: h.admit(sentences, "m").map(({ entry, row, takes, ...m }) => ({ ...m, id: +row, takes })), gaps: beingsOf(sentences).gaps }),
  };
}
