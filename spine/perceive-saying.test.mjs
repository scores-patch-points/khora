// A saying is perceived off the log: the reader's read of each sentence and Penelope's entry before it are planted by hand, as each writes them; khôra takes the act and what
// a word was taken for from Penelope's entry, her text rests on both, a second fold adds nothing, and a read with no entry of Penelope's before it is refused, not taken in
// bare. The records are made by hand, so nothing here says how well anything is read. Needs PHAROS_LIB (the log library); skipped without it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { perceiveSaying } from "./perceive-saying.mjs";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const eot = (a, v) => ({ language: null, surface: { text: `${a}s ${v}`, keyOfId: { 1: "n1", 2: "n2" }, lines: [`1\t${a}s`, `2\t${v}`] }, meaning: { nodes: [{ key: "n2", lemma: v, upos: "VERB", markers: [], feats: [{ name: "VerbForm", value: "Fin" }, { name: "Mood", value: "Ind" }] }, { key: "n1", lemma: a, upos: "NOUN", markers: [], feats: [] }], markers: [], arcs: [{ from: null, to: "n2", rel: "root" }, { from: "n2", to: "n1", rel: "nsubj", panini: "kartṛ" }] } });
const kind = (h, name, cell) => { if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } }); };
/** what stands on the log before her stage: the instance's saying, the reader's read of each sentence alone, and (unless left out) Penelope's entry before each */
function planted(sentences, { before = true } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "khora-saying-")), I = P.open("khora", { dir, writer: "elinor" }), R = P.open("khora", { dir, writer: "panini" }), B = P.open("khora", { dir, writer: "penelope" });
  kind(I, "instance.saying", "INS·Figure"); kind(R, "panini.sentence_read", "INS·Figure"); kind(B, "penelope.before", "REC·Ground");
  const saying = P.weave(I, { cell: "INS·Figure", kind: "instance.saying", addr: "saying:0", body: { source: "asker:test", who: "test", text: sentences.map((s) => s.record.surface.text).join(" "), language: "eng" } }).id, reads = [];
  sentences.forEach((s, n) => { const read = P.weave(R, { cell: "INS·Figure", kind: "panini.sentence_read", addr: `sentence_read:${saying}:${n}`, of: [saying], body: { source: "asker:test", language: "eng", text: s.record.surface.text, records: P.putBlob(R, Buffer.from(JSON.stringify([s.record]))), sentences: 1, gaps: s.gaps.map((g) => g.gap), detail: s.gaps, codec: "by hand", saying, n } }).id; reads.push(read);
    if (before) P.weave(B, { cell: "REC·Ground", kind: "penelope.before", addr: `before:${saying}:${n}`, of: [read], body: { saying, read, n, act: s.act, intent: { intent: "tells", state: "waiting", counts: {}, signs: [], about: null }, text: s.record.surface.text, taken: [s.taken ?? null] } }); });
  return { dir, saying, reads };
}
const all = (dir) => P.entries(P.open("khora", { dir, writer: "khora" }));

test("each sentence is perceived from the log with the act and the taking Penelope wrote; her text rests on the read and on Penelope's entry; a second fold adds nothing", needs, async () => {
  const taken = { took: [{ from: "dogz", to: "dogs", state: "waiting", signs: ["near"], tried: [] }], text: "dogs sleep", meaning: eot("dog", "sleep").meaning };
  const { dir, saying, reads } = planted([{ record: eot("dog", "sleep"), act: "statement", gaps: [{ gap: "a_gap", detail: "kept whole" }], taken }, { record: eot("cat", "wake"), act: "question", gaps: [] }]);
  const out = await perceiveSaying({ dir, saying, pharos: P }); assert.deepEqual(out.map((o) => [o.read, o.sentences]), reads.map((r) => [r, 1]));
  const E = all(dir), held = E.filter((e) => e.kind === "held_text"), obs = E.filter((e) => e.kind === "observation"), before = E.filter((e) => e.kind === "penelope.before");
  assert.deepEqual(obs.map((o) => o.body.act), ["statement", "question"], "the act is the one on Penelope's entry");
  assert.deepEqual(held.map((h) => [...h.of].sort()), reads.map((r, n) => [r, before[n].id].sort()), "the text held rests on the read and on Penelope's entry");
  assert.deepEqual(obs[0].body.records[0].taken, taken, "what the word was taken for is on the record, as she wrote it"); assert.equal("taken" in obs[1].body.records[0], false);
  assert.deepEqual(obs[0].body.gaps, [{ gap: "a_gap", detail: "kept whole" }], "a gap is kept as the reader gave it"); assert.deepEqual([obs[0].body.reader, obs[0].body.source, obs[0].body.language], ["by hand", "asker:test", "eng"]);
  const n = E.length; assert.deepEqual(await perceiveSaying({ dir, saying, pharos: P }), []); assert.equal(all(dir).length, n, "nothing is written twice");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("a read with no entry of Penelope's before it is refused: nothing is taken in without what it is for", needs, async () => {
  const { dir, saying } = planted([{ record: eot("dog", "sleep"), act: "statement", gaps: [] }], { before: false });
  await assert.rejects(perceiveSaying({ dir, saying, pharos: P }), /no penelope\.before/); assert.equal(all(dir).some((e) => e.kind === "observation" || e.kind === "held_text"), false);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("her own command folds one stage in a process of its own, handed the log library and nothing else; kept open, it answers a line for each fold", needs, () => {
  const { dir, saying } = planted([{ record: eot("dog", "sleep"), act: "statement", gaps: [] }]), step = fileURLToPath(new URL("./perceive-saying.mjs", import.meta.url)), env = { PATH: process.env.PATH, PHAROS_LIB: process.env.PHAROS_LIB };
  const once = JSON.parse(execFileSync(process.execPath, [step, dir, "perceive", saying], { encoding: "utf8", env, stdio: ["ignore", "pipe", "ignore"] }).trim().split("\n").at(-1)); assert.deepEqual(once, { done: true });
  assert.equal(all(dir).filter((e) => e.kind === "observation").length, 1);
  const lines = execFileSync(process.execPath, [step, "--stay"], { encoding: "utf8", env, input: `${JSON.stringify({ dir, stage: "perceive", saying })}\n${JSON.stringify({ dir, stage: "no such stage", saying })}\n`, stdio: ["pipe", "pipe", "ignore"] }).trim().split("\n").map((l) => JSON.parse(l));
  assert.deepEqual(lines[0], { done: true }); assert.equal(lines[1].refused, true); assert.equal(all(dir).filter((e) => e.kind === "observation").length, 1, "the second fold added nothing");
  fs.rmSync(dir, { recursive: true, force: true });
});
