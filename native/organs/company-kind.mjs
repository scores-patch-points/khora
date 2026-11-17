// native/organs/company-kind.mjs — rule COMPANY-KIND@1 and the `kind-candidates` entry (binder CONTRACT A.5, A.6 second bullet).
// Pure: text-acts bodies in, candidate kinds and their statistics out. No reading, no log, no clock, no file, no model.
// Khora writes candidates and counts; which kinds stand is not decided here (D.1).
//
// A kind is a class of things the record treats alike, read as COMPANY: the selectional frame of the acts (which acts an
// entity is attested in, which entities an act is attested with), taken from the parser's own rows as text-acts carries them.
// Induction is the port's (kind-induction.mjs: Jaccard over company key sets, DECLARED_THRESHOLD, union-find). This file adds
// the company keys of both populations, the statistics of A.5 (cohesion, size bucket, bands, fit, band-matched null,
// stability), the pair-level redeal null (NULL-R), the shuffle mode, the record addresses and the entry builders.
//
// CHOICES WHERE THE CONTRACT IS SILENT (the simplest reading):
//   · A mention record carries no UPOS. "Head UPOS is NOUN, PROPN or NUM" is read as: class is not expletive, relative or
//     pronoun, and the head carries no PronType feature (a standalone demonstrative, or any pronoun-like head, has one; a noun
//     under a demonstrative determiner does not). So "this city" is an item, "this" alone is not.
//   · Predicate company reads every role of an act, borrowed roles included (the contract restricts only the entity side).
//   · `items` of a population is the number of companied items (the ones the induction sees); `uncompanied` is counted apart.
//     `singletons` is the number of companied items that sit in no kind of size 2 or more. counts.items is the sum of `items`.
//   · `mentionsAt` of an item is a list of "<acts address>#<m>" (entity) or "<acts address>#a<a>" (predicate); its length is
//     the frequency the bands use. Items are always handled sorted by ref, so band ties fall by key.
//   · bandBounds holds, per band, the highest frequency in it (the upper edge).
//   · halfOf keeps the original m and a numbers (they stay valid inside one sentence) and sets counts to null: the counts of
//     a cut are not recomputed, nothing in this organ reads them.
//   · cut is a list of [reading address, "whole" | "half"] (an object or Map of the same is accepted); a text absent from a
//     given cut is not in the record. No cut at all means every text whole.
//   · stability and fit of a shuffled kind are recomputed from the dealt members; stability needs the previous entry's kinds,
//     passed as prevKinds.
import { sha16 } from "./text-reading.mjs";
import { createSeededRng, shuffled } from "../kernel/rng.js";
import { jaccard, induceKinds, frequencyBands, DECLARED_THRESHOLD } from "./kind-induction.mjs";
import { kindFit } from "./kind-standing.js";

export const KIND_RULE = "COMPANY-KIND@1";
export const KINDS_KIND = "kind-candidates";
export const KINDS_CELL = "INS·Pattern";
export const POPULATIONS = Object.freeze(["entity", "predicate"]);
export const BUCKETS = Object.freeze(["2", "3-4", "5-8", "9-16", "17-32", "33+"]);
export const NULL_DRAWS = 100;
export const BAND_COUNT = 5;
export const SAMPLE_ABOVE = 400;
export const SAMPLE_PAIRS = 80000;
export const KINDS_BASIS = Object.freeze({
  organ: "khora native/organs/kind-induction.mjs",
  port: Object.freeze({ from: "janus native/organs/kind-induction.js", sha256: "5431d4562a57b22822cabd7f872add568acdf4671e5cdd8fdbe6bfd2de96e732" }),
});

const round4 = (x) => Math.round(x * 1e4) / 1e4;
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const hashOf = (s) => String(s).slice(String(s).lastIndexOf(":") + 1);
const asList = (items) => (items instanceof Map ? [...items.values()] : [...(items ?? [])]).sort((a, b) => byText(a.ref, b.ref));

