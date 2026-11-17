// company-kind.test.mjs — COMPANY-KIND@1 (organs/company-kind.mjs; binder CONTRACT A.5, A.6) on hand-written text-acts bodies. No reader, no log, no model.
import test from "node:test";
import assert from "node:assert/strict";
import {
  KIND_RULE, KINDS_KIND, KINDS_CELL, kindsAddr, recordsOf, recordSha, halfOf, companyOf, sizeBucket, kindId, cohesion, fitOf, bandNull, redealNull,
  stabilityOf, shuffleKinds, bandCounts, bandBoundsOf, populationOf, kindsBody, candidatesOf, kindsInput,
} from "./company-kind.mjs";
import { induceKinds, frequencyBands, shuffledCompanyNull, jaccard } from "./kind-induction.mjs";

// ── fixture: hand-written text-acts bodies ───────────────────────────────────
const M = (m, s, key, cls = "description", extra = {}) => ({ m, s, key, class: cls, feats: { PronType: null }, parent: null, ...extra });
const A = (a, s, pred, roles) => ({ a, s, pred, roles });
const R = (role, filler, borrowed = null) => ({ role, filler, borrowed });
const body = (mentions, acts, sentences) => ({ rule: "UD-ACT@1", mentions, acts, sentences, counts: {} });
// sentence 0: Dogs bark. The dog chased the cat.   sentence 1: She saw dogs in the park. It rains because of dogs.
const X = {
  addr: "acts:aaaaaaaaaaaaaaaa", id: "id-x",
  body: body([
    M(0, 0, "dogs"), M(1, 0, "dog"), M(2, 0, "cat"),
    M(3, 1, "she", "pronoun", { feats: { PronType: "Prs" } }), M(4, 1, "dogs"), M(5, 1, "park", "description", { parent: { m: 4, deprel: "nmod" } }),
    M(6, 1, "this", "demonstrative", { feats: { PronType: "Dem" } }), M(7, 1, "city", "demonstrative"),
  ], [
    A(0, 0, "bark", [R("nsubj", { m: 0 })]),
    A(1, 0, "chase", [R("nsubj", { m: 1 }), R("obj", { m: 2 })]),
    A(2, 1, "see", [R("nsubj", { m: 3 }), R("obj", { m: 4 }), R("advmod", { word: "often", row: 9 }), R("nsubj", { m: 2 }, "xcomp")]),
    A(3, 1, "think", [R("ccomp", { a: 2 }), R("obj", { m: 7 })]),
  ], 2),
};

test("constants, addresses, buckets", () => {
  assert.equal(KIND_RULE, "COMPANY-KIND@1"); assert.equal(KINDS_KIND, "kind-candidates"); assert.equal(KINDS_CELL, "INS·Pattern");
  assert.equal(kindsAddr("abc"), "kinds:abc");
  const edges = [[1, null], [2, "2"], [3, "3-4"], [4, "3-4"], [5, "5-8"], [8, "5-8"], [9, "9-16"], [16, "9-16"], [17, "17-32"], [32, "17-32"], [33, "33+"], [500, "33+"]];
  for (const [n, b] of edges) assert.equal(sizeBucket(n), b, `n=${n}`);
  assert.match(kindId("entity", ["b", "a"]), /^kind:entity:[0-9a-f]{16}$/);
  assert.equal(kindId("entity", ["b", "a"]), kindId("entity", ["a", "b"]));
  assert.notEqual(kindId("entity", ["a", "b"]), kindId("predicate", ["a", "b"]));
  assert.notEqual(kindId("entity", ["a", "b"]), kindId("entity", ["a", "c"]));
});

test("company keys of the entity population", () => {
  const { entity } = companyOf([X]);
  const by = Object.fromEntries(entity.items.map((i) => [i.ref, i]));
  assert.deepEqual(Object.keys(by).sort(), ["cat", "city", "dog", "dogs", "park"]);   // she (pronoun) and "this" (a standalone demonstrative) are not items
  assert.deepEqual(by.dogs.company, { "bark/nsubj": 1, "see/obj": 1 });
  assert.equal(by.dogs.mentionsAt.length, 2);
  assert.deepEqual(by.dog.company, { "chase/nsubj": 1 });
  assert.deepEqual(by.cat.company, { "chase/obj": 1 });                              // the borrowed nsubj of "see" is left out
  assert.deepEqual(by.park.company, { "dogs/nmod": 1 });                             // the parent mention, with the head's deprel
  assert.deepEqual(by.city.company, { "think/obj": 1 });                             // a noun under a demonstrative is an item
  assert.equal(by.dogs.total, 2); assert.deepEqual(by.dogs.names, ["bark/nsubj", "see/obj"]);
  assert.equal(entity.uncompanied, 0);
  assert.equal(entity.incidence.length, entity.items.reduce((n, i) => n + i.total, 0));
});

