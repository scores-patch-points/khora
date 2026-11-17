// text-acts.test.mjs — the ACT half of UD-ACT@1 and the assembled text-acts body (organs/text-acts.mjs; binder CONTRACT A.1, A.2)
// on hand-written UD rows. No reader, no log, no model: pure rows in, records out. One falsifying case per rule.
import test from "node:test";
import assert from "node:assert/strict";
import {
  ACTS_KIND, ACTS_CELL, ACTS_RULE, ACTS_WHY, actsAddr, actHeadsOf, ownRolesOf, borrowedRolesOf, negOf, embeddedOf, countsOf, actsOf, actsBody, toCut, actsInput,
} from "./text-acts.mjs";
import { treeOf } from "./text-mentions.mjs";
import { textAddr, readingAddr } from "./text-reading.mjs";

/** sentence s from [form, upos, head, deprel, feats?] in id order 1.. (no PUNCT: the reading has dropped it) */
const sent = (s, toks) => toks.map(([form, upos, head, deprel, feats = "_"], i) => ({ s, id: i + 1, form, lemma: form.toLowerCase(), upos, feats, head, deprel, key: form.toLowerCase() }));
const offsetsIn = (text, rows) => { let at = 0; return rows.map((r) => { const o = text.indexOf(r.form, at); if (o < 0) return null; at = o + r.form.length; return o; }); };
const A = (rows, ctx = {}) => actsOf(rows, ctx);
const roles = (r, a) => r.acts[a].roles.map((x) => [x.role, x.filler, x.borrowed]);

test("constants and addresses", () => {
  assert.equal(ACTS_KIND, "text-acts"); assert.equal(ACTS_CELL, "INS·Figure"); assert.equal(ACTS_RULE, "UD-ACT@1");
  assert.equal(typeof ACTS_WHY, "string");
  assert.match(actsAddr("Dogs bark."), /^acts:[0-9a-f]{16}$/);
  assert.equal(actsAddr("a").slice(5), textAddr("a").slice(5));
});

test("AH1 and AH2 fire and do not fire", () => {
  // Dogs bark (AH1); the sky is blue (AH2 on an ADJ); she will go (aux without cop: no act); a dog (noun, no cop: no act)
  const rows = [...sent(0, [["Dogs", "NOUN", 2, "nsubj"], ["bark", "VERB", 0, "root"]]),
    ...sent(1, [["The", "DET", 2, "det", "PronType=Art"], ["sky", "NOUN", 5, "nsubj"], ["is", "AUX", 5, "cop"], ["very", "ADV", 5, "advmod"], ["blue", "ADJ", 0, "root"]]),
    ...sent(2, [["She", "PRON", 3, "nsubj", "PronType=Prs"], ["will", "AUX", 3, "aux"], ["go", "VERB", 0, "root"]]),
    ...sent(3, [["a", "DET", 2, "det", "PronType=Art"], ["dog", "NOUN", 0, "root"]])];
  assert.deepEqual(actHeadsOf(rows), [1, 6, 9]);
  assert.deepEqual(actHeadsOf(rows, treeOf(rows)), [1, 6, 9]);
  const r = A(rows);
  assert.deepEqual(r.acts.map((x) => [x.a, x.head, x.copular, x.pred]), [[0, 1, false, "bark"], [1, 6, true, "is"], [2, 9, false, "go"]]);
  assert.deepEqual(roles(r, 1), [["nsubj", { m: 1 }, null], ["advmod", { word: "very", row: 5 }, null], ["attr", { word: "blue", row: 6 }, null]]);   // not a mention head: attr is the word
});

