// the-fold/pharos-fold.mjs: THE FOLD LEAVES ITS TRACE IN THE LOG (2026-11-28, PREREG-ROUND33 ADDENDUM-1). Stigmergy: no repo calls another;
// each reads what is in the pharos by kind and leaves what it found there for whoever comes next. pharos-reading.mjs writeReading left a
// text, its cuts and its rows. This reads those THREE ENTRIES (never the reader, never a document on its own) and writes the fourth, in the
// shape the canonical door writes it, so janus (organs/binding-evidence.mjs) and penelope (gym/anaphor-run.mjs) pick it up unchanged:
//   text-referents  INS·Figure  addr referents:<sha16>  body { referents: [{ ref, face, spans, pronouns }], held, faces, guess, fold }
//                   of [the text entry, the text-reading entry, the text-cuts entry]
// NOTHING NEW DECIDES ANYTHING HERE. The beings are the-fold/fold-coref.mjs beingsFromRows over the rows in the log. The pronouns are bound
// by the activation system khora already has and measured: the PRESENCE RUNG (adapters/text/pronouns.js resolvePronounsByPresence over
// kernel/activation.js's decay), called with the canonical options (read-process.mjs canonicalReaderOptions: the language's own pronoun
// register and dials, the name ruling, the gender giver chain, the guess dials), exactly as read-core.mjs calls it. Only its inputs differ:
// the mentions come from the fold, the sentences from the cuts entry. `held` is the rung's spectrum before any choice (penelope's to commit);
// `pronouns` are the default rung's bindings; `guess` is the always-answering rung's (khora's nomination, each marked confident or not).
// THE TRACE IS THE MEMORY: a text whose live text-referents entry already has this body is not folded again (counted `reused`), so a second
// pass over an unchanged log costs a lookup. A language with no pronoun register, or no rows in the log, is a typed gap in the result.
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { pathToFileURL, fileURLToPath } from "node:url";
import { beingsFromRows } from "./fold-coref.mjs"; import { canonicalReaderOptions } from "./read-process.mjs"; import { resolvePronounsByPresence } from "../adapters/text/pronouns.js";
import { TEXT_KIND, READING_KIND, CUTS_KIND, REFERENTS_KIND } from "./pharos-reading.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const pharosLib = () => [process.env.PHAROS_HOME, path.join(ROOT, "..", "pharos"), path.join(ROOT, "pharos"), path.join(os.homedir(), "Documents", "pharos")].filter(Boolean).map((p) => path.join(path.resolve(p), "lib", "pharos.mjs")).find((f) => fs.existsSync(f));
const canon = (v) => (Array.isArray(v) ? `[${v.map(canon).join(",")}]` : v && typeof v === "object" ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(",")}}` : JSON.stringify(v));
const last = (es) => { const m = new Map(); for (const e of es ?? []) m.set(e.addr, e); return m; };

/** foldReferents({ text, rows, cuts, language }) -> { body } | { gap, why }: pure; one text's text-referents body from its three entries' bodies. */
export function foldReferents({ text, rows, cuts, language = "eng" }) {
  if (typeof text !== "string" || !Array.isArray(rows) || !rows.length) return { gap: "no_rows", why: "the log holds no text-reading rows for this text" };
  const B = beingsFromRows(rows), O = canonicalReaderOptions(), pp = O.pronounPresence(language);
  const cast = B.beings.map((b) => { const longest = [...b.spans].sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]) || x[0] - y[0])[0]; return { ref: b.ref, surface: text.slice(longest[0], longest[1]), mentionSpans: b.spans }; });
  const out = { referents: cast.map((c) => ({ ref: c.ref, face: c.surface, spans: c.mentionSpans, pronouns: [] })), held: [], faces: Object.fromEntries(cast.map((c) => [c.ref, c.surface])), guess: [],
    fold: { beings: "the-fold/fold-coref.mjs#beingsFromRows over the text-reading rows", pronouns: "adapters/text/pronouns.js#resolvePronounsByPresence with read-process.mjs#canonicalReaderOptions", names_held_open: B.counts.ambiguous, gaps: [] } };
  if (!pp || pp.gap) { out.fold.gaps.push(pp?.gap ?? { gap: "pronoun_presence_no_register" }); return { body: out }; }
  const sentences = (cuts ?? []).map(([a, b]) => ({ text: text.slice(a, b), offset: a })), mentions = B.mentions.map((m) => ({ ref: m.being, start: m.at, end: m.end }));
  let np = []; try { const nf = O.namePersonhood(language); if (typeof nf === "function") np = [...(nf({ text, cast }) ?? [])]; } catch { np = []; }
  let priorGender = null; try { const gf = O.genderPrior(language); if (typeof gf === "function") { const g = gf({ text, cast }); if (g?.size) priorGender = g; } } catch { priorGender = null; }
  const common = { nonPersonal: np, nonPersonalSoft: pp.nonPersonalSoft ?? true, ...(priorGender ? { priorGender } : {}) };
  const r = resolvePronounsByPresence(sentences, mentions, { ...pp, ...common, keepCandidates: true });
  const chosen = new Map(r.bindings.map((b) => [b.offset, b.referentId])), byRef = new Map(out.referents.map((x) => [x.ref, x]));
  for (const b of r.bindings) byRef.get(b.referentId)?.pronouns.push([b.offset, b.offset + b.pronoun.length]);
  out.held = (r.candidateLog ?? []).map((c) => ({ pronoun: c.pronoun, at: [c.offset, c.offset + c.pronoun.length], cands: c.cands, bound: chosen.get(c.offset) ?? null }));
  const gd = O.pronounGuess(language);
  if (gd) { const g = resolvePronounsByPresence(sentences, mentions, { ...pp, ...gd, ...common }); out.guess = g.bindings.map((b) => ({ at: [b.offset, b.offset + b.pronoun.length], ref: b.referentId, confident: chosen.get(b.offset) === b.referentId })); }
  for (const g of r.gaps ?? []) out.fold.gaps.push(g);
  return { body: out };
}

/** writeFoldReferents({ log, dir, writer, language }) -> { texts, written, reused, gaps: [{ text, gap }] } | { gap, why }: reads text, text-cuts and text-reading BY KIND from the pharos log and writes text-referents. */
export async function writeFoldReferents({ log = process.env.PHAROS_LOG ?? "fold", dir = process.env.PHAROS ?? null, writer = "khora", language = null } = {}) {
  const lib = pharosLib(); if (!lib) return { gap: "no_pharos", why: "pharos was not found (set PHAROS_HOME); the fold reads and writes only the pharos" };
  const P = await import(pathToFileURL(lib).href), h = P.open(log, { writer, ...(dir ? { dir } : {}) });
  const of = (kind) => P.fold(h, { kind }).entries ?? [], texts = last(of(TEXT_KIND)), readings = last(of(READING_KIND)), cuts = last(of(CUTS_KIND)), have = last(of(REFERENTS_KIND));
  if (!(of("kind")).some((e) => e.body?.name === REFERENTS_KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${REFERENTS_KIND}`, body: { name: REFERENTS_KIND, cell: "INS·Figure", why: "the reader's referents for a text: each with its face and the spans of every mention, pronouns bound by presence" } });
  const out = { texts: 0, written: 0, reused: 0, gaps: [] };
  for (const [addr, t] of texts) {
    const sha = addr.slice(TEXT_KIND.length + 1), rd = readings.get(`reading:${sha}`), ct = cuts.get(`cuts:${sha}`); out.texts++;
    const r = foldReferents({ text: t.body?.text, rows: rd?.body?.rows, cuts: ct?.body?.cuts, language: language ?? t.body?.language ?? "eng" });
    if (r.gap) { out.gaps.push({ text: sha, gap: r.gap }); continue; }
    const prev = have.get(`referents:${sha}`); if (prev && canon(prev.body) === canon(r.body)) { out.reused++; continue; }
    P.weave(h, { cell: "INS·Figure", kind: REFERENTS_KIND, addr: `referents:${sha}`, body: r.body, of: [t.id, rd.id, ...(ct ? [ct.id] : [])], basis: { by: "khora.fold", note: "folded from the text, cuts and reading entries cited in `of`; no reader ran; the presence rung is khora's own, with the canonical options" } });
    out.written++;
  }
  return out;
}
