import { test } from "node:test"; import assert from "node:assert/strict";
import { startlesOf } from "./startle.mjs";
// made-up languages and weights: only the rule is tried here
const weights = (rows) => ({ languages: ["a", "b", "c"], words: rows.map((p, i) => ({ at: [i * 2, i * 2 + 1], lp: p.map(Math.log) })) });
const A = [0.9, 0.001, 0.001], B = [0.001, 0.5, 0.4];
test("one strange word does not startle; a run of them does, and keeps every language", () => {
  assert.equal(startlesOf(weights([A, A, B, A, A]), { change: 0.05 }).startles.length, 0);
  const r = startlesOf(weights([A, A, B, B, B, B]), { change: 0.05 });
  assert.equal(r.startles.length, 1); const [s] = r.startles; assert.equal(s.from, "a"); assert.deepEqual(s.at, [4, 11]);
  assert.equal(s.to.length, 3); assert.ok(s.to[0].weight < 0.999 && s.to[1].weight > 0.001); assert.equal(r.ends_in, s.to[0].language);
});
test("the language of the saying before is what she was reading", () => {
  const r = startlesOf(weights([B, B, B, B]), { expected: "a", change: 0.05 });
  assert.equal(r.startles.length, 1); assert.equal(r.before, "a");
  assert.equal(startlesOf(weights([A, A, A]), { expected: "a", change: 0.05 }).startles.length, 0);
});
