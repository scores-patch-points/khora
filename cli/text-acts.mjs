#!/usr/bin/env node
// cli/text-acts.mjs — the khora runner of the binder's reading side (binder CONTRACT A.7).
// For every `text` entry in the shared log with a live `text-reading` and no live `text-acts`: re-read the text with readFull
// (only for byte offsets and figures), check the re-read rows equal the log's rows field by field (else skip with
// `reading-drift`, as seam 2 does), cut the LOG's rows by UD-ACT@1 (native/organs/text-acts.mjs) and weave `text-acts`.
// Then every missing `text-place` (PLACE@1, native/organs/text-place.mjs), then every requested and missing `context`.
// Everything is woven through khora's own door (cli/pharos-door.mjs). Rerunning adds nothing. Khora calls no other repo.
//
//   node cli/text-acts.mjs                          place each text in its document
//   node cli/text-acts.mjs --place deranged:<seed>  the documents-swapped control: place each text where a dealt text sits
//
//   log name  $PHAROS_LOG       log directory  $PHAROS       pointer  $KHORA_PHAROS_JSON
//   priors    $KHORA_PRIORS_DIR only (the reader's prior door reads it at load; no default path is named here)
//
// Exit codes: 0 everything ready was written; 1 the door is off or the arguments are refused (nothing written);
// 2 some text failed or was skipped (each printed: reading-drift, no-dependency-rows, a read that threw, a refused weave).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { openDoor } from "./pharos-door.mjs";
import { TEXT_KIND, READING_KIND, rowsOf, textOf } from "../native/organs/text-reading.mjs";
import { rowOffsets, sameRows, latestByAddr } from "../native/organs/clause-units.mjs";
import { ACTS_KIND, ACTS_CELL, ACTS_WHY, actsOf, toCut, actsInput } from "../native/organs/text-acts.mjs";
import { PLACE_KIND, PLACE_CELL, CONTEXT_KIND, locate, placeOf, derange, toPlace, contextOf, toContext } from "../native/organs/text-place.mjs";

export const SOURCE_KIND = "text-source";
export const REQUEST_KIND = "context-request";
export const PLACE_WHY = "one text placed in its document (rule PLACE@1): where it sits, the sentences it spans, and which of its mentions and acts the document's reading also has; counts and offsets only, no judgement";
export const CONTEXT_WHY = "a window of a document's sentences around a placed text, and the mentions and acts that lie in it; the reading widened when it is asked to widen, no judgement";
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const FIGURES_FILE = "native/adapters/text/figure-binding.js";

/** parseFlags(argv) -> { place: null | { seed }, error? } */
export function parseFlags(argv = []) {
  let place = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--place") {
      const v = argv[++i];
      const m = typeof v === "string" ? /^deranged:(.+)$/.exec(v) : null;
      if (!m) return { place: null, error: `--place takes deranged:<seed>, got ${v === undefined ? "nothing" : v}` };
      place = { seed: m[1] };
    } else return { place: null, error: `unknown argument ${argv[i]}` };
  }
  return { place };
}

/** the number of sentences of a readFull result, the way rowsOf counts them (a sentence of only PUNCT still counts) */
function sentenceCount(R) {
  const parses = R?.entry?.parse ?? R?.parse ?? [];
  if (!parses.length) return 0;
  return Array.isArray(parses[0]) || parses[0]?.rows || parses[0]?.tokens ? parses.length : 1;
}

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const hexOf = (addr) => (typeof addr === "string" && /^text:[0-9a-f]{16}$/.test(addr) ? addr.slice(5) : null);

/**
 * run({ door, readFull, lexOf, flags, figuresSha256 }) -> { on, why, cut, skipped, placed, contexts, failed }.
 * readFull and lexOf (language -> the grammar adapter's figure lex, or null) are injected so the loop is testable.
 * `cut`, `placed`, `contexts` count the entries woven; `skipped` and `failed` are [{ addr, why }].
 */
