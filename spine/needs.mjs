// khora/spine/needs.mjs — WHAT KHORA IS HANDED. khora stands on its own: it holds no reader of words and looks for none (nexus rule 15); her senses for music are her own (senses/, through hear.mjs). The codec is the language
// habit and belongs to whoever runs khora; khora's ability is the order of the operators over it, and admission (beings.mjs).
/** the organs a codec hands in, by the name khora calls each */
export const ORGANS = Object.freeze({
  readerFor: "(text, opts) -> { language, gap, evidence }: which language, or why none",
  sentences: "(text) -> string[]",
  tokenize: "(text) -> string[]",
  recaseEnglish: "(text) -> { text, changes, candidates, gaps }",
  loadModel: "(json) -> a parser model",
  analyse: "(model, forms) -> UD rows",
  karakaRows: "(rows, { stem }) -> the rows with their role labels",
  referentsInOrder: "([{ order, rows }]) -> who did what",
});

export class NotGiven extends Error {
  constructor(need, how) { super(`khora refused: ${need} was not given. ${how}`); this.name = "NotGiven"; this.code = "NOT_GIVEN"; this.need = need; }
}

/** the named organ of the codec the caller handed in, or a refusal that names it */
export function organ(organs, name) {
  const v = organs?.[name];
  if (typeof v !== "function") throw new NotGiven(`the codec's ${name}`, `khora holds no reader: pass an object with ${name} ${ORGANS[name]} (spine/needs.mjs)`);
  return v;
}