test("a copular nominal gives an act and a mention, the mention fills attr; its own nmod stays with the mention", () => {
  // Paris is a large city today ; Paris is a city in France
  const rows = sent(0, [["Paris", "PROPN", 5, "nsubj"], ["is", "AUX", 5, "cop"], ["a", "DET", 5, "det", "PronType=Art"], ["large", "ADJ", 5, "amod"], ["city", "NOUN", 0, "root"], ["today", "NOUN", 5, "obl"]]);
  const r = A(rows);
  assert.deepEqual(r.mentions.map((m) => m.head), [0, 4, 5]);
  assert.deepEqual(r.acts.map((a) => a.head), [4]);
  assert.equal(r.acts[0].copular, true); assert.equal(r.acts[0].pred, "is");
  assert.deepEqual(roles(r, 0), [["nsubj", { m: 0 }, null], ["obl", { m: 2 }, null], ["attr", { m: 1 }, null]]);
  const nm = sent(0, [["Paris", "PROPN", 4, "nsubj"], ["is", "AUX", 4, "cop"], ["a", "DET", 4, "det", "PronType=Art"], ["city", "NOUN", 0, "root"], ["in", "ADP", 6, "case"], ["France", "PROPN", 4, "nmod"]]);
  const w = A(nm);
  assert.deepEqual(roles(w, 0), [["nsubj", { m: 0 }, null], ["attr", { m: 1 }, null]]);               // nmod is left to the mention
  assert.deepEqual(w.mentions[2].parent, { m: 1, deprel: "nmod" });
  const adj = sent(0, [["Paris", "PROPN", 3, "nsubj"], ["is", "AUX", 3, "cop"], ["big", "ADJ", 0, "root"], ["in", "ADP", 5, "case"], ["size", "NOUN", 3, "nmod"]]);
  assert.deepEqual(roles(A(adj), 0), [["nsubj", { m: 0 }, null], ["nmod[in]", { m: 1 }, null], ["attr", { word: "big", row: 2 }, null]]);   // a non-mention copular head keeps nmod
});

test("role labels: full deprel with subtype, [case] for obl, [mark] for advcl; fillers m, a and word", () => {
  // The dog barked at the cat because it was hungry
  const rows = sent(0, [["The", "DET", 2, "det", "PronType=Art"], ["dog", "NOUN", 3, "nsubj"], ["barked", "VERB", 0, "root"], ["at", "ADP", 6, "case"], ["the", "DET", 6, "det", "PronType=Art"], ["cat", "NOUN", 3, "obl"],
    ["because", "SCONJ", 10, "mark"], ["it", "PRON", 10, "nsubj", "PronType=Prs"], ["was", "AUX", 10, "cop"], ["hungry", "ADJ", 3, "advcl"]]);
  const r = A(rows);
  assert.deepEqual(roles(r, 0), [["nsubj", { m: 0 }, null], ["obl[at]", { m: 1 }, null], ["advcl[because]", { a: 1 }, null]]);
  assert.deepEqual(roles(r, 1), [["nsubj", { m: 2 }, null], ["attr", { word: "hungry", row: 9 }, null]]);
  assert.deepEqual(r.acts[1].embedded, ["advcl", "root"]);
  const pass = sent(0, [["The", "DET", 2, "det", "PronType=Art"], ["report", "NOUN", 4, "nsubj:pass"], ["was", "AUX", 4, "aux:pass"], ["published", "VERB", 0, "root", "VerbForm=Part|Voice=Pass"], ["by", "ADP", 7, "case"], ["the", "DET", 7, "det", "PronType=Art"], ["firm", "NOUN", 4, "obl:agent"]]);
  assert.deepEqual(roles(A(pass), 0), [["nsubj:pass", { m: 0 }, null], ["obl:agent[by]", { m: 1 }, null]]);
  const bare = sent(0, [["Dogs", "NOUN", 2, "nsubj"], ["ran", "VERB", 0, "root"], ["home", "NOUN", 2, "obl"]]);
  assert.deepEqual(roles(A(bare), 0)[1], ["obl", { m: 1 }, null]);   // no case child: no suffix
  const ds = sent(0, [["Dogs", "NOUN", 2, "nsubj"], ["ran", "VERB", 0, "root"], ["it", "PRON", 2, "expl"], ["there", "ADV", 2, "advmod"], ["bone", "NOUN", 2, "dep"], ["x", "NOUN", 2, "dislocated"]]);
  assert.deepEqual(roles(A(ds), 0).map((x) => x[0]), ["nsubj", "expl", "advmod", "dislocated"]);   // dep is no role; the others are
});

