// text-mentions.test.mjs — the MENTION half of UD-ACT@1 (organs/text-mentions.mjs; binder CONTRACT A.1) on hand-written UD rows.
// No reader, no log, no model: pure rows in, records out. One falsifying case per rule.
import test from "node:test";
import assert from "node:assert/strict";
import {
  MENTION_RULE, ACT_OWNED_DEPRELS, featMap, treeOf, actHeadFlags, mentionHeadFlags, classOf, mentionsOf,
} from "./text-mentions.mjs";

/** sentence s from [form, upos, head, deprel, feats?] in id order 1.. (no PUNCT: the reading has dropped it) */
const sent = (s, toks) => toks.map(([form, upos, head, deprel, feats = "_"], i) => ({ s, id: i + 1, form, lemma: form.toLowerCase(), upos, feats, head, deprel, key: form.toLowerCase() }));
/** offsets by walking the forms through the text in order (null when a form is not found) */
const offsetsIn = (text, rows) => { let at = 0; return rows.map((r) => { const o = text.indexOf(r.form, at); if (o < 0) return null; at = o + r.form.length; return o; }); };
const M = (rows, ctx = {}) => mentionsOf(rows, ctx);
const heads = (r) => r.mentions.map((x) => x.head);
const stubLex = { numberOf: (f) => (/^\d+$/.test(f) ? { value: +f } : null), scaleOf: () => null, unitOf: () => null, isYear: () => false, singular: (w) => w.replace(/s$/, ""), isDimension: () => false, isApprox: () => false };

test("constants and featMap", () => {
  assert.equal(MENTION_RULE, "UD-ACT@1");
  assert.ok(ACT_OWNED_DEPRELS.includes("nsubj") && ACT_OWNED_DEPRELS.includes("vocative") && ACT_OWNED_DEPRELS.length === 17);
  assert.deepEqual(featMap(null), {}); assert.deepEqual(featMap("_"), {});
  assert.deepEqual(featMap("Number=Sing|PronType=Prs|Foo=a=b"), { Number: "Sing", PronType: "Prs", Foo: "a=b" });
});

test("treeOf: parent, children, root, unattached (missing head, cycle, below a detached row)", () => {
  const rows = [...sent(0, [["Dogs", "NOUN", 2, "nsubj"], ["bark", "VERB", 0, "root"], ["loudly", "ADV", 2, "advmod"]]),
    ...sent(1, [["Cats", "NOUN", 9, "nsubj"], ["purr", "VERB", 3, "root-ish"], ["on", "ADP", 2, "case"]]),
    ...sent(2, [["a", "DET", 2, "det"], ["b", "NOUN", 1, "nsubj"], ["c", "NOUN", 2, "nmod"]])];
  const t = treeOf(rows);
  assert.deepEqual(t.parent, [1, -1, 1, -1, 5, 4, 7, 6, 7]);   // Cats: no such head; purr/on and a/b are head cycles; c hangs below b
  assert.deepEqual(t.children[1], [0, 2]);
  assert.deepEqual(t.kind, ["attached", "root", "attached", "unattached", "unattached", "unattached", "unattached", "unattached", "unattached"]);
});

test("MH1 takes NOUN PROPN PRON NUM and leaves out compound, flat, fixed and goeswith", () => {
  // Dr Smith visited New York in front of Rome ; "front" is fixed, "Ro" goeswith "me"
  const rows = sent(0, [["Dr", "PROPN", 2, "compound"], ["Smith", "PROPN", 3, "nsubj"], ["visited", "VERB", 0, "root"], ["New", "PROPN", 5, "flat"], ["York", "PROPN", 3, "obj"],
    ["in", "ADP", 8, "case"], ["front", "NOUN", 6, "fixed"], ["of", "ADP", 6, "fixed"], ["Ro", "PROPN", 10, "goeswith"], ["me", "PROPN", 3, "obl"]]);
  const f = mentionHeadFlags(rows);
  assert.deepEqual(f, [false, true, false, false, true, false, false, false, false, true]);
  const r = M(rows);
  assert.deepEqual(heads(r), [1, 4, 9]);
  assert.deepEqual(r.mentions[0].rows, [0, 1]);          // Dr joins Smith
  assert.deepEqual(r.mentions[1].rows, [3, 4]);          // New joins York
  assert.deepEqual(r.mentions[2].rows, [8, 9]);          // Ro joins me
  assert.deepEqual(r.mentionAt, [null, 0, null, null, 1, null, null, null, null, 2]);
  assert.ok(!f[6]);                                     // NOUN under fixed
  const numberRow = mentionHeadFlags(sent(0, [["Three", "NUM", 2, "nsubj"], ["left", "VERB", 0, "root"], ["him", "PRON", 2, "obj"], ["many", "ADJ", 2, "advmod"]]));
  assert.deepEqual(numberRow, [true, false, true, false]);
});

