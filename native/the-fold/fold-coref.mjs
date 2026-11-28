// the-fold/fold-coref.mjs: THE BEINGS A TEXT NAMES, FOLDED FROM ITS MARKS (2026-11-28). Not a read: it takes the rows a reading already left
// (pharos-reading.mjs readingRows, or the same rows unpacked from their marks by reading-pack.mjs) and says which tokens name a being and
// which names are one being. Nothing is tokenized, parsed or searched for: a mention is the tokens the parse gave a name, and its place is
// those tokens' own addresses, so no text is scanned (rows unpacked from marks take their forms from the text AT their addresses:
// reading-pack.mjs unpackRows(pack, text); rows unpacked with no text have no lemma for a name, and are refused). One pass over the rows.
//   beingsFromRows(rows) -> { beings: [{ ref, key, names, spans: [[at, end]...] }], mentions: [{ being, at, end, s }], counts }
// THE NAME SIGNAL (the read admits a being only by a name): a token the codec tagged PROPN, with the PROPN tokens joined to it as parts of
// one name (deprel flat, flat:name or compound, as the codec labelled them), taken as one contiguous run.
// ONE NAME, ONE BEING, on the codec's lemmas, never on a spelling: the same lemmas in the same order are the same being; a name whose lemmas
// are a contiguous run inside exactly ONE longer name already met is that being ("Petrova" after "Anna Petrova"), and a longer name that
// holds exactly one shorter being's name takes it over. A name that fits two beings is NOT joined to either: it is its own being and is
// counted (`ambiguous`), a line held open for whoever judges identity (penelope), not a guess.
// What it is: khora's NOMINATION of the named beings. Pronouns and descriptions are not bound here: janus lists every candidate
// (janus organs/binding-evidence.mjs) and penelope commits or holds (penelope organs/anaphor-commit.mjs).
import crypto from "node:crypto";
const PART = new Set(["flat", "flat:name", "compound"]);
const sha16 = (s) => crypto.createHash("sha256").update(s, "utf8").digest("hex").slice(0, 16);
const runIn = (short, long) => { for (let i = 0; i + short.length <= long.length; i++) { let ok = true; for (let j = 0; j < short.length; j++) if (short[j] !== long[i + j]) { ok = false; break; } if (ok) return true; } return false; };

export function beingsFromRows(rows) {
  if (!Array.isArray(rows)) throw new TypeError("beingsFromRows: rows must be the reader's rows");
  const beings = [], byKey = new Map(), mentions = []; let ambiguous = 0, unaddressed = 0;
  const admit = (lemmas, at, end, s) => {
    const key = lemmas.join("\u0001"); let b = byKey.get(key);
    if (!b) {
      const inside = beings.filter((x) => x.names.some((n) => n.length > lemmas.length && runIn(lemmas, n)));          // this name is part of a longer one already met
      const holds = inside.length ? [] : beings.filter((x) => x.names.every((n) => n.length < lemmas.length) && x.names.some((n) => runIn(n, lemmas)));   // or holds a shorter one
      const one = inside.length === 1 ? inside[0] : holds.length === 1 ? holds[0] : null;
      if (!one && (inside.length > 1 || holds.length > 1)) ambiguous++;
      b = one ?? { ref: `ref:name:${sha16(key)}`, key, names: [], spans: [] }; if (!one) beings.push(b);
      b.names.push(lemmas); byKey.set(key, b);
    }
    b.spans.push([at, end]); mentions.push({ being: b.ref, at, end, s });
  };
  let i = 0;
  while (i < rows.length) {                                   // one sentence at a time: rows of a sentence are contiguous and their ids count from 1
    let j = i; while (j < rows.length && rows[j].s === rows[i].s) j++;
    const sent = rows.slice(i, j), taken = new Set();
    const partOf = (r) => { const h = r.head > 0 ? sent[r.head - 1] : null; return r.upos === "PROPN" && PART.has(r.deprel) && h?.upos === "PROPN" ? h : null; };
    const top = (r) => { let c = r; for (let n = 0; n < 32; n++) { const h = partOf(c); if (!h) break; c = h; } return c; };
    for (const r of sent) {
      if (r.upos !== "PROPN" || taken.has(r.id) || top(r) !== r) continue;
      let lo = r.id, hi = r.id;                                 // the contiguous run of this name's own parts around its head
      while (lo > 1 && sent[lo - 2].upos === "PROPN" && top(sent[lo - 2]) === r) lo--;
      while (hi < sent.length && sent[hi].upos === "PROPN" && top(sent[hi]) === r) hi++;
      const toks = sent.slice(lo - 1, hi); for (const t of toks) taken.add(t.id);
      if (toks.some((t) => t.at == null)) { unaddressed++; continue; }
      if (toks.some((t) => t.lemma == null)) throw new TypeError("beingsFromRows: a name has no lemma: rows unpacked from marks need the text they point into (unpackRows(pack, text))");
      admit(toks.map((t) => String(t.lemma ?? "")), toks[0].at, toks.at(-1).end, r.s);
    }
    i = j;
  }
  return { beings: beings.map((b) => ({ ref: b.ref, key: b.key, names: b.names, spans: b.spans })), mentions, counts: { beings: beings.length, mentions: mentions.length, ambiguous, unaddressed } };
}
