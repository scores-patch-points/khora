// native/organs/text-place.mjs — a text placed in its document, and context windows (binder A.3, A.4).
// Rule PLACE@1. Pure: no reading, no log, no clock, no file; randomness only createSeededRng with the seed the
// caller names. The runner (cli/text-acts.mjs) reads the entries and weaves the results; this file only decides.
//
//   text-place  INS·Figure  addr place:<sha16(text)>            of [text-source, text-acts of the text, text-acts of the document]
//               body { rule, text, document, at, occurrences, sentences, mentions, acts, unmatched, gap }
//   context     INS·Figure  addr context:<sha16(text)>:<k>      of [context-request, text-place]
//               body { text, document, k, sentences, whole, mentions, acts }
//
// Nothing is judged here: where a text sits, which of its mentions and acts the document's reading also has,
// and which sentences a window covers. Whether two texts say the same thing is not Khora's to write.
//
// Choices where the contract is silent:
//   - an empty text is never placed (the empty string occurs everywhere): at null, gap "not-in-document".
//   - `unmatched` counts the TEXT's unpaired mentions and acts; with `at` null every one of them is unpaired.
//   - an act's offset is its head row's offset (acts carry no offset of their own); a row with no offset is unpaired.
//   - deranged mode: the pairs are shifted by the dealt `at` (a plain shift, whichever search placed the dealt text);
//     `occurrences` is the dealt text's own count when the caller passes it (`dealtOccurrences`), else 1, or 0 when
//     the dealt text was not found.
//   - contextOf throws on a k that is neither a non-negative integer nor "whole"; toContext screens requests first.
import { sha16 } from "./text-reading.mjs";
import { createSeededRng, shuffled } from "../kernel/rng.js";

export const PLACE_RULE = "PLACE@1";
export const PLACE_KIND = "text-place";
export const PLACE_CELL = "INS·Figure";
export const CONTEXT_KIND = "context";

export const placeAddr = (text) => `place:${sha16(text)}`;
export const contextAddr = (text, k) => `context:${sha16(text)}:${k}`;

const HEX_ADDR = /^text:([0-9a-f]{16})$/;
const hexOf = (addr) => (typeof addr === "string" && HEX_ADDR.test(addr) ? addr.slice(5) : null);
const bodyOf = (x) => (x && typeof x === "object" && x.body && typeof x.body === "object" ? x.body : x);
const isWs = (ch) => /\s/.test(ch);

// every run of whitespace becomes one space; starts[j] and ends[j] give the original span of collapsed char j,
// idxOf[i] the collapsed char of original index i (idxOf[n] = the collapsed length).
function collapse(str) {
  const n = str.length, starts = [], ends = [], idxOf = new Array(n + 1);
  let s = "", inRun = false;
  for (let i = 0; i < n; i += 1) {
    if (isWs(str[i])) {
      if (inRun) { idxOf[i] = s.length - 1; ends[s.length - 1] = i + 1; continue; }
      inRun = true; idxOf[i] = s.length; starts.push(i); ends.push(i + 1); s += " ";
    } else {
      inRun = false; idxOf[i] = s.length; starts.push(i); ends.push(i + 1); s += str[i];
    }
  }
  idxOf[n] = s.length;
  return { s, starts, ends, idxOf };
}

function matchesIn(hay, needle) {
  let first = -1, count = 0, from = 0;
  for (;;) {
    const p = hay.indexOf(needle, from);
    if (p < 0) break;
    if (first < 0) first = p;
    count += 1; from = p + needle.length;
  }
  return { first, count };
}

const NOT_FOUND = Object.freeze({ at: null, occurrences: 0, mode: null, offsetIn: () => null });

/**
 * locate(text, document) -> { at, occurrences, mode: "exact"|"collapsed"|null, offsetIn(int) }.
 * A.3 step 1: the first occurrence of text in document; failing that, the same search with every whitespace run
 * collapsed to one space in both, mapped back to the original offsets; failing that, at null.
 * offsetIn(i) is the document offset of text offset i (null outside 0..text.length).
 */