/** kindsAddr(recordSha) -> "kinds:<recordSha>" */
export const kindsAddr = (recordSha) => `kinds:${recordSha}`;

// canonical JSON: object keys sorted, arrays in order
const canon = (v) => {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(canon).join(",")}]`;
  return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(",")}}`;
};

/** recordSha(rule, flag, cut) -> sha16 of the canonical JSON of { rule, documents: flag, cut sorted by address } */
export function recordSha(rule, flag, cut) {
  return sha16(canon({ rule, documents: flag, cut: [...cutPairs(cut)].sort((a, b) => byText(a[0], b[0])) }));
}

function cutPairs(cut) {
  if (!cut) return [];
  if (cut instanceof Map) return [...cut.entries()];
  if (Array.isArray(cut)) return cut.map(([a, m]) => [a, m]);
  return Object.entries(cut);
}
const readingOf = (addr) => `reading:${hashOf(addr)}`;

/** halfOf(actsBody) -> the body cut to its first half: mentions and acts of sentences s < ceil(S / 2). */
export function halfOf(actsBody) {
  const body = actsBody ?? {};
  const all = [...(body.mentions ?? []), ...(body.acts ?? [])];
  const S = Number.isFinite(body.sentences) ? body.sentences : all.reduce((m, x) => Math.max(m, x.s + 1), 0);
  const keep = Math.ceil(S / 2);
  return { ...body, sentences: keep, mentions: (body.mentions ?? []).filter((m) => m.s < keep), acts: (body.acts ?? []).filter((a) => a.s < keep), counts: null };
}

/**
 * recordsOf(flag, { acts, documents, rule? }) -> [{ name, cut, sha }] in A.5 order, a record whose sha repeats an earlier one dropped.
 * acts: text-acts entries { addr, body }. documents: texts (or addresses) named by asker `document` entries, matched on the hash.
 * "whole": R0 documents halved, R1 documents whole, R2 documents whole plus the other texts. "half": R0, then R1' documents halved plus the other texts.
 */
export function recordsOf(flag, { acts = [], documents = [], rule = KIND_RULE } = {}) {
  const docHashes = new Set([...documents].map((d) => hashOf(typeof d === "string" ? d : d?.body?.text ?? d?.addr)));
  const latest = new Map();
  for (const e of acts) latest.set(e.addr, e);
  const addrs = [...latest.keys()].sort(byText);
  const isDoc = (a) => docHashes.has(hashOf(a));
  const mk = (name, mode) => {
    const cut = [];
    for (const a of addrs) { const m = mode(isDoc(a)); if (m) cut.push([readingOf(a), m]); }
    cut.sort((x, y) => byText(x[0], y[0]));
    return { name, cut, sha: recordSha(rule, flag, cut) };
  };
  const list = flag === "half"
    ? [mk("R0", (d) => (d ? "half" : null)), mk("R1'", (d) => (d ? "half" : "whole"))]
    : [mk("R0", (d) => (d ? "half" : null)), mk("R1", (d) => (d ? "whole" : null)), mk("R2", () => "whole")];
  const seen = new Set();
  return list.filter((r) => (seen.has(r.sha) ? false : (seen.add(r.sha), true)));
}

/** sizeBucket(n) -> "2" | "3-4" | "5-8" | "9-16" | "17-32" | "33+"; null below 2 (a kind of one is counted, not bucketed) */
export function sizeBucket(n) {
  if (!(n >= 2)) return null;
  if (n === 2) return "2";
  if (n <= 4) return "3-4";
  if (n <= 8) return "5-8";
  if (n <= 16) return "9-16";
  if (n <= 32) return "17-32";
  return "33+";
}

/** kindId(population, members) -> "kind:<population>:<sha16(members sorted, joined by NUL)>" */
export const kindId = (population, members) => `kind:${population}:${sha16([...members].sort().join("\u0000"))}`;

