// clause-units.test.mjs — UD-CLAUSE@1 (organs/clause-units.mjs) on hand-written UD rows, one falsifying case per rule
// (CONTRACT A.5, ledgers/paraphrase-100/seam2), plus the contract's worked example reproduced from readFull's actual rows,
// speaker frames placed through findFrames, the RANDOM-CUT@1 null, and the planner. No reader, no log: pure.
import test from "node:test";
import assert from "node:assert/strict";
import {
  unitsOf, framesFor, readFrames, rowOffsets, framePriors, randomCut, seededRandom, cutPlan, cutOne, unitsInput, sameRows,
  lacksDependency, latestByAddr, base, unitsAddr, UNIT_RULE, NULL_RULE, UNITS_KIND, UNITS_CELL, UNITS_READER,
} from "./clause-units.mjs";
import { textOf, textAddr, sha16 } from "./text-reading.mjs";

/** sentence s from [form, upos, head, deprel, feats?] in id order 1.. (no PUNCT: the reading has dropped it) */
const sent = (s, toks) => toks.map(([form, upos, head, deprel, feats = "_"], i) => ({ s, id: i + 1, form, lemma: form.toLowerCase(), upos, feats, head, deprel, key: form.toLowerCase() }));
const U = (rows) => unitsOf(rows);
const heads = (r) => r.units.map((x) => x.head);

test("base() is the label before its first colon; null is empty", () => {
  assert.equal(base("acl:relcl"), "acl"); assert.equal(base("nsubj:pass"), "nsubj"); assert.equal(base("root"), "root"); assert.equal(base(null), "");
});

test("S1: the root starts a unit; a plain dependent does not", () => {
  const r = U(sent(0, [["Dogs", "NOUN", 2, "nsubj"], ["bark", "VERB", 0, "root"], ["loudly", "ADV", 2, "advmod"]]));
  assert.deepEqual(heads(r), [1]);
  assert.deepEqual(r.units[0].rows, [0, 1, 2]);
  assert.equal(r.units[0].say, "Dogs bark loudly");
  assert.deepEqual(r.units[0].content, [0, 1, 2]);
});

test("S2: ccomp with its own subject starts a unit, is listed in its parent's args and folded into its say", () => {
  // She said he left
  const r = U(sent(0, [["She", "PRON", 2, "nsubj"], ["said", "VERB", 0, "root"], ["he", "PRON", 4, "nsubj"], ["left", "VERB", 2, "ccomp"]]));
  assert.deepEqual(heads(r), [1, 3]);
  assert.deepEqual(r.units[0].args, [1]);
  assert.deepEqual(r.units[0].words, ["She", "said"]);
  assert.equal(r.units[0].say, "She said he left");
  assert.equal(r.units[1].parent, 0);
  assert.equal(r.counts.args, 1);
});

test("S2 falsified: ccomp, advcl and parataxis without a subject stay in the predicate they serve", () => {
  // She promised to leave / Leaving early, she slept / ... parataxis without subject
  const a = U(sent(0, [["She", "PRON", 2, "nsubj"], ["promised", "VERB", 0, "root"], ["leave", "VERB", 2, "ccomp"]]));
  assert.deepEqual(heads(a), [1]); assert.deepEqual(a.units[0].args, []);
  const b = U(sent(0, [["Leaving", "VERB", 3, "advcl"], ["she", "PRON", 3, "nsubj"], ["slept", "VERB", 0, "root"]]));
  assert.deepEqual(heads(b), [2]); assert.deepEqual(b.units[0].rows, [0, 1, 2]);
  const c = U(sent(0, [["Go", "VERB", 0, "root"], ["now", "ADV", 1, "parataxis"]]));
  assert.deepEqual(heads(c), [0]);
});

