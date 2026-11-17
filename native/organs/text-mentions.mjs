// native/organs/text-mentions.mjs — the MENTION half of rule UD-ACT@1 (binder CONTRACT A.1).
// Rows in, records out. Pure: no reading, no log, no clock, no file. The offsets (rowOffsets of clause-units.mjs) and the
// grammar adapter's lex are passed in as `ctx = { text, offsets, lex }`; the acts half lives in text-acts.mjs and reuses
// actHeadFlags / treeOf / featMap / mentionsOf from here.
//
// EARNED, NEVER TYPED. Every decision reads the parser's own UD labels (base(deprel)), UPOS tags and features. No lemma or
// form is ever named; the label sets below are UD's taxonomy, not word lists.
//
// CHOICES WHERE THE CONTRACT IS SILENT (the simplest reading):
//   · The act-owned relations (ACT_OWNED_DEPRELS) are refused only among the DIRECT children of a mention head that also
//     heads an act (the predicate nominal); deeper rows are reached through the children the walk does enter.
//   · `unaligned` returned by mentionsOf is the number of mentions whose `at` is null (the API card's gloss).
//   · A row is detached ("unattached") when its parent walk reaches no row labelled root or with head 0.
//   · The figure binder is khora's own bindFigures, called per sentence with the sentence's rows and ctx.lex; ctx.bindFigures
//     (same signature) overrides it. With ctx.lex null every figure is null.
//   · A figure's number row is the first id it binds (ids[0]); it lies in a span when that row's index is a span row.
import { base } from "./clause-units.mjs";
import { bindFigures as khoraBindFigures } from "../adapters/text/figure-binding.js";

export const MENTION_RULE = "UD-ACT@1";

/** UD bases a copular mention head's span never enters (CONTRACT A.1). */
export const ACT_OWNED_DEPRELS = Object.freeze([
  "nsubj", "csubj", "expl", "cop", "aux", "mark", "xcomp", "ccomp", "advcl", "obl", "advmod", "parataxis", "conj", "cc",
  "discourse", "dislocated", "vocative",
]);
const OWNED = new Set(ACT_OWNED_DEPRELS);
const MH1_UPOS = new Set(["NOUN", "PROPN", "PRON", "NUM"]);
const JOINS_HEAD = new Set(["compound", "flat", "fixed", "goeswith"]);
const MOD_UPOS = new Set(["NOUN", "PROPN", "PRON", "VERB", "ADJ", "ADV", "NUM"]);
const QUOTE = /\p{Quotation_Mark}/u;
const OPEN = /\p{Ps}/u;
const CLOSE = /\p{Pe}/u;
const FEAT_KEYS = ["Number", "Person", "Gender", "Poss", "PronType"];

/** F(r): feats "A=b|C=d" as a map (split on "|", then on the first "="); null or "_" gives {} */
export function featMap(feats) {
  const out = {};
  if (feats == null || feats === "_") return out;
  for (const part of String(feats).split("|")) {
    if (part === "") continue;
    const at = part.indexOf("=");
    if (at < 0) out[part] = "";
    else out[part.slice(0, at)] = part.slice(at + 1);
  }
  return out;
}

/**
 * treeOf(rows) -> { parent, children, kind }. Parent = the row of the same sentence whose id is the row's head (-1: none).
 * A row labelled root (or with head 0) is a top and has no parent. kind: "root", "attached" (the parent walk reaches a
 * root), or "unattached" (head names no row, a head cycle, or a row below such).
 */
export function treeOf(rows = []) {
  const n = rows.length;
  const parent = new Array(n).fill(-1);
  const children = Array.from({ length: n }, () => []);
  const idOf = new Map();                       // sentence -> Map(id -> first row index)
  rows.forEach((r, i) => {
    if (!idOf.has(r.s)) idOf.set(r.s, new Map());
    if (!idOf.get(r.s).has(r.id)) idOf.get(r.s).set(r.id, i);
  });
  const isTop = (r) => Number(r.head) === 0 || base(r.deprel) === "root";
  rows.forEach((r, i) => {
    if (isTop(r)) return;
    const p = idOf.get(r.s).get(r.head);
    if (p === undefined || p === i) return;
    parent[i] = p;
    children[p].push(i);
  });
  const kind = rows.map((r, i) => {
    if (isTop(r)) return "root";
    const seen = new Set([i]);
    for (let p = parent[i]; p !== -1; p = parent[p]) {
      if (seen.has(p)) return "unattached";
      if (isTop(rows[p])) return "attached";
      seen.add(p);
    }
    return "unattached";
  });
  return { parent, children, kind };
}

/** AH1 (UPOS VERB) or AH2 (a child whose base deprel is cop), per row. */
export function actHeadFlags(rows = [], tree = treeOf(rows)) {
  return rows.map((r, i) => r.upos === "VERB" || tree.children[i].some((c) => base(rows[c].deprel) === "cop"));
}

/** MH1 or MH2 per row. */
export function mentionHeadFlags(rows = []) {
  return rows.map((r) => {
    const b = base(r.deprel);
    if (MH1_UPOS.has(r.upos) && !JOINS_HEAD.has(b)) return true;
    return r.upos === "DET" && featMap(r.feats).PronType === "Dem" && b !== "det";
  });
}

/** classOf(rows, tree, i): expletive, relative, pronoun, demonstrative, name, number, description, the first that applies. */
export function classOf(rows, tree, i) {
  const r = rows[i], F = featMap(r.feats);
  if (base(r.deprel) === "expl") return "expletive";
  if (F.PronType === "Rel") return "relative";
  if (r.upos === "PRON" && F.PronType === "Prs") return "pronoun";
  if (F.PronType === "Dem" || tree.children[i].some((c) => base(rows[c].deprel) === "det" && featMap(rows[c].feats).PronType === "Dem")) return "demonstrative";
  if (r.upos === "PROPN") return "name";
  if (r.upos === "NUM") return "number";
  return "description";
}

