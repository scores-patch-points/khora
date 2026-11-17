// The binder's khora kind runner (cli/kind-candidates.mjs, CONTRACT A.7): `kind-candidates` entries woven through khora's own door
// into a temporary log, from hand-written `text-acts` entries in the A.2 shape (no reader, no model). Needs the pharos library:
// $PHAROS_LIB, else ../pharos.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { openDoor } from "../pharos-door.mjs";
import { run, main, parseFlags, ruleOf, DOCUMENT_KIND } from "../kind-candidates.mjs";
import { KINDS_KIND, KIND_RULE, kindsAddr } from "../../native/organs/company-kind.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LIB = process.env.PHAROS_LIB ?? path.resolve(HERE, "..", "..", "..", "pharos", "lib", "pharos.mjs");
const skip = fs.existsSync(LIB) ? false : `pharos library not found at ${LIB} (set PHAROS_LIB)`;
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "kc-"));
const sha16 = (x) => crypto.createHash("sha256").update(x, "utf8").digest("hex").slice(0, 16);
const pointerIn = (dir) => {
  const p = path.join(dir, "pharos.json");
  fs.writeFileSync(p, JSON.stringify({ v: 1, kind: "pharos-pointer", lib: LIB, sha256: crypto.createHash("sha256").update(fs.readFileSync(LIB)).digest("hex") }));
  return p;
};

// ── hand-written text-acts bodies in the real A.2 shape ─────────────────────
// A sentence is [subject key, predicate, object key]; mention numbers and act numbers run through the whole text.
function actsBody(sentences) {
  const mentions = [], acts = [];
  sentences.forEach((s, si) => {
    for (const [subj, pred, obj] of s) {
      const a = mentions.length;
      mentions.push({ m: a, s: si, key: subj, class: "description", feats: { PronType: null }, parent: null });
      mentions.push({ m: a + 1, s: si, key: obj, class: "description", feats: { PronType: null }, parent: null });
      acts.push({ a: acts.length, s: si, pred, roles: [{ role: "nsubj", filler: { m: a }, borrowed: null }, { role: "obj", filler: { m: a + 1 }, borrowed: null }] });
    }
  });
  return { reader: "test", rule: "UD-ACT@1", language: "en", mentions, acts, sentences: sentences.length, counts: null };
}
// three animals chase the same things: they share company, so they make a kind; the places are another
const DOC1 = [[["dog", "chase", "cat"]], [["fox", "chase", "hen"]], [["wolf", "chase", "deer"]], [["dog", "eat", "bone"]]];
const DOC2 = [[["dog", "chase", "hen"]], [["fox", "chase", "cat"]], [["wolf", "eat", "bone"]], [["fox", "eat", "bone"]]];
const STATEMENT = [[["dog", "chase", "cat"], ["wolf", "chase", "hen"]]];

/** seed a log: texts' acts and the asker's document entries, written by the writer "asker" */
async function seed({ documents = [["doc one", DOC1], ["doc two", DOC2]], statements = [["statement one", STATEMENT]], onlyActs = false } = {}) {
  const d = tmp(), dir = path.join(d, "log");
  const P = await import(pathToFileURL(LIB).href), h = P.open("seam", { dir, writer: "asker" });
  const declare = (name, cell) => { if (!P.fold(h, { kind: "kind" }).entries.some((e) => e.body?.name === name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell, why: "test" } }); };
  declare("text-acts", "INS·Figure"); declare(DOCUMENT_KIND, "INS·Ground");
  const add = (text, sentences) => P.weave(h, { cell: "INS·Figure", kind: "text-acts", addr: `acts:${sha16(text)}`, body: actsBody(sentences) });
  for (const [t, s] of [...documents, ...statements]) add(t, s);
  if (!onlyActs) for (const [t] of documents) P.weave(h, { cell: "INS·Ground", kind: DOCUMENT_KIND, addr: `document:${sha16(t)}`, body: { text: `text:${sha16(t)}`, name: t } });
  const door = await openDoor({ pointer: pointerIn(d), log: "seam", dir });
  return { d, dir, door, P, h, add };
}
const kinds = (door) => door.fold({ kind: KINDS_KIND });
const DRAWS = 3;

test("flags", () => {
  assert.deepEqual(parseFlags(["--documents", "whole"]), { documents: "whole", shuffle: null });
  assert.deepEqual(parseFlags(["--documents", "half", "--shuffle", "s1"]), { documents: "half", shuffle: "s1" });
  assert.match(parseFlags(["--documents", "most"]).error, /whole or half/);
  assert.match(parseFlags(["--documents"]).error, /whole or half/);
  assert.match(parseFlags([]).error, /required/);
  assert.match(parseFlags(["--documents", "whole", "--shuffle"]).error, /seed/);
  assert.match(parseFlags(["--documents", "whole", "--nope"]).error, /unknown argument/);
  assert.equal(ruleOf({ documents: "whole", shuffle: null }), KIND_RULE);
  assert.equal(ruleOf({ documents: "whole", shuffle: "s1" }), `${KIND_RULE}:shuffled:s1`);
});

