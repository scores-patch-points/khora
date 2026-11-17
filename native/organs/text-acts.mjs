// native/organs/text-acts.mjs — the ACT half of rule UD-ACT@1 and the assembled `text-acts` body (binder CONTRACT A.1, A.2).
// Rows in, records out. Pure: no reading, no log, no clock, no file. The mention half lives in text-mentions.mjs and is used
// as it stands (mentionsOf, treeOf, actHeadFlags, featMap); this file adds the act records, their roles (own, then borrowed),
// the neg counts, the embedding chain, the clause unit that owns the head, and the counts of the whole body.
//
// EARNED, NEVER TYPED. Every decision reads the parser's own UD labels (base(deprel)), UPOS tags and features. No lemma or form
// is ever named; the label sets below are UD's taxonomy, not word lists. Nothing is judged: a neg count says what the rows
// carry, whether it denies the act is not Khora's.
//
// CHOICES WHERE THE CONTRACT IS SILENT (the simplest reading):
//   · A role child that heads a mention fills {m} (also when it heads an act too: the contract's order, mention first);
//     else one that heads an act fills {a}; else {word, row}.
//   · One role record per filler: coordinated mention fillers (the conj chain below the child, followed through conj
//     children that head mentions and no act) repeat the child's role label, including its [case] or [mark] suffix.
//   · Roles are listed in ascending order of the child's row, each followed by its coordinated fillers; the copular `attr`
//     role comes after the child roles; borrowed roles come after all own roles.
//   · Borrowing reads the lender's OWN roles only (never a role the lender itself borrowed), so the result does not depend
//     on the order acts are visited. conj lends the first conjunct's roles whose base is nsubj or csubj, with their labels;
//     xcomp's governor lends its obj roles if it has any (base obj), else its nsubj roles, all under role "nsubj".
//   · The acl test looks at the act's own mention fillers only (a relative pronoun among them stops the borrowing).
//   · `embedded` ends "root" at a row that is a top (head 0 or labelled root) and "unattached" when the parent walk reaches none.
//   · `unit` is the index of the clause unit whose rows hold the head row (null when none does).
//   · byClass lists all seven mention classes, present or not; `roles` counts every role record, own and borrowed; `borrowed`
//     counts the borrowed ones; `bracketed` counts mentions with both brackets set.
import { base, unitsOf, latestByAddr } from "./clause-units.mjs";
import { mentionsOf, treeOf, actHeadFlags, featMap } from "./text-mentions.mjs";
import { sha16, textOf } from "./text-reading.mjs";

export const ACTS_KIND = "text-acts";
export const ACTS_CELL = "INS·Figure";
export const ACTS_RULE = "UD-ACT@1";
export const ACTS_READER = "khora text-acts";
export const ACTS_WHY = "one text's reading cut into its mentions (who and what is pointed at) and its act instances (a predicate with its roles), by the parser's own UD labels; per mention its span, class and offsets, per act its roles, borrowed roles, negative-feature counts and embedding; counts only, no judgement";
export const ACTS_BASIS = Object.freeze({ organ: "khora native/organs/text-acts.mjs", units: "khora native/organs/clause-units.mjs unitsOf" });
export const actsAddr = (text) => `acts:${sha16(text)}`;

const ROLE_BASES = new Set(["nsubj", "obj", "iobj", "csubj", "ccomp", "xcomp", "obl", "advcl", "advmod", "nmod", "expl", "dislocated"]);
const SUFFIXED = new Set(["obl", "nmod", "advcl"]);
const SUBJECTS = new Set(["nsubj", "csubj"]);
const CLASSES = ["expletive", "relative", "pronoun", "demonstrative", "name", "number", "description"];
const rawOf = (F, k) => (F[k] === undefined ? null : F[k]);

/** actHeadsOf(rows, tree?) -> the row indexes that head an act (AH1 or AH2), ascending. */
export function actHeadsOf(rows = [], tree = treeOf(rows)) {
  const out = [];
  actHeadFlags(rows, tree).forEach((f, i) => { if (f) out.push(i); });
  return out;
}

