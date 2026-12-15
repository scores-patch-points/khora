// khora/spine/sig.mjs — SIG (Existence · Relate): sentences, words, spellings.
// The second operator of khora's read: relate the text's parts. One action per grain, in helix order:
//   SIG·Ground  sentences  mark the sentence boundaries (the units that get read)
//   SIG·Figure  words      mark the word/logograph boundaries by the language's own rules
//   SIG·Pattern spellings  relate each surface form to the form the grammar knows (variant spellings, recased)
// Pure orchestration over the codec's organs, handed in by the caller (needs.mjs); no parse, no model. A missing prior is a
// typed gap from the organ, never a silent substitution.
import { organ } from "./needs.mjs";

/** sentencesOf(text, language, organs) -> string[] — SIG·Ground. Sentences, split by the language's own cut. */
export function sentencesOf(text, language = "eng", organs) {
  void language;
  return organ(organs, "sentences")(String(text ?? ""));
}

/** wordsOf(text, language, organs) -> string[] — SIG·Figure. Words, by the prior's own kind (segmenter means unspaced). */
export function wordsOf(text, language = "eng", organs) {
  void language;
  return organ(organs, "tokenize")(String(text ?? ""));
}

/** spellingsOf(text, language, organs) -> { text, changes, candidates, gaps } — SIG·Pattern. Each surface form related to the
 *  form the grammar knows (English: recase). A missing prior returns gaps, never another language's forms. */
export function spellingsOf(text, language = "eng", organs) {
  if (language !== "eng") return { text: String(text ?? ""), changes: [], candidates: [], gaps: [{ gap: "spelling_only_eng", language }] };
  return organ(organs, "recaseEnglish")(String(text ?? ""));
}