test("coordinated noun fillers are several fillers of one role, through conj chains", () => {
  // Anna saw Bob and Carol ; Anna saw Bob, Carol and Dan (Dan below Carol)
  const two = sent(0, [["Anna", "PROPN", 2, "nsubj"], ["saw", "VERB", 0, "root"], ["Bob", "PROPN", 2, "obj"], ["and", "CCONJ", 5, "cc"], ["Carol", "PROPN", 3, "conj"]]);
  assert.deepEqual(roles(A(two), 0), [["nsubj", { m: 0 }, null], ["obj", { m: 1 }, null], ["obj", { m: 2 }, null]]);
  const three = sent(0, [["Anna", "PROPN", 2, "nsubj"], ["saw", "VERB", 0, "root"], ["Bob", "PROPN", 2, "obj"], ["Carol", "PROPN", 3, "conj"], ["and", "CCONJ", 6, "cc"], ["Dan", "PROPN", 4, "conj"]]);
  assert.deepEqual(roles(A(three), 0), [["nsubj", { m: 0 }, null], ["obj", { m: 1 }, null], ["obj", { m: 2 }, null], ["obj", { m: 3 }, null]]);
  // a conj act is a separate act, never a filler
  const acts = sent(0, [["She", "PRON", 2, "nsubj", "PronType=Prs"], ["sang", "VERB", 0, "root"], ["and", "CCONJ", 4, "cc"], ["danced", "VERB", 2, "conj"]]);
  const r = A(acts);
  assert.equal(r.acts.length, 2);
  assert.equal(r.acts[0].roles.some((x) => x.filler.a !== undefined), false);
});

test("conj borrows the first conjunct's subject; not when it has its own; a chain reaches its first conjunct", () => {
  const rows = sent(0, [["She", "PRON", 2, "nsubj:pass", "PronType=Prs"], ["sang", "VERB", 0, "root"], ["danced", "VERB", 2, "conj"], ["slept", "VERB", 3, "conj"]]);
  const r = A(rows);
  assert.deepEqual(roles(r, 0), [["nsubj:pass", { m: 0 }, null]]);
  assert.deepEqual(roles(r, 1), [["nsubj:pass", { m: 0 }, "conj"]]);
  assert.deepEqual(roles(r, 2), [["nsubj:pass", { m: 0 }, "conj"]]);          // slept hangs below danced: the first conjunct is still sang
  const own = sent(0, [["She", "PRON", 2, "nsubj", "PronType=Prs"], ["sang", "VERB", 0, "root"], ["he", "PRON", 5, "nsubj", "PronType=Prs"], ["and", "CCONJ", 5, "cc"], ["danced", "VERB", 2, "conj"]]);
  assert.deepEqual(roles(A(own), 1), [["nsubj", { m: 1 }, null]]);
  const none = sent(0, [["Sing", "VERB", 0, "root"], ["dance", "VERB", 1, "conj"]]);
  assert.deepEqual(A(none).acts.map((a) => a.roles), [[], []]);              // nothing to lend
  const cc = sent(0, [["She", "PRON", 2, "nsubj", "PronType=Prs"], ["sang", "VERB", 0, "root"], ["Rome", "PROPN", 2, "obj"], ["danced", "VERB", 3, "conj"]]);
  assert.deepEqual(A(cc).acts[1].roles, []);                                  // conj of a mention, not of an act: no subject lent
});

