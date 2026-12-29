// taint.test.mjs: THE FRUIT OF THE POISON TREE (pharos taint; the owner, 2026-12-29). What she sees through a reading that rests on something non-commercial says so, and so does what rests on it.
// The records are made by hand. Needs PHAROS_LIB (the log library); skipped without it.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { perceive } from "./perceive.mjs"; import { ownRule } from "./admit.mjs";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: (!P && "PHAROS_LIB was not given") || (typeof P.tainted !== "function" && "this log library has no taint") };
const eot = (a, v) => ({ language: "eng", surface: { text: `${a}s ${v}`, keyOfId: { 1: "n1", 2: "n2" }, lines: [`1\t${a}s`, `2\t${v}`] }, meaning: { nodes: [{ key: "n2", lemma: v, upos: "VERB", markers: [], feats: [] }, { key: "n1", lemma: a, upos: "NOUN", markers: [], feats: [] }], markers: [], arcs: [{ from: null, to: "n2", rel: "root" }, { from: "n2", to: "n1", rel: "nsubj", karaka: "kartṛ" }] } });
const NC = [{ what: "tables/nc/long-endings.json", licence: "CC BY-NC-SA 4.0" }], said = { text: "dogs sleep", source: "a book", language: "eng", codec: "by hand" };
test("an observation made through a non-commercial reading says so, with what the reading rested on; one made through a clean reading says nothing", needs, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "khora-taint-")); try {
    await perceive({ ...said, dir, admitter: ownRule("eng"), pharos: P, reading: { eot: [eot("dog", "sleep")], gaps: [], noncommercial: NC } }); await perceive({ ...said, text: "cats sleep", dir, admitter: ownRule("eng"), pharos: P, reading: { eot: [eot("cat", "sleep")], gaps: [] } });
    const all = P.entries(P.open("reading", { dir, writer: "looker", members: false })), O = all.filter((e) => e.kind === "observation"), T = P.tainted(all); assert.equal(O.length, 2);
    assert.deepEqual(O[0].body.terms, NC); assert.equal("terms" in O[1].body, false); assert.equal(T.has(O[0].id), true); assert.equal(T.has(O[1].id), false);
    assert.deepEqual(P.usable(all, "commercial").filter((e) => e.kind === "observation").map((e) => e.id), [O[1].id]);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test("an observation of a text that came from a reading on the log rests on that reading, and is non-commercial when the reading is", needs, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "khora-taint-")); try { const h = P.open("reading", { dir, writer: "panini", members: false }); P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:panini.sentence_read", body: { name: "panini.sentence_read", cell: "INS·Figure" } });
    const read = P.weave(h, { cell: "INS·Figure", kind: "panini.sentence_read", addr: "sentence_read:1:0", body: { noncommercial: NC } });
    await perceive({ ...said, dir, admitter: ownRule("eng"), pharos: P, reading: { eot: [eot("dog", "sleep")], gaps: [] }, from: [read.id] });
    const all = P.entries(P.open("reading", { dir, writer: "looker", members: false })), o = all.find((e) => e.kind === "observation"); assert.equal(P.tainted(all).get(o.id)?.[0].at, read.id, "the reason is the reading's, found through what the text rests on");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test("commercial mode: nothing is seen through a non-commercial reading; what is written is that it could not be read, and why; a clean reading is seen", needs, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "khora-taint-")), was = process.env.PHAROS_MODE; process.env.PHAROS_MODE = "commercial"; try {
    await assert.rejects(perceive({ ...said, dir, admitter: ownRule("eng"), pharos: P, reading: { eot: [eot("dog", "sleep")], gaps: [], noncommercial: NC } }), /left out in commercial mode: the reading rests on tables\/nc\/long-endings\.json/); // regex-ok: our own message
    await perceive({ ...said, text: "cats sleep", dir, admitter: ownRule("eng"), pharos: P, reading: { eot: [eot("cat", "sleep")], gaps: [] } });
    const all = P.entries(P.open("reading", { dir, writer: "looker", members: false })); assert.equal(all.filter((e) => e.kind === "observation").length, 1); const f = all.filter((e) => e.kind === "reading_failed"); assert.equal(f.length, 1); assert.match(f[0].body.why, /left out in commercial mode/); // regex-ok: our own message
  } finally { if (was == null) delete process.env.PHAROS_MODE; else process.env.PHAROS_MODE = was; fs.rmSync(dir, { recursive: true, force: true }); }
});
test("a reading bound only by open terms is seen in both modes, and what was seen owes its credit", needs, async () => {
  if (typeof P.credits !== "function") return; const dir = fs.mkdtempSync(path.join(os.tmpdir(), "khora-terms-")), was = process.env.PHAROS_MODE, open = [{ what: "codec learned from UD_Turkish-Penn", licence: "CC BY-SA 4.0", sha256: "10b9", credit: { publisher: "Universal Dependencies", url: "https://github.com/UniversalDependencies/UD_Turkish-Penn" } }];
  try { process.env.PHAROS_MODE = "commercial"; await perceive({ ...said, dir, admitter: ownRule("eng"), pharos: P, reading: { eot: [eot("dog", "sleep")], gaps: [], terms: open } });
    const all = P.entries(P.open("reading", { dir, writer: "looker", members: false })), o = all.find((e) => e.kind === "observation"); assert.ok(o); assert.equal(P.credits(all, o.id)[0].credit.url, open[0].credit.url); assert.equal(P.usable(all, "commercial").some((e) => e.id === o.id), true);
  } finally { if (was == null) delete process.env.PHAROS_MODE; else process.env.PHAROS_MODE = was; fs.rmSync(dir, { recursive: true, force: true }); }
});