/** the role label of child c: its full deprel, plus [key of its first case or mark child] for obl, nmod and advcl */
function roleLabel(rows, tree, c) {
  const d = rows[c].deprel;
  if (!SUFFIXED.has(base(d))) return d;
  const k = tree.children[c].find((x) => { const b = base(rows[x].deprel); return b === "case" || b === "mark"; });
  return k === undefined ? d : `${d}[${rows[k].key}]`;
}

/** mention rows coordinated with row c: conj children that head a mention and no act, followed through conj chains */
function conjMentions(rows, tree, c, mentionAt, actAt) {
  const out = [], seen = new Set([c]);
  const walk = (i) => {
    for (const x of tree.children[i]) {
      if (base(rows[x].deprel) !== "conj" || seen.has(x)) continue;
      seen.add(x);
      if (mentionAt[x] !== null && actAt[x] === null) out.push(x);
      walk(x);
    }
  };
  walk(c);
  return out;
}

/**
 * ownRolesOf(rows, tree, head, mentionAt, actAt) -> Role[]: the non-borrowed roles of the act headed at `head`
 * (role children with their suffix, coordinated mention fillers, and the copular `attr`). actAt: row -> act number or null.
 */
export function ownRolesOf(rows, tree, head, mentionAt, actAt) {
  const copular = tree.children[head].some((c) => base(rows[c].deprel) === "cop");
  const isMentionHead = mentionAt[head] !== null;
  const roles = [];
  for (const c of tree.children[head]) {
    const b = base(rows[c].deprel);
    if (!ROLE_BASES.has(b)) continue;
    if (b === "nmod" && copular && isMentionHead) continue;     // left to the mention
    const role = roleLabel(rows, tree, c);
    if (mentionAt[c] !== null) {
      roles.push({ role, filler: { m: mentionAt[c] }, borrowed: null });
      for (const x of conjMentions(rows, tree, c, mentionAt, actAt)) roles.push({ role, filler: { m: mentionAt[x] }, borrowed: null });
    } else if (actAt[c] !== null) roles.push({ role, filler: { a: actAt[c] }, borrowed: null });
    else roles.push({ role, filler: { word: rows[c].key, row: c }, borrowed: null });
  }
  if (copular) roles.push({ role: "attr", filler: isMentionHead ? { m: mentionAt[head] } : { word: rows[head].key, row: head }, borrowed: null });
  return roles;
}

/**
 * borrowedRolesOf(rows, tree, acts, mentions, mentionAt, actAt) -> Role[][]: per act number, the roles UD propagates
 * (conj, xcomp, acl), to be appended after the act's own. `acts` holds records with at least { a, head, roles } (own roles).
 */
export function borrowedRolesOf(rows, tree, acts, mentions, mentionAt, actAt) {
  return acts.map((act) => {
    const h = act.head, b = base(rows[h].deprel), own = act.roles.filter((r) => r.borrowed === null);
    const hasSubject = tree.children[h].some((c) => SUBJECTS.has(base(rows[c].deprel)));
    const lend = (lender, pick, relabel) => {
      if (lender === undefined || lender === null || actAt[lender] === null) return [];
      return acts[actAt[lender]].roles.filter((r) => r.borrowed === null && pick(base(r.role))).map((r) => ({ role: relabel ?? r.role, filler: r.filler, borrowed: b }));
    };
    if (b === "conj") {
      if (hasSubject) return [];
      let first = h; const seen = new Set([h]);
      while (base(rows[first].deprel) === "conj" && tree.parent[first] !== -1 && !seen.has(tree.parent[first])) { first = tree.parent[first]; seen.add(first); }
      if (first === h || base(rows[first].deprel) === "conj") return [];
      return lend(first, (x) => SUBJECTS.has(x), null);
    }
    if (b === "xcomp") {
      if (hasSubject) return [];
      const g = tree.parent[h];
      if (g === -1 || actAt[g] === null) return [];
      const gov = acts[actAt[g]].roles.filter((r) => r.borrowed === null);
      const hasObj = gov.some((r) => base(r.role) === "obj");
      return lend(g, (x) => x === (hasObj ? "obj" : "nsubj"), "nsubj");
    }
    if (b === "acl") {
      if (own.some((r) => r.filler.m !== undefined && mentions[r.filler.m]?.class === "relative")) return [];
      const p = tree.parent[h];
      if (p === -1 || mentionAt[p] === null) return [];
      return [{ role: "head", filler: { m: mentionAt[p] }, borrowed: "acl" }];
    }
    return [];
  });
}