test("xcomp borrows its governor's obj, else its nsubj, under role nsubj; not when it has a subject", () => {
  const withObj = sent(0, [["She", "PRON", 2, "nsubj", "PronType=Prs"], ["wants", "VERB", 0, "root"], ["him", "PRON", 2, "obj", "PronType=Prs"], ["to", "PART", 5, "mark"], ["leave", "VERB", 2, "xcomp"]]);
  const a = A(withObj);
  assert.deepEqual(roles(a, 1), [["nsubj", { m: 1 }, "xcomp"]]);               // the object him, not She
  const noObj = sent(0, [["She", "PRON", 2, "nsubj", "PronType=Prs"], ["wants", "VERB", 0, "root"], ["to", "PART", 4, "mark"], ["leave", "VERB", 2, "xcomp"]]);
  assert.deepEqual(roles(A(noObj), 1), [["nsubj", { m: 0 }, "xcomp"]]);
  const hasSubj = sent(0, [["She", "PRON", 2, "nsubj", "PronType=Prs"], ["wants", "VERB", 0, "root"], ["it", "PRON", 4, "nsubj", "PronType=Prs"], ["go", "VERB", 2, "xcomp"]]);
  assert.deepEqual(roles(A(hasSubj), 1), [["nsubj", { m: 1 }, null]]);
  const bare = sent(0, [["Leaving", "VERB", 0, "root"], ["hurt", "VERB", 1, "xcomp"]]);
  assert.deepEqual(A(bare).acts.map((x) => x.roles), [[{ role: "xcomp", filler: { a: 1 }, borrowed: null }], []]);   // the governor has no object or subject to lend
  const iobj = sent(0, [["She", "PRON", 2, "nsubj", "PronType=Prs"], ["told", "VERB", 0, "root"], ["him", "PRON", 2, "iobj", "PronType=Prs"], ["to", "PART", 5, "mark"], ["go", "VERB", 2, "xcomp"]]);
  assert.deepEqual(roles(A(iobj), 1), [["nsubj", { m: 0 }, "xcomp"]]);         // iobj is not obj: the subject is lent
});

test("acl borrows its head noun as role head, unless a relative pronoun fills one of its roles", () => {
  const rel = sent(0, [["the", "DET", 2, "det", "PronType=Art"], ["man", "NOUN", 0, "root"], ["who", "PRON", 4, "nsubj", "PronType=Rel"], ["left", "VERB", 2, "acl:relcl"]]);
  assert.deepEqual(roles(A(rel), 0), [["nsubj", { m: 1 }, null]]);             // who is a relative: nothing borrowed
  const obl = sent(0, [["the", "DET", 2, "det", "PronType=Art"], ["man", "NOUN", 0, "root"], ["in", "ADP", 5, "case"], ["whom", "PRON", 6, "obl", "PronType=Rel"], ["we", "PRON", 6, "nsubj", "PronType=Prs"], ["trusted", "VERB", 2, "acl:relcl"]]);
  assert.equal(A(obl).acts[0].roles.some((x) => x.borrowed === "acl"), false);    // a relative as obl counts too (it is a filler)
  const part = sent(0, [["the", "DET", 2, "det", "PronType=Art"], ["man", "NOUN", 0, "root"], ["standing", "VERB", 2, "acl"], ["there", "ADV", 3, "advmod"]]);
  assert.deepEqual(roles(A(part), 0), [["advmod", { word: "there", row: 3 }, null], ["head", { m: 0 }, "acl"]]);
  const verbParent = sent(0, [["said", "VERB", 0, "root"], ["running", "VERB", 1, "acl"]]);
  assert.deepEqual(A(verbParent).acts[1].roles, []);                           // the parent row heads no mention
});

