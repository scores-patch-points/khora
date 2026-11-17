// text-place.test.mjs — PLACE@1 and the context windows (organs/text-place.mjs), on hand-written texts and
// hand-written text-acts bodies. No reader, no log.
import test from "node:test";
import assert from "node:assert/strict";
import { sha16 } from "./text-reading.mjs";
import {
  PLACE_RULE, PLACE_KIND, PLACE_CELL, CONTEXT_KIND, placeAddr, contextAddr,
  locate, sentencesOf, pairsOf, placeOf, derange, toPlace, contextOf, toContext,
} from "./text-place.mjs";

// A tiny hand reading: words are runs of letters and apostrophes; a sentence ends at a period. `heads` names the words
// that head a mention and `verbs` the words that head an act (test fixture only: the real cut is text-acts').
function fixture(str, { heads = [], verbs = [] } = {}) {
  const rows = [], offsets = [], mentions = [], acts = [];
  let s = 0;
  const re = /[A-Za-z']+|\./g;
  let mt;
  while ((mt = re.exec(str))) {
    if (mt[0] === ".") { s += 1; continue; }
    const i = rows.length, key = mt[0].toLowerCase();
    rows.push({ s, id: i + 1, form: mt[0], lemma: key, upos: "X", feats: null, head: 0, deprel: "dep", key });
    offsets.push(mt.index);
    if (heads.includes(mt[0])) mentions.push({ m: mentions.length, s, head: i, key, headAt: [mt.index, mt.index + mt[0].length] });
    if (verbs.includes(mt[0])) acts.push({ a: acts.length, s, head: i, pred: key });
  }
  const sentences = s + (/[^.\s]\s*$/.test(str) ? 1 : 0);
  return { rows, offsets, body: { mentions, acts, sentences } };
}

const DOC = "The cat sat on the mat. It was happy. The dog barked loudly. Nobody heard it. The cat left.";
const HEADS = ["cat", "mat", "It", "dog", "Nobody", "it"];
const VERBS = ["sat", "was", "barked", "heard", "left"];

test("locate: exact match, first occurrence, count of non-overlapping matches, offsetIn", () => {
  const loc = locate("The cat", DOC);
  assert.equal(loc.mode, "exact");
  assert.deepEqual(loc.at, [0, 7]);
  assert.equal(loc.occurrences, 2);                     // "The cat sat" and "The cat left"
  assert.equal(loc.offsetIn(4), 4);
  assert.equal(loc.offsetIn(7), 7);
  assert.equal(loc.offsetIn(8), null);
  assert.equal(loc.offsetIn(-1), null);
  const later = locate("It was happy.", DOC);
  assert.deepEqual(later.at, [24, 37]);
  assert.equal(later.occurrences, 1);
  assert.equal(later.offsetIn(3), 27);
  assert.equal(locate("aa", "aaaa").occurrences, 2);   // non-overlapping
});

test("locate: whitespace-collapsed match keeps an offset map back to the original document", () => {
  const doc = "Intro text.\n\n  It   was\nhappy.   Then more.";
  const text = "It was happy.";
  assert.equal(doc.includes(text), false);
  const loc = locate(text, doc);
  assert.equal(loc.mode, "collapsed");
  assert.equal(loc.occurrences, 1);
  assert.deepEqual(loc.at, [15, 30]);
  assert.equal(doc.slice(...loc.at), "It   was\nhappy.");
  assert.equal(loc.offsetIn(0), 15);                    // "It"
  assert.equal(loc.offsetIn(3), doc.indexOf("was"));    // "was" after one space in the text, three in the document
  assert.equal(loc.offsetIn(7), doc.indexOf("happy"));  // "happy" after one space, a newline in the document
  assert.equal(loc.offsetIn(text.length), 30);
  // the text's own whitespace runs collapse too
  const spaced = locate("It   was\n\nhappy.", doc);
  assert.equal(spaced.mode, "collapsed");
  assert.deepEqual(spaced.at, [15, 30]);
  assert.equal(spaced.offsetIn(5), doc.indexOf("was"));
  // exact wins when it exists
  assert.equal(locate("Intro text.", doc).mode, "exact");
  // a second collapsed occurrence is counted
  assert.equal(locate("a b", "a\nb x a  b").occurrences, 2);
});

test("locate: not found, empty text and non-strings are not placed", () => {
  for (const loc of [locate("The bird flew.", DOC), locate("", DOC), locate(undefined, DOC)]) {
    assert.equal(loc.at, null);
    assert.equal(loc.occurrences, 0);
    assert.equal(loc.mode, null);
    assert.equal(loc.offsetIn(0), null);
  }
});

test("sentencesOf: first aligned row at or after at[0], last aligned row before at[1]", () => {
  const d = fixture(DOC, { heads: HEADS, verbs: VERBS });
  const at = [24, 37];                                   // "It was happy."
  assert.deepEqual(sentencesOf(d.rows, d.offsets, at), [1, 1]);
  assert.deepEqual(sentencesOf(d.rows, d.offsets, [0, DOC.length]), [0, 4]);
  assert.deepEqual(sentencesOf(d.rows, d.offsets, [10, 40]), [0, 2]);   // "on" (sentence 0) to "dog" (sentence 2)
  assert.equal(sentencesOf(d.rows, d.offsets, null), null);
  assert.equal(sentencesOf(d.rows, d.offsets, [22, 23]), null);           // only a period lies inside
  // an unaligned row (offset null) is never the first or last
  const offs = d.offsets.map((o, i) => (i < 6 ? null : o));
  assert.deepEqual(sentencesOf(d.rows, offs, [0, 37]), [1, 1]);
});

test("pairsOf and placeOf: mentions and acts paired by offset and key, the rest counted", () => {
  const doc = fixture(DOC, { heads: HEADS, verbs: VERBS });
  const text = "It was happy.";
  const t = fixture(text, { heads: ["It"], verbs: ["was"] });
  const body = placeOf({ text, document: DOC, textActs: t.body, docActs: doc.body, textRows: t.rows, docRows: doc.rows, textOffsets: t.offsets, docOffsets: doc.offsets });
  assert.equal(body.rule, PLACE_RULE);
  assert.equal(body.text, `text:${sha16(text)}`);
  assert.equal(body.document, `text:${sha16(DOC)}`);
  assert.deepEqual(body.at, [24, 37]);
  assert.equal(body.occurrences, 1);
  assert.deepEqual(body.sentences, [1, 1]);
  assert.deepEqual(body.mentions, [[0, 2]]);             // text mention 0 = doc mention 2 ("It")
  assert.deepEqual(body.acts, [[0, 1]]);                 // "was"
  assert.deepEqual(body.unmatched, { mentions: 0, acts: 0 });
  assert.equal(body.gap, null);
  assert.deepEqual(Object.keys(body), ["rule", "text", "document", "at", "occurrences", "sentences", "mentions", "acts", "unmatched", "gap"]);

  // a key that differs, or a head the document's reading did not make, stays unpaired
  const odd = { mentions: [{ ...t.body.mentions[0], key: "she" }], acts: [{ ...t.body.acts[0], pred: "is" }], sentences: 1 };
  const b2 = placeOf({ text, document: DOC, textActs: odd, docActs: doc.body, textRows: t.rows, docRows: doc.rows, textOffsets: t.offsets, docOffsets: doc.offsets });
  assert.deepEqual(b2.mentions, []);
  assert.deepEqual(b2.acts, []);
  assert.deepEqual(b2.unmatched, { mentions: 1, acts: 1 });
  const fewer = { mentions: doc.body.mentions.filter((m) => m.key !== "it" || m.s !== 1), acts: [], sentences: doc.body.sentences };
  const b3 = placeOf({ text, document: DOC, textActs: t.body, docActs: fewer, textRows: t.rows, docRows: doc.rows.slice(0, 0).concat(t.rows), textOffsets: t.offsets, docOffsets: doc.offsets });
  assert.deepEqual(b3.unmatched.mentions, 1);

  // entries may be passed for the text-acts bodies
  const b4 = placeOf({ text, document: DOC, textActs: { body: t.body }, docActs: { body: doc.body }, textRows: t.rows, docRows: doc.rows, textOffsets: t.offsets, docOffsets: doc.offsets });
  assert.deepEqual(b4.mentions, [[0, 2]]);
});

test("placeOf: a collapsed placement pairs through the offset map", () => {
  const doc = "The cat sat.\n\nIt   was\nhappy.   Then the dog left.";
  const text = "It was happy.";
  const d = fixture(doc, { heads: ["cat", "It", "dog"], verbs: ["sat", "was", "left"] });
  const t = fixture(text, { heads: ["It"], verbs: ["was"] });
  const body = placeOf({ text, document: doc, textActs: t.body, docActs: d.body, textRows: t.rows, docRows: d.rows, textOffsets: t.offsets, docOffsets: d.offsets });
  assert.deepEqual(body.at, [14, 29]);
  assert.deepEqual(body.mentions, [[0, 1]]);
  assert.deepEqual(body.acts, [[0, 1]]);
  assert.deepEqual(body.unmatched, { mentions: 0, acts: 0 });
  assert.deepEqual(body.sentences, [1, 1]);
});

test("placeOf: not in the document writes at null with a gap and counts everything unmatched", () => {
  const doc = fixture(DOC, { heads: HEADS, verbs: VERBS });
  const text = "The bird flew.";
  const t = fixture(text, { heads: ["bird"], verbs: ["flew"] });
  const body = placeOf({ text, document: DOC, textActs: t.body, docActs: doc.body, textRows: t.rows, docRows: doc.rows, textOffsets: t.offsets, docOffsets: doc.offsets });
  assert.equal(body.at, null);
  assert.equal(body.gap, "not-in-document");
  assert.equal(body.occurrences, 0);
  assert.equal(body.sentences, null);
  assert.deepEqual(body.mentions, []);
  assert.deepEqual(body.acts, []);
  assert.deepEqual(body.unmatched, { mentions: 1, acts: 1 });
});

const ITEMS = ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel"].map((w) => ({ addr: `text:${sha16(w)}`, text: w }));

test("derange: a derangement, reproducible from its seed, independent of input order", () => {
  const a = derange(ITEMS, { seed: 7 });
  assert.equal(Object.keys(a).length, ITEMS.length);
  const byAddr = new Map(ITEMS.map((x) => [x.addr, x.text]));
  for (const [from, to] of Object.entries(a)) {
    assert.notEqual(from, to);
    assert.notEqual(byAddr.get(from), byAddr.get(to));
  }
  assert.deepEqual(new Set(Object.values(a)), new Set(ITEMS.map((x) => x.addr)));   // a permutation
  assert.deepEqual(derange(ITEMS, { seed: 7 }), a);
  assert.deepEqual(derange([...ITEMS].reverse(), { seed: 7 }), a);
  const seeds = new Set([1, 2, 3, 4, 5, 6].map((s) => JSON.stringify(derange(ITEMS, { seed: s }))));
  assert.ok(seeds.size > 1, "different seeds should not all deal the same way");
  assert.deepEqual(derange([], { seed: 1 }), {});
});

test("derange: refuses a set that has no derangement, and never deals a text its own string", () => {
  assert.throws(() => derange([ITEMS[0]], { seed: 1 }), RangeError);
  const dup = [{ addr: "text:a", text: "same" }, { addr: "text:b", text: "same" }, { addr: "text:c", text: "other" }];
  assert.throws(() => derange(dup, { seed: 1 }), RangeError);
  const two = derange([{ addr: "text:a", text: "x" }, { addr: "text:b", text: "y" }], { seed: 3 });
  assert.deepEqual(two, { "text:a": "text:b", "text:b": "text:a" });
});

test("placeOf, deranged: the dealt document and at, rule names the mode, most pairs unmatched", () => {
  const doc = fixture(DOC, { heads: HEADS, verbs: VERBS });
  const text = "It was happy.";
  const t = fixture(text, { heads: ["It"], verbs: ["was"] });
  // dealt the place of "The dog barked loudly." in DOC
  const dealtAt = [38, 60];
  const body = placeOf(
    { text, document: DOC, textActs: t.body, docActs: doc.body, textRows: t.rows, docRows: doc.rows, textOffsets: t.offsets, docOffsets: doc.offsets },
    { seed: 11, dealtAt });
  assert.equal(body.rule, "PLACE@1:deranged:11");
  assert.equal(body.text, `text:${sha16(text)}`);
  assert.deepEqual(body.at, dealtAt);
  assert.equal(body.occurrences, 1);
  assert.equal(body.gap, null);
  assert.deepEqual(body.sentences, [2, 2]);
  assert.deepEqual(body.mentions, []);                   // "It" is not at offset 38 + 0 in the document
  assert.deepEqual(body.unmatched, { mentions: 1, acts: 1 });
  assert.deepEqual(Object.keys(body), ["rule", "text", "document", "at", "occurrences", "sentences", "mentions", "acts", "unmatched", "gap"]);
  // dealt a text that was itself not found: not found here too
  const none = placeOf({ text, document: DOC, textActs: t.body, docActs: doc.body, textRows: t.rows, docRows: doc.rows, textOffsets: t.offsets, docOffsets: doc.offsets }, { seed: 11, dealtAt: null });
  assert.equal(none.at, null);
  assert.equal(none.gap, "not-in-document");
  assert.equal(none.rule, "PLACE@1:deranged:11");
  // the shift rule pairs when the dealt place happens to line up
  const lined = placeOf({ text, document: DOC, textActs: t.body, docActs: doc.body, textRows: t.rows, docRows: doc.rows, textOffsets: t.offsets, docOffsets: doc.offsets }, { seed: 11, dealtAt: [24, 37] });
  assert.deepEqual(lined.mentions, [[0, 2]]);
});

// a document of six sentences, one mention and one act per sentence
const WIN_DOC = "Ann ran. Bob sat. Cy fell. Di sang. Ed hid. Flo won.";
const WIN = fixture(WIN_DOC, { heads: ["Ann", "Bob", "Cy", "Di", "Ed", "Flo"], verbs: ["ran", "sat", "fell", "sang", "hid", "won"] });
const placeAt = (s0, s1) => ({ text: "text:aaaaaaaaaaaaaaaa", document: "text:bbbbbbbbbbbbbbbb", at: [0, 1], sentences: [s0, s1] });
const req = (k) => ({ text: "text:aaaaaaaaaaaaaaaa", k });

test("contextOf: windows for k = 0, 1, 2 and whole, with the edges of the document", () => {
  assert.equal(WIN.body.sentences, 6);
  const w = (k, s0, s1) => contextOf(req(k), placeAt(s0, s1), WIN.body);
  assert.deepEqual(w(0, 2, 2), { text: "text:aaaaaaaaaaaaaaaa", document: "text:bbbbbbbbbbbbbbbb", k: 0, sentences: [2, 2], whole: false, mentions: [2], acts: [2] });
  assert.deepEqual(w(1, 2, 2).sentences, [1, 3]);
  assert.deepEqual(w(1, 2, 2).mentions, [1, 2, 3]);
  assert.deepEqual(w(2, 2, 2).sentences, [0, 4]);
  assert.deepEqual(w(2, 2, 2).acts, [0, 1, 2, 3, 4]);
  assert.equal(w(2, 2, 2).whole, false);
  // edges: the range is clipped at 0 and S - 1
  assert.deepEqual(w(1, 0, 0).sentences, [0, 1]);
  assert.deepEqual(w(2, 0, 0).sentences, [0, 2]);
  assert.deepEqual(w(1, 5, 5).sentences, [4, 5]);
  assert.deepEqual(w(2, 5, 5).mentions, [3, 4, 5]);
  assert.deepEqual(w(1, 1, 3).sentences, [0, 4]);
  assert.deepEqual(w(10, 2, 2).sentences, [0, 5]);
  assert.equal(w(10, 2, 2).whole, true);
  // whole is every sentence, wherever the text sits
  const whole = w("whole", 3, 3);
  assert.deepEqual(whole.sentences, [0, 5]);
  assert.equal(whole.whole, true);
  assert.deepEqual(whole.mentions, [0, 1, 2, 3, 4, 5]);
  assert.equal(whole.k, "whole");
  // a text covering the whole document is whole at k = 0
  assert.equal(w(0, 0, 5).whole, true);
});

test("contextOf: the ranges follow the sentence of each mention and act, not their index", () => {
  const body = { sentences: 4, mentions: [{ m: 0, s: 0 }, { m: 1, s: 0 }, { m: 2, s: 2 }, { m: 3, s: 3 }], acts: [{ a: 0, s: 1 }, { a: 1, s: 3 }] };
  const c = contextOf(req(0), placeAt(0, 0), body);
  assert.deepEqual(c.mentions, [0, 1]);
  assert.deepEqual(c.acts, []);
  const c1 = contextOf(req(1), placeAt(2, 2), body);
  assert.deepEqual(c1.sentences, [1, 3]);
  assert.deepEqual(c1.mentions, [2, 3]);
  assert.deepEqual(c1.acts, [0, 1]);
});

test("contextOf: null when the text was not placed; a bad k throws; entries are accepted", () => {
  assert.equal(contextOf(req(1), { ...placeAt(1, 1), at: null }, WIN.body), null);
  assert.equal(contextOf(req("whole"), { ...placeAt(1, 1), at: null }, WIN.body), null);
  assert.throws(() => contextOf(req(-1), placeAt(1, 1), WIN.body), RangeError);
  assert.throws(() => contextOf(req(1.5), placeAt(1, 1), WIN.body), RangeError);
  assert.throws(() => contextOf(req("all"), placeAt(1, 1), WIN.body), RangeError);
  const viaEntries = contextOf({ body: req(1) }, { body: placeAt(2, 2) }, { body: WIN.body });
  assert.deepEqual(viaEntries.sentences, [1, 3]);
  // placed, but no sentence found: only "whole" can be answered
  assert.equal(contextOf(req(1), { ...placeAt(0, 0), sentences: null }, WIN.body), null);
  assert.deepEqual(contextOf(req("whole"), { ...placeAt(0, 0), sentences: null }, WIN.body).sentences, [0, 5]);
});

test("addresses", () => {
  assert.equal(placeAddr("x"), `place:${sha16("x")}`);
  assert.equal(contextAddr("x", 2), `context:${sha16("x")}:2`);
  assert.equal(contextAddr("x", "whole"), `context:${sha16("x")}:whole`);
  assert.equal(PLACE_KIND, "text-place");
  assert.equal(CONTEXT_KIND, "context");
  assert.equal(PLACE_CELL, "INS·Figure");
});

const entry = (id, addr, body) => ({ id, addr, body });
const tAddr = (s) => `text:${sha16(s)}`;

test("toPlace: sources with text-acts for both texts and no place yet, once per address, in address order", () => {
  const S1 = "It was happy.", S2 = "The dog barked loudly.", S3 = "Lost words.";
  const src = (s) => entry(`e-${s}`, `source:${sha16(s)}`, { text: tAddr(s), document: tAddr(DOC) });
  const acts = (s) => entry(`a-${s}`, `acts:${sha16(s)}`, { sentences: 1 });
  const sources = [src(S2), src(S1), src(S3)];
  const out = toPlace(sources, [acts(S1), acts(S2), acts(DOC)], []);
  assert.equal(out.skipped.length, 0);
  assert.deepEqual(out.todo.map((x) => x.addr), [S1, S2].map((s) => `place:${sha16(s)}`).sort());
  const first = out.todo.find((x) => x.addr === placeAddr(S1));
  assert.equal(first.textAddr, tAddr(S1));
  assert.equal(first.documentAddr, tAddr(DOC));
  assert.equal(first.textActs.id, `a-${S1}`);
  assert.equal(first.documentActs.id, `a-${DOC}`);
  // S3 has no acts: waits. Without the document's acts nothing is ready.
  assert.equal(toPlace(sources, [acts(S1), acts(S2)], []).todo.length, 0);
  // a place already written is not done again; a second source for the same text is not either
  const placed = [entry("p1", placeAddr(S1), {})];
  assert.deepEqual(toPlace([...sources, src(S1)], [acts(S1), acts(S2), acts(DOC)], placed).todo.map((x) => x.addr), [placeAddr(S2)]);
  const twice = toPlace([src(S1), { ...src(S1), id: "dup" }], [acts(S1), acts(DOC)], []);
  assert.equal(twice.todo.length, 1);
  // malformed sources are skipped with a reason
  const bad = toPlace([entry("b1", "source:x", { text: "nope", document: tAddr(DOC) }), entry("b2", `source:${sha16("q")}`, { text: tAddr(S1), document: tAddr(DOC) })], [], []);
  assert.deepEqual(bad.skipped.map((x) => x.why).sort(), ["bad-source", "source-addr-mismatch"]);
});

test("toContext: requests whose text is placed, once per context address", () => {
  const T = "It was happy.";
  const place = entry("p", placeAddr(T), { text: tAddr(T), document: tAddr(DOC), at: [24, 37], sentences: [1, 1] });
  const rq = (k, id = `r${k}`) => entry(id, `context-request:${sha16(T)}:${k}`, { text: tAddr(T), k });
  const out = toContext([rq(1), rq(0), rq("whole")], [place], []);
  assert.equal(out.skipped.length, 0);
  assert.deepEqual(out.todo.map((x) => x.addr).sort(), [`context:${sha16(T)}:0`, `context:${sha16(T)}:1`, `context:${sha16(T)}:whole`].sort());
  const one = out.todo.find((x) => x.k === 1);
  assert.equal(one.documentAddr, tAddr(DOC));
  assert.equal(one.documentActsAddr, `acts:${sha16(DOC)}`);
  assert.equal(one.place.id, "p");
  // done ones are not repeated; a duplicate request is one context
  const have = [entry("c1", `context:${sha16(T)}:1`, {})];
  assert.deepEqual(toContext([rq(1), rq(1, "again"), rq(2)], [place], have).todo.map((x) => x.k), [2]);
  // no place yet: waits. Place with at null: skipped. Bad k: skipped.
  assert.equal(toContext([rq(1)], [], []).todo.length, 0);
  const unplaced = entry("p0", placeAddr(T), { text: tAddr(T), document: tAddr(DOC), at: null, sentences: null });
  assert.deepEqual(toContext([rq(1)], [unplaced], []).skipped.map((x) => x.why), ["not-placed"]);
  const noSent = entry("p2", placeAddr(T), { text: tAddr(T), document: tAddr(DOC), at: [0, 3], sentences: null });
  assert.deepEqual(toContext([rq(1), rq("whole")], [noSent], []).skipped.map((x) => x.why), ["no-sentences"]);
  assert.deepEqual(toContext([rq(1), rq("whole")], [noSent], []).todo.map((x) => x.k), ["whole"]);
  assert.deepEqual(toContext([rq(-2), rq("all")], [place], []).skipped.map((x) => x.why), ["bad-k", "bad-k"]);
});

test("pairsOf can be called on its own with a hand-built loc", () => {
  const doc = fixture(DOC, { heads: HEADS, verbs: VERBS });
  const t = fixture("It was happy.", { heads: ["It"], verbs: ["was"] });
  const loc = locate("It was happy.", DOC);
  const p = pairsOf(t.body, doc.body, t.rows, doc.rows, t.offsets, doc.offsets, loc);
  assert.deepEqual(p, { mentions: [[0, 2]], acts: [[0, 1]], unmatched: { mentions: 0, acts: 0 } });
  const none = pairsOf(t.body, doc.body, t.rows, doc.rows, t.offsets, doc.offsets, locate("zzz", DOC));
  assert.deepEqual(none, { mentions: [], acts: [], unmatched: { mentions: 1, acts: 1 } });
  // a text row with no offset is unpaired
  const unaligned = pairsOf(t.body, doc.body, t.rows, doc.rows, [null, null, null], doc.offsets, loc);
  assert.deepEqual(unaligned.acts, []);
  assert.deepEqual(unaligned.mentions, [[0, 2]]);        // mentions carry their own headAt
});