test("S2: advcl and parataxis with a subject start a unit (not args); csubj with a subject is an arg", () => {
  // When it rained we left : advcl before the root, so unit order is by head index
  const a = U(sent(0, [["When", "SCONJ", 3, "mark"], ["it", "PRON", 3, "expl"], ["rained", "VERB", 5, "advcl"], ["we", "PRON", 5, "nsubj"], ["left", "VERB", 0, "root"]]));
  assert.deepEqual(heads(a), [2, 4]);
  assert.deepEqual(a.units.map((x) => x.u), [0, 1]);
  assert.equal(a.units[0].parent, 1); assert.equal(a.units[1].parent, null);
  assert.deepEqual(a.units[1].args, []);
  assert.equal(a.units[1].say, "we left");
  const b = U(sent(0, [["What", "PRON", 3, "nsubj"], ["she", "PRON", 3, "nsubj"], ["said", "VERB", 4, "csubj"], ["mattered", "VERB", 0, "root"]]));
  assert.deepEqual(heads(b), [2, 3]); assert.deepEqual(b.units[1].args, [0]);
  assert.equal(b.units[1].say, "What she said mattered");
  const c = U(sent(0, [["It", "PRON", 2, "nsubj"], ["rains", "VERB", 0, "root"], ["we", "PRON", 4, "nsubj"], ["stay", "VERB", 2, "parataxis"]]));
  assert.deepEqual(heads(c), [1, 3]); assert.deepEqual(c.units[0].args, []);
});

test("xcomp never starts a unit, even with a subject child", () => {
  // It was able to be flown ; and a parser-odd xcomp with an nsubj child
  const a = U(sent(0, [["It", "PRON", 3, "nsubj"], ["was", "AUX", 3, "cop"], ["able", "ADJ", 0, "root"], ["to", "PART", 6, "mark"], ["be", "AUX", 6, "aux:pass"], ["flown", "VERB", 3, "xcomp"]]));
  assert.deepEqual(heads(a), [2]); assert.deepEqual(a.units[0].rows, [0, 1, 2, 3, 4, 5]);
  const b = U(sent(0, [["I", "PRON", 2, "nsubj"], ["made", "VERB", 0, "root"], ["him", "PRON", 4, "nsubj"], ["go", "VERB", 2, "xcomp"]]));
  assert.deepEqual(heads(b), [1]);
});

test("S3: acl:relcl starts a unit and borrows its noun phrase (acl-noun), not rows of other units", () => {
  // The drones which were bought fly
  const r = U(sent(0, [["The", "DET", 2, "det"], ["drones", "NOUN", 6, "nsubj"], ["which", "PRON", 5, "nsubj:pass"], ["were", "AUX", 5, "aux:pass"], ["bought", "VERB", 2, "acl:relcl"], ["fly", "VERB", 0, "root"]]));
  assert.deepEqual(heads(r), [4, 5]);
  const rel = r.units[0];
  assert.equal(rel.deprel, "acl:relcl");
  assert.deepEqual(rel.rows, [2, 3, 4]);
  assert.deepEqual(rel.borrow, { rule: "acl-noun", from: 1, rows: [0, 1] });
  assert.equal(rel.say, "The drones which were bought");
  assert.deepEqual(rel.content, [2, 4]);                       // own rows only: the borrowed noun is not its content
  assert.equal(r.units[1].say, "The drones fly");              // the relative clause is not in the root's say
  assert.equal(r.counts.borrowed, 1);
});

test("S3: a plain acl starts a unit even without a subject", () => {
  const r = U(sent(0, [["Plans", "NOUN", 4, "nsubj"], ["made", "VERB", 1, "acl"], ["today", "NOUN", 2, "obl"], ["changed", "VERB", 0, "root"]]));
  assert.deepEqual(heads(r), [1, 3]);
  assert.deepEqual(r.units[0].borrow, { rule: "acl-noun", from: 1, rows: [0] });
  assert.equal(r.units[0].say, "Plans made today");
});

test("S4: a VERB conjunct of a unit without a subject starts a unit and borrows the first conjunct's subject", () => {
  // The old dogs bark and run
  const r = U(sent(0, [["The", "DET", 3, "det"], ["old", "ADJ", 3, "amod"], ["dogs", "NOUN", 4, "nsubj"], ["bark", "VERB", 0, "root"], ["and", "CCONJ", 6, "cc"], ["run", "VERB", 4, "conj"]]));
  assert.deepEqual(heads(r), [3, 5]);
  assert.deepEqual(r.units[1].rows, [4, 5]);
  assert.deepEqual(r.units[1].borrow, { rule: "conj-subject", from: 0, rows: [0, 1, 2] });
  assert.equal(r.units[1].say, "The old dogs and run");
  assert.equal(r.units[0].say, "The old dogs bark");
});