// ── company keys of both populations ─────────────────────────────────────────
const NOT_ITEM_CLASS = new Set(["expletive", "relative", "pronoun"]);
const isItem = (m) => !NOT_ITEM_CLASS.has(m.class) && (m.feats?.PronType ?? null) === null;

function modeOf(cut, addr) {
  if (cut === undefined || cut === null) return "whole";
  const want = readingOf(addr);
  for (const [a, mode] of cutPairs(cut)) if (a === want || a === addr) return mode ?? "whole";
  return null;
}

function finish(map) {
  const items = [], uncompanied = [], incidence = [];
  for (const ref of [...map.keys()].sort(byText)) {
    const x = map.get(ref);
    const names = Object.keys(x.company).sort(byText);
    if (!names.length) { uncompanied.push(ref); continue; }
    const company = {};
    let total = 0;
    for (const k of names) { company[k] = x.company[k]; total += x.company[k]; for (let i = 0; i < x.company[k]; i += 1) incidence.push([ref, k]); }
    items.push({ ref, names, company, mentionsAt: x.mentionsAt, total });
  }
  return { items, uncompanied: uncompanied.length, incidence };
}

/**
 * companyOf([{ addr, body }], { cut }) -> { entity, predicate }, each { items: [{ ref, names, company, mentionsAt, total }], uncompanied, incidence: [[ref, key]] }.
 * Entity item: the key of a mention that is an item; company `<pred>/<role>` for each non-borrowed role it fills, `<parent key>/<deprel>` for a mention parent.
 * Predicate item: an act's pred; company `<role>/<mention key>`, `<role>/act`, `<role>/word:<key>` per role filler.
 */
export function companyOf(textActsList, { cut } = {}) {
  const ent = new Map(), pred = new Map();
  const slot = (map, ref) => { if (!map.has(ref)) map.set(ref, { company: {}, mentionsAt: [] }); return map.get(ref); };
  const bump = (x, key) => { x.company[key] = (x.company[key] ?? 0) + 1; };
  const entries = [...textActsList].sort((a, b) => byText(a.addr, b.addr));
  for (const e of entries) {
    const mode = modeOf(cut, e.addr);
    if (!mode) continue;
    const body = mode === "half" ? halfOf(e.body) : e.body;
    const mentions = new Map((body.mentions ?? []).map((m) => [m.m, m]));
    const itemAt = (m) => { const x = mentions.get(m); return x && isItem(x) ? x : null; };
    for (const m of body.mentions ?? []) {
      if (!isItem(m)) continue;
      const x = slot(ent, m.key);
      x.mentionsAt.push(`${e.addr}#${m.m}`);
      const p = m.parent && mentions.get(m.parent.m);
      if (p) bump(x, `${p.key}/${m.parent.deprel}`);
    }
    for (const a of body.acts ?? []) {
      const roles = a.roles ?? [];
      for (const r of roles) {
        if (r.borrowed || r.filler?.m === undefined) continue;
        const m = itemAt(r.filler.m);
        if (m) bump(slot(ent, m.key), `${a.pred}/${r.role}`);
      }
      if (typeof a.pred !== "string" || a.pred === "") continue;
      const x = slot(pred, a.pred);
      x.mentionsAt.push(`${e.addr}#a${a.a}`);
      for (const r of roles) {
        const f = r.filler ?? {};
        if (f.m !== undefined) { const m = itemAt(f.m); if (m) bump(x, `${r.role}/${m.key}`); }
        else if (f.a !== undefined) bump(x, `${r.role}/act`);
        else if (f.word !== undefined) bump(x, `${r.role}/word:${f.word}`);
      }
    }
  }
  return { entity: finish(ent), predicate: finish(pred) };
}