export async function run({ door, readFull, lexOf = () => null, flags = {}, figuresSha256 = null }) {
  const out = { on: false, why: door?.why ?? "no door", cut: 0, skipped: [], placed: 0, contexts: 0, failed: [] };
  if (!door?.on) return out;
  out.on = true; out.why = door.why;
  const fold = (kind) => door.fold({ kind });
  const texts = fold(TEXT_KIND), readings = fold(READING_KIND), actsAll = fold(ACTS_KIND);
  if (!texts || !readings || !actsAll) { out.why = `could not read the log: ${door.counts.lastReason}`; out.failed.push({ addr: null, why: "fold failed" }); return out; }

  // memo: one re-read per text, checked against the log's rows; { ok, rows, offsets, R } or { ok: false, why }
  const textByAddr = new Map();
  for (const e of texts) { const t = textOf(e); if (t.ok && !textByAddr.has(e.addr)) textByAddr.set(e.addr, { entry: e, ...t }); }
  const readingByAddr = latestByAddr(readings);
  const memo = new Map();
  const reread = async (hex) => {
    if (memo.has(hex)) return memo.get(hex);
    const t = textByAddr.get(`text:${hex}`), reading = readingByAddr.get(`reading:${hex}`);
    let r;
    if (!t || !reading) r = { ok: false, why: "no-reading" };
    else {
      try {
        const R = await readFull(t.text, { language: t.language });
        if (!sameRows(rowsOf(R), reading.body?.rows ?? [])) r = { ok: false, why: "reading-drift" };
        else r = { ok: true, R, rows: reading.body.rows, offsets: rowOffsets(R, t.text) };
      } catch (e) { r = { ok: false, why: `readFull threw: ${e?.message ?? e}`, threw: true }; }
    }
    memo.set(hex, r);
    return r;
  };

  // 1. text-acts
  const plan = toCut(texts, readings, actsAll);
  out.skipped.push(...plan.skipped);
  if (plan.todo.length && !door.declare(ACTS_KIND, ACTS_CELL, ACTS_WHY)) {
    for (const it of plan.todo) out.failed.push({ addr: it.addr, why: "kind not declared" });
    out.why = `could not declare ${ACTS_KIND}: ${door.counts.lastReason}`;
    return out;
  }
  for (const item of plan.todo) {
    const r = await reread(item.addr.slice(5));
    if (!r.ok) { (r.threw ? out.failed : out.skipped).push({ addr: item.addr, why: r.why }); continue; }
    const lex = lexOf(item.language) ?? null;
    const result = actsOf(r.rows, { text: item.text, offsets: r.offsets, lex });
    const e = door.weave(actsInput(item, result, { sentences: sentenceCount(r.R), figuresFile: lex ? FIGURES_FILE : null, figuresSha256: lex ? figuresSha256 : null }));
    if (e) out.cut += 1; else out.failed.push({ addr: item.addr, why: `refused: ${door.counts.lastReason}` });
  }

  // 2. text-place
  const sources = fold(SOURCE_KIND) ?? [], places = fold(PLACE_KIND), acts = fold(ACTS_KIND);
  if (!places || !acts) { out.failed.push({ addr: null, why: "fold failed" }); return out; }
  const actsByAddr = new Map(acts.map((e) => [e.addr, e]));
  const pp = toPlace(sources, acts, places);
  out.skipped.push(...pp.skipped);
  if (pp.todo.length && !door.declare(PLACE_KIND, PLACE_CELL, PLACE_WHY)) {
    for (const it of pp.todo) out.failed.push({ addr: it.addr, why: "kind not declared" });
    return out;
  }
  // the dealing: every asker text with a source, sorted by address, independent of what is already placed
  let deal = null, sourceOf = null;
  if (flags.place && pp.todo.length) {
    sourceOf = new Map();
    for (const s of [...sources].sort((a, b) => cmp(String(a?.addr), String(b?.addr)) || cmp(String(a?.body?.document), String(b?.body?.document)))) {
      const t = hexOf(s?.body?.text), d = hexOf(s?.body?.document);
      if (t && d && s.addr === `source:${t}` && !sourceOf.has(`text:${t}`) && textByAddr.has(`text:${t}`) && textByAddr.has(`text:${d}`)) sourceOf.set(`text:${t}`, s);
    }
    try { deal = derange([...sourceOf.keys()].map((addr) => ({ addr, text: textByAddr.get(addr).text })), { seed: flags.place.seed }); }
    catch (e) { for (const it of pp.todo) out.failed.push({ addr: it.addr, why: `derange: ${e?.message ?? e}` }); pp.todo.length = 0; }
  }
  for (const item of pp.todo) {
    const t = hexOf(item.textAddr), d = hexOf(item.documentAddr);
    let docHex = d, docActs = item.documentActs, opts = {};
    if (deal) {
      const dealt = deal[item.textAddr], dealtSource = dealt ? sourceOf.get(dealt) : null;
      if (!dealtSource) { out.skipped.push({ addr: item.addr, why: "not-dealt" }); continue; }
      docHex = hexOf(dealtSource.body.document);
      docActs = actsByAddr.get(`acts:${docHex}`);
      if (!docActs) continue;                                  // the dealt document is not cut yet: left for a later pass
      const loc = locate(textByAddr.get(dealt).text, textByAddr.get(`text:${docHex}`).text);
      opts = { seed: flags.place.seed, dealtAt: loc.at, dealtOccurrences: loc.occurrences };
    }
    const tt = textByAddr.get(`text:${t}`), dd = textByAddr.get(`text:${docHex}`);
    if (!tt || !dd) { out.skipped.push({ addr: item.addr, why: "no-text-entry" }); continue; }
    const rt = await reread(t), rd = await reread(docHex);
    const bad = !rt.ok ? rt : !rd.ok ? rd : null;
    if (bad) { (bad.threw ? out.failed : out.skipped).push({ addr: item.addr, why: bad.why }); continue; }
    const body = placeOf({ text: tt.text, document: dd.text, textActs: item.textActs.body, docActs: docActs.body, textRows: rt.rows, docRows: rd.rows, textOffsets: rt.offsets, docOffsets: rd.offsets }, opts);
    const e = door.weave({ cell: PLACE_CELL, kind: PLACE_KIND, addr: item.addr, of: [item.source.id, item.textActs.id, docActs.id], body });
    if (e) out.placed += 1; else out.failed.push({ addr: item.addr, why: `refused: ${door.counts.lastReason}` });
  }

  // 3. context
  const requests = fold(REQUEST_KIND) ?? [], places2 = fold(PLACE_KIND), contexts = fold(CONTEXT_KIND);
  if (!places2 || !contexts) { out.failed.push({ addr: null, why: "fold failed" }); return out; }
  const cp = toContext(requests, places2, contexts);
  out.skipped.push(...cp.skipped);
  if (cp.todo.length && !door.declare(CONTEXT_KIND, PLACE_CELL, CONTEXT_WHY)) {
    for (const it of cp.todo) out.failed.push({ addr: it.addr, why: "kind not declared" });
    return out;
  }
  for (const item of cp.todo) {
    const docActs = actsByAddr.get(item.documentActsAddr);
    if (!docActs) continue;                                    // the document's acts are not written yet: a later pass
    const body = contextOf(item.request, item.place, docActs);
    if (!body) { out.skipped.push({ addr: item.addr, why: "no-window" }); continue; }
    const e = door.weave({ cell: PLACE_CELL, kind: CONTEXT_KIND, addr: item.addr, of: [item.request.id, item.place.id], body });
    if (e) out.contexts += 1; else out.failed.push({ addr: item.addr, why: `refused: ${door.counts.lastReason}` });
  }
  return out;
}

