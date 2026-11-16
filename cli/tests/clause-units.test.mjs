// The seam-2 clause-units runner (cli/clause-units.mjs): every read text in the shared log gets one clause-units entry,
// woven by khora through its own door (CONTRACT A.4, A.5). The reader is a stub that returns UD rows with byte offsets;
// the texts' readings are written first by the seam-1 runner (cli/paraphrase-read.mjs) with the same stub, so the
// re-read agrees with the log unless a test makes it drift. Needs the pharos library: $PHAROS_LIB, else ../pharos.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { openDoor } from "../pharos-door.mjs";
import { readTexts } from "../paraphrase-read.mjs";
import { cutTexts, parseArgs } from "../clause-units.mjs";
import { textAddr } from "../../native/organs/text-reading.mjs";
import { unitsAddr, UNITS_KIND, UNITS_CELL } from "../../native/organs/clause-units.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RUNNER = path.resolve(HERE, "..", "clause-units.mjs");
const LIB = process.env.PHAROS_LIB ?? path.resolve(HERE, "..", "..", "..", "pharos", "lib", "pharos.mjs");
const have = fs.existsSync(LIB);
const skip = have ? false : `pharos library not found at ${LIB} (set PHAROS_LIB)`;
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "cu-"));
const pointerIn = (dir) => {
  const p = path.join(dir, "pharos.json");
  fs.writeFileSync(p, JSON.stringify({ v: 1, kind: "pharos-pointer", lib: LIB, sha256: crypto.createHash("sha256").update(fs.readFileSync(LIB)).digest("hex") }));
  return p;
};
async function ask(dir, texts) {
  const P = await import(pathToFileURL(LIB).href);
  const h = P.open("seam", { dir, writer: "asker" });
  if (!P.fold(h, { kind: "kind" }).entries.some((e) => e.body?.name === "text")) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:text", body: { name: "text", cell: "INS·Ground", why: "test" } });
  return texts.map((t) => P.weave(h, { cell: "INS·Ground", kind: "text", addr: textAddr(t), body: { text: t, language: "en" } }));
}
/** a stub reader: one sentence "Subj verb obj obj ..." -> word 0 nsubj of word 1 (root VERB), the rest obj; a final "." as PUNCT; offsets from the bytes */
const stubRead = async (text, { tag = (i) => (i === 1 ? "VERB" : "NOUN") } = {}) => {
  const words = text.replace(/\.$/, "").split(" ").filter(Boolean);
  let at = 0;
  const rows = words.map((w, i) => { const start = text.indexOf(w, at); at = start + w.length; return { id: i + 1, form: w, lemma: w.toLowerCase(), upos: tag(i), feats: "_", head: i === 1 ? 0 : 2, deprel: i === 0 ? "nsubj" : i === 1 ? "root" : "obj", start, end: at }; });
  rows.push({ id: 99, form: ".", lemma: ".", upos: "PUNCT", feats: "_", head: 2, deprel: "punct", start: text.length - 1, end: text.length });
  return { entry: { sentences: [{ offset: 0 }], parse: [{ offset: 0, rows }] } };
};
const setup = async (texts) => {
  const d = tmp(), dir = path.join(d, "log");
  const asked = await ask(dir, texts);
  const door = await openDoor({ pointer: pointerIn(d), log: "seam", dir });
  return { d, dir, door, asked };
};

test("arguments: the null needs a seed; an unknown rule or argument is refused", () => {
  assert.deepEqual(parseArgs([]), { ok: true, rule: "UD-CLAUSE@1", seed: null });
  assert.deepEqual(parseArgs(["--rule", "RANDOM-CUT@1", "--seed", "a"]), { ok: true, rule: "RANDOM-CUT@1", seed: "a" });
  assert.equal(parseArgs(["--rule", "RANDOM-CUT@1"]).ok, false);
  assert.equal(parseArgs(["--rule", "CLAUSE@2"]).ok, false);
  assert.equal(parseArgs(["--seed", "a"]).ok, false);
  assert.equal(parseArgs(["--fast"]).ok, false);
});

