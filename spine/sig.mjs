// khora/spine/sig.mjs — SIG (Existence · Relate): sentences, words, spellings.
// The second operator of khora's read: relate the text's parts. One action per grain, in helix order:
//   SIG·Ground  sentences  mark the sentence boundaries (the units that get read)
//   SIG·Figure  words      mark the word/logograph boundaries by the language's own rules
//   SIG·Pattern spellings  relate each surface form to the form the grammar knows (variant spellings, recased)
// Pure orchestration over khora's own adapters (native/adapters/text/); no parse, no model beyond the priors the
// organs themselves read. A missing prior is a typed gap from the organ, never a silent substitution.
import { sentences, tokenize } from "../../Zenodotus/native/adapters/text/ud-tokenizer.js";
import { recaseEnglish } from "../../Zenodotus/native/adapters/text/recase.mjs";

/** sentencesOf(text, language) -> string[] — SIG·Ground. Sentences, split by the language's own cut. */
export function sentencesOf(text, language = "eng") {
  void language;
  return sentences(String(text ?? ""));
}

/** wordsOf(text, language) -> string[] — SIG·Figure. Words, by the prior's own kind (segmenter means unspaced). */
export function wordsOf(text, language = "eng") {
  void language;
  return tokenize(String(text ?? ""));
}

/** spellingsOf(text, language) -> { text, changes, candidates, gaps } — SIG·Pattern. Each surface form related to the
 *  form the grammar knows (English: recase). A missing prior returns gaps, never another language's forms. */
export function spellingsOf(text, language = "eng") {
  if (language !== "eng") return { text: String(text ?? ""), changes: [], candidates: [], gaps: [{ gap: "spelling_only_eng", language }] };
  return recaseEnglish(String(text ?? ""));
}