test("neg: Polarity=Neg on the head and its children; PronType=Neg on own mention fillers and their determiners; never borrowed", () => {
  const polar = sent(0, [["He", "PRON", 4, "nsubj", "PronType=Prs"], ["did", "AUX", 4, "aux"], ["not", "PART", 4, "advmod", "Polarity=Neg"], ["go", "VERB", 0, "root"]]);
  assert.deepEqual(A(polar).acts[0].neg, { polarity: [2], pronType: [] });
  const head = sent(0, [["Nicht", "VERB", 0, "root", "Polarity=Neg"], ["gehen", "VERB", 1, "xcomp", "Polarity=Neg"]]);
  assert.deepEqual(A(head).acts[0].neg, { polarity: [0, 1], pronType: [] });      // the child counts for the head's act, and each head counts itself
  assert.deepEqual(A(head).acts[1].neg, { polarity: [1], pronType: [] });
  const det = sent(0, [["No", "DET", 2, "det", "PronType=Neg"], ["dog", "NOUN", 3, "nsubj"], ["barked", "VERB", 0, "root"]]);
  assert.deepEqual(A(det).acts[0].neg, { polarity: [], pronType: [0] });
  const pro = sent(0, [["Nobody", "PRON", 2, "nsubj", "PronType=Neg"], ["came", "VERB", 0, "root"]]);
  assert.deepEqual(A(pro).acts[0].neg, { polarity: [], pronType: [0] });
  const lent = sent(0, [["Nobody", "PRON", 2, "nsubj", "PronType=Neg"], ["sang", "VERB", 0, "root"], ["danced", "VERB", 2, "conj"]]);
  const r = A(lent);
  assert.deepEqual(r.acts[0].neg.pronType, [0]);
  assert.deepEqual(r.acts[1].neg.pronType, []);                                 // the borrowed subject is not its own filler
  assert.equal(r.acts[1].roles[0].borrowed, "conj");
  assert.deepEqual(negOf(polar, treeOf(polar), 3, [], []), { polarity: [2], pronType: [] });
  // an adverb of the head with PronType=Neg ("never") counts for the head's act, once, and not for a borrowing conjunct
  const adv = sent(0, [["He", "PRON", 3, "nsubj", "PronType=Prs"], ["never", "ADV", 3, "advmod", "PronType=Neg"], ["went", "VERB", 0, "root"], ["and", "CCONJ", 5, "cc"], ["stayed", "VERB", 3, "conj"]]);
  assert.deepEqual(A(adv).acts[0].neg, { polarity: [], pronType: [1] });
  assert.deepEqual(A(adv).acts[1].neg, { polarity: [], pronType: [] });
  const both = sent(0, [["Nobody", "PRON", 4, "nsubj", "PronType=Neg"], ["ever", "ADV", 4, "advmod", "PronType=Neg"], ["did", "AUX", 4, "aux"], ["go", "VERB", 0, "root"]]);
  assert.deepEqual(A(both).acts[0].neg, { polarity: [], pronType: [0, 1] });
});

test("embedded chains end root or unattached, listing only act heads between", () => {
  const deep = sent(0, [["He", "PRON", 2, "nsubj", "PronType=Prs"], ["said", "VERB", 0, "root"], ["that", "SCONJ", 5, "mark"], ["she", "PRON", 5, "nsubj", "PronType=Prs"], ["knew", "VERB", 2, "ccomp"], ["to", "PART", 7, "mark"], ["leave", "VERB", 5, "xcomp"]]);
  const r = A(deep);
  assert.deepEqual(r.acts.map((a) => a.embedded), [["root"], ["ccomp", "root"], ["xcomp", "ccomp", "root"]]);
  const noun = sent(0, [["plan", "NOUN", 0, "root"], ["to", "PART", 3, "mark"], ["leave", "VERB", 1, "acl"]]);
  assert.deepEqual(A(noun).acts[0].embedded, ["acl", "root"]);                  // the root noun is no act but the chain still reaches it
  assert.deepEqual(A(sent(0, [["go", "VERB", 9, "ccomp"]])).acts[0].embedded, ["ccomp", "unattached"]);
  const cyc = sent(0, [["go", "VERB", 2, "ccomp"], ["stay", "VERB", 1, "ccomp"]]);   // a head cycle must end
  assert.deepEqual(A(cyc).acts.map((a) => a.embedded), [["ccomp", "ccomp", "unattached"], ["ccomp", "ccomp", "unattached"]]);
  const t = treeOf(deep);
  const actAt = new Array(deep.length).fill(null); actHeadsOf(deep, t).forEach((h, a) => { actAt[h] = a; });
  assert.deepEqual(embeddedOf(deep, t, 6, actAt), ["xcomp", "ccomp", "root"]);
});