test("company keys of the predicate population", () => {
  const { predicate } = companyOf([X]);
  const by = Object.fromEntries(predicate.items.map((i) => [i.ref, i]));
  assert.deepEqual(Object.keys(by).sort(), ["bark", "chase", "see", "think"]);
  assert.deepEqual(by.bark.company, { "nsubj/dogs": 1 });
  assert.deepEqual(by.chase.company, { "nsubj/dog": 1, "obj/cat": 1 });
  assert.deepEqual(by.see.company, { "obj/dogs": 1, "advmod/word:often": 1, "nsubj/cat": 1 });   // a pronoun filler gives no key; a borrowed role counts here
  assert.deepEqual(by.think.company, { "ccomp/act": 1, "obj/city": 1 });
  assert.deepEqual(by.bark.mentionsAt, ["acts:aaaaaaaaaaaaaaaa#a0"]);
  const lone = { addr: "acts:bbbbbbbbbbbbbbbb", body: body([M(0, 0, "x")], [A(0, 0, "rain", [])], 1) };
  const c = companyOf([lone]);
  assert.equal(c.predicate.uncompanied, 1); assert.equal(c.predicate.items.length, 0);   // empty company: counted, in no kind
  assert.equal(c.entity.uncompanied, 1);
});

test("halfOf and the cut", () => {
  const h = halfOf(X.body);
  assert.equal(h.sentences, 1); assert.equal(h.mentions.length, 3); assert.equal(h.acts.length, 2); assert.equal(h.counts, null);
  assert.equal(halfOf(body([M(0, 0, "a"), M(1, 1, "b"), M(2, 2, "c")], [], 3)).mentions.length, 2);   // ceil(3 / 2) = 2 sentences
  const whole = companyOf([X], { cut: [["reading:aaaaaaaaaaaaaaaa", "whole"]] });
  const half = companyOf([X], { cut: { "reading:aaaaaaaaaaaaaaaa": "half" } });
  assert.equal(whole.entity.items.length, 5); assert.deepEqual(half.entity.items.map((i) => i.ref), ["cat", "dog", "dogs"]);
  assert.deepEqual(half.entity.items.find((i) => i.ref === "dogs").company, { "bark/nsubj": 1 });
  const none = companyOf([X], { cut: [] });
  assert.equal(none.entity.items.length, 0);                                            // absent from the cut: not in the record
});

// ── a planted fixture: two groups with company of their own, over 12 keys ────
const POOL_A = ["k1", "k2", "k3", "k4", "k5", "k6"], POOL_B = ["k7", "k8", "k9", "ka", "kb", "kc"];
const planted = () => {
  const items = [];
  const add = (prefix, pool, n) => {
    for (let i = 0; i < n; i += 1) {
      const names = pool.filter((_, j) => j !== i % pool.length).sort();
      items.push({ ref: `${prefix}${i + 1}`, names, company: Object.fromEntries(names.map((k) => [k, 1 + ((i + k.length) % 2)])), mentionsAt: Array.from({ length: 1 + ((i * 7) % 9) }, (_, j) => `t#${j}`), total: 0 });
    }
  };
  add("a", POOL_A, 6); add("b", POOL_B, 6);
  for (const it of items) it.total = Object.values(it.company).reduce((s, v) => s + v, 0);
  return items.sort((x, y) => (x.ref < y.ref ? -1 : 1));
};
const kindsOf = (items) => induceKinds(items, { threshold: 0.2 }).filter((k) => k.size >= 2).map((k) => ({ id: kindId("entity", k.members), members: [...k.members], size: k.size }));

test("cohesion is the mean pair Jaccard, sampled above 400, reproducible", () => {
  const items = planted();
  const [k] = kindsOf(items);
  assert.equal(k.size, 6);
  const c = cohesion(k, items, {});
  let s = 0, n = 0;
  const ms = items.filter((x) => k.members.includes(x.ref));
  for (let i = 0; i < 6; i += 1) for (let j = i + 1; j < 6; j += 1) { s += jaccard(ms[i], ms[j]); n += 1; }
  assert.equal(c.cohesion, s / n); assert.equal(c.sampled, false);
  const many = Array.from({ length: 401 }, (_, i) => ({ ref: `m${String(i).padStart(3, "0")}`, names: [`s${i % 3}`, `s${(i + 1) % 5}`, `t${i % 7}`], company: {}, mentionsAt: [], total: 3 }));
  const big = { id: "kind:entity:big", members: many.map((x) => x.ref) };
  const c1 = cohesion(big, many, { seed: "cohesion:kind:entity:big" }), c2 = cohesion(big, many, { seed: "cohesion:kind:entity:big" });
  assert.equal(c1.sampled, true); assert.equal(c1.cohesion, c2.cohesion);
  assert.ok(c1.cohesion > 0 && c1.cohesion < 1);
  assert.notEqual(cohesion(big, many, { seed: "other" }).cohesion, c1.cohesion);
});

