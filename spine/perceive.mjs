// khora/spine/perceive.mjs — ONE FRONT DOOR: plain text is read ONCE by the canonical reader, into EOT, and everything khora writes comes off that read.
//   held_text    (NUL·Ground)  the exact bytes, kept before anything is read
//   reading_failed (NUL·Figure) the reader stopped on this text, and what it said: a crash is not an empty reading. The failure still goes to the caller
//   observation  (INS·Figure)  who said it, and the EOT records of the one read
//   khora.sentence / khora.mention / khora.admission_run  (record.mjs) over rows rebuilt FROM THOSE RECORDS, never from a second parse
// A word's lemma, part of speech, features, head and relation are taken from the record's meaning layer. Its position and written form come from the
// record's surface layer (id order). Punctuation is in the surface only, so it is not among the rows: nothing downstream sees it.
// No reader is handed in: the read is what the reader wrote on the log, and the codec it names goes on the record. No gold, no file of answers.
import { depositAdmission, docOf, openReadingLog } from "./record.mjs";

const featString = (fs) => (fs?.length ? fs.map((f) => `${f.name}=${f.value}`).join("|") : "_");

/** rowsFromEot(record) → the sentence's content rows, in written order, each with its place in the sentence's text */
export function rowsFromEot(record) {
  const idOf = new Map(Object.entries(record.surface.keyOfId).map(([id, key]) => [key, Number(id)]));
  const form = new Map(record.surface.lines.map((l) => l.split("\t")).map((c) => [Number(c[0]), c[1]]));
  const span = new Map(); let at = 0;
  for (const [id, f] of [...form].sort((a, b) => a[0] - b[0])) { const i = record.surface.text.indexOf(f, at); if (i >= 0) { span.set(id, { start: i, end: i + f.length }); at = i + f.length; } }
  const { nodes, markers, arcs } = record.meaning, arc = new Map(arcs.map((a) => [a.to, a]));
  const row = (x, head, rel) => { const id = idOf.get(x.key); return { id, form: form.get(id), lemma: x.lemma, upos: x.upos, feats: featString(x.feats), head: head ? idOf.get(head) : 0, deprel: rel, ...(span.get(id) ?? {}) }; };
  return [...nodes.map((n) => row(n, arc.get(n.key)?.from ?? null, arc.get(n.key)?.rel ?? "dep")), ...markers.map((m) => row(m, m.attachedTo, m.rel))].sort((a, b) => a.id - b.id);
}

/** perceive({ dir, text, source, language, reading, codec, admitter, pharos, act, from }) → { observation, doc, sentences, admitted, gaps }
 *    act                  what the saying does, when whoever took it in can tell: "statement" (the default), "question", "request". Janus asserts only a statement
 *    from                 the ids of the log entries this text came from (a read the reader put on the log): the text held rests on them, so whoever reads the log can
 *                         go from her record back to the read it was made of
 *    pharos               the log library, when the caller hands it in (else record.mjs takes it from the environment)
 *    reading              what the reader wrote of this text, taken off the log: { eot, gaps, terms? }, or { failed }, what it said when it stopped
 *    codec                the name and hash of the parser it read with
 *    admitter             admit.mjs::admitterFor's answer */
export async function perceive({ dir, text, source, language, reading, codec, admitter, pharos, act = "statement", from = null }) {
  if (typeof source !== "string" || !source.trim()) throw new TypeError("perceive: who said it is needed (source); a text from nobody is not taken in");
  const log = await openReadingLog({ dir, pharos }), { P, h } = log;
  for (const [name, cell] of [["held_text", "NUL·Ground"], ["observation", "INS·Figure"], ["reading_failed", "NUL·Figure"]]) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const n = P.count ? P.count(h) : P.entries(h).length, bytes = Buffer.from(text, "utf8");
  const held = P.weave(h, { cell: "NUL·Ground", kind: "held_text", addr: `held:${n}`, body: { source, blob: P.putBlob(h, bytes), bytes: bytes.length }, ...(from?.length ? { of: [...from] } : {}) });
  try {
  if (reading.failed) throw new Error(reading.failed);
  // THE FRUIT OF THE POISON TREE, in commercial mode (pharos taint): a reading that rests on something non-commercial, by its own word or because the reader's entries it came from do, is left
  // out. Nothing is seen through it; what is written is that it could not be read, and why. In non-commercial mode, the default, it is seen and says so (below).
  if (typeof P.mode === "function" && P.mode() === "commercial") { const open = (x) => (typeof P.allows === "function" ? P.allows(x.licence) === "open" : false), B = from?.length && typeof (P.bound ?? P.tainted) === "function" ? (P.bound ?? P.tainted)(P.entries(h)) : new Map(), why = [...(reading.terms ?? reading.noncommercial ?? []), ...(from ?? []).flatMap((id) => B.get(id) ?? [])].filter((x) => !open(x));
    if (why.length) throw new Error(`left out in commercial mode: the reading rests on ${[...new Set(why.map((x) => x.what))].join(", ")}`); }
  const records = (reading.eot ?? []).map((r) => ({ ...r, source })), gaps = [...(reading.gaps ?? [])];
  const sentences = records.map((r, order) => ({ order, text: r.surface.text, rows: rowsFromEot(r) }));
  if (sentences.length) P.scope?.(docOf(sentences)); // a door that reads by document is told which, now that the read has named it
  const out = sentences.length ? admitter.admit(sentences) : { mentions: [], gaps: [{ gap: "no_eot" }] };
  const dep = sentences.length ? depositAdmission(log, { sentences, parser: codec, mentions: out.mentions, gaps: out.gaps, source, habit: admitter.habit }) : { doc: null, admitted: 0 };
  const observation = P.weave(h, { cell: "INS·Figure", kind: "observation", addr: `obs:${n}`, of: [held.id], body: { source, act, held: held.id, doc: dep.doc, reader: codec, language, records, gaps, ...(reading.terms?.length ? { terms: reading.terms } : reading.noncommercial?.length ? { terms: reading.noncommercial } : {}) } });   // bound by terms: a reading says what it rests on (the reader's `terms`: licence, credit, source hash), and what was seen through it says the same; what rests on this entry is worked out from the log (pharos lib/terms.mjs)
  return { observation: observation.id, doc: dep.doc, sentences: sentences.length, admitted: dep.admitted, gaps: [...gaps, ...out.gaps].map((g) => g.gap) };
  } catch (e) {
    P.weave(h, { cell: "NUL·Figure", kind: "reading_failed", addr: `failed:${n}`, of: [held.id], body: { source, reader: codec ?? null, language: language ?? null, gap: "reading_failed", why: String(e?.message ?? e).slice(0, 400) } });
    throw e;
  }
}
