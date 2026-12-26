// khora/spine/admit.mjs — INS·Figure: WHO TAKES PART, with the language's habit where one is kept. khora's ability is beings.mjs (what takes part in a
// predication; the subject a verb carries). Which words a language counts as mentions is a habit, learned from marked trees by the reader, with khora's own
// judgment as one of its clues. The habit and what reads it are the reader's: khora loads neither. She ASKS on the log and takes the answer off it:
//   khora.to_admit   (INS·Figure)  what she wants weighed: the sentences' rows and her own rule's mentions, two blobs, resting on the read they came from
//   panini.admitted  (INS·Figure)  the reader's answer (its chain/admit-read.mjs): the mentions, and the habit they were admitted by; or the gap, that it keeps none
//                                  for the language; or `refused`, when a kept habit could not be read as its manifest says. That is a refusal here too, never a quiet fall back
// Whoever runs the instance starts khora's step, the reader's, and khora's again (perceive-read.mjs --habits). Where nobody asks: khora's own rule alone, and the typed gap no_admission_habit.
import { beingsOf } from "./beings.mjs";
import { docOf } from "./record.mjs";
export const ASK = "khora.to_admit", ANSWER = "panini.admitted", CELL = "INS·Figure";

/** ownRule(language, detail) → khora's own rule alone (beings.mjs), with the typed gap that says no habit was used. It loads nothing. (The default detail keeps its old wording, so that what she writes is the same bytes) */
export const ownRule = (language, detail = "PANINI_HABITS_DIR is not set: khora's own rule") => ({ habit: null, admit: (sentences) => { const out = beingsOf(sentences); return { mentions: out.mentions, gaps: out.gaps.concat({ gap: "no_admission_habit", language, detail }) }; } });
/** admitterFor(language) → ownRule: the name the callers that hand khora a text know. A habit is not reached this way any more, only by the log */
export const admitterFor = async (language) => ownRule(language);

/** askAdmission({ P, h }, { sentences, language, of }) → the ask on the log, woven once: which of these words are mentions? `of`: the read they came from */
export function askAdmission({ P, h }, { sentences, language, of }) {
  if (!P.hasKind(h, ASK)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${ASK}`, body: { name: ASK, cell: CELL } });
  const blob = (x) => P.putBlob(h, Buffer.from(JSON.stringify(x))), own = beingsOf(sentences).mentions;
  return P.weave(h, { cell: CELL, kind: ASK, addr: `to_admit:${of}`, of: [of], body: { language, doc: docOf(sentences), sentences: blob(sentences.map(({ order, rows }) => ({ order, rows }))), mentions: blob(own) } });
}
/** askedFor(entries, of) → the standing ask about this read and the reader's newest answer to it, each null where there is none */
export function askedFor(entries, of, gone = new Set()) {
  let ask = null, answer = null; for (const e of entries) if (e.kind === ASK && e.by === "khora" && !gone.has(e.id) && e.of?.includes(of)) ask = e;
  if (ask) for (const e of entries) if (e.kind === ANSWER && e.by === "panini" && !gone.has(e.id) && e.body.ask === ask.id && !(answer?.at > e.at)) answer = e;
  return { ask, answer };
}
/** admitterOf({ P, h }, ask, answer) → { admit(sentences) → { mentions, gaps }, habit: { sha256, treebank, licence } | null }: the answer, for the very sentences that were asked about */
export function admitterOf({ P, h }, ask, answer) {
  const b = answer.body; if (b.refused) throw new Error(`the reader refused to admit by a habit: ${b.refused}`);
  if (!b.habit) return ownRule(ask.body.language, b.gap ?? "the reader keeps no habit for this language");
  const mentions = JSON.parse(P.getBlob(h, b.mentions).toString("utf8"));
  return { habit: b.habit, admit: (sentences) => { if (docOf(sentences) !== ask.body.doc) throw new Error("the reader answered for other sentences than these"); return { mentions, gaps: beingsOf(sentences).gaps }; } };
}
