// native/organs/clause-units.mjs — a reading cut into claim units, one per clause (seam 2, 2026-11-15).
// Khora's ARITHMETIC for seam 2 (ledgers/paraphrase-100/seam2/CONTRACT.md section A): it cuts the rows of one
// `text-reading` entry into clause units by the rule UD-CLAUSE@1, places each unit in the speaker frame around
// it, and counts. Pure: no reading, no log, no clock, no file. The runner (cli/clause-units.mjs) re-reads the
// text for byte offsets and weaves the entry through khora's own door.
//
//   clause-units  SEG·Figure  addr units:<sha16(text)>  of [the text-reading entry, the text entry]
//                 body { reader, rule, language, units: [...], counts: {...} }
//
// EARNED, NEVER TYPED. Unit boundaries come only from the parser's own UD relation labels (base(deprel)) and
// UPOS tags; polarity only from the parser's own features (Polarity=Neg, PronType=Neg). The label sets below
// are UD's taxonomy of clausal dependents and core subjects, not word lists: no lemma or form is ever named.
// Nothing is judged: `neg` is a count of rows, never "this claim is denied"; a frame is reported, never used.
// Parse errors pass through untouched (the contract's worked example: "land" tagged NOUN stays in "fly"'s unit).
//
// AMBIGUITIES RESOLVED HERE (the reading that writes less; also in the build's notes):
//   · "unattached" counts every DETACHED row: a row whose parent walk does not reach a row with head 0 (its head
//     names no row of its sentence, or it sits on a head cycle, or it hangs below such a row). Detached rows are
//     never evaluated, start no unit, and belong to the unit of the sentence's first root row.
//   · A reachable row whose parent walk meets no unit head (a head-0 row that is not `root`) also belongs to the
//     first root row's unit; it is not counted as unattached.
//   · A row labelled `root` is a top whatever its head says (UD's root is the head-0 relation), so a root row is never
//     detached and the first root row always starts a unit.
//   · A rootless unit has no head row, so it is never placed in a frame and gets `gap: null`.
//   · RANDOM-CUT@1 keeps, per sentence, the multiset of UD-CLAUSE@1's own-row counts; its seeded randomness is the
//     order of those sizes (a contiguous cut that keeps both the number and the sizes can vary only that).
import crypto from "node:crypto";
import { findFrames } from "../adapters/text/attribution-frames.js";
import { sha16, rowsOf } from "./text-reading.mjs";

export const UNIT_RULE = "UD-CLAUSE@1";
export const NULL_RULE = "RANDOM-CUT@1";
export const UNITS_KIND = "clause-units";
export const UNITS_CELL = "SEG·Figure";
export const UNITS_READER = "khora clause-units";
export const UNITS_WHY = "one text's reading cut into claim units, one per clause, by the parser's own UD relation labels; per unit its own rows, borrowed rows, the sentence a witness is asked about, content rows, negative-feature counts and the speaker frame around it; counts only, no judgement";
export const UNITS_BASIS = Object.freeze({ organ: "khora native/organs/clause-units.mjs", frames: "khora native/adapters/text/attribution-frames.js findFrames" });
export const unitsAddr = (text) => `units:${sha16(text)}`;

const SUBJ = new Set(["nsubj", "csubj", "expl"]);           // UD core subjects
const CLAUSAL_WITH_SUBJ = new Set(["csubj", "ccomp", "advcl", "parataxis"]); // S2: clausal dependents that start a unit only with their own subject
const ARG = new Set(["csubj", "ccomp"]);                    // UD core clausal arguments
const CONTENT = new Set(["NOUN", "PROPN", "PRON", "VERB", "ADJ", "ADV", "NUM"]); // Janus's pair-diff CONTENT, the parser's own tags
const MENTION = new Set(["PROPN", "PRON", "NOUN"]);

/** base(d): a relation label before its first colon ("acl:relcl" -> "acl"); null or missing -> "" */
export const base = (d) => String(d ?? "").split(":")[0];
const featsOf = (f) => (f == null || f === "_" ? [] : String(f).split("|"));

/**
 * unitsOf(rows) -> { units, counts }. UD-CLAUSE@1 over the rows of one text-reading entry (PUNCT already dropped).
 * Row indexes are positions in `rows`. Every unit has frame null and gap null here; framesFor places them.
 */