/**
 * pendingWork(door) -> true when any of the three steps has something to write (a text with a reading and no acts; a text-place
 * missing for a source; a context-request with no context), or when the log cannot be read (run reports that). Only the log is
 * consulted, so the reader need not be loaded to answer it.
 */
export function pendingWork(door) {
  if (!door?.on) return true;
  const fold = (kind) => door.fold({ kind });
  const texts = fold(TEXT_KIND), readings = fold(READING_KIND), acts = fold(ACTS_KIND);
  if (!texts || !readings || !acts) return true;
  if (toCut(texts, readings, acts).todo.length) return true;
  const sources = fold(SOURCE_KIND) ?? [], places = fold(PLACE_KIND);
  if (!places) return true;
  if (toPlace(sources, acts, places).todo.length) return true;
  const requests = fold(REQUEST_KIND) ?? [], contexts = fold(CONTEXT_KIND);
  if (!contexts) return true;
  return toContext(requests, places, contexts).todo.length > 0;
}

const NO_READER = async () => { throw new Error("the reader was not loaded: nothing was pending"); };

/** the figure lex of a language's grammar adapter, or null (English only so far; other languages read no figures) */
async function defaultLexOf() {
  const en = await import("../native/adapters/text/grammar-en.js");
  return (language) => (/^en(g|$|-)/i.test(String(language)) ? en.FIGURE_LEX : null);
}

/** main(argv, { out, err }) -> the exit code (0, 1 or 2). Exported so the exit codes are testable; the script below only exits with it. */
export async function main(argv = process.argv.slice(2), { out = (l) => process.stdout.write(l), err = (l) => process.stderr.write(l) } = {}) {
  const flags = parseFlags(argv);
  if (flags.error) { err(`text-acts: ${flags.error}\n`); return 1; }
  const door = await openDoor({ log: process.env.PHAROS_LOG ?? null, dir: process.env.PHAROS || null });
  if (!door.on) { err(`text-acts: the door is off: ${door.why}\n`); return 1; }
  // the reader and its lexicon are loaded only when the log shows work; with nothing pending run() never calls them
  // (it still reports what it would skip, so the output and the exit code are the same)
  let readFull = NO_READER, lexOf = () => null, figuresSha256 = null;
  if (pendingWork(door)) {
    ({ readFull } = await import("../native/reading-full.js"));   // the reader reads $KHORA_PRIORS_DIR at load
    lexOf = await defaultLexOf();
    figuresSha256 = crypto.createHash("sha256").update(fs.readFileSync(path.join(HERE, "..", FIGURES_FILE))).digest("hex");
  }
  const r = await run({ door, readFull, lexOf, flags, figuresSha256 });
  out(JSON.stringify({ log: door.log, place: flags.place ? `deranged:${flags.place.seed}` : "PLACE@1", cut: r.cut, placed: r.placed, contexts: r.contexts, failed: r.failed, skipped: r.skipped }) + "\n");
  return r.failed.length || r.skipped.length ? 2 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const code = await main();
  process.stdout.write("", () => process.exit(code));   // flush before exit: the reader may hold handles open
}