test("MH2: a demonstrative DET standing alone heads a mention; under det it does not", () => {
  const alone = sent(0, [["That", "DET", 2, "nsubj", "Number=Sing|PronType=Dem"], ["surprised", "VERB", 0, "root"], ["her", "PRON", 2, "obj", "PronType=Prs"]]);
  assert.deepEqual(mentionHeadFlags(alone), [true, false, true]);
  const r = M(alone);
  assert.deepEqual(heads(r), [0, 2]);
  assert.equal(r.mentions[0].class, "demonstrative");
  const under = sent(0, [["That", "DET", 2, "det", "PronType=Dem"], ["dog", "NOUN", 3, "nsubj"], ["barked", "VERB", 0, "root"]]);
  assert.deepEqual(mentionHeadFlags(under), [false, true, false]);
  const art = sent(0, [["The", "DET", 2, "nsubj", "PronType=Art"], ["end", "NOUN", 0, "root"]]);
  assert.deepEqual(mentionHeadFlags(art), [false, true]);   // a DET that is not Dem never heads
});

test("a copular nominal heads both an act and a mention; its span keeps the nominal's own modifiers, not the act's clause relations", () => {
  // Paris is a large city here today
  const rows = sent(0, [["Paris", "PROPN", 5, "nsubj"], ["is", "AUX", 5, "cop"], ["a", "DET", 5, "det", "Definite=Ind|PronType=Art"], ["large", "ADJ", 5, "amod"], ["city", "NOUN", 0, "root"],
    ["here", "ADV", 5, "advmod"], ["today", "NOUN", 5, "obl"]]);
  const tree = treeOf(rows);
  assert.deepEqual(actHeadFlags(rows, tree), [false, false, false, false, true, false, false]);
  const r = M(rows);
  assert.deepEqual(heads(r), [0, 4, 6]);                          // Paris, city, today
  const city = r.mentions[1];
  assert.deepEqual(city.rows, [2, 3, 4]);                          // not Paris, is, here, today
  assert.deepEqual(city.mods, [3]);                                // the adjective; the article is not a mod
  assert.deepEqual(city.ikey, ["large", "city"]);                  // PronType=Art left out of the identity sequence
  assert.deepEqual(city.det, [{ row: 2, key: "a", PronType: "Art", Definite: "Ind" }]);
  assert.equal(city.parent, null);
  // the same noun without a copula takes its adverbial child into the span
  const plain = sent(0, [["the", "DET", 2, "det", "PronType=Art"], ["city", "NOUN", 0, "root"], ["there", "ADV", 2, "advmod"]]);
  assert.deepEqual(M(plain).mentions[0].rows, [0, 1, 2]);
});

test("a verb head is not a mention head and AUX with no cop child is not an act head (known miss, not patched)", () => {
  const rows = sent(0, [["She", "PRON", 3, "nsubj", "PronType=Prs"], ["will", "AUX", 3, "aux"], ["go", "VERB", 0, "root"], ["it", "PRON", 5, "nsubj", "PronType=Prs"], ["was", "AUX", 0, "root"]]);
  assert.deepEqual(actHeadFlags(rows), [false, false, true, false, false]);
});

test("span stops at nested mentions and at acts; parent links the nested mention", () => {
  // the dog of the king that barked
  const rows = sent(0, [["the", "DET", 2, "det", "PronType=Art"], ["dog", "NOUN", 0, "root"], ["of", "ADP", 5, "case"], ["the", "DET", 5, "det", "PronType=Art"], ["king", "NOUN", 2, "nmod"],
    ["that", "PRON", 7, "nsubj", "PronType=Rel"], ["barked", "VERB", 2, "acl:relcl"]]);
  const r = M(rows);
  assert.deepEqual(heads(r), [1, 4, 5]);
  assert.deepEqual(r.mentions[0].rows, [0, 1]);                    // not "of the king", not the clause
  assert.deepEqual(r.mentions[1].rows, [2, 3, 4]);
  assert.deepEqual(r.mentions[2].rows, [5]);
  assert.deepEqual(r.mentions[1].parent, { m: 0, deprel: "nmod" });
  assert.equal(r.mentions[0].parent, null);
  assert.equal(r.mentions[2].parent, null);                       // its parent row is an act head, not a mention
  assert.equal(r.mentions[2].class, "relative");
  assert.deepEqual(r.mentions.map((x) => x.m), [0, 1, 2]);
  // the walk never enters a row twice nor loops on a head cycle
  const cyc = sent(0, [["a", "NOUN", 2, "nmod"], ["b", "ADJ", 1, "amod"]]);
  assert.deepEqual(M(cyc).mentions[0].rows, [0, 1]);
});