export function unitsOf(rows = []) {
  const n = rows.length;
  const parent = new Array(n).fill(null);     // row index of the parent, null when head is 0
  const detached = new Array(n).fill(false);
  const children = Array.from({ length: n }, () => []);
  const bySent = new Map();
  rows.forEach((r, i) => { if (!bySent.has(r.s)) bySent.set(r.s, []); bySent.get(r.s).push(i); });

  const starts = new Array(n).fill(false);
  const owner = new Array(n).fill(null);       // the HEAD ROW index of the owning unit (or a rootless unit's negative tag)
  let unattached = 0, rootless = 0;
  const rootlessUnits = [];                    // [{ key, s, rows }]

  for (const [s, idx] of bySent) {
    const idOf = new Map();
    for (const i of idx) if (!idOf.has(rows[i].id)) idOf.set(rows[i].id, i);
    const missing = new Set();                 // rows whose head names no row of the sentence
    for (const i of idx) {
      const h = Number(rows[i].head);
      if (h === 0 || base(rows[i].deprel) === "root") continue;   // UD's root is the head-0 relation: a root row has no parent
      const p = idOf.get(rows[i].head);
      if (p === undefined) missing.add(i); else { parent[i] = p; children[p].push(i); }
    }
    for (const i of idx) children[i].sort((a, b) => a - b);
    const roots = idx.filter((i) => base(rows[i].deprel) === "root");
    if (!roots.length) {                       // one unit, head null
      rootless += 1;
      const tag = -(rootlessUnits.length + 1);  // a rootless unit's owner tag: negative, one per such sentence
      rootlessUnits.push({ key: idx[0], s, rows: [...idx], tag });
      for (const i of idx) owner[i] = tag;
      continue;
    }
    // detached: the parent walk does not reach a head-0 row (unattached, on a cycle, or below one of those)
    const state = new Map();                   // i -> true (reaches a top) | false (detached)
    for (const i of idx) {
      const path = [], seen = new Set();
      let c = i, ok = null;
      while (true) {
        if (state.has(c)) { ok = state.get(c); break; }
        if (seen.has(c)) { ok = false; break; }   // a head cycle
        seen.add(c); path.push(c);
        if (missing.has(c)) { ok = false; break; }
        if (parent[c] === null) { ok = true; break; }
        c = parent[c];
      }
      for (const p of path) state.set(p, ok);
    }
    for (const i of idx) if (!state.get(i)) { detached[i] = true; unattached += 1; }
    // starts: breadth first from each top (head-0 row), parents before children
    const hasSubj = (i) => children[i].some((c) => SUBJ.has(base(rows[c].deprel)));
    const queue = idx.filter((i) => parent[i] === null && !detached[i]);
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q], b = base(rows[i].deprel);
      const p = parent[i];
      starts[i] =
        b === "root" ||                                                     // S1
        (CLAUSAL_WITH_SUBJ.has(b) && hasSubj(i)) ||                         // S2
        b === "acl" ||                                                      // S3
        (b === "conj" && p !== null && starts[p] &&                         // S4
          (hasSubj(i) || rows[i].upos === "VERB" || rows[i].upos === "AUX" || children[i].some((c) => ["cop", "aux"].includes(base(rows[c].deprel)))));
      for (const c of children[i]) if (!detached[c]) queue.push(c);
    }
    // owner: the nearest unit head at or above; detached rows and rows with none go to the first root row's unit
    const fallback = roots[0];
    for (const i of idx) {
      if (detached[i]) { owner[i] = fallback; continue; }
      let c = i; while (c !== null && !starts[c]) c = parent[c];
      owner[i] = c ?? fallback;
    }
  }

  // number the units by head row index (a rootless unit by its first row)
  const heads = [];
  for (let i = 0; i < n; i++) if (starts[i]) heads.push({ key: i, head: i });
  for (const r of rootlessUnits) heads.push({ key: r.key, head: null, rootless: r });
  heads.sort((a, b) => a.key - b.key);
  const uOfHead = new Map(), uOfRootless = new Map();
  heads.forEach((h, u) => { if (h.head !== null) uOfHead.set(h.head, u); else uOfRootless.set(h.rootless.tag, u); });
  const unitOfRow = (i) => (owner[i] !== null && owner[i] >= 0 ? uOfHead.get(owner[i]) : uOfRootless.get(owner[i]));

  const own = heads.map(() => []);
  for (let i = 0; i < n; i++) own[unitOfRow(i)].push(i);

  // rows below `from` (children walk) with the same owner as `from`, not crossing into another unit's head
  const sameOwnerBelow = (from) => {
    const out = [], st = [...children[from]];
    while (st.length) {
      const c = st.pop();
      if (starts[c] || detached[c] || owner[c] !== owner[from]) continue;
      out.push(c); st.push(...children[c]);
    }
    return out;
  };

  const units = heads.map((h, u) => {
    const ownRows = own[u];
    if (h.head === null) {
      return { u, s: rows[ownRows[0]].s, head: null, deprel: null, parent: null, rows: ownRows, args: [], borrow: null };
    }
    const i = h.head, b = base(rows[i].deprel);
    const parentUnit = parent[i] === null ? null : unitOfRow(parent[i]);
    const args = [...new Set(ownRows.flatMap((r) => children[r].filter((c) => starts[c] && ARG.has(base(rows[c].deprel))).map((c) => uOfHead.get(c))))].sort((a, b2) => a - b2);
    let borrow = null;
    if (b === "acl" && parent[i] !== null) {
      const p = parent[i];
      borrow = { rule: "acl-noun", from: unitOfRow(p), rows: [p, ...sameOwnerBelow(p)].sort((a, b2) => a - b2) };
    } else if (b === "conj" && !children[i].some((c) => SUBJ.has(base(rows[c].deprel)))) {
      let c0 = i; while (base(rows[c0].deprel) === "conj" && parent[c0] !== null) c0 = parent[c0];
      const subs = children[c0].filter((c) => SUBJ.has(base(rows[c].deprel)));
      if (subs.length && c0 !== i) {
        const lent = new Set(subs);
        for (const sb of subs) {
          const st = [...children[sb]];
          while (st.length) { const c = st.pop(); if (detached[c] || owner[c] !== owner[c0]) continue; lent.add(c); st.push(...children[c]); }
        }
        borrow = { rule: "conj-subject", from: unitOfRow(c0), rows: [...lent].sort((a, b2) => a - b2) };
      }
    }
    return { u, s: rows[i].s, head: i, deprel: rows[i].deprel ?? null, parent: parentUnit, rows: ownRows, args, borrow };
  });

  // say rows: own + borrowed + the say rows of every arg, recursively (args form a tree: no cycle)
  const sayMemo = new Map();
  const sayRows = (u, guard = new Set()) => {
    if (sayMemo.has(u)) return sayMemo.get(u);
    if (guard.has(u)) return [];
    guard.add(u);
    const set = new Set([...units[u].rows, ...(units[u].borrow?.rows ?? [])]);
    for (const a of units[u].args) for (const r of sayRows(a, guard)) set.add(r);
    const out = [...set].sort((a, b) => a - b);
    sayMemo.set(u, out);
    return out;
  };

  const isArg = new Set(units.flatMap((x) => x.args));
  const out = units.map((x) => ({
    u: x.u, s: x.s, head: x.head, deprel: x.deprel, parent: x.parent,
    rows: x.rows, words: x.rows.map((r) => rows[r].form), args: x.args, borrow: x.borrow,
    say: sayRows(x.u).map((r) => rows[r].form).join(" "),
    content: x.rows.filter((r) => CONTENT.has(rows[r].upos)),
    neg: { polarity: x.rows.filter((r) => featsOf(rows[r].feats).includes("Polarity=Neg")), pronType: x.rows.filter((r) => featsOf(rows[r].feats).includes("PronType=Neg")) },
    frame: null, gap: null,
  }));
  return {
    units: out,
    counts: { units: out.length, rows: n, unattached, rootless, args: isArg.size, borrowed: out.filter((x) => x.borrow).length, framed: 0, frames: 0, frameGaps: 0, unaligned: 0 },
  };
}

