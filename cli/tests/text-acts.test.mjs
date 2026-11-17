// The binder's khora runner (cli/text-acts.mjs, CONTRACT A.7): text-acts, text-place and context woven through khora's own door,
// into a temporary log, from texts read by the real reader (native/reading-full.js). Needs the pharos library: $PHAROS_LIB, else ../pharos.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { openDoor } from "../pharos-door.mjs";
import { readTexts } from "../paraphrase-read.mjs";
import { run, main, parseFlags, pendingWork, FIGURES_FILE } from "../text-acts.mjs";
import { textAddr, READING_KIND } from "../../native/organs/text-reading.mjs";
import { ACTS_KIND, actsAddr } from "../../native/organs/text-acts.mjs";
import { locate } from "../../native/organs/text-place.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LIB = process.env.PHAROS_LIB ?? path.resolve(HERE, "..", "..", "..", "pharos", "lib", "pharos.mjs");
const have = fs.existsSync(LIB);
let readFull = null, readerWhy = null;
// the reader reads its priors from $KHORA_PRIORS_DIR at load; without them it returns no rows, and these tests say so and skip
try {
  ({ readFull } = await import("../../native/reading-full.js"));
  const probe = await readFull("Dogs bark loudly.", { language: "en" });
  if (!(probe.entry?.parse ?? []).length) readerWhy = "the reader returned no parse: set KHORA_PRIORS_DIR to a priors directory";
} catch (e) { readerWhy = `the reader did not load: ${e?.message ?? e}`; }
const skip = !have ? `pharos library not found at ${LIB} (set PHAROS_LIB)` : readerWhy ?? false;
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "ta-"));
const pointerIn = (dir) => {
  const p = path.join(dir, "pharos.json");
  fs.writeFileSync(p, JSON.stringify({ v: 1, kind: "pharos-pointer", lib: LIB, sha256: crypto.createHash("sha256").update(fs.readFileSync(LIB)).digest("hex") }));
  return p;
};
const sha16 = (x) => crypto.createHash("sha256").update(x, "utf8").digest("hex").slice(0, 16);

/** the asker's side, written with pharos directly under writer "asker" */
async function asker(dir) {
  const P = await import(pathToFileURL(LIB).href), h = P.open("seam", { dir, writer: "asker" });
  const declare = (name, cell) => { if (!P.fold(h, { kind: "kind" }).entries.some((e) => e.body?.name === name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell, why: "test" } }); };
  return {
    text: (t) => { declare("text", "INS·Ground"); return P.weave(h, { cell: "INS·Ground", kind: "text", addr: textAddr(t), body: { text: t, language: "en" } }); },
    source: (t, d) => { declare("text-source", "INS·Ground"); return P.weave(h, { cell: "INS·Ground", kind: "text-source", addr: `source:${sha16(t)}`, body: { text: `text:${sha16(t)}`, document: `text:${sha16(d)}` } }); },
    request: (t, k) => { declare("context-request", "DEF·Figure"); return P.weave(h, { cell: "DEF·Figure", kind: "context-request", addr: `context-request:${sha16(t)}:${k}`, body: { text: `text:${sha16(t)}`, k } }); },
  };
}
/** the log is opened, the texts are read by khora's paraphrase runner (real reader), and the door is returned */
async function setup(texts, extra) {
  const d = tmp(), dir = path.join(d, "log"), a = await asker(dir);
  for (const t of texts) a.text(t);
  await extra?.(a);
  const door = await openDoor({ pointer: pointerIn(d), log: "seam", dir });
  const r = await readTexts({ door, readFull });
  assert.equal(r.failed.length, 0);
  return { door, a };
}
const count = (door) => door.fold({}).length;
const flagsOff = {};

const DOC = "Dogs bark loudly. The old man opened the red door. The cat sleeps on the mat.";
const SENT = "The old man opened the red door.";
const DOC2 = "Birds sing in the morning. Rain fell on the town. Maria wrote a long letter to her sister.";
const SENT2 = "Maria wrote a long letter to her sister.";

test("flags", () => {
  assert.deepEqual(parseFlags([]), { place: null });
  assert.deepEqual(parseFlags(["--place", "deranged:s1"]), { place: { seed: "s1" } });
  assert.match(parseFlags(["--place", "swapped"]).error, /deranged:<seed>/);
  assert.match(parseFlags(["--place"]).error, /deranged:<seed>/);
  assert.match(parseFlags(["--nope"]).error, /unknown argument/);
});

