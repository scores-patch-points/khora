// A read the reader left on the log is perceived off the log: her record rests on that read, a second fold adds nothing, and a later read of another text is taken up
// alone. The records are made by hand, so nothing here says how well anything is read. Needs PHAROS_LIB (the log library); skipped without it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { perceiveReads } from "./perceive-read.mjs";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const eot = (a, v) => ({ language: null, surface: { text: `${a}s ${v}`, keyOfId: { 1: "n1", 2: "n2" }, lines: [`1\t${a}s`, `2\t${v}`] }, meaning: { nodes: [{ key: "n2", lemma: v, upos: "VERB", markers: [], feats: [{ name: "VerbForm", value: "Fin" }, { name: "Mood", value: "Ind" }] }, { key: "n1", lemma: a, upos: "NOUN", markers: [], feats: [] }], markers: [], arcs: [{ from: null, to: "n2", rel: "root" }, { from: "n2", to: "n1", rel: "nsubj", panini: "kartṛ" }] } });
/** what the reader leaves: one `panini.read` entry, its records a blob */
const leave = (dir, name, records) => { const r = P.open("reading", { dir, writer: "panini" }); if (!P.hasKind(r, "panini.read")) P.weave(r, { cell: "DEF·Figure", kind: "kind", addr: "kind:panini.read", body: { name: "panini.read", cell: "INS·Figure" } });
  return P.weave(r, { cell: "INS·Figure", kind: "panini.read", addr: `read:${name}`, body: { source: name, language: null, records: P.putBlob(r, Buffer.from(JSON.stringify(records))), sentences: records.length, gaps: [], codec: "by hand" } }).id; };
const all = (dir) => P.entries(P.open("reading", { dir, writer: "khora" }));

test("a read on the log is perceived from the log; her record rests on it; a second fold adds nothing", needs, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "khora-read-")), read = leave(dir, "a text by hand", [eot("dog", "sleep"), eot("cat", "wake")]);
  const [out] = await perceiveReads({ dir, pharos: P }); assert.deepEqual([out.read, out.sentences, out.admitted], [read, 2, 2]);
  const E = all(dir), held = E.find((e) => e.kind === "held_text"), obs = E.find((e) => e.kind === "observation");
  assert.deepEqual(held.of, [read], "the text held rests on the read it came from"); assert.deepEqual([obs.body.held, obs.body.doc, obs.body.reader, obs.body.source], [held.id, out.doc, "by hand", "a text by hand"]);
  assert.equal(E.filter((e) => e.kind === "khora.mention" && e.by === "khora").length, 2);
  const n = E.length; assert.deepEqual(await perceiveReads({ dir, pharos: P }), []); assert.equal(all(dir).length, n, "nothing is written twice");
  const second = leave(dir, "another text", [eot("bird", "sing")]), next = await perceiveReads({ dir, pharos: P }); assert.deepEqual(next.map((o) => o.read), [second], "only the read not yet perceived is taken up");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("her own command folds the log in a process of its own, handed the log library and nothing else", needs, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "khora-read-")); leave(dir, "a text by hand", [eot("dog", "sleep")]);
  const run = () => execFileSync(process.execPath, [fileURLToPath(new URL("./perceive-read.mjs", import.meta.url)), dir], { encoding: "utf8", env: { PATH: process.env.PATH, PHAROS_LIB: process.env.PHAROS_LIB }, stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const first = run(); assert.deepEqual([first.length, first[0].khora, first[0].sentences, first[0].mentions], [1, "perceived", 1, 1]); assert.ok(first[0].gaps.includes("no_admission_habit"), "it says it admitted by her own rule alone");
  assert.equal(run()[0].khora, "nothing new");
  fs.rmSync(dir, { recursive: true, force: true });
});