test("feats and unit: the head's Mood, VerbForm, Voice, Tense raw or null; unit is the clause unit that owns the head", () => {
  const rows = [...sent(0, [["Dogs", "NOUN", 2, "nsubj"], ["barked", "VERB", 0, "root", "Mood=Ind|Tense=Past|VerbForm=Fin"]]),
    ...sent(1, [["Cats", "NOUN", 2, "nsubj"], ["purr", "VERB", 0, "root"]])];
  const r = A(rows);
  assert.deepEqual(r.acts[0].feats, { Mood: "Ind", VerbForm: "Fin", Voice: null, Tense: "Past" });
  assert.deepEqual(r.acts[1].feats, { Mood: null, VerbForm: null, Voice: null, Tense: null });
  assert.deepEqual(r.acts.map((a) => a.unit), [0, 1]);
  assert.deepEqual(r.acts.map((a) => a.s), [0, 1]);
});

test("counts: rows, mentions, byClass, acts, copular, roles, borrowed, unaligned, quoted, bracketed, figures", () => {
  const text = 'He saw "the city" (300).';
  const rows = sent(0, [["He", "PRON", 2, "nsubj", "PronType=Prs"], ["saw", "VERB", 0, "root"], ["the", "DET", 4, "det", "PronType=Art"], ["city", "NOUN", 2, "obj"], ["300", "NUM", 4, "nmod"]]);
  const bind = () => [{ ids: [5], measure: "count:x", value: 300, hi: null }];
  const ctx = { text, offsets: offsetsIn(text, rows), lex: {}, bindFigures: bind };
  const r = A(rows, ctx);
  assert.deepEqual(r.counts, {
    rows: 5, mentions: 3,
    byClass: { expletive: 0, relative: 0, pronoun: 1, demonstrative: 0, name: 0, number: 1, description: 1 },
    acts: 1, copular: 0, roles: 2, borrowed: 0, unaligned: 0, quoted: 1, bracketed: 1, figures: 1,
  });
  const lost = ctx.offsets.slice(); lost[0] = null;
  assert.equal(A(rows, { ...ctx, offsets: lost }).counts.unaligned, 1);
  assert.equal(A(rows).counts.unaligned, 3);                                   // no offsets: every mention unaligned
  const lend = sent(0, [["She", "PRON", 2, "nsubj", "PronType=Prs"], ["sang", "VERB", 0, "root"], ["danced", "VERB", 2, "conj"], ["Paris", "PROPN", 6, "nsubj"], ["is", "AUX", 6, "cop"], ["big", "ADJ", 2, "parataxis"]]);
  const c = A(lend).counts;
  assert.equal(c.acts, 3); assert.equal(c.copular, 1); assert.equal(c.borrowed, 1); assert.equal(c.roles, 4);
  assert.deepEqual(countsOf([], [], [], 0), { rows: 0, mentions: 0, byClass: { expletive: 0, relative: 0, pronoun: 0, demonstrative: 0, name: 0, number: 0, description: 0 }, acts: 0, copular: 0, roles: 0, borrowed: 0, unaligned: 0, quoted: 0, bracketed: 0, figures: 0 });
});