test("classes, each in its order of precedence", () => {
  const cls = (toks, i) => { const rows = sent(0, toks); return classOf(rows, treeOf(rows), i); };
  assert.equal(cls([["It", "PRON", 2, "expl", "PronType=Prs"], ["rains", "VERB", 0, "root"]], 0), "expletive");        // expl beats pronoun
  assert.equal(cls([["which", "PRON", 2, "nsubj", "PronType=Rel"], ["ran", "VERB", 0, "root"]], 0), "relative");
  assert.equal(cls([["She", "PRON", 2, "nsubj", "PronType=Prs"], ["ran", "VERB", 0, "root"]], 0), "pronoun");
  assert.equal(cls([["his", "PRON", 2, "nmod:poss", "Poss=Yes|PronType=Prs"], ["dog", "NOUN", 0, "root"]], 0), "pronoun"); // possessives included
  assert.equal(cls([["that", "PRON", 2, "nsubj", "PronType=Dem"], ["ran", "VERB", 0, "root"]], 0), "demonstrative");    // Dem beats the PRON-Prs test
  assert.equal(cls([["this", "DET", 2, "det", "PronType=Dem"], ["Paris", "PROPN", 0, "root"]], 1), "demonstrative");    // a det child, beats name
  assert.equal(cls([["Paris", "PROPN", 0, "root"]], 0), "name");
  assert.equal(cls([["Three", "NUM", 2, "nsubj"], ["ran", "VERB", 0, "root"]], 0), "number");
  assert.equal(cls([["dog", "NOUN", 0, "root"]], 0), "description");
  assert.equal(cls([["which", "PRON", 2, "expl", "PronType=Rel"], ["ran", "VERB", 0, "root"]], 0), "expletive");        // expl beats relative
  assert.equal(cls([["which", "PRON", 2, "nsubj", "PronType=Rel|Poss=Yes"], ["ran", "VERB", 0, "root"]], 0), "relative"); // relative beats pronoun
});

test("feats are raw strings or null; mods and det come from the span", () => {
  // these two big dogs
  const rows = sent(0, [["these", "DET", 4, "det", "PronType=Dem"], ["two", "NUM", 4, "nummod"], ["big", "ADJ", 4, "amod"], ["dogs", "NOUN", 0, "root", "Number=Plur|Gender=Masc"]]);
  const r = M(rows);
  const dogs = r.mentions.find((x) => x.head === 3);
  assert.deepEqual(dogs.feats, { Number: "Plur", Person: null, Gender: "Masc", Poss: null, PronType: null });
  assert.deepEqual(dogs.rows, [0, 2, 3]);                          // "two" heads its own mention
  assert.deepEqual(dogs.mods, [0, 2]);                             // a non-Art PronType counts as a mod
  assert.equal(dogs.class, "demonstrative");
  assert.equal(dogs.det[0].PronType, "Dem"); assert.equal(dogs.det[0].Definite, null);
  assert.equal(r.mentions[0].head, 1);
  assert.deepEqual(r.mentions[0].parent, { m: 1, deprel: "nummod" });
});

test("offsets: at is the span, headAt the head; quoted needs a quotation mark on both sides", () => {
  const rows = sent(0, [["the", "DET", 2, "det", "PronType=Art"], ["city", "NOUN", 0, "root"]]);
  let text = 'He saw "the city" today';
  const rowsT = sent(0, [["He", "PRON", 2, "nsubj", "PronType=Prs"], ["saw", "VERB", 0, "root"], ["the", "DET", 4, "det", "PronType=Art"], ["city", "NOUN", 2, "obj"]]);
  let r = M(rowsT, { text, offsets: offsetsIn(text, rowsT) });
  const city = r.mentions[1];
  assert.deepEqual(city.at, [8, 16]); assert.deepEqual(city.headAt, [12, 16]); assert.equal(city.quoted, true); assert.equal(city.gap, null);
  assert.equal(r.unaligned, 0);
  text = "He saw “the city” today";                         // curly marks are Quotation_Mark too
  assert.equal(M(rowsT, { text, offsets: offsetsIn(text, rowsT) }).mentions[1].quoted, true);
  text = 'He saw "the city today';                                    // only one side
  assert.equal(M(rowsT, { text, offsets: offsetsIn(text, rowsT) }).mentions[1].quoted, false);
  text = "He saw the city";                                          // span runs to the end of the text
  assert.equal(M(rowsT, { text, offsets: offsetsIn(text, rowsT) }).mentions[1].quoted, false);
  assert.equal(M(rows, { text: "the city" , offsets: [0, 4] }).mentions[0].quoted, false);
  assert.equal(M(rows).mentions[0].at, null);                         // no offsets given: unaligned
});