/**
 * rowOffsets(R, text) -> [offset | null] per row of rowsOf(R), in the same order. A row's text offset is its sentence's
 * offset plus its start within the sentence; it is kept only when the text's bytes there are the row's form (aligned).
 */
export function rowOffsets(R, text) {
  const parses = R?.entry?.parse ?? R?.parse ?? [];
  const sents = Array.isArray(parses[0]) ? parses.map((rows) => ({ rows })) : (parses[0]?.rows || parses[0]?.tokens) ? parses.map((s) => ({ rows: s.rows ?? s.tokens, offset: s.offset })) : [{ rows: parses }];
  const sentences = R?.entry?.sentences ?? R?.sentences ?? [];
  const out = [];
  sents.forEach((s, si) => {
    const off = sentences[si]?.offset ?? s.offset;
    for (const r of s.rows) {
      if (r.upos === "PUNCT") continue;
      const o = Number.isFinite(off) && Number.isFinite(r.start) ? off + r.start : null;
      out.push(o !== null && typeof r.form === "string" && text.slice(o, o + r.form.length) === r.form ? o : null);
    }
  });
  return out;
}

/**
 * framePriors(rows, offsets) -> { isVerb, mentionAt } for findFrames, from this reading only: a verb is a form the parser
 * tagged VERB in this text; a mention is an aligned row tagged PROPN, PRON or NOUN starting at that offset.
 */
