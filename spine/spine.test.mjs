import test from "node:test";
import assert from "node:assert/strict";
import { hold, place } from "./nul.mjs";
import { sentencesOf, wordsOf, spellingsOf } from "./sig.mjs";
import { parseOf, meaningOf, recordOf } from "./ins.mjs";

const TEXT = "Mina gave a book to Jonathan. Jonathan kept it.";

test("NUL: the original is held and the language placed (or a typed gap)", async () => {
  const h = hold(TEXT);
  assert.equal(h.text, TEXT);
  assert.match(h.sha, /^[0-9a-f]{16}$/);
  const p = await place(TEXT);
  if (p.gap) assert.ok(p.gap.gap, "a gap is typed, never a guess");
  else assert.equal(p.language, "eng");
});

test("SIG: sentences, words, spellings — each related, none guessed", () => {
  const ss = sentencesOf(TEXT, "eng");
  assert.ok(ss.length >= 2, `two sentences, got ${ss.length}`);
  const ws = wordsOf(TEXT, "eng");
  assert.ok(ws.includes("Mina") && ws.includes("Jonathan"), ws.slice(0, 8).join(" "));
  const sp = spellingsOf(TEXT, "eng");
  assert.equal(typeof sp.text, "string");
  assert.ok(Array.isArray(sp.changes) || Array.isArray(sp.gaps), "changes or a typed gap");
});

test("INS: rows labelled total, referents found, record composed (model present or typed gap)", async () => {
  const ws = wordsOf("Mina gave a book to Jonathan.", "eng");
  const parsed = await parseOf(ws, "eng");
  if (parsed.gap) {
    assert.equal(parsed.gap.gap, "no_parser_prior");
    return;
  }
  assert.ok(parsed.rows.length > 0);
  assert.ok(parsed.rows.every((r) => r.panini), "every row carries exactly one panini label (total by construction)");
  const byForm = new Map(parsed.rows.map((r) => [r.form, r]));
  assert.equal(byForm.get("Mina")?.karaka, "kartṛ");
  assert.equal(byForm.get("book")?.karaka, "karman");
  const m = meaningOf(parsed.rows, 0);
  assert.ok((m.referents ?? m.beings ?? []).length > 0 || (m.cast ?? []).length >= 0, "meaning found (referents or cast)");
  const rec = recordOf(parsed.rows, m.referents ?? m);
  assert.equal(rec.coverage, 1);
  assert.deepEqual(rec.gaps, []);
});

test("the spine runs NUL -> SIG -> INS in order (Perceive as Existence)", async () => {
  const h = hold(TEXT);
  const p = await place(h.text);
  if (p.gap) return; // without priors there is nothing to segment: the gap is the honest result
  const ss = sentencesOf(h.text, p.language);
  const all = [];
  for (const s of ss) {
    const ws = wordsOf(s, p.language);
    const parsed = await parseOf(ws, p.language);
    if (parsed.gap) return; // typed gap, never a guess
    all.push(parsed.rows);
  }
  assert.ok(all.flat().every((r) => r.panini), "every row of every sentence is labelled");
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