test("no pointer: main exits 1 and writes nothing; a bad flag exits 1; run with the door off reads nothing", async () => {
  const d = tmp(), keep = { ...process.env };
  Object.assign(process.env, { KHORA_PHAROS_JSON: path.join(d, "absent.json"), PHAROS: path.join(d, "log"), PHAROS_LOG: "seam" });
  const lines = { out: [], err: [] };
  const io = { out: (l) => lines.out.push(l), err: (l) => lines.err.push(l) };
  try {
    assert.equal(await main([], io), 1);
    assert.match(lines.err.join(""), /door is off/);
    assert.equal(fs.existsSync(path.join(d, "log")), false);
    assert.equal(await main(["--place", "x"], io), 1);
    assert.deepEqual(lines.out, []);
  } finally { for (const k of ["KHORA_PHAROS_JSON", "PHAROS", "PHAROS_LOG"]) { if (k in keep) process.env[k] = keep[k]; else delete process.env[k]; } }
  let called = false;
  const off = await run({ door: { on: false, why: "no pharos pointer at x" }, readFull: async () => { called = true; } });
  assert.deepEqual([off.on, off.cut, off.placed, off.contexts, called], [false, 0, 0, 0, false]);
});

test("text-acts, text-place and context entries have the shapes of A.2, A.3, A.4; a second pass adds nothing", { skip }, async () => {
  const { door } = await setup([DOC, SENT], (a) => { a.source(SENT, DOC); a.request(SENT, 1); a.request(SENT, "whole"); });
  const texts = door.fold({ kind: "text" }), reading = (t) => door.fold({ kind: READING_KIND }).find((e) => e.addr === `reading:${sha16(t)}`);
  const lex = { numberOf: () => null, scaleOf: () => null, unitOf: () => null };
  const r = await run({ door, readFull, lexOf: () => lex, flags: flagsOff, figuresSha256: "ab".repeat(32) });
  assert.deepEqual([r.on, r.cut, r.placed, r.contexts, r.failed.length, r.skipped.length], [true, 2, 1, 2, 0, 0]);

  // A.2
  const acts = door.fold({ kind: ACTS_KIND });
  assert.deepEqual(acts.map((e) => e.addr).sort(), [actsAddr(DOC), actsAddr(SENT)].sort());
  const sa = acts.find((e) => e.addr === actsAddr(SENT));
  assert.ok(acts.every((e) => e.by === "khora" && e.cell === "INS·Figure"));
  assert.deepEqual([...sa.of].sort(), [reading(SENT).id, texts.find((e) => e.addr === textAddr(SENT)).id].sort());
  assert.deepEqual(Object.keys(sa.body).sort(), ["reader", "rule", "language", "mentions", "acts", "sentences", "counts"].sort());
  assert.deepEqual([sa.body.reader, sa.body.rule, sa.body.language, sa.body.sentences], ["khora text-acts", "UD-ACT@1", "en", 1]);
  assert.equal(acts.find((e) => e.addr === actsAddr(DOC)).body.sentences, 3);
  assert.ok(sa.body.mentions.length >= 2 && sa.body.acts.length >= 1);
  for (const f of ["m", "s", "head", "rows", "key", "ikey", "class", "feats", "det", "mods", "parent", "at", "headAt", "quoted", "brackets", "figure", "gap"]) assert.ok(f in sa.body.mentions[0], `mention field ${f}`);
  for (const f of ["a", "s", "head", "copular", "pred", "roles", "neg", "embedded", "feats", "unit"]) assert.ok(f in sa.body.acts[0], `act field ${f}`);
  assert.equal(sa.body.counts.mentions, sa.body.mentions.length);
  assert.deepEqual(sa.basis, { organ: "khora native/organs/text-acts.mjs", units: "khora native/organs/clause-units.mjs unitsOf", figures: { file: FIGURES_FILE, sha256: "ab".repeat(32) } });

  // A.3
  const place = door.fold({ kind: "text-place" });
  assert.equal(place.length, 1);
  const p = place[0], src = door.fold({ kind: "text-source" })[0];
  assert.deepEqual([p.by, p.cell, p.addr], ["khora", "INS·Figure", `place:${sha16(SENT)}`]);
  assert.deepEqual([...p.of].sort(), [src.id, sa.id, acts.find((e) => e.addr === actsAddr(DOC)).id].sort());
  assert.deepEqual(Object.keys(p.body).sort(), ["rule", "text", "document", "at", "occurrences", "sentences", "mentions", "acts", "unmatched", "gap"].sort());
  const at = DOC.indexOf(SENT);
  assert.deepEqual([p.body.rule, p.body.text, p.body.document, p.body.occurrences, p.body.gap], ["PLACE@1", `text:${sha16(SENT)}`, `text:${sha16(DOC)}`, 1, null]);
  assert.deepEqual([p.body.at, p.body.sentences], [[at, at + SENT.length], [1, 1]]);
  assert.ok(p.body.mentions.length >= 1 && p.body.acts.length >= 1);
  assert.equal(p.body.mentions.length + p.body.unmatched.mentions, sa.body.mentions.length);
  assert.equal(p.body.acts.length + p.body.unmatched.acts, sa.body.acts.length);

  // A.4
  const ctx = door.fold({ kind: "context" }), reqs = door.fold({ kind: "context-request" });
  assert.deepEqual(ctx.map((e) => e.addr).sort(), [`context:${sha16(SENT)}:1`, `context:${sha16(SENT)}:whole`].sort());
  const c1 = ctx.find((e) => e.body.k === 1), cw = ctx.find((e) => e.body.k === "whole");
  assert.deepEqual([...c1.of].sort(), [reqs.find((e) => e.body.k === 1).id, p.id].sort());
  assert.ok(ctx.every((e) => e.by === "khora" && e.cell === "INS·Figure"));
  assert.deepEqual(Object.keys(c1.body).sort(), ["text", "document", "k", "sentences", "whole", "mentions", "acts"].sort());
  assert.deepEqual([c1.body.sentences, c1.body.whole, cw.body.sentences, cw.body.whole], [[0, 2], true, [0, 2], true]);
  assert.ok(cw.body.mentions.length > 0 && cw.body.acts.length > 0);

  // a second pass adds zero entries and reads nothing
  const before = count(door);
  const again = await run({ door, readFull: async () => { throw new Error("must not be called"); }, lexOf: () => lex, flags: flagsOff });
  assert.deepEqual([again.cut, again.placed, again.contexts, again.failed.length, again.skipped.length], [0, 0, 0, 0, 0]);
  assert.equal(count(door), before);
});