/** negOf(rows, tree, head, roles, mentions) -> { polarity: [rows], pronType: [rows] }: counts of the parser's negative features, nothing judged (pronType: own mention fillers, their determiners, and the head's own children that carry PronType=Neg) */
export function negOf(rows, tree, head, roles, mentions) {
  const neg = (i, k) => featMap(rows[i].feats)[k] === "Neg";
  const polarity = [head, ...tree.children[head]].filter((i) => neg(i, "Polarity")).sort((a, b) => a - b);
  const pt = new Set();
  // an adverb of the head that carries PronType=Neg ("never", "nowhere") negates the act as a word does that carries
  // Polarity=Neg; without it "never hit" against "hit" has no negation in either count
  for (const i of tree.children[head]) if (neg(i, "PronType")) pt.add(i);
  for (const r of roles) {
    if (r.borrowed !== null && r.borrowed !== undefined) continue;
    const mm = r.filler?.m;
    if (mm === undefined || !mentions[mm]) continue;
    const mention = mentions[mm];
    if (neg(mention.head, "PronType")) pt.add(mention.head);
    for (const d of mention.det) if (d.PronType === "Neg") pt.add(d.row);
  }
  return { polarity, pronType: [...pt].sort((a, b) => a - b) };
}

/** embeddedOf(rows, tree, head, actAt) -> the base deprel of the head, then of each act head above it, ending "root" or "unattached" */
export function embeddedOf(rows, tree, head, actAt) {
  const label = (i) => (tree.kind[i] === "root" ? "root" : base(rows[i].deprel));
  const out = [label(head)];
  if (tree.kind[head] === "root") return out;
  const seen = new Set([head]);
  for (let p = tree.parent[head]; p !== -1 && !seen.has(p); p = tree.parent[p]) {
    seen.add(p);
    const top = tree.kind[p] === "root";
    if (actAt[p] !== null || top) out.push(label(p));
    if (top) return out;
  }
  out.push("unattached");
  return out;
}

/** countsOf(rows, mentions, acts, unaligned) -> body.counts (acts with their final roles) */
export function countsOf(rows, mentions, acts, unaligned) {
  const byClass = Object.fromEntries(CLASSES.map((c) => [c, 0]));
  for (const m of mentions) byClass[m.class] = (byClass[m.class] ?? 0) + 1;
  const allRoles = acts.flatMap((a) => a.roles);
  return {
    rows: rows.length,
    mentions: mentions.length,
    byClass,
    acts: acts.length,
    copular: acts.filter((a) => a.copular).length,
    roles: allRoles.length,
    borrowed: allRoles.filter((r) => r.borrowed !== null && r.borrowed !== undefined).length,
    unaligned: unaligned ?? 0,
    quoted: mentions.filter((m) => m.quoted).length,
    bracketed: mentions.filter((m) => m.brackets?.before && m.brackets?.after).length,
    figures: mentions.filter((m) => m.figure !== null && m.figure !== undefined).length,
  };
}