// ── statistics ───────────────────────────────────────────────────────────────
/** cohesion(kind, items, { seed }) -> { cohesion, sampled }: mean pair Jaccard; above 400 members, 80,000 pairs drawn with the seeded rng. */
export function cohesion(kind, items, { seed } = {}) {
  const byRef = new Map(asList(items).map((x) => [x.ref, x]));
  const ms = [...kind.members].sort(byText).map((r) => byRef.get(r)).filter(Boolean);
  const n = ms.length;
  if (n < 2) return { cohesion: null, sampled: false };
  if (n <= SAMPLE_ABOVE) {
    let sum = 0, pairs = 0;
    for (let i = 0; i < n; i += 1) for (let j = i + 1; j < n; j += 1) { sum += jaccard(ms[i], ms[j]); pairs += 1; }
    return { cohesion: sum / pairs, sampled: false };
  }
  const rng = createSeededRng({ seed: seed ?? `cohesion:${kind.id ?? kindId("set", kind.members)}` });
  let sum = 0;
  for (let d = 0; d < SAMPLE_PAIRS; d += 1) {
    const i = Math.floor(rng() * n);
    let j = Math.floor(rng() * (n - 1));
    if (j >= i) j += 1;
    sum += jaccard(ms[i], ms[j]);
  }
  return { cohesion: sum / SAMPLE_PAIRS, sampled: true };
}

/** fitOf(kind, items) -> { [member]: [fit, p] }: kind-standing's kindFit; p = share of non-member items whose fit is at least the member's. Thin profiles give [null, null]. */
export function fitOf(kind, items) {
  const list = asList(items);
  const vecs = new Map(list.map((x) => [x.ref, new Map(Object.entries(x.company))]));
  const members = [...kind.members].sort(byText);
  const inKind = new Set(members);
  const outside = [];
  for (const x of list) {
    if (inKind.has(x.ref)) continue;
    const f = kindFit(x.ref, members, vecs);
    if (f !== null) outside.push(f);
  }
  outside.sort((a, b) => a - b);
  const out = {};
  for (const m of members) {
    const f = kindFit(m, members, vecs);
    if (f === null || !outside.length) { out[m] = [f, null]; continue; }
    let lo = 0, hi = outside.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (outside[mid] < f) lo = mid + 1; else hi = mid; }
    out[m] = [f, (outside.length - lo) / outside.length];
  }
  return out;
}

const bandIndexOf = (bands) => { const at = new Map(); bands.forEach((b, i) => b.members.forEach((r) => at.set(r, i))); return at; };

/** bandCounts(kind, bands) -> the kind's members per frequency band */
export const bandCounts = (kind, bands) => { const at = bandIndexOf(bands), out = bands.map(() => 0); for (const m of kind.members) if (at.has(m)) out[at.get(m)] += 1; return out; };

/** bandBoundsOf(items, bands) -> the highest frequency in each band */
export function bandBoundsOf(items, bands) {
  const f = new Map(asList(items).map((x) => [x.ref, x.mentionsAt.length]));
  return bands.map((b) => b.members.reduce((m, r) => Math.max(m, f.get(r) ?? 0), 0));
}

/** bandNull(kind, items, bands, { draws, seed }) -> sorted cohesions (4 decimals) of draws that take the kind's number of items from each frequency band; draw d is seeded `<seed>:<d>`. */
export function bandNull(kind, items, bands, { draws = NULL_DRAWS, seed } = {}) {
  const list = asList(items);
  const bs = bands ?? frequencyBands(list, { bands: BAND_COUNT });
  const need = bandCounts(kind, bs);
  const out = [];
  for (let d = 0; d < draws; d += 1) {
    const rng = createSeededRng(`${seed}:${d}`);
    const set = [];
    bs.forEach((b, i) => { if (need[i]) set.push(...shuffled(b.members, rng).slice(0, need[i])); });
    out.push(round4(cohesion({ members: set, id: `${seed}:${d}` }, list, { seed: `${seed}:${d}:cohesion` }).cohesion ?? 0));
  }
  return out.sort((a, b) => a - b);
}