export function locate(text, document) {
  if (typeof text !== "string" || typeof document !== "string" || text.length === 0) return NOT_FOUND;
  const exact = matchesIn(document, text);
  if (exact.first >= 0) {
    const at = [exact.first, exact.first + text.length];
    return { at, occurrences: exact.count, mode: "exact", offsetIn: (i) => (Number.isInteger(i) && i >= 0 && i <= text.length ? at[0] + i : null) };
  }
  const t = collapse(text), d = collapse(document);
  if (t.s.length === 0) return NOT_FOUND;
  const found = matchesIn(d.s, t.s);
  if (found.first < 0) return NOT_FOUND;
  const p = found.first, L = t.s.length;
  const at = [d.starts[p], d.ends[p + L - 1]];
  const offsetIn = (i) => {
    if (!Number.isInteger(i) || i < 0 || i > text.length) return null;
    const j = t.idxOf[i];
    if (j >= L) return at[1];
    return d.starts[p + j] ?? null;
  };
  return { at, occurrences: found.count, mode: "collapsed", offsetIn };
}

/**
 * sentencesOf(docRows, docOffsets, at) -> [s0, s1] | null. A.3 step 2: the sentence of the first aligned document row
 * whose offset is at least at[0], and of the last aligned row whose offset is less than at[1]; null when `at` is null
 * or no aligned row lies inside it.
 */
export function sentencesOf(docRows, docOffsets, at) {
  if (!Array.isArray(at) || !Array.isArray(docRows) || !Array.isArray(docOffsets)) return null;
  const n = Math.min(docRows.length, docOffsets.length);
  const aligned = (i) => Number.isFinite(docOffsets[i]);
  let first = -1, last = -1;
  for (let i = 0; i < n; i += 1) if (aligned(i) && docOffsets[i] >= at[0]) { first = i; break; }
  for (let i = n - 1; i >= 0; i -= 1) if (aligned(i) && docOffsets[i] < at[1]) { last = i; break; }
  if (first < 0 || last < 0 || first > last) return null;
  return [docRows[first].s, docRows[last].s];
}

/**
 * pairsOf(textActs, docActs, textRows, docRows, textOffsets, docOffsets, loc) -> { mentions, acts, unmatched }.
 * A.3 step 3. Mention pair [m, dm]: m has headAt, dm has headAt, dm.headAt[0] = loc.offsetIn(m.headAt[0]) and the keys
 * are equal. Act pair [a, da]: the same on the head rows' offsets and `pred`. Never guessed: the rest are counted.
 */
export function pairsOf(textActs, docActs, textRows, docRows, textOffsets, docOffsets, loc) {
  const tb = bodyOf(textActs) ?? {}, db = bodyOf(docActs) ?? {};
  const tm = tb.mentions ?? [], ta = tb.acts ?? [], dm = db.mentions ?? [], da = db.acts ?? [];
  const mentions = [], acts = [];
  if (loc && Array.isArray(loc.at) && typeof loc.offsetIn === "function") {
    const dmAt = new Map();
    for (const x of dm) if (Array.isArray(x.headAt)) dmAt.set(x.headAt[0], x);
    for (const m of tm) {
      if (!Array.isArray(m.headAt)) continue;
      const to = loc.offsetIn(m.headAt[0]);
      const hit = to === null ? undefined : dmAt.get(to);
      if (hit && hit.key === m.key) mentions.push([m.m, hit.m]);
    }
    const rowOff = (offs, rows, i) => (Number.isInteger(i) && i >= 0 && i < (rows?.length ?? 0) && Number.isFinite(offs?.[i]) ? offs[i] : null);
    const daAt = new Map();
    for (const x of da) { const o = rowOff(docOffsets, docRows, x.head); if (o !== null) daAt.set(o, x); }
    for (const a of ta) {
      const o = rowOff(textOffsets, textRows, a.head);
      if (o === null) continue;
      const to = loc.offsetIn(o);
      const hit = to === null ? undefined : daAt.get(to);
      if (hit && hit.pred === a.pred) acts.push([a.a, hit.a]);
    }
  }
  return { mentions, acts, unmatched: { mentions: tm.length - mentions.length, acts: ta.length - acts.length } };
}