test("S4: a conjunct with its own subject, or with a cop or aux child, starts a unit and borrows nothing", () => {
  const a = U(sent(0, [["Dogs", "NOUN", 2, "nsubj"], ["bark", "NOUN", 0, "root"], ["cats", "NOUN", 4, "nsubj"], ["meow", "NOUN", 2, "conj"]]));
  assert.deepEqual(heads(a), [1, 3]); assert.equal(a.units[1].borrow, null);
  const b = U(sent(0, [["He", "PRON", 2, "nsubj"], ["left", "VERB", 0, "root"], ["was", "AUX", 4, "cop"], ["happy", "ADJ", 2, "conj"]]));
  assert.deepEqual(heads(b), [1, 3]); assert.equal(b.units[1].borrow.rule, "conj-subject");
});

test("S4 falsified: a conjunct NOUN stays in its clause; a conjunct of something that is not a unit does not start one", () => {
  // She bought apples and pears ; She bought apples and ran(VERB conj of the object apples: parent is not a unit)
  const a = U(sent(0, [["She", "PRON", 2, "nsubj"], ["bought", "VERB", 0, "root"], ["apples", "NOUN", 2, "obj"], ["and", "CCONJ", 5, "cc"], ["pears", "NOUN", 3, "conj"]]));
  assert.deepEqual(heads(a), [1]);
  const b = U(sent(0, [["She", "PRON", 2, "nsubj"], ["bought", "VERB", 0, "root"], ["apples", "NOUN", 2, "obj"], ["ran", "VERB", 3, "conj"]]));
  assert.deepEqual(heads(b), [1]);
  // a NOUN conjunct of the root with no subject, cop or aux (the worked example's "land") stays
  const c = U(sent(0, [["Drones", "NOUN", 2, "nsubj"], ["fly", "VERB", 0, "root"], ["and", "CCONJ", 4, "cc"], ["land", "NOUN", 2, "conj"]]));
  assert.deepEqual(heads(c), [1]); assert.deepEqual(c.units[0].rows, [0, 1, 2, 3]);
});

test("S4: a conjunct chain walks to the first conjunct for the borrowed subject; a first conjunct without one lends nothing", () => {
  // Birds sing, dance and fly  (chained: fly conj of dance conj of sing)
  const a = U(sent(0, [["Birds", "NOUN", 2, "nsubj"], ["sing", "VERB", 0, "root"], ["dance", "VERB", 2, "conj"], ["fly", "VERB", 3, "conj"]]));
  assert.deepEqual(heads(a), [1, 2, 3]);
  assert.deepEqual(a.units[2].borrow, { rule: "conj-subject", from: 0, rows: [0] });
  // Go and see : imperative root without a subject
  const b = U(sent(0, [["Go", "VERB", 0, "root"], ["and", "CCONJ", 3, "cc"], ["see", "VERB", 1, "conj"]]));
  assert.deepEqual(heads(b), [0, 2]); assert.equal(b.units[1].borrow, null);
});

test("an unattached row (its head was a PUNCT row) and what hangs below it belong to the root's unit and are counted", () => {
  // id 3 was a dropped PUNCT row; "really" points at it, "very" hangs below "really"
  const rows = [
    { s: 0, id: 1, form: "Dogs", lemma: "dog", upos: "NOUN", feats: "_", head: 2, deprel: "nsubj", key: "dog" },
    { s: 0, id: 2, form: "bark", lemma: "bark", upos: "VERB", feats: "_", head: 0, deprel: "root", key: "bark" },
    { s: 0, id: 4, form: "really", lemma: "really", upos: "ADV", feats: "_", head: 3, deprel: "advmod", key: "really" },
    { s: 0, id: 5, form: "said", lemma: "say", upos: "VERB", feats: "_", head: 4, deprel: "acl", key: "say" },
  ];
  const r = U(rows);
  assert.deepEqual(heads(r), [1]);                              // "said" is acl but detached: never evaluated, starts nothing
  assert.deepEqual(r.units[0].rows, [0, 1, 2, 3]);
  assert.equal(r.counts.unattached, 2);
});

