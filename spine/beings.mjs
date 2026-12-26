// khora/spine/beings.mjs — INS·Figure, the first half: WHAT COUNTS AS ONE participant (arithmetic: units), in any language.
//
// The competence, stated without a language: a thing is admitted when it TAKES PART in what a sentence says. It is one when
//   (a) a word stands in a participant relation of a predicate (subject, object, indirect object, oblique, nominal dependent,
//       apposition, the one addressed): the word heads that participant, whatever its word class says;
//       A noun, a name or a pronoun is one wherever it hangs (joined to another, heading its sentence, inside a compound), unless it is only a piece of a longer name; so is a word that says whose
//       ("his", in the languages that hang it as a determiner), and a word that points at a place or a time ("there", "then", "where").
//   (b) a finite verb carries a person of its own and no word in the sentence stands as its subject: the participant is there
//       unwritten, carried by the verb (its person and number are the verb's). A helper verb (an auxiliary or a copula) hangs under
//       the predicate it helps, and the subject hangs there too: its subject is looked for among the predicate's dependents as well,
//       so "it is heavy" has one participant and "is heavy" alone carries an unwritten one.
//       A verb whose language marks no person on it carries one too when nobody is told as its subject and it is not a bare or joined form: person null, unknown.
// Nothing here reads a capital letter, a spelling, a word list or a language's name. What it reads is the rows the language's
// codec gave (UD: upos, feats, head, deprel): the codec is the language habit (Panini / the codec home); this is khora's ability.
// It admits; it does not link. Which mentions are one being is janus's work, and the belief that they are is Penelope's.
//
// Declared, not tuned: the relation list is UD's own inventory of nominal participant relations (de Marneffe et al. 2021, core
// and non-core nominal dependents); the excluded word classes are UD's function-word and modifier classes. A sentence whose rows
// carry no relation (a bare read) admits nothing and is a typed gap.

/** UD's nominal participant relations (base names; a subtype such as nsubj:pass or obl:agent counts as its base). */
export const PARTICIPANT_RELATIONS = Object.freeze(["nsubj", "obj", "iobj", "obl", "nmod", "appos", "vocative", "expl", "dislocated"]);
/** word classes that never head a participant: they relate or modify, they are not one. */
export const NEVER_A_PARTICIPANT = Object.freeze(["ADP", "ADV", "AUX", "CCONJ", "SCONJ", "PART", "INTJ", "PUNCT", "SYM", "X", "_"]);

const base = (d) => String(d ?? "").split(":")[0];
const featsOf = (f) => { const o = {}; if (!f || f === "_") return o; if (typeof f === "object") return { ...f }; for (const kv of String(f).split("|")) { const [k, v] = kv.split("="); if (k) o[k] = v; } return o; };
const ROLE = new Set(PARTICIPANT_RELATIONS), NEVER = new Set(NEVER_A_PARTICIPANT), SUBJECT = new Set(["nsubj", "csubj"]), HELPER = new Set(["aux", "cop"]);
/** relations of a word that is only a piece of another word or a helper to it: never one of its own */
const PIECE = new Set(["flat", "fixed", "goeswith", "case", "mark", "cc", "punct", "aux", "cop", "clf", "reparandum"]), NOMINAL = new Set(["NOUN", "PROPN", "PRON"]);
/** does this word stand for one? off its class, features and relation */
function standsForOne(r, rel, F, kids) {
  const type = F.PronType ?? "";
  if (ROLE.has(rel) && !NEVER.has(r.upos) && !(r.upos === "VERB" && F.VerbForm === "Fin")) return true;
  if (NOMINAL.has(r.upos)) return !PIECE.has(rel);
  if (r.upos === "DET" && (F.Poss === "Yes" || F.Person || type.includes("Prs") || type.includes("Rel"))) return true;
  if (r.upos === "X") return ROLE.has(rel);
  if (r.upos === "ADV") return type === "Dem" || type === "Rel";
  return ["NUM", "ADJ", "DET"].includes(r.upos) && ["conj", "root"].includes(rel) && kids.some((k) => k.upos === "DET");
}

/**
 * beingsOf(sentences) → { mentions, gaps }
 *   sentences: [{ order, rows }] with UD rows ({ id, form, upos, feats, head, deprel })
 *   mentions:  [{ order, id, kind: "written" | "unwritten", relation, person, number, gender, form }]
 *              kind "unwritten": id is the verb that carries it
 */
export function beingsOf(sentences) {
  const mentions = [], gaps = [];
  for (const s of sentences ?? []) {
    const rows = Array.isArray(s?.rows) ? s.rows : [];
    if (!rows.length) continue;
    if (rows.every((r) => !r.deprel || r.deprel === "_")) { gaps.push({ gap: "no_relations", order: s.order, detail: "a bare read: no relation says who takes part" }); continue; }
    const kids = new Map();
    for (const r of rows) { const a = kids.get(r.head); if (a) a.push(r); else kids.set(r.head, [r]); }
    for (const r of rows) {
      const rel = base(r.deprel), F = featsOf(r.feats);
      if (standsForOne(r, rel, F, kids.get(r.id) ?? []))
        mentions.push({ order: s.order, id: r.id, kind: "written", relation: r.deprel, person: F.Person ?? null, number: F.Number ?? null, gender: F.Gender ?? null, form: r.form });
      const subjectUnder = (id) => (kids.get(id) ?? []).some((k) => SUBJECT.has(base(k.deprel)));
      const unsaid = F.VerbForm === "Fin" && F.Person ? !subjectUnder(r.id) && !(HELPER.has(rel) && subjectUnder(r.head)) : r.upos === "VERB" && !F.Person && (!F.VerbForm || F.VerbForm === "Fin") && F.Mood !== "Imp" && !HELPER.has(rel) && !subjectUnder(r.id);
      if (unsaid)
        mentions.push({ order: s.order, id: r.id, kind: "unwritten", relation: F.Voice === "Pass" ? "nsubj:pass" : "nsubj", person: F.Person ?? null, number: F.Number ?? null, gender: null, form: r.form });
    }
  }
  return { mentions, gaps };
}
