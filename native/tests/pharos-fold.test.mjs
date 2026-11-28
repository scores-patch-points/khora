// pharos-fold.test.mjs — the fold on the trail (the-fold/pharos-fold.mjs, 2026-11-28). Claims, each with its falsifier:
// (1) writeFoldReferents reads the text, cuts and reading entries from the log and leaves one text-referents entry in the canonical shape
//     (referents with spans, the held spectrum, faces), citing the three entries it read; (2) a second pass over the unchanged log writes
//     nothing (the trace is reused); (3) the pronouns are bound by khora's own presence rung: with the reading entry's rows the fold's
//     bindings equal a direct call of resolvePronounsByPresence on the same mentions and sentences with the canonical options;
// (4) a log with no reading for a text gives the typed gap no_rows and writes nothing; (5) no reader door runs: the fold of a text whose
//     rows were CHANGED in the log follows the log, not the text (a name the rows no longer tag as a name is no being).
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const PRI = process.env.KHORA_PRIORS_DIR ?? path.join(os.homedir(), "Documents", "janus", "priors"); const HAVE = fs.existsSync(PRI) && fs.readdirSync(PRI).some((f) => f.startsWith("ud-parser-eng-")); if (HAVE) process.env.KHORA_PRIORS_DIR ??= PRI;
const PH = [process.env.PHAROS_HOME, path.resolve(new URL("../../../pharos", import.meta.url).pathname)].filter(Boolean).map((p) => path.join(p, "lib", "pharos.mjs")).find((f) => fs.existsSync(f)); const OK = HAVE && !!PH;
const T = "Anna Petrova walked to the market on Monday. She bought bread there, and Boris met her at the gate.\n\nThe market was crowded. It closed at noon, and Petrova went home with her bread. Maria Silva saw Boris, and he waved.";
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "pharos-fold-"));
test("1-3. the fold leaves text-referents from the log, reuses its trace, and binds by the presence rung", { skip: !OK }, async () => {
  const { writeReading, sha16 } = await import("../the-fold/pharos-reading.mjs"); const { writeFoldReferents, foldReferents } = await import("../the-fold/pharos-fold.mjs"); const P = await import(PH);
  const dir = tmp(); const w = await writeReading(T, { language: "eng", log: "t", dir });
  assert.deepEqual(await writeFoldReferents({ log: "t", dir }), { texts: 1, written: 1, reused: 0, gaps: [] });
  assert.deepEqual(await writeFoldReferents({ log: "t", dir }), { texts: 1, written: 0, reused: 1, gaps: [] });
  const h = P.open("t", { dir, writer: "reader" }), e = P.fold(h, { kind: "text-referents" }).entries.at(-1);
  assert.equal(e.addr, `referents:${sha16(T)}`); assert.equal(e.cell, "INS·Figure"); assert.deepEqual([...e.of].sort(), [w.text, w.reading, w.cuts].sort());
  const anna = e.body.referents.find((r) => r.face === "Anna Petrova"); assert.ok(anna && anna.spans.length === 2, "Petrova is Anna Petrova");
  for (const r of e.body.referents) for (const [a, b] of r.spans) assert.ok(T.slice(a, b).length > 0);
  assert.ok(e.body.held.length >= 3 && e.body.held.every((x) => Array.isArray(x.at) && Array.isArray(x.cands)), "the held spectrum is kept");
  assert.ok(e.body.guess.length >= e.body.referents.reduce((n, r) => n + r.pronouns.length, 0), "the guess answers at least what the default rung bound");
  // (3) the same rung, called directly on the same inputs
  const { resolvePronounsByPresence } = await import("../adapters/text/pronouns.js"); const { canonicalReaderOptions } = await import("../the-fold/read-process.mjs"); const { beingsFromRows } = await import("../the-fold/fold-coref.mjs");
  const rows = P.fold(h, { kind: "text-reading" }).entries.at(-1).body.rows, cuts = P.fold(h, { kind: "text-cuts" }).entries.at(-1).body.cuts, B = beingsFromRows(rows), O = canonicalReaderOptions(), pp = O.pronounPresence("eng");
  const cast = e.body.referents.map((r) => ({ ref: r.ref, surface: r.face, mentionSpans: r.spans })); const np = [...(O.namePersonhood("eng")?.({ text: T, cast }) ?? [])]; const pg = O.genderPrior("eng")?.({ text: T, cast });
  const direct = resolvePronounsByPresence(cuts.map(([a, b]) => ({ text: T.slice(a, b), offset: a })), B.mentions.map((m) => ({ ref: m.being, start: m.at, end: m.end })), { ...pp, nonPersonal: np, nonPersonalSoft: pp.nonPersonalSoft ?? true, ...(pg?.size ? { priorGender: pg } : {}) });
  const mine = e.body.referents.flatMap((r) => r.pronouns.map(([a]) => `${a}:${r.ref}`)).sort(); assert.deepEqual(mine, direct.bindings.map((b) => `${b.offset}:${b.referentId}`).sort());
  assert.deepEqual(foldReferents({ text: T, rows, cuts, language: "eng" }).body, e.body, "pure: the same entries give the same body");
});
test("4-5. no rows is a typed gap; the fold follows the log's rows, not the text", { skip: !OK }, async () => {
  const { writeReading, sha16 } = await import("../the-fold/pharos-reading.mjs"); const { writeFoldReferents } = await import("../the-fold/pharos-fold.mjs"); const P = await import(PH);
  const d1 = tmp(), h1 = P.open("t", { dir: d1, writer: "khora" }); P.weave(h1, { cell: "DEF·Figure", kind: "kind", addr: "kind:text", body: { name: "text", cell: "INS·Ground", why: "a text" } }); P.weave(h1, { cell: "INS·Ground", kind: "text", addr: `text:${sha16(T)}`, body: { text: T, language: "eng" } });
  const r1 = await writeFoldReferents({ log: "t", dir: d1 }); assert.equal(r1.written, 0); assert.deepEqual(r1.gaps, [{ text: sha16(T), gap: "no_rows" }]);
  const d2 = tmp(); await writeReading(T, { language: "eng", log: "t", dir: d2 }); const h2 = P.open("t", { dir: d2, writer: "other" }), rd = P.fold(h2, { kind: "text-reading" }).entries.at(-1);
  P.weave(h2, { cell: "INS·Figure", kind: "text-reading", addr: rd.addr, body: { rows: rd.body.rows.map((r) => (r.form === "Boris" ? { ...r, upos: "NOUN" } : r)) }, of: rd.of });   // a later entry at the address: the rows no longer tag Boris as a name
  await writeFoldReferents({ log: "t", dir: d2 }); const e = P.fold(h2, { kind: "text-referents" }).entries.at(-1);
  assert.equal(e.body.referents.some((r) => r.face === "Boris"), false, "Boris is still in the text but not a name in the log's rows: the fold must not find him");
});
