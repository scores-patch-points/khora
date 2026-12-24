// khora asks for the language's admission habit, says when it has none, and refuses one whose bytes changed
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import zlib from "node:zlib"; import { createHash } from "node:crypto"; 
import { admitterFor } from "./admit.mjs";
// a stand-in for the habit's reader, written here: it admits the words whose class the kept weights name. khora's part is what is checked.
const home = fs.mkdtempSync(path.join(os.tmpdir(), "habit-reader-")); fs.mkdirSync(path.join(home, "scripts"));
fs.writeFileSync(path.join(home, "scripts", "admission.mjs"), `export const admission = () => ({ load: ({ weights }) => ({ admit: (sentences) => sentences.flatMap((s) => s.rows.filter((r) => weights.some(([f]) => f === "u " + r.upos)).map((r) => ({ order: s.order, row: String(r.id), kind: "written", takes: false, entry: "e" }))) }) });`);
const rows = [{ id: 1, form: "dogs", lemma: "dog", upos: "NOUN", feats: "_", head: 2, deprel: "nsubj" }, { id: 2, form: "chase", lemma: "chase", upos: "VERB", feats: "VerbForm=Fin", head: 0, deprel: "root" }];
const sentences = [{ order: 0, rows }];
function kept(weights) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "habits-")), dir = path.join(root, "X"); fs.mkdirSync(dir);
  const bytes = zlib.gzipSync(JSON.stringify({ weights })), sha256 = createHash("sha256").update(bytes).digest("hex");
  fs.writeFileSync(path.join(dir, "admission.json.gz"), bytes);
  fs.writeFileSync(path.join(dir, "MANIFEST.json"), JSON.stringify([{ habit: "admission", code: "eng", file: "admission.json.gz", treebank: "X", licence: "none", sha256 }]));
  return { root, file: path.join(dir, "admission.json.gz") };
}

test("with no habits folder khora's own rule stands, and the gap is named", async () => {
  const K = await admitterFor("eng", { habitsDir: "" }), out = K.admit(sentences);
  assert.equal(K.habit, null); assert.deepEqual(out.mentions.map((m) => m.id), [1]); assert.ok(out.gaps.some((g) => g.gap === "no_admission_habit"));
});

test("a kept habit decides, and each mention says whether khora's rule admits it", async () => {
  const { root, file } = kept([["u VERB", 1]]), K = await admitterFor("eng", { habitsDir: root, paniniHome: home }), out = K.admit(sentences);
  assert.deepEqual(out.mentions.map((m) => [m.id, m.kind, m.takes]), [[2, "written", false]]);
  assert.equal((await admitterFor("grc", { habitsDir: root, paniniHome: home })).habit, null);
  fs.appendFileSync(file, "x"); await assert.rejects(() => admitterFor("eng", { habitsDir: root, paniniHome: home }), /sha256/);
  fs.rmSync(root, { recursive: true });
});

test("a kept habit with no reader for it is a refusal", async () => {
  const { root } = kept([["u VERB", 1]]);
  await assert.rejects(() => admitterFor("eng", { habitsDir: root, paniniHome: "" }), /PANINI_HOME/);
  fs.rmSync(root, { recursive: true });
});

test("a habits folder that is not there is a refusal", async () => {
  await assert.rejects(() => admitterFor("eng", { habitsDir: "/nonexistent-habits" }), /not found/);
});