test("door off: the runner writes nothing and exits 1", () => {
  const d = tmp();
  const r = spawnSync(process.execPath, [RUNNER], { env: { ...process.env, KHORA_PHAROS_JSON: path.join(d, "absent.json"), PHAROS: path.join(d, "log"), PHAROS_LOG: "seam" }, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /door is off/);
  assert.equal(fs.existsSync(path.join(d, "log")), false);
  const bad = spawnSync(process.execPath, [RUNNER, "--rule", "RANDOM-CUT@1"], { env: { ...process.env, KHORA_PHAROS_JSON: path.join(d, "absent.json") }, encoding: "utf8" });
  assert.equal(bad.status, 1); assert.match(bad.stderr, /needs --seed/);
});

test("the door off: cutTexts reads nothing", async () => {
  let called = false;
  const r = await cutTexts({ door: { on: false, why: "no pharos pointer at x" }, readFull: async () => { called = true; } });
  assert.deepEqual([r.on, r.read, r.woven, called], [false, 0, 0, false]);
});

test("one pass weaves one clause-units entry per read text, chained to its reading and text; a second pass adds nothing", { skip }, async () => {
  const { door, asked } = await setup(["Dogs chase cats.", "Birds eat seeds daily."]);
  await readTexts({ door, readFull: stubRead });
  const readings = door.fold({ kind: "text-reading" });
  const r = await cutTexts({ door, readFull: stubRead });
  assert.deepEqual([r.texts, r.read, r.woven, r.failed.length, r.skipped.length], [2, 2, 2, 0, 0]);
  const units = door.fold({ kind: UNITS_KIND });
  assert.equal(units.length, 2);
  assert.ok(units.every((e) => e.by === "khora" && e.cell === UNITS_CELL));
  assert.deepEqual(units.map((e) => e.addr), [unitsAddr("Dogs chase cats."), unitsAddr("Birds eat seeds daily.")]);
  assert.deepEqual(units.map((e) => [...e.of].sort()), [[readings[0].id, asked[0].id].sort(), [readings[1].id, asked[1].id].sort()]);
  const b = units[0].body;
  assert.equal(b.rule, "UD-CLAUSE@1"); assert.equal(b.reader, "khora clause-units"); assert.equal(b.language, "en");
  assert.deepEqual(b.units.map((x) => [x.u, x.head, x.deprel, x.rows, x.say, x.frame, x.gap]), [[0, 1, "root", [0, 1, 2], "Dogs chase cats", null, null]]);
  assert.deepEqual(b.counts, { units: 1, rows: 3, unattached: 0, rootless: 0, args: 0, borrowed: 0, framed: 0, frames: 0, frameGaps: 0, unaligned: 0 });
  assert.deepEqual(units[0].basis, { organ: "khora native/organs/clause-units.mjs", frames: "khora native/adapters/text/attribution-frames.js findFrames" });
  const again = await cutTexts({ door, readFull: async () => { throw new Error("must not be called"); } });
  assert.deepEqual([again.read, again.woven, again.failed.length, again.skipped.length], [0, 0, 0, 0]);
  assert.equal(door.fold({ kind: UNITS_KIND }).length, 2);
  assert.equal(door.fold({ kind: "kind" }).filter((e) => e.body.name === UNITS_KIND).length, 1);
});

test("a text whose re-read rows differ from the log's is skipped with reading-drift and nothing is woven for it", { skip }, async () => {
  const { door } = await setup(["Dogs chase cats.", "Cows eat grass."]);
  await readTexts({ door, readFull: stubRead });
  const drifted = (text) => stubRead(text, text.startsWith("Cows") ? { tag: (i) => (i === 1 ? "AUX" : "NOUN") } : {});
  const r = await cutTexts({ door, readFull: drifted });
  assert.equal(r.woven, 1);
  assert.deepEqual(r.skipped, [{ addr: unitsAddr("Cows eat grass."), why: "reading-drift" }]);
  assert.deepEqual(door.fold({ kind: UNITS_KIND }).map((e) => e.addr), [unitsAddr("Dogs chase cats.")]);
});

test("a text with no reading is not touched; once read, the next pass cuts only it", { skip }, async () => {
  const { dir, door } = await setup(["Dogs chase cats."]);
  await readTexts({ door, readFull: stubRead });
  await ask(dir, ["Hens lay eggs."]);
  const seen = [];
  const r = await cutTexts({ door, readFull: async (t, o) => { seen.push(t); return stubRead(t, o); } });
  assert.deepEqual(seen, ["Dogs chase cats."]);
  assert.deepEqual([r.texts, r.woven, r.skipped.length], [2, 1, 0]);
  await readTexts({ door, readFull: stubRead });
  seen.length = 0;
  const r2 = await cutTexts({ door, readFull: async (t, o) => { seen.push(t); return stubRead(t, o); } });
  assert.deepEqual(seen, ["Hens lay eggs."]); assert.equal(r2.woven, 1);
});

test("the null mode writes RANDOM-CUT@1:<seed> entries at the same address, same unit count and sizes", { skip }, async () => {
  const { door } = await setup(["Dogs chase cats."]);
  await readTexts({ door, readFull: stubRead });
  const r = await cutTexts({ door, readFull: stubRead, rule: "RANDOM-CUT@1", seed: "n1" });
  assert.equal(r.woven, 1);
  const [e] = door.fold({ kind: UNITS_KIND });
  assert.equal(e.addr, unitsAddr("Dogs chase cats."));
  assert.equal(e.body.rule, "RANDOM-CUT@1:n1");
  assert.deepEqual(e.body.units.map((x) => [x.rows, x.borrow, x.args, x.head]), [[[0, 1, 2], null, [], null]]);
});