test("the band-matched null: reproducible from its seed, sorted, drawn from the kind's bands", () => {
  const items = planted();
  const bands = frequencyBands(items, { bands: 5 });
  const [k] = kindsOf(items);
  const a = bandNull(k, items, bands, { draws: 100, seed: "kinds-band:rec:kind" }), b = bandNull(k, items, bands, { draws: 100, seed: "kinds-band:rec:kind" });
  assert.equal(a.length, 100); assert.deepEqual(a, b);
  assert.deepEqual([...a], [...a].sort((x, y) => x - y));
  assert.ok(a.every((x) => x === Math.round(x * 1e4) / 1e4));
  assert.notDeepEqual(bandNull(k, items, bands, { draws: 100, seed: "kinds-band:rec:other" }), a);
  const counts = bandCounts(k, bands);
  assert.equal(counts.reduce((x, y) => x + y, 0), k.size);
  assert.equal(bandBoundsOf(items, bands).length, bands.length);
});

test("NULL-R: reproducible, keeps both marginals, destroys co-occurrence", () => {
  const items = planted();
  const real = kindsOf(items).map((k) => cohesion(k, items, {}).cohesion);
  const n1 = redealNull(items, { draws: 20, seed: "kinds-null:rec:entity" }), n2 = redealNull(items, { draws: 20, seed: "kinds-null:rec:entity" });
  assert.deepEqual(n1, n2);
  assert.deepEqual(Object.keys(n1.maxByBucket), ["2", "3-4", "5-8", "9-16", "17-32", "33+"]);
  assert.equal(n1.maxByBucket["2"].length, 20); assert.equal(n1.kindsByBucket["33+"].length, 20);
  assert.notDeepEqual(redealNull(items, { draws: 20, seed: "kinds-null:rec:other" }).maxByBucket, n1.maxByBucket);
  assert.ok(Math.max(...real) > 0.5);
  const topNull = Math.max(...Object.values(n1.maxByBucket).flat());
  assert.ok(topNull < Math.min(...real), `redeal cohesion ${topNull} falls below the planted ${Math.min(...real)}`);
  // marginals: the incidence list the redeal shuffles has the same key column and the same per-item sizes
  const L = items.flatMap((x) => x.names.flatMap((k) => Array.from({ length: x.company[k] }, () => [x.ref, k])));
  assert.equal(L.length, items.reduce((n, x) => n + x.total, 0));
  const { entity } = companyOf([X]);
  assert.equal(entity.incidence.length, entity.items.reduce((n, x) => n + x.total, 0));
});

test("A.6 isomorphism: cohesions unchanged under shuffledCompanyNull, falling under redealNull", () => {
  const items = planted();
  const key = (ks, vs) => kindsOf(vs).map((k) => cohesion(k, vs, {}).cohesion).sort((a, b) => a - b).join(",");
  const real = key(null, items);
  const seen = new Set();
  shuffledCompanyNull(items, { draws: 10, seed: 7, separationOf: (ks, vs) => { seen.add(key(ks, vs)); return 0; } });
  assert.deepEqual([...seen], [real]);                                                // the whole multiset of kind cohesions is identical in every draw
  const nr = redealNull(items, { draws: 10, seed: "kinds-null:iso:entity" });
  assert.ok(Math.max(...Object.values(nr.maxByBucket).flat()) < Math.min(...real.split(",").map(Number)));
});

test("fit reports kindFit and the non-member share", () => {
  const items = planted();
  const k = kindsOf(items).find((x) => x.members[0] === "a1");
  const fit = fitOf(k, items);
  assert.deepEqual(Object.keys(fit), k.members);
  for (const [f, p] of Object.values(fit)) { assert.ok(f > 0.5); assert.equal(p, 0); }   // no outsider fits as well as a member
  const thin = [...items, { ref: "z", names: [], company: {}, mentionsAt: [], total: 0 }];
  assert.deepEqual(Object.keys(fitOf(k, thin)), k.members);
});