test("a head cycle is counted unattached and owned by the root's unit", () => {
  const r = U(sent(0, [["Dogs", "NOUN", 2, "nsubj"], ["bark", "VERB", 0, "root"], ["x", "NOUN", 4, "dep"], ["y", "VERB", 3, "acl"]]));
  assert.deepEqual(heads(r), [1]);
  assert.deepEqual(r.units[0].rows, [0, 1, 2, 3]);
  assert.equal(r.counts.unattached, 2);
});

test("a rootless sentence is one unit with head null; the next sentence is cut as usual", () => {
  const rows = [...sent(0, [["Oh", "INTJ", 2, "discourse"], ["well", "INTJ", 0, "dep"]]), ...sent(1, [["Dogs", "NOUN", 2, "nsubj"], ["bark", "VERB", 0, "root"]])];
  const r = U(rows);
  assert.equal(r.counts.rootless, 1);
  assert.deepEqual(r.units.map((x) => [x.u, x.s, x.head, x.deprel, x.rows]), [[0, 0, null, null, [0, 1]], [1, 1, 3, "root", [2, 3]]]);
  assert.equal(r.units[0].say, "Oh well");
  assert.equal(r.counts.unattached, 0);
});

test("neg counts Polarity=Neg and PronType=Neg on own rows only; null and _ feats are none", () => {
  const r = U(sent(0, [["Nobody", "PRON", 4, "nsubj", "Number=Sing|PronType=Neg"], ["did", "AUX", 4, "aux", null], ["not", "PART", 4, "advmod", "Polarity=Neg"], ["come", "VERB", 0, "root", "_"]]));
  assert.deepEqual(r.units[0].neg, { polarity: [2], pronType: [0] });
  const z = U(sent(0, [["Zero", "NUM", 2, "nsubj", "NumType=Card"], ["came", "VERB", 0, "root"]]));
  assert.deepEqual(z.units[0].neg, { polarity: [], pronType: [] });  // a known miss: the parser gives "zero" no negative feature
  // a negation in a nested unit is that unit's, not its parent's
  const n = U(sent(0, [["She", "PRON", 2, "nsubj"], ["said", "VERB", 0, "root"], ["he", "PRON", 6, "nsubj"], ["did", "AUX", 6, "aux"], ["not", "PART", 6, "advmod", "Polarity=Neg"], ["go", "VERB", 2, "ccomp"]]));
  assert.deepEqual(n.units.map((x) => x.neg.polarity), [[], [4]]);
});

// the worked example of CONTRACT A.1: readFull's actual rows of 2026-11-15, PUNCT dropped
const WORKED_TEXT = "The council said that the drones, which were bought in May, fly and land at night. They do not record faces.";
const WORKED_ROWS = [
  ["The", "the", "DET", "Definite=Def|PronType=Art", 2, "det", 1, 0], ["council", "council", "NOUN", "Number=Sing", 3, "nsubj", 2, 0], ["said", "say", "VERB", "Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin", 0, "root", 3, 0],
  ["that", "that", "SCONJ", "_", 14, "mark", 4, 0], ["the", "the", "DET", "Definite=Def|PronType=Art", 6, "det", 5, 0], ["drones", "drone", "NOUN", "Number=Plur", 14, "nsubj", 6, 0],
  ["which", "which", "PRON", "PronType=Rel", 10, "nsubj:pass", 8, 0], ["were", "be", "AUX", "Mood=Ind|Number=Plur|Person=3|Tense=Past|VerbForm=Fin", 10, "aux:pass", 9, 0], ["bought", "buy", "VERB", "Mood=Ind|Number=Sing|Person=1|Tense=Past|VerbForm=Fin", 6, "acl:relcl", 10, 0],
  ["in", "in", "ADP", "_", 12, "case", 11, 0], ["May", "May", "PROPN", "Number=Sing", 10, "obl", 12, 0], ["fly", "fly", "VERB", "VerbForm=Inf", 3, "ccomp", 14, 0],
  ["and", "and", "CCONJ", "_", 16, "cc", 15, 0], ["land", "land", "NOUN", "Number=Sing", 14, "conj", 16, 0], ["at", "at", "ADP", "_", 18, "case", 17, 0], ["night", "night", "NOUN", "Number=Sing", 14, "obl", 18, 0],
  ["They", "they", "PRON", "Case=Nom|Number=Plur|Person=3|PronType=Prs", 4, "nsubj", 1, 1], ["do", "do", "AUX", "Mood=Ind|Number=Sing|Person=1|Tense=Pres|VerbForm=Fin", 4, "aux", 2, 1], ["not", "not", "PART", "Polarity=Neg", 4, "advmod", 3, 1],
  ["record", "record", "VERB", "VerbForm=Inf", 0, "root", 4, 1], ["faces", "face", "NOUN", "Number=Plur", 4, "obj", 5, 1],
].map(([form, lemma, upos, feats, head, deprel, id, s]) => ({ s, id, form, lemma, upos, feats, head, deprel, key: String(lemma || form).toLowerCase() }));
/** offsets by walking the forms through the text in order (a test helper; the runner gets them from readFull) */
const walkOffsets = (text, rows) => { let at = 0; return rows.map((r) => { const o = text.indexOf(r.form, at); at = o + r.form.length; return o; }); };

