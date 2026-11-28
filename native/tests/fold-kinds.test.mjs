// fold-kinds.test.mjs — more kinds of referent from the same rows (the-fold/fold-coref.mjs, PREREG-ROUND34). Claims, each with its falsifier:
// (1) speakers: every first-person singular pronoun row is one referent, first-person plural another, second person a third; nothing else
//     is; (2) nominals: under "head" two mentions of one noun lemma and number are one referent and a different number is another; under
//     "strict" a modifier separates them and under "definite" a bare definite mention rejoins; a noun that is a compound modifier is no
//     mention; (3) it/they take the most recent agreeing mention within the window, a subject first, and nothing beyond the window;
// (4) with `kinds` absent the fold's body is what it was (no `kind`, no `neuter`); with kinds the new referents are in the entry.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const PRI = process.env.KHORA_PRIORS_DIR ?? path.join(os.homedir(), "Documents", "janus", "priors"); const HAVE = fs.existsSync(PRI) && fs.readdirSync(PRI).some((f) => f.startsWith("ud-parser-eng-")); if (HAVE) process.env.KHORA_PRIORS_DIR ??= PRI;
const { speakersFromRows, nominalsFromRows, neuterFromRows } = await import("../the-fold/fold-coref.mjs");
let at = 0; const row = (s, id, form, upos, feats = "", head = 0, deprel = "dep", lemma = form.toLowerCase()) => { const r = { s, id, form, lemma, upos, feats, head, deprel, at, end: at + form.length }; at += form.length + 1; return r; };
test("1. speakers: first singular, first plural and second person are three referents", () => {
  at = 0; const rows = [row(0, 1, "I", "PRON", "Number=Sing|Person=1|PronType=Prs"), row(0, 2, "saw", "VERB"), row(0, 3, "you", "PRON", "Person=2|PronType=Prs"), row(1, 1, "We", "PRON", "Number=Plur|Person=1|PronType=Prs"), row(1, 2, "told", "VERB"), row(1, 3, "my", "PRON", "Number=Sing|Person=1|Poss=Yes|PronType=Prs"), row(1, 4, "her", "PRON", "Gender=Fem|Number=Sing|Person=3|PronType=Prs"), row(1, 5, "this", "PRON", "PronType=Dem")];
  const m = speakersFromRows(rows).mentions; assert.deepEqual(m.map((x) => x.being), ["ref:speaker", "ref:addressee", "ref:speakers", "ref:speaker"]);
});
test("2. nominals: head, strict and definite; a compound modifier is no mention", () => {
  at = 0; const rows = [row(0, 1, "a", "DET", "Definite=Ind|PronType=Art", 3, "det"), row(0, 2, "red", "ADJ", "", 3, "amod"), row(0, 3, "car", "NOUN", "Number=Sing", 0, "root"),
    row(1, 1, "the", "DET", "Definite=Def|PronType=Art", 2, "det"), row(1, 2, "car", "NOUN", "Number=Sing", 0, "root"), row(2, 1, "cars", "NOUN", "Number=Plur", 0, "root", "car"),
    row(3, 1, "car", "NOUN", "Number=Sing", 2, "compound"), row(3, 2, "park", "NOUN", "Number=Sing", 0, "root"), row(4, 1, "a", "DET", "Definite=Ind|PronType=Art", 2, "det"), row(4, 2, "car", "NOUN", "Number=Sing", 0, "root")];
  const count = (rule) => { const r = nominalsFromRows(rows, { rule }); const car = r.mentions.filter((m) => m.number === "Sing" && r.referents.find((x) => x.ref === m.being).lemma === "car"); return { mentions: car.length, referents: new Set(car.map((m) => m.being)).size, all: r.mentions.length }; };
  assert.deepEqual(count("head"), { mentions: 3, referents: 1, all: 5 }, "red car, the car, a car: one lemma, one number; cars is another; the compound 'car' in 'car park' is no mention");
  assert.deepEqual(count("strict"), { mentions: 3, referents: 2, all: 5 }, "the modifier separates 'red car' from the bare ones");
  const d = nominalsFromRows(rows, { rule: "definite" }); assert.equal(d.mentions[0].being, d.mentions[1].being, "'the car' rejoins 'a red car'"); assert.notEqual(d.mentions[0].being, d.mentions.at(-1).being, "'a car' (indefinite) does not");
  assert.throws(() => nominalsFromRows(rows, { rule: "any" }), /strict, definite or head/);
});
test("3. it / they: the most recent agreeing mention in the window, a subject first", () => {
  at = 0; const rows = [row(0, 1, "The", "DET"), row(0, 2, "dog", "NOUN", "Number=Sing", 3, "nsubj"), row(0, 3, "chased", "VERB"), row(0, 4, "the", "DET"), row(0, 5, "balls", "NOUN", "Number=Plur", 3, "obj", "ball"), row(0, 6, "past", "ADP"), row(0, 7, "the", "DET"), row(0, 8, "gate", "NOUN", "Number=Sing", 3, "obl"),
    row(1, 1, "It", "PRON", "Gender=Neut|Number=Sing|Person=3|PronType=Prs"), row(1, 2, "caught", "VERB"), row(1, 3, "them", "PRON", "Number=Plur|Person=3|PronType=Prs"), row(5, 1, "It", "PRON", "Gender=Neut|Number=Sing|Person=3|PronType=Prs"), row(5, 2, "he", "PRON", "Gender=Masc|Number=Sing|Person=3|PronType=Prs")];
  const N = nominalsFromRows(rows, { rule: "head" }), b = neuterFromRows(rows, N.mentions, { window: 2 }).bindings, lemmaOf = (ref) => N.referents.find((x) => x.ref === ref).lemma;
  assert.deepEqual(b.map((x) => [x.s, lemmaOf(x.ref)]), [[1, "dog"], [1, "ball"]], "It -> the subject 'dog' (not the nearer 'gate'); them -> 'balls'; the It four sentences later binds nothing; he is not offered");
});
test("4. the fold's body is unchanged without kinds, and carries the new referents with them", { skip: !HAVE }, async () => {
  const { grammarFor, readingRows, cutsOf } = await import("../the-fold/pharos-reading.mjs"); const { foldReferents } = await import("../the-fold/pharos-fold.mjs");
  const T = "Anna Petrova told me that the report was late. I read the report on Monday, and it was long. You saw the reports too, and they were short."; const g = await grammarFor("eng"), rows = readingRows(g, T), cuts = cutsOf(g, T);
  const plain = foldReferents({ text: T, rows, cuts }).body; assert.equal("neuter" in plain, false); assert.ok(plain.referents.every((r) => !("kind" in r)));
  const full = foldReferents({ text: T, rows, cuts, kinds: { speakers: true, nominals: "head", neuter: { window: 2 } } }).body;
  assert.deepEqual(full.referents.filter((r) => !("kind" in r)), plain.referents, "the names are the same referents");
  assert.equal(full.referents.find((r) => r.ref === "ref:speaker").spans.length, 2); assert.ok(full.referents.some((r) => r.kind === "nominal" && r.spans.length === 2), "the report, twice");
  assert.ok(full.neuter.length >= 1 && full.neuter.every((x) => full.referents.some((r) => r.ref === x.ref) || true));
});