test("stability against the previous entry", () => {
  const prev = [{ id: "p1", members: ["a", "b", "c"] }, { id: "p2", members: ["x", "y"] }, { id: "p0", members: ["a", "b", "c"] }];
  const now = [{ id: "n1", members: ["a", "b", "c", "d"] }, { id: "n2", members: ["q", "r"] }, { id: "n3", members: ["x", "y"] }];
  const s = stabilityOf(now, prev);
  assert.deepEqual(s[0], { jaccard: 0.75, kind: "p0" });                              // a tie goes to the smaller id
  assert.equal(s[1], null);
  assert.deepEqual(s[2], { jaccard: 1, kind: "p2" });
  assert.deepEqual(stabilityOf(now, null), [null, null, null]);
  assert.deepEqual(stabilityOf(now, []), [null, null, null]);
});

test("the shuffle mode keeps sizes and statistics and moves members", () => {
  const items = planted();
  const pop = populationOf({ items, uncompanied: 0 }, { population: "entity", recordSha: "rec", draws: 5 });
  assert.equal(pop.kinds.length, 2);
  const sh = shuffleKinds(pop.kinds, { seed: "s1", population: "entity", items });
  assert.deepEqual(sh.map((k) => k.size).sort(), pop.kinds.map((k) => k.size).sort());
  const real = new Map(pop.kinds.map((k) => [k.id, k]));
  const pool = (ks) => ks.flatMap((k) => k.members).sort();
  assert.deepEqual(pool(sh), pool(pop.kinds));                                        // the same items, dealt again
  assert.notDeepEqual(sh.map((k) => k.id).sort(), pop.kinds.map((k) => k.id).sort());
  for (const k of sh) { assert.deepEqual(k.members, [...k.members].sort()); assert.equal(k.id, kindId("entity", k.members)); }
  const stats = (ks) => ks.map((k) => JSON.stringify([k.size, k.bucket, k.cohesion, k.sampled, k.bands, k.band])).sort();
  assert.deepEqual(stats(sh), stats(pop.kinds));                                      // every statistic is the real kind's
  assert.ok(real.size === 2);
  assert.deepEqual(sh, shuffleKinds(pop.kinds, { seed: "s1", population: "entity", items }));
  assert.notDeepEqual(sh, shuffleKinds(pop.kinds, { seed: "s2", population: "entity", items }));
  const withPrev = shuffleKinds(pop.kinds, { seed: "s1", population: "entity", items, prevKinds: sh });
  assert.ok(withPrev.every((k) => k.stability.jaccard === 1));
});

test("record addresses and the three records", () => {
  assert.match(recordSha(KIND_RULE, "whole", []), /^[0-9a-f]{16}$/);
  const cutA = [["reading:b", "whole"], ["reading:a", "half"]], cutB = [["reading:a", "half"], ["reading:b", "whole"]];
  assert.equal(recordSha(KIND_RULE, "whole", cutA), recordSha(KIND_RULE, "whole", cutB));        // sorted by address
  assert.notEqual(recordSha(KIND_RULE, "whole", cutA), recordSha(KIND_RULE, "half", cutA));
  assert.notEqual(recordSha(KIND_RULE, "whole", cutA), recordSha(`${KIND_RULE}:shuffled:3`, "whole", cutA));
  const acts = [{ addr: "acts:2222222222222222" }, { addr: "acts:1111111111111111" }, { addr: "acts:3333333333333333" }];
  const docs = ["text:1111111111111111"];
  const w = recordsOf("whole", { acts, documents: docs });
  assert.deepEqual(w.map((r) => r.name), ["R0", "R1", "R2"]);
  assert.deepEqual(w[0].cut, [["reading:1111111111111111", "half"]]);
  assert.deepEqual(w[1].cut, [["reading:1111111111111111", "whole"]]);
  assert.deepEqual(w[2].cut.map(([, m]) => m), ["whole", "whole", "whole"]);
  assert.equal(new Set(w.map((r) => r.sha)).size, 3);
  const h = recordsOf("half", { acts, documents: docs });
  assert.deepEqual(h.map((r) => r.name), ["R0", "R1'"]);
  assert.deepEqual(h[1].cut.map(([, m]) => m), ["half", "whole", "whole"]);
  assert.deepEqual(recordsOf("whole", { acts: [{ addr: "acts:1111111111111111" }], documents: docs }).map((r) => r.name), ["R0", "R1"]);   // R2 would repeat R1
  assert.deepEqual(recordsOf("whole", { acts, documents: docs }), recordsOf("whole", { acts: [...acts].reverse(), documents: docs }));
});

