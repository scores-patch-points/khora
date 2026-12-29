import { test } from "node:test"; import assert from "node:assert/strict";
import { startlesOf, nextOne, heardAgain, wordless } from "./startle.mjs";
// made-up languages and weights: only the rule is tried here
const weights = (rows) => ({ languages: ["a", "b", "c"], words: rows.map((p, i) => ({ at: [i * 2, i * 2 + 1], lp: p.map(Math.log) })) });
const A = [0.9, 0.001, 0.001], B = [0.001, 0.5, 0.4];
test("one strange word does not startle; a run of them does, and keeps every language", () => {
  assert.equal(startlesOf(weights([A, A, B, A, A]), { change: 0.05 }).startles.filter((x) => !x.unsettled).length, 0);
  const r = startlesOf(weights([A, A, B, B, B, B]), { change: 0.05 });
  assert.equal(r.startles.length, 1); const [s] = r.startles; assert.equal(s.from, "a"); assert.deepEqual(s.at, [4, 11]);
  assert.equal(s.to.length, 3); assert.ok(s.to[0].weight < 0.999 && s.to[1].weight > 0.001); assert.equal(r.ends_in, s.to[0].language);
});
test("the language of the saying before is what she was reading", () => {
  const r = startlesOf(weights([B, B, B, B]), { expected: "a", change: 0.05 });
  assert.equal(r.startles.length, 1); assert.equal(r.before, "a");
  assert.equal(startlesOf(weights([A, A, A]), { expected: "a", change: 0.05 }).startles.length, 0);
});
test("a saying that could be two languages hands on both, and the next one settles it without a startle", () => {
  const X = [0.5, 0.45, 0.1], b = [0.01, 0.9, 0.001];
  const r = startlesOf(weights([X]), { change: 0.05 });
  assert.equal(r.startles.length, 0, "one word is kept as it is"); assert.ok(r.ends.length > 1);
  const two = startlesOf(weights([X, X]), { change: 0.05 }).startles; assert.equal(two.length, 1); assert.equal(two[0].unsettled, true); assert.equal(two[0].to.length, 3);
  const n = startlesOf(weights([b, b]), { expected: [{ language: "a", weight: 0.5 }, { language: "b", weight: 0.45 }, { language: "c", weight: 0.05 }], change: 0.05 });
  assert.equal(n.startles.length, 0); assert.equal(n.ends_in, "b");
  assert.equal(startlesOf(weights([b, b, b]), { expected: [{ language: "a", weight: 0.99 }, { language: "b", weight: 0.01 }], change: 0.05 }).startles.length, 1);
});
test("the device's language leans the first saying and is nothing she can be startled out of", () => {
  const r = startlesOf(weights([B, B, B]), { expected: [{ language: "a", weight: 0.9 }], change: 0.05, heard: false }); assert.equal(r.startles.filter((x) => !x.unsettled).length, 0); assert.equal(r.ends_in, "b");
  assert.equal(startlesOf(weights([[0.5, 0.5, 0.5]]), { expected: [{ language: "c", weight: 0.5 }], change: 0.05, heard: false }).ends_in, "c");
});
test("one word does not carry the talk away, unless it is all but certain", () => {
  const a = [{ language: "a", weight: 1 }], maybe = [0.01, 0.3, 0.3], sure = [0.00001, 0.9, 0.00001];
  assert.equal(startlesOf(weights([maybe]), { expected: a, change: 0.05 }).ends_in, "a"); assert.equal(startlesOf(weights([sure]), { expected: a, change: 0.05 }).ends_in, "b");
});
test("a talk that changes goes back to a language it has been in sooner than to one it has not", () => {
  const to = nextOne(["a", "b", "c"], [[{ language: "a", weight: 1 }], [{ language: "b", weight: 1 }]]); assert.ok(to[0] > 3.9 * to[2]); assert.equal(to[0], to[1]); assert.deepEqual(nextOne(["a", "b"]), [0.5, 0.5]);
});
test("a passage is weighed as one: a word that could be anybody's does not make it unsure", () => {
  const name = [0.3, 0.3, 0.3], plain = [0.00001, 0.9, 0.00001], r = startlesOf(weights([name, plain]), { expected: "a", change: 0.05 }); const s = r.startles.at(-1);
  assert.ok(!s || s.to[0].language === "b" && s.to[0].weight > 0.95);
});
test("a word this talk has said in a language is likelier that language again; a name is anybody's", () => {
  const w = (name) => ({ languages: ["a", "b"], words: [{ form: "Is", name, lp: [-6, -4] }] }), past = [{ words: [{ form: "is" }, { form: "x" }], ends: [{ language: "a", weight: 1 }] }], [x] = heardAgain(w(0), past).words;
  assert.ok(x.lp[0] > x.lp[1]); assert.deepEqual(heardAgain(w(0), []).words, w(0).words);
  assert.deepEqual(heardAgain(w(0), [{ words: [{ form: "is" }], ends: [{ language: "b", weight: 0.7 }, { language: "a", weight: 0.3 }] }]).words, w(0).words);
  const [y] = heardAgain(w(1), [{ words: [{ form: "is", name: 1 }], ends: [{ language: "a", weight: 1 }] }]).words; assert.ok(Math.abs(y.lp[0] - y.lp[1]) < 1);
});
test("what costs more as words than as marks is no language's words, and says so", () => {
  const say = (text, p) => { const words = []; let at = 0; for (const w of text.split(" ")) { words.push({ at: [at, at + w.length], lp: [Math.log(p), Math.log(p / 10)] }); at += w.length + 1; } return wordless(text, { languages: ["a", "b"], words }); };
  assert.equal(say("the cat sat on the mat", 1e-3), false); assert.equal(say("qwzjx kvmpt lrgbq zzxkw", 1e-14), true); assert.equal(wordless("12 14", { languages: ["a"], words: [] }), false);
});