test("door off: main exits 1 and writes nothing; a bad flag exits 1; run reads nothing", { skip }, async () => {
  const d = tmp(), keep = { ...process.env };
  Object.assign(process.env, { KHORA_PHAROS_JSON: path.join(d, "absent.json"), PHAROS: path.join(d, "log"), PHAROS_LOG: "seam" });
  const lines = { out: [], err: [] };
  const io = { out: (l) => lines.out.push(l), err: (l) => lines.err.push(l) };
  try {
    assert.equal(await main(["--documents", "whole"], io), 1);
    assert.match(lines.err.join(""), /door is off/);
    assert.equal(fs.existsSync(path.join(d, "log")), false);
    assert.equal(await main(["--documents", "bogus"], io), 1);
    assert.equal(lines.out.length, 0);
  } finally { for (const k of ["KHORA_PHAROS_JSON", "PHAROS", "PHAROS_LOG"]) { if (keep[k] === undefined) delete process.env[k]; else process.env[k] = keep[k]; } }
  const door = await openDoor({ pointer: path.join(d, "absent.json"), log: "seam", dir: path.join(d, "log") });
  const r = await run({ door, flags: { documents: "whole", shuffle: null }, draws: DRAWS });
  assert.equal(r.on, false); assert.deepEqual(r.written, []);
});

test("whole: R0, R1, R2 are written once each, in order, and a second pass adds nothing", { skip }, async () => {
  const { door } = await seed();
  const flags = { documents: "whole", shuffle: null };
  const r = await run({ door, flags, draws: DRAWS });
  assert.deepEqual(r.failed, []);
  assert.deepEqual(r.written.map((w) => [w.name, w.seq]), [["R0", 0], ["R1", 1], ["R2", 2]]);
  const es = kinds(door);
  assert.equal(es.length, 3);
  for (const e of es) {
    assert.equal(e.body.rule, KIND_RULE); assert.equal(e.body.documents, "whole");
    assert.equal(e.addr, kindsAddr(e.addr.slice(6)));
    assert.match(e.body.populations.entity.nullR.seed, /^kinds-null:[0-9a-f]{16}:entity$/);   // every entry names its seeds
    assert.match(e.body.populations.predicate.nullR.seed, /^kinds-null:[0-9a-f]{16}:predicate$/);
    assert.equal(e.body.populations.entity.nullR.draws, DRAWS);
  }
  const bySeq = [...es].sort((a, b) => a.body.seq - b.body.seq);
  assert.deepEqual(bySeq.map((e) => e.body.seq), [0, 1, 2]);
  assert.equal(bySeq[0].body.prev, null);
  assert.equal(bySeq[1].body.prev, bySeq[0].addr.slice(6));
  assert.equal(bySeq[2].body.prev, bySeq[1].addr.slice(6));
  // R0 holds the documents cut to their first half, R1 the documents whole, R2 adds the statement
  const cutOf = (e) => Object.fromEntries(e.body.record.cut);
  assert.deepEqual(Object.values(cutOf(bySeq[0])).sort(), ["half", "half"]);
  assert.deepEqual(Object.values(cutOf(bySeq[1])).sort(), ["whole", "whole"]);
  assert.deepEqual(Object.values(cutOf(bySeq[2])).sort(), ["whole", "whole", "whole"]);
  // the kinds are real: dog, fox and wolf are treated alike (they chase), in the whole record
  assert.ok(bySeq[1].body.populations.entity.kinds.some((k) => k.members.includes("dog") && k.members.includes("fox")));
  // `of` names the text-acts entries of the record
  assert.equal(bySeq[0].of.length, 2); assert.equal(bySeq[2].of.length, 3);
  const n = door.fold({}).length;
  const again = await run({ door, flags, draws: DRAWS });
  assert.deepEqual(again.written, []); assert.deepEqual(again.failed, []);
  assert.equal(door.fold({}).length, n);
});

test("half: R0, then R1' with the statements, and a second pass adds nothing", { skip }, async () => {
  const { door } = await seed();
  const flags = { documents: "half", shuffle: null };
  const r = await run({ door, flags, draws: DRAWS });
  assert.deepEqual(r.failed, []);
  assert.deepEqual(r.written.map((w) => w.name), ["R0", "R1'"]);
  const second = kinds(door).find((e) => e.body.seq === 1);
  assert.equal(second.body.documents, "half");
  assert.deepEqual(Object.values(Object.fromEntries(second.body.record.cut)).sort(), ["half", "half", "whole"]);
  assert.deepEqual((await run({ door, flags, draws: DRAWS })).written, []);
});