test("the worked example of CONTRACT A.1 is reproduced from its rows, frames included", () => {
  const cut = unitsOf(WORKED_ROWS);
  const offsets = walkOffsets(WORKED_TEXT, WORKED_ROWS);
  const placed = framesFor(cut.units, readFrames(WORKED_TEXT, WORKED_ROWS, offsets), offsets);
  const table = placed.units.map((x) => [x.u, x.head, x.deprel, x.rows.join(" "), x.args, x.borrow && `${x.borrow.rule} from ${x.borrow.from}: ${x.borrow.rows.join(" ")}`, x.say, x.neg.polarity, x.frame && `${x.frame.form}, speaker "${x.frame.speaker}"`]);
  assert.deepEqual(table, [
    [0, 2, "root", "0 1 2", [2], null, "The council said that the drones fly and land at night", [], null],
    [1, 8, "acl:relcl", "6 7 8 9 10", [], "acl-noun from 2: 4 5", "the drones which were bought in May", [], 'report, speaker "council"'],
    [2, 11, "ccomp", "3 4 5 11 12 13 14 15", [], null, "that the drones fly and land at night", [], 'report, speaker "council"'],
    [3, 19, "root", "16 17 18 19 20", [], null, "They do not record faces", [18], null],
  ]);
  assert.deepEqual(placed.units.map((x) => x.parent), [null, 2, 0, null]);
  assert.deepEqual(placed.counts, { framed: 2, frames: 1, frameGaps: 0 });
  assert.deepEqual(placed.units[1].frame.contentAt, [21, 82]);
  assert.equal(placed.units[1].frame.depth, 1);
  assert.equal(placed.units[1].frame.scope, "to-the-end-of-the-sentence");
});

test("frame priors come from this reading's own tags: a form the parser did not tag VERB is not a verb here", () => {
  const offsets = walkOffsets(WORKED_TEXT, WORKED_ROWS);
  const p = framePriors(WORKED_ROWS, offsets);
  assert.equal(p.isVerb("SAID"), true); assert.equal(p.isVerb("were"), false); assert.equal(p.isVerb("land"), false);
  assert.equal(p.mentionAt(4), true); assert.equal(p.mentionAt(0), false);   // "council" NOUN at 4; "The" DET at 0
  // falsify: with "said" retagged NOUN, no report frame is found and no unit is framed
  const rows = WORKED_ROWS.map((r) => (r.form === "said" ? { ...r, upos: "NOUN" } : r));
  const placed = framesFor(unitsOf(rows).units, readFrames(WORKED_TEXT, rows, offsets), offsets);
  assert.equal(placed.counts.frames, 0); assert.equal(placed.counts.framed, 0);
});

test("framesFor: an unaligned head row gets gap unaligned; the innermost frame wins; outside every frame is null", () => {
  const units = [{ u: 0, head: 0 }, { u: 1, head: 1 }, { u: 2, head: 2 }, { u: 3, head: null }];
  const found = { frames: [
    { form: "quotation", depth: 1, content: [0, 100], speakerText: "A", speakerAt: [200, 201], scope: "within-the-marks" },
    { form: "report", depth: 2, content: [10, 90], speakerText: null, speakerAt: null, scope: "to-the-end-of-the-sentence" },
  ], gaps: [{ type: "attribution_unwitnessed" }] };
  const r = framesFor(units, found, [5, 50, 150]);
  assert.deepEqual(r.units.map((x) => [x.frame?.form ?? null, x.frame?.speaker ?? null, x.gap]), [["quotation", "A", null], ["report", null, null], [null, null, null], [null, null, null]]);
  assert.deepEqual(framesFor(units, found, [null, 50, 150]).units[0], { u: 0, head: 0, frame: null, gap: "unaligned" });
  assert.deepEqual(r.counts, { framed: 2, frames: 2, frameGaps: 1 });
});