/**
 * placeOf({ text, document, textActs, docActs, textRows, docRows, textOffsets, docOffsets }, { seed, dealtAt, dealtOccurrences })
 * -> the body of one text-place. text and document are the strings; textActs and docActs are text-acts bodies.
 * With `seed` the text is placed at the dealt text's `at` (dealtAt) and `document`, `docActs`, `docRows`, `docOffsets`
 * are the dealt text's document's; the rule then names the mode.
 */
export function placeOf(input, { seed, dealtAt, dealtOccurrences } = {}) {
  const { text, document, textActs, docActs, textRows, docRows, textOffsets, docOffsets } = input;
  const deranged = seed !== undefined && seed !== null;
  let loc, occurrences;
  if (deranged) {
    const at = Array.isArray(dealtAt) ? [dealtAt[0], dealtAt[1]] : null;
    loc = at ? { at, offsetIn: (i) => (Number.isInteger(i) && i >= 0 ? at[0] + i : null) } : NOT_FOUND;
    occurrences = at ? (Number.isInteger(dealtOccurrences) ? dealtOccurrences : 1) : 0;
  } else {
    loc = locate(text, document);
    occurrences = loc.occurrences;
  }
  const at = loc.at;
  const pairs = at
    ? pairsOf(textActs, docActs, textRows, docRows, textOffsets, docOffsets, loc)
    : pairsOf(textActs, docActs, textRows, docRows, textOffsets, docOffsets, null);
  return {
    rule: deranged ? `${PLACE_RULE}:deranged:${seed}` : PLACE_RULE,
    text: `text:${sha16(text)}`,
    document: `text:${sha16(document)}`,
    at,
    occurrences,
    sentences: at ? sentencesOf(docRows, docOffsets, at) : null,
    mentions: pairs.mentions,
    acts: pairs.acts,
    unmatched: pairs.unmatched,
    gap: at ? null : "not-in-document",
  };
}

/**
 * derange([{ addr, text }], { seed }) -> { [addr]: addr }. The items sorted by address and dealt a seeded derangement:
 * createSeededRng({ seed, purpose: "place-derange" }), redrawn until no item is dealt itself or an item with the same
 * string. Reproducible from the seed and the set of items (their order in the argument does not matter).
 * Throws when no such deal exists (fewer than two distinct strings, or too lopsided a set).
 */
export function derange(items, { seed } = {}) {
  const sorted = [...items].sort((a, b) => (a.addr < b.addr ? -1 : a.addr > b.addr ? 1 : 0));
  if (sorted.length === 0) return {};
  const rng = createSeededRng({ seed, purpose: "place-derange" });
  const cap = 20000;
  for (let draw = 0; draw < cap; draw += 1) {
    const deal = shuffled(sorted, rng);
    if (sorted.every((x, i) => deal[i].addr !== x.addr && deal[i].text !== x.text)) {
      const out = {};
      sorted.forEach((x, i) => { out[x.addr] = deal[i].addr; });
      return out;
    }
  }
  throw new RangeError(`derange: no deal found in ${cap} draws for ${sorted.length} items (a text cannot be dealt itself or a text with its own string)`);
}

const byAddr = (entries = []) => { const m = new Map(); for (const e of entries) if (e && typeof e.addr === "string") m.set(e.addr, e); return m; };
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * toPlace(sources, actsEntries, placeEntries) -> { todo, skipped }. Every text-source whose text and document both have
 * a text-acts and whose text has no text-place yet, once per place address (the source with the least document address).
 * A source that is malformed is skipped with its reason; one still waiting for text-acts is left out, not skipped.
 * todo item: { source, addr, textAddr, documentAddr, textActs, documentActs }.
 */
