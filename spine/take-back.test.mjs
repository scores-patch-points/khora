// What khora may not do: take in a text from nobody, let a crash pass for silence, or lean on a reading that was taken back. The records are made by hand, so nothing here says how
// well anything is read. Needs PHAROS_LIB (the log library); skipped without it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { perceive } from "./perceive.mjs";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const eot = (a, v) => ({ language: "eng", surface: { text: `${a}s ${v}`, keyOfId: { 1: "n1", 2: "n2" }, lines: [`1\t${a}s`, `2\t${v}`] }, meaning: { nodes: [{ key: "n2", lemma: v, upos: "VERB", markers: [], feats: [{ name: "VerbForm", value: "Fin" }, { name: "Mood", value: "Ind" }] }, { key: "n1", lemma: a, upos: "NOUN", markers: [], feats: [] }], markers: [], arcs: [{ from: null, to: "n2", rel: "root" }, { from: "n2", to: "n1", rel: "nsubj", panini: "kartṛ" }] } });
const admitter = { habit: null, admit: (ss) => ({ mentions: ss.map((s) => ({ order: s.order, id: 1, kind: "written", relation: "nsubj", person: null, number: null, gender: null })), gaps: [] }) };
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "khora-back-"));
const hear = (dir, source = "x", read = async () => ({ eot: [eot("dog", "sleep")] })) => perceive({ dir, text: "dogs sleep", source, language: "eng", read, codec: "by hand", admitter, pharos: P });
const log = (dir) => P.open("reading", { dir, writer: "khora" });

test("a text from nobody is refused before anything is written", needs, async () => {
  for (const source of [null, "", "  "]) { const dir = tmp(); await assert.rejects(() => hear(dir, source), /who said it/); assert.equal(fs.readdirSync(dir).length, 0); }
});
test("a reader that stops leaves the text and a word that it stopped, and the caller still hears of it", needs, async () => {
  const dir = tmp(); await assert.rejects(() => hear(dir, "x", async () => { throw new Error("reader down"); }), /reader down/);
  const all = P.entries(log(dir)), held = all.find((e) => e.kind === "held_text"), failed = all.find((e) => e.kind === "reading_failed");
  assert.deepEqual(failed.of, [held.id]); assert.equal(failed.body.why, "reader down"); assert.ok(!all.some((e) => e.kind === "observation"));
});
test("a sentence taken back is read again; one that stands is not written twice", needs, async () => {
  const dir = tmp(), h = log(dir), standing = (kind) => P.fold(h, { kind }).entries; await hear(dir); await hear(dir); assert.equal(standing("khora.sentence").length, 1);
  P.weave(h, { cell: "NUL·Figure", kind: "retract", addr: "retract", body: null, of: [standing("khora.sentence")[0].id] }); assert.equal(standing("khora.sentence").length, 0);
  await hear(dir); const [s] = standing("khora.sentence"); assert.ok(s); assert.ok(standing("khora.mention").some((m) => m.of.includes(s.id)));
});
