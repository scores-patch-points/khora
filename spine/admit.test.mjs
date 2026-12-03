// khora asks for the language's admission habit, says when it has none, and refuses one whose bytes changed
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import zlib from "node:zlib"; import { createHash } from "node:crypto"; import { fileURLToPath } from "node:url";
import { admitterFor } from "./admit.mjs";
const here = path.dirname(fileURLToPath(import.meta.url));
const panini = process.env.PANINI_HOME ?? path.join(here, "..", "..", "beliefs-build", "Panini");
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

test("a kept habit decides, and each mention says whether khora's rule admits it", { skip: !fs.existsSync(panini) && "no Panini checkout" }, async () => {
  const { root, file } = kept([["u VERB", 1]]), K = await admitterFor("eng", { habitsDir: root, paniniHome: panini }), out = K.admit(sentences);
  assert.deepEqual(out.mentions.map((m) => [m.id, m.kind, m.takes]), [[2, "written", false]]);
  assert.equal((await admitterFor("grc", { habitsDir: root, paniniHome: panini })).habit, null);
  fs.appendFileSync(file, "x"); await assert.rejects(() => admitterFor("eng", { habitsDir: root, paniniHome: panini }), /sha256/);
  fs.rmSync(root, { recursive: true });
});

test("a habits folder that is not there is a refusal", async () => {
  await assert.rejects(() => admitterFor("eng", { habitsDir: "/nonexistent-habits" }), /not found/);
});