test("--place deranged:<seed> places each text at the document and offset of the text it was dealt; a second pass adds nothing", { skip }, async () => {
  const { door } = await setup([DOC, SENT, DOC2, SENT2], (a) => { a.source(SENT, DOC); a.source(SENT2, DOC2); });
  const r = await run({ door, readFull, flags: { place: { seed: "s1" } } });
  assert.deepEqual([r.cut, r.placed, r.failed.length, r.skipped.length], [4, 2, 0, 0]);
  const place = door.fold({ kind: "text-place" });
  const p = place.find((e) => e.addr === `place:${sha16(SENT)}`), q = place.find((e) => e.addr === `place:${sha16(SENT2)}`);
  // two placed texts: the only derangement swaps them
  assert.deepEqual([p.body.rule, p.body.document, p.body.gap], ["PLACE@1:deranged:s1", `text:${sha16(DOC2)}`, null]);
  assert.deepEqual([q.body.rule, q.body.document], ["PLACE@1:deranged:s1", `text:${sha16(DOC)}`]);
  assert.deepEqual(p.body.at, locate(SENT2, DOC2).at);
  assert.deepEqual(q.body.at, locate(SENT, DOC).at);
  assert.deepEqual(Object.keys(p.body).sort(), ["rule", "text", "document", "at", "occurrences", "sentences", "mentions", "acts", "unmatched", "gap"].sort());
  assert.equal(p.body.mentions.length + p.body.unmatched.mentions, door.fold({ kind: ACTS_KIND }).find((e) => e.addr === actsAddr(SENT)).body.mentions.length);
  assert.deepEqual(p.of.length, 3);
  const before = count(door);
  const again = await run({ door, readFull: async () => { throw new Error("must not be called"); }, flags: { place: { seed: "s1" } } });
  assert.deepEqual([again.cut, again.placed, again.contexts, again.failed.length], [0, 0, 0, 0]);
  assert.equal(count(door), before);
});