/** actsOf(rows, ctx) -> { mentions, acts, counts }. ctx = { text, offsets, lex } as for mentionsOf. */
export function actsOf(rows = [], ctx = {}) {
  const tree = treeOf(rows);
  const { mentions, mentionAt, unaligned } = mentionsOf(rows, ctx);
  const heads = actHeadsOf(rows, tree);
  const actAt = new Array(rows.length).fill(null);
  heads.forEach((h, a) => { actAt[h] = a; });
  const unitOfRow = new Map();
  for (const u of unitsOf(rows).units) {
    for (const i of u.rows) if (!unitOfRow.has(i)) unitOfRow.set(i, u.u);
    if (u.head !== null && u.head !== undefined && !unitOfRow.has(u.head)) unitOfRow.set(u.head, u.u);
  }
  const acts = heads.map((h, a) => {
    const copular = tree.children[h].some((c) => base(rows[c].deprel) === "cop");
    const cop = copular ? tree.children[h].find((c) => base(rows[c].deprel) === "cop") : null;
    const F = featMap(rows[h].feats);
    return {
      a, s: rows[h].s, head: h, copular,
      pred: copular ? rows[cop].key : rows[h].key,
      roles: ownRolesOf(rows, tree, h, mentionAt, actAt),
      neg: null,
      embedded: embeddedOf(rows, tree, h, actAt),
      feats: { Mood: rawOf(F, "Mood"), VerbForm: rawOf(F, "VerbForm"), Voice: rawOf(F, "Voice"), Tense: rawOf(F, "Tense") },
      unit: unitOfRow.has(h) ? unitOfRow.get(h) : null,
    };
  });
  const lent = borrowedRolesOf(rows, tree, acts, mentions, mentionAt, actAt);
  const out = acts.map((x, i) => ({ ...x, neg: negOf(rows, tree, x.head, x.roles, mentions), roles: [...x.roles, ...lent[i]] }));
  return { mentions, acts: out, counts: countsOf(rows, mentions, out, unaligned) };
}

/** actsBody({ language, sentences, result }) -> the body of one text-acts entry (A.2) */
export function actsBody({ language, sentences, result }) {
  return { reader: ACTS_READER, rule: ACTS_RULE, language, mentions: result.mentions, acts: result.acts, sentences, counts: result.counts };
}

/**
 * toCut(texts, readings, actsEntries) -> { todo: [{ textEntry, readingEntry, text, language, addr }], skipped: [{ addr, why }] }.
 * Every text entry with a live reading at reading:<sha16(text)> and no text-acts at acts:<sha16(text)>, once per address.
 */
export function toCut(texts = [], readings = [], actsEntries = []) {
  const R = latestByAddr(readings), have = new Set(actsEntries.map((e) => e.addr));
  const todo = [], skipped = [], seen = new Set();
  for (const e of texts) {
    const t = textOf(e);
    if (!t.ok) { skipped.push({ addr: e?.addr ?? null, why: t.why }); continue; }
    const addr = actsAddr(t.text);
    if (have.has(addr) || seen.has(addr)) continue;
    const reading = R.get(`reading:${sha16(t.text)}`);
    if (!reading) continue;
    seen.add(addr);
    const rows = reading.body?.rows;
    if (!Array.isArray(rows) || rows.some((r) => r.head === undefined || r.head === null || r.deprel === undefined || r.deprel === null || r.deprel === "")) { skipped.push({ addr, why: "no-dependency-rows" }); continue; }
    todo.push({ textEntry: e, readingEntry: reading, text: t.text, language: t.language, addr });
  }
  return { todo, skipped };
}

/** actsInput(item, result, { sentences, figuresFile, figuresSha256 }) -> the weave input of one text-acts entry; of = [reading, text] */
export function actsInput(item, result, { sentences, figuresFile, figuresSha256 }) {
  return {
    cell: ACTS_CELL, kind: ACTS_KIND, addr: item.addr, of: [item.readingEntry.id, item.textEntry.id],
    body: actsBody({ language: item.language, sentences, result }),
    basis: { ...ACTS_BASIS, figures: { file: figuresFile ?? null, sha256: figuresSha256 ?? null } },
  };
}