export function framePriors(rows, offsets) {
  const verbs = new Set(rows.filter((r) => r.upos === "VERB").map((r) => String(r.form).toLowerCase()));
  const mentions = new Set(rows.map((r, i) => (MENTION.has(r.upos) && offsets[i] != null ? offsets[i] : null)).filter((x) => x !== null));
  return { isVerb: (w) => verbs.has(String(w).toLowerCase()), mentionAt: (s) => mentions.has(s) };
}

/** readFrames(text, rows, offsets) -> findFrames's result, run unchanged on the text's own bytes with this reading's priors */
export function readFrames(text, rows, offsets) {
  return findFrames(text, framePriors(rows, offsets));
}

/**
 * framesFor(units, found, offsets) -> { units, counts: { framed, frames, frameGaps } }. A unit is in a frame when its head
 * row is aligned and its offset lies inside the frame's content span; its frame is the innermost (greatest depth, then the
 * shortest content span, then the first found). A unit whose head row is unaligned gets frame null and gap "unaligned".
 */
export function framesFor(units, found = { frames: [], gaps: [] }, offsets = []) {
  const frames = found?.frames ?? [];
  const placed = units.map((x) => {
    if (x.head === null || x.head === undefined) return { ...x, frame: null, gap: null };
    const at = offsets[x.head];
    if (at == null) return { ...x, frame: null, gap: "unaligned" };
    let best = null;
    for (const f of frames) {
      if (!(f.content[0] <= at && at < f.content[1])) continue;
      const span = f.content[1] - f.content[0], bspan = best ? best.content[1] - best.content[0] : 0;
      if (!best || f.depth > best.depth || (f.depth === best.depth && span < bspan)) best = f;
    }
    return { ...x, frame: best ? { form: best.form, depth: best.depth, speaker: best.speakerText ?? null, speakerAt: best.speakerAt ?? null, contentAt: best.content, scope: best.scope } : null, gap: null };
  });
  return { units: placed, counts: { framed: placed.filter((x) => x.frame).length, frames: frames.length, frameGaps: (found?.gaps ?? []).length } };
}

/** a seeded stream in [0, 1): sha256(seed + ":" + k) read as a 32-bit fraction, k = 0, 1, ... (reproducible from the string) */
export function seededRandom(seed) {
  let k = 0;
  return () => parseInt(crypto.createHash("sha256").update(`${seed}:${k++}`, "utf8").digest("hex").slice(0, 8), 16) / 2 ** 32;
}
const shuffled = (xs, rnd) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/**
 * randomCut(rows, udUnits, { seed, key }) -> units. RANDOM-CUT@1, the null of UD-CLAUSE@1: per sentence the same number of
 * units with the same own-row counts, each a contiguous run of rows, the order of the sizes dealt by a seeded shuffle keyed
 * `${seed}:${key}:${s}`. No head, no borrow, no args; say = own words. It destroys clause structure and keeps count and size.
 */
export function randomCut(rows, udUnits, { seed, key = "" } = {}) {
  const sizes = new Map(), rowsOf_ = new Map();
  for (const x of udUnits) { if (!sizes.has(x.s)) sizes.set(x.s, []); sizes.get(x.s).push(x.rows.length); }
  rows.forEach((r, i) => { if (!rowsOf_.has(r.s)) rowsOf_.set(r.s, []); rowsOf_.get(r.s).push(i); });
  const runs = [];
  for (const [s, idx] of rowsOf_) {
    const order = shuffled(sizes.get(s) ?? [idx.length], seededRandom(`${seed}:${key}:${s}`));
    let at = 0;
    for (const k of order) { runs.push({ s, rows: idx.slice(at, at + k) }); at += k; }
  }
  return runs.filter((r) => r.rows.length).map((r, u) => ({
    u, s: r.s, head: null, deprel: null, parent: null, rows: r.rows, words: r.rows.map((i) => rows[i].form), args: [], borrow: null,
    say: r.rows.map((i) => rows[i].form).join(" "),
    content: r.rows.filter((i) => CONTENT.has(rows[i].upos)),
    neg: { polarity: r.rows.filter((i) => featsOf(rows[i].feats).includes("Polarity=Neg")), pronType: r.rows.filter((i) => featsOf(rows[i].feats).includes("PronType=Neg")) },
    frame: null, gap: null,
  }));
}