test("a re-read that differs from the logged rows is skipped as reading-drift and nothing is woven for it", { skip }, async () => {
  const { door } = await setup(["Dogs bark loudly."]);
  const drifting = async (t, o) => { const R = await readFull(t, o); const parse = R.entry.parse; (Array.isArray(parse[0]) ? parse[0] : parse[0].rows ?? parse[0].tokens)[0].lemma = "changed"; return R; };
  const r = await run({ door, readFull: drifting, flags: flagsOff });
  assert.deepEqual([r.cut, r.skipped, r.failed.length], [0, [{ addr: actsAddr("Dogs bark loudly."), why: "reading-drift" }], 0]);
  assert.equal(door.fold({ kind: ACTS_KIND }).length, 0);
  const ok = await run({ door, readFull, flags: flagsOff });
  assert.deepEqual([ok.cut, ok.skipped.length], [1, 0]);
});

test("a text absent from its document is placed with at null and gap not-in-document; a read that throws is failed and retried", { skip }, async () => {
  const stray = "Quiet snow covered the hills.";
  const { door } = await setup([DOC, stray], (a) => a.source(stray, DOC));
  let boom = true;
  const flaky = async (t, o) => { if (boom && t === stray) throw new Error("boom"); return readFull(t, o); };
  const r = await run({ door, readFull: flaky, flags: flagsOff });
  assert.deepEqual([r.cut, r.placed, r.failed.length], [1, 0, 1]);
  assert.match(r.failed[0].why, /boom/);
  boom = false;
  const again = await run({ door, readFull: flaky, flags: flagsOff });
  assert.deepEqual([again.cut, again.placed, again.failed.length], [1, 1, 0]);
  const p = door.fold({ kind: "text-place" })[0];
  assert.deepEqual([p.body.at, p.body.gap, p.body.occurrences, p.body.sentences], [null, "not-in-document", 0, null]);
});

test("pendingWork: an empty log and a door that is off", { skip: !have ? skip : false }, async () => {
  assert.equal(pendingWork({ on: false }), true);                       // run reports a door that is off
  const d = tmp(), dir = path.join(d, "log"), a = await asker(dir);
  a.text("Dogs bark loudly.");
  a.text("Cats sleep.");                                                // texts with no reading: not text-acts work (needs a reading)
  const door = await openDoor({ pointer: pointerIn(d), log: "seam", dir });
  assert.equal(pendingWork(door), false);
  // an empty log: main loads no reader, adds nothing, exits 0
  const e = tmp(), keep = { ...process.env }, lines = [];
  Object.assign(process.env, { KHORA_PHAROS_JSON: pointerIn(e), PHAROS: path.join(e, "log"), PHAROS_LOG: "seam" });
  try {
    const t0 = Date.now();
    assert.equal(await main([], { out: (l) => lines.push(l), err: (l) => lines.push(l) }), 0);
    assert.ok(Date.now() - t0 < 2000);
    assert.deepEqual(JSON.parse(lines.join("")), { log: "seam", place: "PLACE@1", cut: 0, placed: 0, contexts: 0, failed: [], skipped: [] });
  } finally { for (const k of ["KHORA_PHAROS_JSON", "PHAROS", "PHAROS_LOG"]) { if (k in keep) process.env[k] = keep[k]; else delete process.env[k]; } }
});

test("pendingWork is true while anything is unwritten and false once a pass has written it all; a no-op pass never calls the reader", { skip }, async () => {
  const { door } = await setup([DOC, SENT], (a) => { a.source(SENT, DOC); a.request(SENT, 1); });
  assert.equal(pendingWork(door), true);                                // texts with readings and no acts
  const r = await run({ door, readFull, flags: flagsOff });
  assert.deepEqual([r.cut, r.placed, r.contexts, r.failed.length], [2, 1, 1, 0]);
  assert.equal(pendingWork(door), false);
  const before = count(door), t0 = Date.now();
  const noop = await run({ door, readFull: async () => { throw new Error("the reader must not be called"); }, flags: flagsOff });
  assert.deepEqual([noop.cut, noop.placed, noop.contexts, noop.failed.length, noop.skipped.length], [0, 0, 0, 0, 0]);
  assert.ok(Date.now() - t0 < 2000);
  assert.equal(count(door), before);
});