/** redealNull(items, { draws, seed }) -> NULL-R: the key column of the incidence list is shuffled (`{ seed, purpose: "redeal-<d>" }`), companies rebuilt, kinds re-induced; per bucket the largest cohesion and the number of kinds. */
export function redealNull(items, { draws = NULL_DRAWS, seed } = {}) {
  const list = asList(items);
  const slots = [];
  list.forEach((x, i) => { for (const k of x.names) for (let c = 0; c < x.company[k]; c += 1) slots.push([i, k]); });
  const maxByBucket = Object.fromEntries(BUCKETS.map((b) => [b, []]));
  const kindsByBucket = Object.fromEntries(BUCKETS.map((b) => [b, []]));
  for (let d = 0; d < draws; d += 1) {
    const dealt = shuffled(slots.map(([, k]) => k), createSeededRng({ seed, purpose: `redeal-${d}` }));
    const sets = list.map(() => new Set());
    slots.forEach(([i], s) => sets[i].add(dealt[s]));
    const rebuilt = list.map((x, i) => ({ ref: x.ref, names: [...sets[i]].sort(byText), company: {}, mentionsAt: [], total: sets[i].size }));
    const max = Object.fromEntries(BUCKETS.map((b) => [b, 0])), count = Object.fromEntries(BUCKETS.map((b) => [b, 0]));
    for (const k of induceKinds(rebuilt, { threshold: DECLARED_THRESHOLD })) {
      const b = sizeBucket(k.size);
      if (!b) continue;
      const c = cohesion({ members: k.members, id: `null:${sha16(k.members.join("\u0000"))}` }, rebuilt).cohesion;
      count[b] += 1;
      if (c > max[b]) max[b] = c;
    }
    for (const b of BUCKETS) { maxByBucket[b].push(max[b]); kindsByBucket[b].push(count[b]); }
  }
  return { seed, draws, maxByBucket, kindsByBucket };
}

/** stabilityOf(kinds, prevKinds) -> per kind { jaccard, kind } against the best kind of size 2+ in prevKinds (ties to the smaller id); null when there is no prev. */
export function stabilityOf(kinds, prevKinds) {
  const prev = (prevKinds ?? []).filter((k) => k.members.length >= 2);
  if (prevKinds === null || prevKinds === undefined || !prev.length) return kinds.map(() => null);
  const at = new Map();
  for (const k of prev) for (const m of k.members) { if (!at.has(m)) at.set(m, []); at.get(m).push(k); }
  return kinds.map((k) => {
    const hits = new Map();
    for (const m of k.members) for (const p of at.get(m) ?? []) hits.set(p, (hits.get(p) ?? 0) + 1);
    let best = null;
    for (const [p, shared] of hits) {
      const j = shared / (k.members.length + p.members.length - shared);
      if (best === null || j > best.jaccard || (j === best.jaccard && p.id < best.kind)) best = { jaccard: j, kind: p.id };
    }
    return best;
  });
}

/** shuffleKinds(kinds, { seed, population, items, prevKinds }) -> same kinds of the same sizes with members dealt from the pooled members; statistics copied, fit and stability recomputed. */
export function shuffleKinds(kinds, { seed, population, items, prevKinds } = {}) {
  const real = [...kinds].sort((a, b) => byText(a.id, b.id));
  const pool = shuffled(real.flatMap((k) => [...k.members].sort(byText)), createSeededRng({ seed, purpose: `kind-shuffle:${population}` }));
  let at = 0;
  const dealt = real.map((k) => {
    const members = pool.slice(at, at + k.members.length).sort(byText);
    at += k.members.length;
    return { ...k, id: kindId(population, members), members };
  }).sort((a, b) => byText(a.id, b.id));
  const stab = stabilityOf(dealt, prevKinds);
  return dealt.map((k, i) => ({ ...k, fit: items ? fitOf(k, items) : null, stability: stab[i] }));
}

// ── the entry ────────────────────────────────────────────────────────────────
/**
 * populationOf(company, { population, recordSha, prevKinds, shuffleSeed, draws }) -> the body of one population (A.5).
 * Kinds of one are counted, not listed. In shuffle mode every statistic is the real kind's.
 */