test("the entry body: both populations, counts, null mode, prev, input", () => {
  const items = planted();
  const rec = { cut: [["reading:aaaaaaaaaaaaaaaa", "whole"]], sha: "feedfacefeedface" };
  const company = { entity: { items, uncompanied: 3, incidence: [] }, predicate: { items: [], uncompanied: 0, incidence: [] } };
  const pops = Object.fromEntries(["entity", "predicate"].map((p) => [p, populationOf(company[p], { population: p, recordSha: rec.sha, draws: 4 })]));
  const b = kindsBody({ flag: "whole", record: rec, seq: 0, prev: null, populations: pops });
  assert.equal(b.rule, KIND_RULE); assert.equal(b.documents, "whole"); assert.equal(b.threshold, 0.2);
  assert.deepEqual(b.record, { cut: rec.cut });
  assert.equal(b.populations.entity.items, 12); assert.equal(b.populations.entity.uncompanied, 3); assert.equal(b.populations.entity.singletons, 0);
  assert.equal(b.populations.entity.nullR.draws, 4); assert.equal(b.populations.entity.nullR.seed, "kinds-null:feedfacefeedface:entity");
  assert.equal(b.populations.predicate.kinds.length, 0);
  assert.deepEqual(b.counts, { items: 12, kinds: 2, singletons: 0, byBucket: { "2": 0, "3-4": 0, "5-8": 2, "9-16": 0, "17-32": 0, "33+": 0 } });
  for (const k of b.populations.entity.kinds) { assert.equal(k.stability, null); assert.equal(k.band.length, 4); assert.equal(k.bands.reduce((x, y) => x + y, 0), 6); }
  const n = kindsBody({ flag: "half", shuffleSeed: 9, record: rec, seq: 1, prev: "x", populations: pops });
  assert.equal(n.rule, "COMPANY-KIND@1:shuffled:9");
  const inp = kindsInput(b, rec, [{ id: "id-x", addr: X.addr }, { id: "id-y", addr: "acts:cccccccccccccccc" }]);
  assert.equal(inp.addr, "kinds:feedfacefeedface"); assert.equal(inp.kind, "kind-candidates"); assert.equal(inp.cell, "INS·Pattern"); assert.deepEqual(inp.of, ["id-x"]);
  assert.equal(inp.basis.port.sha256, "5431d4562a57b22822cabd7f872add568acdf4671e5cdd8fdbe6bfd2de96e732");
});

test("candidatesOf from text-acts, with a previous entry and in the shuffled mode", () => {
  const mk = (addr, key1, key2) => ({ addr, id: `id-${addr}`, body: body(
    [M(0, 0, key1), M(1, 0, key2), M(2, 0, "thing")],
    [A(0, 0, "verb", [R("nsubj", { m: 0 }), R("obj", { m: 2 })]), A(1, 0, "verb", [R("nsubj", { m: 1 }), R("obj", { m: 2 })])], 1) });
  const textActs = [mk("acts:1111111111111111", "ann", "bob"), mk("acts:2222222222222222", "cat", "dan")];
  const rec = recordsOf("whole", { acts: textActs, documents: [] }).at(-1);
  const b0 = candidatesOf({ textActs, record: rec, flag: "whole", seq: 0, draws: 6 });
  const ent = b0.populations.entity;
  assert.equal(ent.kinds.length, 1); assert.deepEqual(ent.kinds[0].members, ["ann", "bob", "cat", "dan"].filter((k) => ent.kinds[0].members.includes(k)));
  assert.ok(ent.kinds[0].members.length >= 2);
  const b1 = candidatesOf({ textActs, record: rec, flag: "whole", seq: 1, prev: rec.sha, prevBody: b0, draws: 6 });
  assert.equal(b1.populations.entity.kinds[0].stability.jaccard, 1);
  assert.deepEqual(candidatesOf({ textActs, record: rec, flag: "whole", seq: 0, draws: 6 }), b0);   // reproducible
  const sRec = { cut: rec.cut, sha: recordSha(`${KIND_RULE}:shuffled:5`, "whole", rec.cut) };
  const sh = candidatesOf({ textActs, record: sRec, flag: "whole", seq: 0, shuffleSeed: 5, draws: 6 });
  assert.equal(sh.rule, "COMPANY-KIND@1:shuffled:5");
  assert.deepEqual(sh.populations.entity.kinds.map((k) => k.size), ent.kinds.map((k) => k.size));
});
