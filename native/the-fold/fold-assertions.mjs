// the-fold/fold-assertions.mjs: WHAT THE TEXT SAYS OF A REFERENT, TYPED BY THE KĀRAKAS (2026-11-28; exploratory, not in the canonical fold).
// The owner: "It's about how much changes our understanding of a given referent ... When we say someone is a doctor, but we thought they were a pharmacist, this, in a particular frame, is very surprising. And in
// another frame, is not that surprising." and: "The kārakas should be able to encode this. Type the slots, so 'tired' after 'hungry' is a state changing and 'doctor' after 'pharmacist' is a kind being contradicted."
// adapters/text/karaka-total.mjs gives every row exactly one Pāṇinian relation. The TYPE of what is said of a referent is read off that relation and the class of the word it relates to, never off a word:
//   kind       the referent is the kartṛ of a predication (kriyā) that is a NOUN or PROPN held up by a copula (a sahāyaka child): "Maria is a pharmacist"; or a NOUN stands to it as samānādhikaraṇa (same referent, another
//              description): "Maria, a doctor". What a thing IS. Within one frame a thing has one kind at a grain: a second, different value is a kind CONTRADICTED.
//   state      the referent is the kartṛ of a predication that is an ADJ held up by a copula: "I am hungry". How a thing IS NOW. A different value later is a state CHANGING, not a contradiction.
//   quality    an ADJ stands to the referent's own noun as viśeṣaṇa: "the tired doctor". Said in passing of it.
//   acts / undergoes / receives / source / instrument   the referent is the kartṛ / karman / sampradāna / apādāna / karaṇa of a VERB predication; the value is the verb's lemma.
//   of         the referent's noun stands in sambandha to another noun (a possessor, a part): the value is the other noun's lemma.
// THE FRAME of an assertion is what the same predication says of WHEN, WHERE and WHY it holds: its adhikaraṇa, kāla and hetu participants (their lemmas) and the tense its verb or copula carries. Two kind assertions with
// different frames ("In 2010 she was a pharmacist. Now she is a doctor.") are not one slot: the kind changed across frames. With the same frame they are one slot, and the second moves it.
//   assertionsFromRows(rows, refAt, { stem }) -> [{ ref, type, value, frame, frameKey, s, at }]     refAt: Map token address -> referent id (the fold's)
//   movementOf(assertions)                    -> per referent, in order: each assertion with the bits it moved that referent's slot (kernel/bayes-surprise.js, one holograph per referent) and, for kind and state,
//                                                the verdict: first | same | contradicted (kind, same frame, another value) | changed-across-frames (kind, another frame) | changed (state, another value)
// Nothing is decided about the world: these are the READER's movements. The grain of a kind (doctor and pharmacist are both health workers) needs a kind giver and is NOT here: a typed gap, `grain: "lemma"`.
import { karakaRows } from "../adapters/text/karaka-total.mjs";
import { createHolograph, admit } from "../kernel/bayes-surprise.js";
const feat = (r, k) => { for (const p of String(r?.feats ?? "").split("|")) { const i = p.indexOf("="); if (i > 0 && p.slice(0, i) === k) return p.slice(i + 1); } return null; };
const ROLE = { "kartṛ": "acts", "karman": "undergoes", "sampradāna": "receives", "apādāna": "source", "karaṇa": "instrument" }, FRAME = new Set(["adhikaraṇa", "kāla", "hetu"]);
export function assertionsFromRows(rows, refAt, { stem = "eng" } = {}) {
  const out = []; let i = 0;   // the kārakas are read one sentence at a time (a row's head is in its own sentence)
  while (i < rows.length) { let j = i; while (j < rows.length && rows[j].s === rows[i].s) j++; const S = karakaRows(rows.slice(i, j), { stem }); i = j; const byId = new Map(S.map((r) => [r.id, r])), kids = (id) => S.filter((r) => r.head === id);
    const frameOf = (pred) => { const ks = kids(pred.id), aux = ks.find((k) => k.panini === "sahāyaka"), tense = feat(pred, "Tense") ?? feat(aux, "Tense") ?? null, parts = ks.filter((k) => FRAME.has(k.panini)).map((k) => `${k.panini}:${k.lemma}`).sort(); const frame = { tense, when_where_why: parts }; return { frame, frameKey: `${tense ?? "-"}|${parts.join(",")}` }; };
    for (const r of S) { if (r.at == null) continue; const ref = refAt.get(r.at), head = byId.get(r.head);
      if (ref && head && head.panini === "kriyā" && r.panini === "kartṛ" && kids(head.id).some((k) => k.deprel === "cop")) { const type = head.upos === "NOUN" || head.upos === "PROPN" ? "kind" : head.upos === "ADJ" ? "state" : null; if (type) { out.push({ ref, type, value: String(head.lemma), ...frameOf(head), s: r.s, at: r.at }); continue; } }
      if (ref && head && (head.upos === "VERB") && ROLE[r.panini]) out.push({ ref, type: ROLE[r.panini], value: String(head.lemma), ...frameOf(head), s: r.s, at: r.at });
      if (r.panini === "samānādhikaraṇa" && r.upos === "NOUN" && head && refAt.get(head.at)) { const pred = byId.get(head.head); out.push({ ref: refAt.get(head.at), type: "kind", value: String(r.lemma), ...(pred ? frameOf(pred) : { frame: { tense: null, when_where_why: [] }, frameKey: "-|" }), s: r.s, at: r.at }); }
      if (r.panini === "viśeṣaṇa" && r.upos === "ADJ" && head && refAt.get(head.at)) out.push({ ref: refAt.get(head.at), type: "quality", value: String(r.lemma), frame: { tense: null, when_where_why: [] }, frameKey: "-|", s: r.s, at: r.at });
      if (ref && r.panini === "sambandha" && head && (head.upos === "NOUN" || head.upos === "PROPN")) out.push({ ref, type: "of", value: String(head.lemma), frame: { tense: null, when_where_why: [] }, frameKey: "-|", s: r.s, at: r.at }); } }
  return out;
}
export function movementOf(assertions, { alpha = 1 } = {}) {
  const per = new Map(), held = new Map(), out = [];
  for (const a of [...assertions].sort((x, y) => x.at - y.at)) { const h = per.get(a.ref) ?? per.set(a.ref, createHolograph({ alpha })).get(a.ref), slot = a.type === "kind" ? `kind@${a.frameKey}` : a.type, m = admit(h, { [slot]: a.value }).perSlot[slot]; let verdict = null;
    if (a.type === "kind" || a.type === "state") { const k = `${a.ref}\\u0000${a.type}`, prev = held.get(k) ?? []; const sameFrame = prev.filter((p) => p.frameKey === a.frameKey);
      verdict = !prev.length ? "first" : prev.some((p) => p.value === a.value && (a.type === "state" || p.frameKey === a.frameKey)) ? "same" : a.type === "state" ? "changed" : sameFrame.length ? "contradicted" : prev.some((p) => p.value === a.value) ? "same" : "changed-across-frames"; held.set(k, [...prev, a]); }
    out.push({ ...a, bits: +m.bayes.toFixed(3), surprisal: +m.surprisal.toFixed(3), ...(verdict ? { verdict } : {}), grain: "lemma" }); }
  return out;
}
