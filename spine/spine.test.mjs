// The organs are the caller's (needs.mjs). Here a stand-in with the same names, which splits on spaces and knows nothing of any language, shows khora's own
// part: what it calls, what it keeps, the gaps it types. With KHORA_CODEC naming a module that exports the organs (and KHORA_PRIORS_DIR for its model), the
// last test runs the same spine over a real codec; without it that test is skipped, and nothing here says how well anything is read.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { hold, place } from "./nul.mjs";
import { sentencesOf, wordsOf, spellingsOf } from "./sig.mjs";
import { parseOf, meaningOf, recordOf } from "./ins.mjs";
import { openReadingLog } from "./record.mjs";

const TEXT = "Mina gave a book to Jonathan. Jonathan kept it.";
const standIn = {
  readerFor: async (text) => (text.trim() ? { language: "eng", evidence: "stand-in" } : { gap: { gap: "no_language" } }),
  sentences: (text) => text.split(". "),
  tokenize: (text) => text.split(" "),
  recaseEnglish: (text) => ({ text, changes: [], candidates: [], gaps: [] }),
  loadModel: (json) => json,
  analyse: (model, forms) => forms.map((form, i) => ({ id: i + 1, form, upos: model.upos })),
  karakaRows: (rows, { stem }) => rows.map((r) => ({ ...r, panini: `label:${stem}` })),
  referentsInOrder: (sentences) => ({ referents: sentences[0].rows.map((r) => r.form) }),
};

test("NUL: the original is held, and the language is what the codec says (or its typed gap)", async () => {
  const h = hold(TEXT);
  assert.equal(h.text, TEXT);
  assert.match(h.sha, /^[0-9a-f]{16}$/);
  assert.equal((await place(TEXT, standIn)).language, "eng");
  assert.equal((await place("  ", standIn)).gap.gap, "no_language");
});

test("with no codec khora refuses, naming the organ: it holds no reader and looks for none", async () => {
  await assert.rejects(() => place(TEXT), (e) => e.code === "NOT_GIVEN" && e.need.includes("readerFor"));
  for (const [run, name] of [[() => sentencesOf(TEXT), "sentences"], [() => wordsOf(TEXT), "tokenize"], [() => spellingsOf(TEXT), "recaseEnglish"], [() => meaningOf([]), "referentsInOrder"]]) assert.throws(run, (e) => e.code === "NOT_GIVEN" && e.need.includes(name), name);
});

test("SIG: sentences, words, spellings come from the codec; a language with no spelling organ is a typed gap", () => {
  assert.equal(sentencesOf(TEXT, "eng", standIn).length, 2);
  assert.ok(wordsOf(TEXT, "eng", standIn).includes("Mina"));
  assert.ok(Array.isArray(spellingsOf(TEXT, "eng", standIn).changes));
  assert.equal(spellingsOf("x", "grc").gaps[0].gap, "spelling_only_eng");
});

test("INS: no priors folder or no model is a typed gap; with one, every row is labelled and the record composed", async () => {
  const ws = wordsOf("Mina gave a book", "eng", standIn);
  const none = await parseOf(ws, "eng", standIn, { priorsDir: "" });
  assert.equal(none.gap.gap, "no_parser_prior");
  assert.match(none.gap.detail, /KHORA_PRIORS_DIR/);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "priors-"));
  assert.equal((await parseOf(ws, "eng", standIn, { priorsDir: dir })).gap.tried.length, 1);
  assert.equal((await parseOf(ws, "grc", standIn, { priorsDir: dir })).gap.gap, "no_parser_prior");
  fs.writeFileSync(path.join(dir, "parser-eng-ewt.json"), JSON.stringify({ upos: "X" }));
  const { rows } = await parseOf(ws, "eng", standIn, { priorsDir: dir });
  assert.deepEqual(rows.map((r) => [r.form, r.upos, r.panini]), ws.map((w) => [w, "X", "label:eng"]));
  const rec = recordOf(rows, meaningOf(rows, 0, standIn).referents);
  assert.equal(rec.coverage, 1);
  assert.deepEqual(rec.gaps, []);
  assert.deepEqual(recordOf([{ form: "a" }]).gaps.map((g) => g.gap), ["unlabeled_rows"]);
  fs.rmSync(dir, { recursive: true });
});