test("rowOffsets: sentence offset plus row start, kept only where the text's bytes are the form; PUNCT left out", () => {
  const text = "Dogs bark. Cats meow.";
  const R = { entry: { sentences: [{ offset: 0 }, { offset: 11 }], parse: [
    { offset: 0, rows: [{ form: "Dogs", upos: "NOUN", start: 0 }, { form: "bark", upos: "VERB", start: 5 }, { form: ".", upos: "PUNCT", start: 9 }] },
    { offset: 11, rows: [{ form: "Cats", upos: "NOUN", start: 0 }, { form: "purr", upos: "VERB", start: 5 }, { form: ".", upos: "PUNCT", start: 9 }] },
  ] } };
  assert.deepEqual(rowOffsets(R, text), [0, 5, 11, null]);     // "purr" is not what the bytes say there: unaligned, never guessed
  const noStart = { entry: { sentences: [{ offset: 0 }], parse: [{ rows: [{ form: "Dogs", upos: "NOUN" }] }] } };
  assert.deepEqual(rowOffsets(noStart, "Dogs"), [null]);
});

test("RANDOM-CUT@1: per sentence the same number of units and own-row counts, contiguous, reproducible from its seed", () => {
  const cut = unitsOf(WORKED_ROWS);
  const a = randomCut(WORKED_ROWS, cut.units, { seed: "s1", key: "k" }), b = randomCut(WORKED_ROWS, cut.units, { seed: "s1", key: "k" });
  assert.deepEqual(a, b);
  const sizes = (us, s) => us.filter((x) => x.s === s).map((x) => x.rows.length).sort();
  for (const s of [0, 1]) assert.deepEqual(sizes(a, s), sizes(cut.units, s));
  for (const x of a) {
    assert.deepEqual(x.rows, x.rows.map((_, i) => x.rows[0] + i));   // contiguous
    assert.equal(x.say, x.words.join(" ")); assert.equal(x.borrow, null); assert.deepEqual(x.args, []); assert.equal(x.head, null);
  }
  assert.deepEqual(a.map((x) => x.u), [0, 1, 2, 3]);
  // falsify: some seed deals the sizes into an order other than the clause cut's, so the null does destroy structure
  const differs = Array.from({ length: 20 }, (_, i) => randomCut(WORKED_ROWS, cut.units, { seed: `s${i}`, key: "k" })).some((us) => us.filter((x) => x.s === 0).map((x) => x.rows.length).join() !== "3,5,8");
  assert.ok(differs);
  const r = seededRandom("x"); const xs = [r(), r(), r()]; const r2 = seededRandom("x");
  assert.deepEqual([r2(), r2(), r2()], xs); assert.ok(xs.every((v) => v >= 0 && v < 1));
});

const entry = (id, kind, addr, body) => ({ id, kind, addr, body });
const textE = (id, text) => entry(id, "text", textAddr(text), { text, language: "en" });
const readingE = (id, text, rows) => entry(id, "text-reading", `reading:${sha16(text)}`, { reader: "khora readFull", language: "en", rows });