/** latestByAddr(entries) -> Map addr -> the latest entry at that addr, in the log's order */
export function latestByAddr(entries = []) {
  const m = new Map();
  for (const e of entries) m.set(e.addr, e);
  return m;
}

const ROW_FIELDS = ["s", "id", "form", "lemma", "upos", "feats", "head", "deprel", "key"];
/** sameRows(a, b): the re-read's rows equal the log's rows, field by field (JSON value equality per field) */
export function sameRows(a = [], b = []) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) for (const f of ROW_FIELDS) if (JSON.stringify(a[i]?.[f] ?? null) !== JSON.stringify(b[i]?.[f] ?? null)) return false;
  return true;
}
/** rows that cannot be cut: some row lacks a head or a relation label */
export const lacksDependency = (rows = []) => rows.some((r) => r.head === undefined || r.head === null || r.deprel === undefined || r.deprel === null || r.deprel === "");

/**
 * cutPlan({ texts, readings, units, textOf }) -> { todo: [{ entry, reading, text, language, addr, rows }], skipped: [{ addr, why }] }.
 * Every text entry with a live reading at reading:<sha16(text)> and no live clause-units at units:<sha16(text)>, once per
 * address. A text with no reading is not touched. A reading whose rows lack heads or labels is skipped `no-dependency-rows`.
 */
export function cutPlan({ texts = [], readings = [], units = [], textOf }) {
  const R = latestByAddr(readings), have = new Set(units.map((e) => e.addr));
  const todo = [], skipped = [], seen = new Set();
  for (const e of texts) {
    const t = textOf(e);
    if (!t.ok) { skipped.push({ addr: e?.addr ?? null, why: t.why }); continue; }
    const addr = unitsAddr(t.text);
    if (have.has(addr) || seen.has(addr)) continue;
    const reading = R.get(`reading:${sha16(t.text)}`);
    if (!reading) continue;
    seen.add(addr);
    const rows = reading.body?.rows;
    if (!Array.isArray(rows) || lacksDependency(rows)) { skipped.push({ addr, why: "no-dependency-rows" }); continue; }
    todo.push({ entry: e, reading, text: t.text, language: t.language, addr, rows });
  }
  return { todo, skipped };
}

/**
 * cutOne(item, R, { rule, seed }) -> { ok: true, units, counts } | { ok: false, why }. R = readFull(item.text) re-read only for
 * byte offsets; its rows must equal the log's (else `reading-drift`). Units are cut from the LOG's rows.
 */
export function cutOne(item, R, { rule = UNIT_RULE, seed = null } = {}) {
  if (!sameRows(rowsOf(R), item.rows)) return { ok: false, why: "reading-drift" };
  const offsets = rowOffsets(R, item.text);
  const cut = unitsOf(item.rows);
  let found;
  try { found = readFrames(item.text, item.rows, offsets); } catch (e) { found = { frames: [], gaps: [{ type: "findFrames-threw", detail: String(e?.message ?? e) }] }; }
  const placed = framesFor(cut.units, found, offsets);
  const unaligned = offsets.filter((o) => o === null).length;
  if (rule === NULL_RULE) {
    const units = randomCut(item.rows, cut.units, { seed, key: item.addr });
    return { ok: true, rule: `${NULL_RULE}:${seed}`, units, counts: { ...cut.counts, units: units.length, args: 0, borrowed: 0, framed: 0, frames: placed.counts.frames, frameGaps: placed.counts.frameGaps, unaligned } };
  }
  return { ok: true, rule: UNIT_RULE, units: placed.units, counts: { ...cut.counts, ...placed.counts, unaligned } };
}

/** unitsInput(item, cut) -> the weave input of one clause-units entry */
export function unitsInput({ entry, reading, language, addr }, { rule, units, counts }) {
  return {
    cell: UNITS_CELL, kind: UNITS_KIND, addr, of: [reading.id, entry.id],
    body: { reader: UNITS_READER, rule, language, units, counts },
    basis: { ...UNITS_BASIS },
  };
}