test("later arrivals extend the record: a new statement writes a new record, linked to the last", { skip }, async () => {
  const { door, add } = await seed();
  const flags = { documents: "whole", shuffle: null };
  await run({ door, flags, draws: DRAWS });
  assert.equal(kinds(door).length, 3);
  add("statement two", [[["fox", "chase", "deer"]]]);
  const r = await run({ door, flags, draws: DRAWS });
  assert.deepEqual(r.written.map((w) => w.seq), [3]);
  const last = kinds(door).find((e) => e.body.seq === 3), before = kinds(door).find((e) => e.body.seq === 2);
  assert.equal(last.body.prev, before.addr.slice(6));
  assert.equal(last.of.length, 4);
});

test("shuffle: a separate rule and records; the same sizes, moved members; the cohesion and bucket are the real kinds'", { skip }, async () => {
  const { door } = await seed();
  await run({ door, flags: { documents: "whole", shuffle: null }, draws: DRAWS });
  const real = kinds(door).filter((e) => e.body.rule === KIND_RULE);
  const sh = await run({ door, flags: { documents: "whole", shuffle: "s7" }, draws: DRAWS });
  assert.deepEqual(sh.failed, []);
  assert.deepEqual(sh.written.map((w) => w.name), ["R0", "R1", "R2"]);
  const fake = kinds(door).filter((e) => e.body.rule === `${KIND_RULE}:shuffled:s7`);
  assert.equal(fake.length, 3);
  assert.equal(kinds(door).length, 6);
  assert.deepEqual(fake.map((e) => e.addr).sort().filter((a) => real.some((r) => r.addr === a)), []);   // the seed is in the rule, so in the address
  let moved = 0;
  for (const f of fake) {
    const r = real.find((x) => JSON.stringify(x.body.record.cut) === JSON.stringify(f.body.record.cut));
    assert.ok(r, "the same cut as a real record");
    assert.equal(f.body.seq, r.body.seq);
    for (const pop of ["entity", "predicate"]) {
      const a = r.body.populations[pop], b = f.body.populations[pop];
      assert.deepEqual(b.kinds.map((k) => k.size).sort(), a.kinds.map((k) => k.size).sort());           // each kind keeps its size
      assert.equal(b.items, a.items);
      assert.equal(b.nullR.draws, a.nullR.draws);                                                          // the null is drawn under the shuffled record's own seed
      assert.deepEqual(Object.keys(b.nullR.maxByBucket), Object.keys(a.nullR.maxByBucket));
      const stat = (k) => [k.bucket, k.cohesion].join("|");
      assert.deepEqual(b.kinds.map(stat).sort(), a.kinds.map(stat).sort());                                // statistics copied unchanged
      const ra = a.kinds.map((k) => k.members.join(",")).sort(), fb = b.kinds.map((k) => k.members.join(",")).sort();
      if (JSON.stringify(ra) !== JSON.stringify(fb)) moved += 1;
    }
  }
  assert.ok(moved > 0, "which items share a kind is destroyed in at least one record");
  const n = door.fold({}).length;
  assert.deepEqual((await run({ door, flags: { documents: "whole", shuffle: "s7" }, draws: DRAWS })).written, []);
  assert.equal(door.fold({}).length, n);
});

test("no documents named: R0 and R1 are the same empty cut and are skipped once; R2 holds every text", { skip }, async () => {
  const { door } = await seed({ onlyActs: true });
  const r = await run({ door, flags: { documents: "whole", shuffle: null }, draws: DRAWS });
  assert.deepEqual(r.failed, []);
  assert.equal(r.skipped.length, 1);
  assert.deepEqual(r.written.map((w) => w.name), ["R2"]);
  assert.equal(r.written[0].seq, 0);
});

test("main: exit 0 on a good run, the summary names the written entries; exit 2 when a weave is refused", { skip }, async () => {
  const { d, dir } = await seed();
  const keep = { ...process.env };
  Object.assign(process.env, { KHORA_PHAROS_JSON: path.join(d, "pharos.json"), PHAROS: dir, PHAROS_LOG: "seam" });
  const lines = [];
  try {
    assert.equal(await main(["--documents", "half"], { out: (l) => lines.push(l), err: (l) => lines.push(l) }), 0);
    const sum = JSON.parse(lines.join(""));
    assert.equal(sum.rule, KIND_RULE); assert.equal(sum.written.length, 2); assert.deepEqual(sum.failed, []);
  } finally { for (const k of ["KHORA_PHAROS_JSON", "PHAROS", "PHAROS_LOG"]) { if (keep[k] === undefined) delete process.env[k]; else process.env[k] = keep[k]; } }
  // a door whose weave refuses: the run reports the failure
  const { door } = await seed();
  const refusing = { ...door, weave: () => null, counts: { ...door.counts, lastReason: "test refusal" } };
  const r = await run({ door: refusing, flags: { documents: "whole", shuffle: null }, draws: DRAWS });
  assert.ok(r.failed.length > 0); assert.match(r.failed[0].why, /refused/);
});