export function populationOf(company, { population, recordSha: sha, prevKinds = null, shuffleSeed = null, draws = NULL_DRAWS } = {}) {
  const items = asList(company.items);
  const bands = frequencyBands(items, { bands: BAND_COUNT });
  const found = induceKinds(items, { threshold: DECLARED_THRESHOLD });
  const big = found.filter((k) => k.size >= 2);
  let kinds = big.map((k) => {
    const id = kindId(population, k.members);
    const members = [...k.members];
    const kind = { id, members };
    return { id, members, size: members.length, bucket: sizeBucket(members.length), ...cohesion(kind, items, { seed: `cohesion:${id}` }),
      bands: bandCounts(kind, bands), fit: fitOf(kind, items), band: bandNull(kind, items, bands, { draws, seed: `kinds-band:${sha}:${id}` }), stability: null };
  }).sort((a, b) => byText(a.id, b.id));
  if (shuffleSeed !== null && shuffleSeed !== undefined) kinds = shuffleKinds(kinds, { seed: shuffleSeed, population, items, prevKinds });
  else { const s = stabilityOf(kinds, prevKinds); kinds = kinds.map((k, i) => ({ ...k, stability: s[i] })); }
  return {
    items: items.length, uncompanied: company.uncompanied, kinds, singletons: items.length - big.reduce((n, k) => n + k.size, 0),
    bandBounds: bandBoundsOf(items, bands), nullR: redealNull(items, { draws, seed: `kinds-null:${sha}:${population}` }),
  };
}

/** kindsBody({ flag, shuffleSeed, record, seq, prev, populations }) -> the body of one kind-candidates entry (A.5) */
export function kindsBody({ flag, shuffleSeed = null, record, seq, prev = null, populations }) {
  const byBucket = Object.fromEntries(BUCKETS.map((b) => [b, 0]));
  let items = 0, kinds = 0, singletons = 0;
  for (const p of POPULATIONS) {
    const x = populations[p];
    items += x.items; singletons += x.singletons; kinds += x.kinds.length;
    for (const k of x.kinds) byBucket[k.bucket] += 1;
  }
  const hasSeed = shuffleSeed !== null && shuffleSeed !== undefined;
  return {
    rule: hasSeed ? `${KIND_RULE}:shuffled:${shuffleSeed}` : KIND_RULE, documents: flag, record: { cut: record.cut }, seq, prev,
    threshold: DECLARED_THRESHOLD, populations: { entity: populations.entity, predicate: populations.predicate }, counts: { items, kinds, singletons, byBucket },
  };
}

/**
 * candidatesOf({ textActs, record, flag, seq, prev, prevBody, shuffleSeed, draws }) -> the body of one entry, computed from the record's text-acts and cut.
 * record = { cut, sha } with sha made by recordSha under the same rule (shuffled rule when shuffleSeed is given); prevBody = the body of the entry at seq - 1, or null.
 */
export function candidatesOf({ textActs, record, flag, seq = 0, prev = null, prevBody = null, shuffleSeed = null, draws = NULL_DRAWS }) {
  const company = companyOf(textActs, { cut: record.cut });
  const populations = {};
  for (const p of POPULATIONS) populations[p] = populationOf(company[p], { population: p, recordSha: record.sha, prevKinds: prevBody?.populations?.[p]?.kinds ?? null, shuffleSeed, draws });
  return kindsBody({ flag, shuffleSeed, record, seq, prev, populations });
}

/** kindsInput(body, record, acts) -> the weave input of one kind-candidates entry; of = every text-acts entry in the record */
export function kindsInput(body, record, acts) {
  const inCut = new Set(cutPairs(record.cut).map(([a]) => a));
  const of = acts.filter((e) => inCut.has(readingOf(e.addr))).map((e) => e.id).sort(byText);
  return { cell: KINDS_CELL, kind: KINDS_KIND, addr: kindsAddr(record.sha), of, body, basis: { ...KINDS_BASIS } };
}