test("brackets: the nearest non-whitespace character before and after, only when Ps and Pe", () => {
  const rows = sent(0, [["Paris", "PROPN", 0, "root"]]);
  const of = (text) => M(rows, { text, offsets: [text.indexOf("Paris")] }).mentions[0];
  assert.deepEqual(of("(Paris)").brackets, { before: { char: "(", at: 0 }, after: { char: ")", at: 6 } });
  assert.deepEqual(of("[  Paris \n ]").brackets, { before: { char: "[", at: 0 }, after: { char: "]", at: 11 } });
  assert.deepEqual(of("「Paris」").brackets, { before: { char: "「", at: 0 }, after: { char: "」", at: 6 } });
  assert.deepEqual(of("(Paris, ok").brackets, { before: { char: "(", at: 0 }, after: null });
  assert.deepEqual(of("a Paris)").brackets, { before: null, after: { char: ")", at: 7 } });
  assert.deepEqual(of("Paris").brackets, { before: null, after: null });
  assert.deepEqual(of("\u201cParis\u201d").brackets, { before: null, after: null });   // curly quotes are Pi/Pf, not Ps/Pe
});

test("unaligned rows give at null, gap 'unaligned', quoted false, empty brackets, and are counted", () => {
  const rows = sent(0, [["the", "DET", 2, "det", "PronType=Art"], ["old", "ADJ", 3, "amod"], ["city", "NOUN", 0, "root"], ["and", "CCONJ", 5, "cc"], ["Rome", "PROPN", 3, "conj"]]);
  const text = '"the old city" and Rome';
  const off = offsetsIn(text, rows);
  assert.equal(M(rows, { text, offsets: off }).unaligned, 0);
  const holey = off.slice(); holey[1] = null;                         // a span row lost
  let r = M(rows, { text, offsets: holey });
  const city = r.mentions.find((x) => x.head === 2), rome = r.mentions.find((x) => x.head === 4);
  assert.equal(city.at, null); assert.equal(city.gap, "unaligned"); assert.equal(city.quoted, false);
  assert.deepEqual(city.brackets, { before: null, after: null });
  assert.deepEqual(city.headAt, [9, 13]);                           // the head itself is aligned
  assert.notEqual(rome.at, null); assert.equal(rome.gap, null);
  assert.equal(r.unaligned, 1);
  const headLost = off.slice(); headLost[2] = null;
  r = M(rows, { text, offsets: headLost });
  assert.equal(r.mentions.find((x) => x.head === 2).headAt, null);
  assert.equal(M(rows, { text, offsets: new Array(5).fill(null) }).unaligned, 2);
});

test("figure: the first figure whose number row lies in the span, from the sentence's rows and the lex; null without a lex", () => {
  // The tower has 300 floors ; the second sentence has none
  const rows = [...sent(0, [["The", "DET", 2, "det", "PronType=Art"], ["tower", "NOUN", 3, "nsubj"], ["has", "VERB", 0, "root"], ["300", "NUM", 5, "nummod"], ["floors", "NOUN", 3, "obj"]]),
    ...sent(1, [["Dogs", "NOUN", 2, "nsubj"], ["bark", "VERB", 0, "root"]])];
  const r = M(rows, { lex: stubLex });
  const by = (h) => r.mentions.find((x) => x.head === h);
  assert.deepEqual(by(3).figure, { measure: "count:floor", value: 300, hi: null });   // the NUM heads its own mention
  assert.equal(by(1).figure, null); assert.equal(by(4).figure, null); assert.equal(by(5).figure, null);
  assert.equal(M(rows, { lex: null }).mentions.every((x) => x.figure === null), true);
  assert.equal(M(rows).mentions.every((x) => x.figure === null), true);
  // the caller's binder overrides: a figure whose number row is inside a larger span is found for that mention
  const seen = [];
  const bind = (sentRows, lex) => { seen.push([sentRows.length, lex === stubLex]); return sentRows.length === 5 ? [{ ids: [2], measure: "x", value: 1, hi: 2 }, { ids: [2], measure: "y", value: 3, hi: null }] : []; };
  const r2 = M(rows, { lex: stubLex, bindFigures: bind });
  assert.deepEqual(seen, [[5, true], [2, true]]);                     // once per sentence, with its own rows
  assert.deepEqual(r2.mentions.find((x) => x.head === 1).figure, { measure: "x", value: 1, hi: 2 });   // first figure wins
  assert.equal(r2.mentions.find((x) => x.head === 3).figure, null);
});

test("empty and rootless input; no entry is shared between calls", () => {
  assert.deepEqual(M([]), { mentions: [], mentionAt: [], unaligned: 0 });
  assert.deepEqual(treeOf([]), { parent: [], children: [], kind: [] });
  const rows = sent(0, [["dogs", "NOUN", 9, "nsubj"]]);
  const a = M(rows), b = M(rows);
  assert.deepEqual(a, b); assert.notEqual(a.mentions[0], b.mentions[0]);
  assert.equal(a.mentions[0].parent, null);
});
