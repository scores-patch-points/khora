// khora asks on the log which words the language's habit counts as mentions, takes the reader's answer off it, says when there is no habit, and refuses where the reader refused.
// The reader's answers here are written by hand, in the shape its own step writes (chain/admit-read.mjs): khora's part is what is checked. Needs PHAROS_LIB for the log; the first test needs nothing.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { ANSWER, ASK, CELL, admitterFor, admitterOf, askedFor } from "./admit.mjs"; import { perceiveReads } from "./perceive-read.mjs";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const rows = [{ id: 1, form: "dogs", lemma: "dog", upos: "NOUN", feats: "_", head: 2, deprel: "nsubj" }, { id: 2, form: "chase", lemma: "chase", upos: "VERB", feats: "VerbForm=Fin", head: 0, deprel: "root" }], sentences = [{ order: 0, rows }];
const record = { language: null, surface: { text: "dogs chase", keyOfId: { 1: "n1", 2: "n2" }, lines: ["1\tdogs", "2\tchase"] }, meaning: { nodes: [{ key: "n2", lemma: "chase", upos: "VERB", markers: [], feats: [{ name: "VerbForm", value: "Fin" }] }, { key: "n1", lemma: "dog", upos: "NOUN", markers: [], feats: [] }], markers: [], arcs: [{ from: null, to: "n2", rel: "root" }, { from: "n2", to: "n1", rel: "nsubj" }] } };
const kind = (r, name) => { if (!P.hasKind(r, name)) P.weave(r, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell: CELL } }); };
function log() { const dir = fs.mkdtempSync(path.join(os.tmpdir(), "khora-admit-")), r = P.open("reading", { dir, writer: "panini" }); kind(r, "panini.read"); kind(r, ANSWER);
  const read = P.weave(r, { cell: CELL, kind: "panini.read", addr: "read:one", body: { source: "by hand", language: "eng", records: P.putBlob(r, Buffer.from(JSON.stringify([record]))), sentences: 1, gaps: [], codec: "by hand" } }).id;
  return { dir, read, all: () => P.entries(P.open("reading", { dir, writer: "khora" })), blob: (h) => JSON.parse(P.getBlob(r, h).toString("utf8")), put: (x) => P.putBlob(r, Buffer.from(JSON.stringify(x))), answer: (ask, body) => P.weave(r, { cell: CELL, kind: ANSWER, addr: `admitted:${ask}`, of: [ask], body: { ask, ...body } }), run: () => perceiveReads({ dir, pharos: P, habits: true }), done: () => fs.rmSync(dir, { recursive: true, force: true }) }; }

test("where no habit is asked for khora's own rule stands, and the gap is named", async () => {
  const K = await admitterFor("eng"), out = K.admit(sentences);
  assert.equal(K.habit, null); assert.deepEqual(out.mentions.map((m) => m.id), [1]); assert.ok(out.gaps.some((g) => g.gap === "no_admission_habit"));
});

test("she asks once, with her own rule's mentions as a clue; waits; and the answer decides, each mention saying whether her rule admits it", needs, async () => {
  const L = log(), [first] = await L.run(); assert.ok(first.asked); const ask = L.all().find((e) => e.id === first.asked);
  assert.deepEqual([ask.kind, ask.by, ask.of], [ASK, "khora", [L.read]]); assert.deepEqual(L.blob(ask.body.mentions).map((m) => m.id), [1]); assert.deepEqual(L.blob(ask.body.sentences)[0].rows.map((r) => r.form), ["dogs", "chase"]);
  assert.deepEqual(await L.run(), [{ read: L.read, waits: first.asked }]); assert.equal(L.all().filter((e) => e.kind === ASK).length, 1, "asked once");
  L.answer(ask.id, { habit: { sha256: "h", treebank: "X", licence: "none" }, mentions: L.put([{ order: 0, id: 2, kind: "written", relation: "root", takes: false, person: null, number: null, gender: null }]) });
  const [out] = await L.run(), mentions = L.all().filter((e) => e.kind === "khora.mention"), run = L.all().find((e) => e.kind === "khora.admission_run"); assert.equal(out.admitted, 1);
  assert.deepEqual([mentions.length, mentions[0].addr.endsWith("#s0t2:written"), mentions[0].body.takes], [1, true, false]); assert.equal(run.body.habit, "h"); assert.deepEqual(await L.run(), [], "nothing is perceived twice"); L.done();
});

test("a language with no habit falls to her own rule and says so; what the reader refused is refused", needs, async () => {
  const L = log(), [{ asked }] = await L.run(); L.answer(asked, { habit: null, gap: "no admission habit for eng" }); const [out] = await L.run(); assert.equal(out.admitted, 1); assert.ok(out.gaps.includes("no_admission_habit")); L.done();
  const M = log(), [one] = await M.run(); M.answer(one.asked, { refused: "sha256 differs from its manifest" }); await assert.rejects(M.run, /refused.*sha256/); assert.equal(M.all().filter((e) => e.kind === "khora.mention").length, 0); M.done();
});

test("an answer is for the sentences that were asked about, and only the reader's own answer counts", needs, async () => {
  const L = log(), [{ asked }] = await L.run(), h = P.open("reading", { dir: L.dir, writer: "somebody" }); P.weave(h, { cell: CELL, kind: ANSWER, addr: "admitted:x", of: [asked], body: { ask: asked, habit: null } }); assert.ok((await L.run())[0].waits);
  L.answer(asked, { habit: { sha256: "h" }, mentions: L.put([]) }); const { ask, answer } = askedFor(L.all(), L.read); assert.throws(() => admitterOf({ P, h }, ask, answer).admit([{ order: 0, text: "other", rows }]), /other sentences/); L.done();
});