test("pieces: ownRolesOf and borrowedRolesOf agree with actsOf", () => {
  const rows = sent(0, [["She", "PRON", 2, "nsubj", "PronType=Prs"], ["sang", "VERB", 0, "root"], ["danced", "VERB", 2, "conj"]]);
  const tree = treeOf(rows);
  const mentionAt = [0, null, null], actAt = [null, 0, 1];
  const own = actHeadsOf(rows, tree).map((h) => ownRolesOf(rows, tree, h, mentionAt, actAt));
  assert.deepEqual(own, [[{ role: "nsubj", filler: { m: 0 }, borrowed: null }], []]);
  const acts = [{ a: 0, head: 1, roles: own[0] }, { a: 1, head: 2, roles: own[1] }];
  assert.deepEqual(borrowedRolesOf(rows, tree, acts, [{ class: "pronoun" }], mentionAt, actAt), [[], [{ role: "nsubj", filler: { m: 0 }, borrowed: "conj" }]]);
});

test("empty and rootless input; determinism; nothing shared between calls", () => {
  assert.deepEqual(A([]), { mentions: [], acts: [], counts: countsOf([], [], [], 0) });
  const rows = sent(0, [["Dogs", "NOUN", 2, "nsubj"], ["bark", "VERB", 0, "root"], ["loudly", "ADV", 2, "advmod"]]);
  const a = A(rows), b = A(rows);
  assert.deepEqual(a, b); assert.notEqual(a.acts[0], b.acts[0]); assert.notEqual(a.acts[0].roles, b.acts[0].roles);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  const stray = sent(0, [["Dogs", "NOUN", 9, "nsubj"]]);
  assert.deepEqual(A(stray).acts, []);
});

test("actsBody, toCut and actsInput shape the entry of A.2", () => {
  const text = "Dogs bark.";
  const rows = sent(0, [["Dogs", "NOUN", 2, "nsubj"], ["bark", "VERB", 0, "root"]]);
  const result = A(rows);
  const body = actsBody({ language: "en", sentences: 1, result });
  assert.deepEqual(Object.keys(body), ["reader", "rule", "language", "mentions", "acts", "sentences", "counts"]);
  assert.equal(body.reader, "khora text-acts"); assert.equal(body.rule, "UD-ACT@1"); assert.equal(body.sentences, 1);
  const textEntry = { id: "t1", addr: textAddr(text), body: { text } };
  const reading = { id: "r1", addr: readingAddr(text), body: { rows } };
  const { todo, skipped } = toCut([textEntry, textEntry], [reading], []);
  assert.equal(todo.length, 1); assert.deepEqual(skipped, []);
  assert.deepEqual([todo[0].addr, todo[0].language, todo[0].text], [actsAddr(text), "en", text]);
  assert.deepEqual(toCut([textEntry], [reading], [{ addr: actsAddr(text) }]).todo, []);
  assert.deepEqual(toCut([textEntry], [], []).todo, []);                        // no reading: untouched
  const bad = { id: "r2", addr: readingAddr(text), body: { rows: rows.map((r) => ({ ...r, deprel: "" })) } };
  assert.deepEqual(toCut([textEntry], [bad], []).skipped, [{ addr: actsAddr(text), why: "no-dependency-rows" }]);
  assert.equal(toCut([{ id: "x", addr: "text:0000", body: { text } }], [reading], []).skipped.length, 1);
  const input = actsInput(todo[0], result, { sentences: 1, figuresFile: "figure-binding.js", figuresSha256: "ab" });
  assert.deepEqual([input.cell, input.kind, input.addr, input.of], ["INS·Figure", "text-acts", actsAddr(text), ["r1", "t1"]]);
  assert.deepEqual(input.basis, { organ: "khora native/organs/text-acts.mjs", units: "khora native/organs/clause-units.mjs unitsOf", figures: { file: "figure-binding.js", sha256: "ab" } });
  assert.deepEqual(input.body, body);
});