test("the reading log takes its library from the caller, or refuses", async () => {
  const kept = { lib: process.env.PHAROS_LIB, repo: process.env.PHAROS_REPO };
  delete process.env.PHAROS_LIB; delete process.env.PHAROS_REPO;
  const woven = [], pharos = { open: () => ({}), hasKind: () => false, weave: (h, e) => { woven.push(e.addr); return e; } };
  try {
    await assert.rejects(() => openReadingLog({ dir: os.tmpdir() }), (e) => e.code === "NOT_GIVEN");
    await openReadingLog({ dir: os.tmpdir(), pharos });
    assert.deepEqual(woven, ["kind:khora.sentence", "kind:khora.mention", "kind:khora.admission_run"]);
  } finally {
    if (kept.lib !== undefined) process.env.PHAROS_LIB = kept.lib;
    if (kept.repo !== undefined) process.env.PHAROS_REPO = kept.repo;
  }
});

test("INS·Figure admission: participants by role, unwritten subjects by the verb; no capital read", async () => {
  const { beingsOf } = await import("./beings.mjs");
  const rows = [
    { id: 1, form: "ἀνέβη", upos: "VERB", feats: "Mood=Ind|Number=Sing|Person=3|VerbForm=Fin", head: 0, deprel: "root" },
    { id: 2, form: "εἰς", upos: "ADP", feats: "_", head: 4, deprel: "case" },
    { id: 3, form: "τὸ", upos: "DET", feats: "_", head: 4, deprel: "det" },
    { id: 4, form: "ὄρος", upos: "NOUN", feats: "Case=Acc|Number=Sing", head: 1, deprel: "obl" },
    { id: 5, form: "πάλιν", upos: "ADV", feats: "_", head: 1, deprel: "advmod" },
  ];
  const { mentions } = beingsOf([{ order: 0, rows }]);
  assert.deepEqual(mentions.map((m) => [m.id, m.kind]), [[1, "unwritten"], [4, "written"]]);
});

test("INS·Figure admission: a helper verb's subject is its predicate's; no second, unwritten one", async () => {
  const { beingsOf } = await import("./beings.mjs");
  // planted rows, as a UD codec gives them: a copula and an auxiliary hang under the predicate, and so does the subject
  const said = [
    { id: 1, form: "aa", upos: "PRON", feats: "Number=Sing|Person=3", head: 3, deprel: "nsubj" },
    { id: 2, form: "bb", upos: "AUX", feats: "Number=Sing|Person=3|VerbForm=Fin", head: 3, deprel: "cop" },
    { id: 3, form: "cc", upos: "ADJ", feats: "_", head: 0, deprel: "root" },
  ];
  assert.deepEqual(beingsOf([{ order: 0, rows: said }]).mentions.map((m) => [m.id, m.kind]), [[1, "written"]]);
  const helped = [
    { id: 1, form: "aa", upos: "NOUN", feats: "Number=Sing", head: 3, deprel: "nsubj:pass" },
    { id: 2, form: "bb", upos: "AUX", feats: "Number=Sing|Person=3|VerbForm=Fin", head: 3, deprel: "aux:pass" },
    { id: 3, form: "cc", upos: "VERB", feats: "VerbForm=Part", head: 0, deprel: "root" },
  ];
  assert.deepEqual(beingsOf([{ order: 0, rows: helped }]).mentions.map((m) => [m.id, m.kind]), [[1, "written"]]);
  // with no subject written anywhere the helper still carries one, once
  const unsaid = said.slice(1);
  assert.deepEqual(beingsOf([{ order: 0, rows: unsaid }]).mentions.map((m) => [m.id, m.kind]), [[2, "unwritten"]]);
});

const CODEC = process.env.KHORA_CODEC;
test("over a real codec: NUL -> SIG -> INS, roles read, every row labelled", { skip: !CODEC && "no real codec given (KHORA_CODEC, a module exporting the organs of spine/needs.mjs)" }, async () => {
  const organs = await import(pathToFileURL(path.resolve(CODEC)).href);
  const p = await place(hold(TEXT).text, organs);
  assert.equal(p.language, "eng");
  const ss = sentencesOf(TEXT, p.language, organs);
  assert.ok(ss.length >= 2, `two sentences, got ${ss.length}`);
  const all = [];
  for (const s of ss) {
    const parsed = await parseOf(wordsOf(s, p.language, organs), p.language, organs);
    assert.ok(!parsed.gap, "set KHORA_PRIORS_DIR to the codec's priors");
    all.push(parsed.rows);
  }
  assert.ok(all.flat().every((r) => r.panini), "every row carries exactly one panini label (total by construction)");
  const byForm = new Map(all[0].map((r) => [r.form, r]));
  assert.equal(byForm.get("Mina")?.karaka, "kartṛ");
  assert.equal(byForm.get("book")?.karaka, "karman");
  assert.equal(recordOf(all[0], meaningOf(all[0], 0, organs)).coverage, 1);
});