export function toPlace(sources = [], actsEntries = [], placeEntries = []) {
  const acts = byAddr(actsEntries), have = new Set(placeEntries.map((e) => e?.addr));
  const todo = [], skipped = [], seen = new Set();
  const ordered = [...sources].sort((a, b) => cmp(String(a?.addr), String(b?.addr)) || cmp(String(a?.body?.document), String(b?.body?.document)));
  for (const e of ordered) {
    const t = hexOf(e?.body?.text), d = hexOf(e?.body?.document);
    if (!t || !d) { skipped.push({ addr: e?.addr ?? null, why: "bad-source" }); continue; }
    if (e.addr !== `source:${t}`) { skipped.push({ addr: e.addr ?? null, why: "source-addr-mismatch" }); continue; }
    const addr = `place:${t}`;
    if (have.has(addr) || seen.has(addr)) continue;
    const textActs = acts.get(`acts:${t}`), documentActs = acts.get(`acts:${d}`);
    if (!textActs || !documentActs) continue;
    seen.add(addr);
    todo.push({ source: e, addr, textAddr: e.body.text, documentAddr: e.body.document, textActs, documentActs });
  }
  return { todo, skipped };
}

const validK = (k) => k === "whole" || (Number.isInteger(k) && k >= 0);

/**
 * contextOf(request, place, docActs) -> body | null. A.4: for k an integer, the document sentences
 * [max(0, s0 - k), min(S - 1, s1 + k)]; for "whole", all of them; and the indexes of the document's mentions and acts
 * whose sentence lies in that range. S = docActs.sentences. null when place.at is null (or, for an integer k, when
 * the place found no sentence). request, place and docActs may be entries or their bodies.
 */
export function contextOf(request, place, docActs) {
  const rq = bodyOf(request) ?? {}, pl = bodyOf(place) ?? {}, da = bodyOf(docActs) ?? {};
  if (!validK(rq.k)) throw new RangeError(`contextOf: k must be a non-negative integer or "whole", got ${JSON.stringify(rq.k)}`);
  if (!Array.isArray(pl.at)) return null;
  const S = Number.isInteger(da.sentences) ? da.sentences : 0;
  let from, to;
  if (rq.k === "whole") { from = 0; to = S - 1; }
  else {
    if (!Array.isArray(pl.sentences) || S < 1) return null;
    from = Math.max(0, pl.sentences[0] - rq.k);
    to = Math.min(S - 1, pl.sentences[1] + rq.k);
  }
  const inRange = (x) => Number.isInteger(x?.s) && x.s >= from && x.s <= to;
  return {
    text: rq.text ?? pl.text,
    document: pl.document,
    k: rq.k,
    sentences: [from, to],
    whole: from === 0 && to === S - 1,
    mentions: (da.mentions ?? []).filter(inRange).map((x, i) => x.m ?? i),
    acts: (da.acts ?? []).filter(inRange).map((x, i) => x.a ?? i),
  };
}

/**
 * toContext(requests, places, contexts) -> { todo, skipped }. Every context-request whose text has a text-place and
 * which has no context yet, once per context address. A request with a bad k, or whose place has `at` null (or, for an
 * integer k, no sentences), is skipped with its reason; one whose place is not yet written is left out.
 * todo item: { request, place, addr, textAddr, documentAddr, documentActsAddr, k }.
 */
export function toContext(requests = [], places = [], contexts = []) {
  const placed = byAddr(places), have = new Set(contexts.map((e) => e?.addr));
  const todo = [], skipped = [], seen = new Set();
  const ordered = [...requests].sort((a, b) => cmp(String(a?.addr), String(b?.addr)));
  for (const e of ordered) {
    const k = e?.body?.k, t = hexOf(e?.body?.text);
    if (!t) { skipped.push({ addr: e?.addr ?? null, why: "bad-request" }); continue; }
    if (!validK(k)) { skipped.push({ addr: e?.addr ?? null, why: "bad-k" }); continue; }
    const addr = `context:${t}:${k}`;
    if (have.has(addr) || seen.has(addr)) continue;
    const place = placed.get(`place:${t}`);
    if (!place) continue;
    const pb = place.body ?? {};
    if (!Array.isArray(pb.at)) { skipped.push({ addr, why: "not-placed" }); continue; }
    if (k !== "whole" && !Array.isArray(pb.sentences)) { skipped.push({ addr, why: "no-sentences" }); continue; }
    const d = hexOf(pb.document);
    if (!d) { skipped.push({ addr, why: "bad-place" }); continue; }
    seen.add(addr);
    todo.push({ request: e, place, addr, textAddr: e.body.text, documentAddr: pb.document, documentActsAddr: `acts:${d}`, k });
  }
  return { todo, skipped };
}