test("cutPlan: a text with no reading is not touched; one with units is done; rows without heads are skipped; latest reading wins", () => {
  const rows = sent(0, [["Dogs", "NOUN", 2, "nsubj"], ["bark", "VERB", 0, "root"]]);
  const texts = [textE("t1", "Dogs bark."), textE("t2", "No reading."), textE("t3", "Old units."), textE("t4", "Flat rows."), textE("t1b", "Dogs bark.")];
  const readings = [readingE("r1", "Dogs bark.", rows.map((r) => ({ ...r, deprel: "x" }))), readingE("r1b", "Dogs bark.", rows), readingE("r3", "Old units.", rows), readingE("r4", "Flat rows.", rows.map(({ head, ...r }) => r))];
  const units = [entry("u3", UNITS_KIND, unitsAddr("Old units."), {})];
  const p = cutPlan({ texts, readings, units, textOf });
  assert.deepEqual(p.todo.map((t) => [t.entry.id, t.reading.id, t.addr]), [["t1", "r1b", unitsAddr("Dogs bark.")]]);
  assert.deepEqual(p.skipped, [{ addr: unitsAddr("Flat rows."), why: "no-dependency-rows" }]);
  assert.equal(lacksDependency([{ head: 0, deprel: "" }]), true); assert.equal(lacksDependency([{ head: 0, deprel: "root" }]), false);
  assert.equal(latestByAddr([{ addr: "a", n: 1 }, { addr: "a", n: 2 }]).get("a").n, 2);
});

test("cutOne: a re-read whose rows differ from the log's is reading-drift; equal rows cut the log's rows; unitsInput is the A.3 entry", () => {
  const text = "Dogs bark.";
  const parseRows = [{ id: 1, form: "Dogs", lemma: "dog", upos: "NOUN", feats: "_", head: 2, deprel: "nsubj", start: 0 }, { id: 2, form: "bark", lemma: "bark", upos: "VERB", feats: "_", head: 0, deprel: "root", start: 5 }, { id: 3, form: ".", lemma: ".", upos: "PUNCT", feats: "_", head: 2, deprel: "punct", start: 9 }];
  const R = { entry: { sentences: [{ offset: 0 }], parse: [{ offset: 0, rows: parseRows }] } };
  const rows = [{ s: 0, id: 1, form: "Dogs", lemma: "dog", upos: "NOUN", feats: "_", head: 2, deprel: "nsubj", key: "dog" }, { s: 0, id: 2, form: "bark", lemma: "bark", upos: "VERB", feats: "_", head: 0, deprel: "root", key: "bark" }];
  const item = { entry: { id: "t1" }, reading: { id: "r1" }, text, language: "en", addr: unitsAddr(text), rows };
  const drift = { entry: { ...R.entry, parse: [{ offset: 0, rows: parseRows.map((r) => (r.id === 1 ? { ...r, upos: "PROPN" } : r)) }] } };
  assert.deepEqual(cutOne(item, drift), { ok: false, why: "reading-drift" });
  assert.equal(sameRows(rows, rows.slice(0, 1)), false);
  const cut = cutOne(item, R);
  assert.equal(cut.ok, true); assert.equal(cut.rule, UNIT_RULE);
  assert.deepEqual(cut.counts, { units: 1, rows: 2, unattached: 0, rootless: 0, args: 0, borrowed: 0, framed: 0, frames: 0, frameGaps: 0, unaligned: 0 });
  const w = unitsInput(item, cut);
  assert.deepEqual(Object.keys(w).sort(), ["addr", "basis", "body", "cell", "kind", "of"]);
  assert.deepEqual([w.kind, w.cell, w.addr, w.of], [UNITS_KIND, UNITS_CELL, unitsAddr(text), ["r1", "t1"]]);
  assert.deepEqual(Object.keys(w.body), ["reader", "rule", "language", "units", "counts"]);
  assert.equal(w.body.reader, UNITS_READER); assert.equal(w.body.rule, "UD-CLAUSE@1");
  assert.deepEqual(Object.keys(w.body.units[0]), ["u", "s", "head", "deprel", "parent", "rows", "words", "args", "borrow", "say", "content", "neg", "frame", "gap"]);
  assert.deepEqual(w.basis, { organ: "khora native/organs/clause-units.mjs", frames: "khora native/adapters/text/attribution-frames.js findFrames" });
  const nul = cutOne(item, R, { rule: NULL_RULE, seed: "abc" });
  assert.equal(nul.rule, "RANDOM-CUT@1:abc"); assert.equal(nul.units.length, 1);
});

test("nothing in the organ names a word: no form or lemma literal decides a boundary or a polarity", async () => {
  const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("./clause-units.mjs", import.meta.url), "utf8").replace(/\/\/.*$/gm, "");
  for (const w of ["\"not\"", "\"no\"", "\"never\"", "\"that\"", "\"said\"", "\"say\""]) assert.ok(!src.includes(w), `the organ names ${w}`);
});