const rawOf = (F, k) => (F[k] === undefined ? null : F[k]);

function spanOf(rows, tree, h, isMention, isAct) {
  const own = isAct[h];                          // a predicate nominal: its act keeps the clause relations
  const seen = new Set([h]);
  const stack = [];
  for (const c of tree.children[h]) if (!(own && OWNED.has(base(rows[c].deprel)))) stack.push(c);
  while (stack.length) {
    const i = stack.pop();
    if (seen.has(i) || isMention[i] || isAct[i]) continue;
    seen.add(i);
    for (const c of tree.children[i]) stack.push(c);
  }
  return [...seen].sort((a, b) => a - b);
}

function figuresOf(rows, ctx) {
  const lex = ctx?.lex ?? null;
  if (!lex) return null;
  const bind = ctx.bindFigures ?? khoraBindFigures;
  const bySent = new Map();
  rows.forEach((r, i) => { if (!bySent.has(r.s)) bySent.set(r.s, []); bySent.get(r.s).push(i); });
  const found = new Map();                       // row index of a number row -> figure (the first bound to it)
  for (const idx of bySent.values()) {
    const sentRows = idx.map((i) => rows[i]);
    const rowOfId = new Map();
    idx.forEach((i) => { if (!rowOfId.has(rows[i].id)) rowOfId.set(rows[i].id, i); });
    const list = bind(sentRows, lex) || [];
    list.forEach((f, order) => {
      const row = rowOfId.get(f.ids?.[0]);
      if (row === undefined || found.has(row)) return;
      found.set(row, { measure: f.measure ?? null, value: f.value ?? null, hi: f.hi ?? null, order });
    });
  }
  return found;
}

function bracketsOf(text, at) {
  const none = { before: null, after: null };
  if (!at || typeof text !== "string") return none;
  let b = at[0] - 1;
  while (b >= 0 && /\s/u.test(text[b])) b--;
  let a = at[1];
  while (a < text.length && /\s/u.test(text[a])) a++;
  return {
    before: b >= 0 && OPEN.test(text[b]) ? { char: text[b], at: b } : null,
    after: a < text.length && CLOSE.test(text[a]) ? { char: text[a], at: a } : null,
  };
}

/**
 * mentionsOf(rows, ctx) -> { mentions, mentionAt, unaligned }. One record per mention head, m = 0, 1, ... by head row index.
 * mentionAt[row] is the mention number whose head is that row, else null. ctx = { text, offsets, lex }.
 */
export function mentionsOf(rows = [], ctx = {}) {
  const tree = treeOf(rows);
  const isAct = actHeadFlags(rows, tree);
  const isMention = mentionHeadFlags(rows);
  const offsets = ctx?.offsets ?? [];
  const text = ctx?.text;
  const mentionAt = new Array(rows.length).fill(null);
  let m = 0;
  rows.forEach((_, i) => { if (isMention[i]) mentionAt[i] = m++; });
  const figures = figuresOf(rows, ctx);
  const mentions = [];
  let unaligned = 0;
  rows.forEach((r, i) => {
    if (!isMention[i]) return;
    const span = spanOf(rows, tree, i, isMention, isAct);
    const F = featMap(r.feats);
    const aligned = span.every((x) => Number.isFinite(offsets[x]));
    const at = aligned ? [Math.min(...span.map((x) => offsets[x])), Math.max(...span.map((x) => offsets[x] + String(rows[x].form).length))] : null;
    if (!at) unaligned++;
    const headAt = Number.isFinite(offsets[i]) ? [offsets[i], offsets[i] + String(r.form).length] : null;
    const quoted = !!at && typeof text === "string" && at[0] > 0 && at[1] < text.length && QUOTE.test(text[at[0] - 1]) && QUOTE.test(text[at[1]]);
    const p = tree.parent[i];
    let figure = null;
    if (figures) {
      const hit = span.filter((x) => figures.has(x)).sort((a, b) => figures.get(a).order - figures.get(b).order)[0];
      if (hit !== undefined) { const f = figures.get(hit); figure = { measure: f.measure, value: f.value, hi: f.hi }; }
    }
    mentions.push({
      m: mentionAt[i],
      s: r.s,
      head: i,
      rows: span,
      key: r.key,
      ikey: span.filter((x) => featMap(rows[x].feats).PronType !== "Art").map((x) => rows[x].key),
      class: classOf(rows, tree, i),
      feats: Object.fromEntries(FEAT_KEYS.map((k) => [k, rawOf(F, k)])),
      det: tree.children[i].filter((c) => base(rows[c].deprel) === "det").map((c) => {
        const D = featMap(rows[c].feats);
        return { row: c, key: rows[c].key, PronType: rawOf(D, "PronType"), Definite: rawOf(D, "Definite") };
      }),
      mods: span.filter((x) => {
        if (x === i) return false;
        const pt = featMap(rows[x].feats).PronType;
        return MOD_UPOS.has(rows[x].upos) || (pt !== undefined && pt !== "Art");
      }),
      parent: p !== -1 && mentionAt[p] !== null ? { m: mentionAt[p], deprel: r.deprel } : null,
      at,
      headAt,
      quoted,
      brackets: bracketsOf(text, at),
      figure,
      gap: at ? null : "unaligned",
    });
  });
  return { mentions, mentionAt, unaligned };
}
