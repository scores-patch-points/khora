#!/usr/bin/env node
// cli/kind-candidates.mjs — the khora runner of the binder's candidate kinds (binder CONTRACT A.7, A.5).
// Reads the live `text-acts` entries and the asker's `document` entries from the shared log through khora's own door
// (cli/pharos-door.mjs), works out the records of A.5 in record order, and weaves every missing `kind-candidates` entry
// (native/organs/company-kind.mjs, with the induction of native/organs/kind-induction.mjs). Rerunning adds nothing.
// Khora writes candidates and counts; which kinds stand is not decided here. Khora calls no other repo.
//
//   node cli/kind-candidates.mjs --documents whole                  arm ON: R0 half documents, R1 documents, R2 plus statements
//   node cli/kind-candidates.mjs --documents half                   arm GROWING: R0, then R1' half documents plus statements
//   node cli/kind-candidates.mjs --documents whole --shuffle <seed> arm SHUFFLED: same kinds' sizes, members dealt (A.5 null mode)
//
//   log name  $PHAROS_LOG       log directory  $PHAROS       pointer  $KHORA_PHAROS_JSON
//
// Exit codes: 0 every record is written (or was already); 1 the door is off or the arguments are refused (nothing written);
// 2 some record failed (each printed: a refused weave, a kind not declared, a fold that failed).
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openDoor } from "./pharos-door.mjs";
import { latestByAddr } from "../native/organs/clause-units.mjs";
import { ACTS_KIND } from "../native/organs/text-acts.mjs";
import { KIND_RULE, KINDS_KIND, KINDS_CELL, NULL_DRAWS, recordsOf, kindsAddr, candidatesOf, kindsInput } from "../native/organs/company-kind.mjs";

export const DOCUMENT_KIND = "document";
export const KINDS_WHY = "candidate kinds of one record of the text-acts (rule COMPANY-KIND@1): classes of things the record treats alike, read as company, with their cohesion, size, band-matched null and the redeal null; candidates and counts only, no verdict on which kinds stand";

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** parseFlags(argv) -> { documents: "whole" | "half" | null, shuffle: string | null, error? } */
export function parseFlags(argv = []) {
  let documents = null, shuffle = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--documents") {
      const v = argv[++i];
      if (v !== "whole" && v !== "half") return { documents: null, shuffle: null, error: `--documents takes whole or half, got ${v === undefined ? "nothing" : v}` };
      documents = v;
    } else if (argv[i] === "--shuffle") {
      const v = argv[++i];
      if (typeof v !== "string" || v === "" || v.startsWith("--")) return { documents: null, shuffle: null, error: `--shuffle takes a seed, got ${v === undefined ? "nothing" : v}` };
      shuffle = v;
    } else return { documents: null, shuffle: null, error: `unknown argument ${argv[i]}` };
  }
  if (documents === null) return { documents: null, shuffle, error: "--documents whole | half is required" };
  return { documents, shuffle };
}

/** the rule a run writes under: the shuffle seed is part of the rule, so it is part of every record's address */
export const ruleOf = (flags) => (flags.shuffle === null || flags.shuffle === undefined ? KIND_RULE : `${KIND_RULE}:shuffled:${flags.shuffle}`);

/**
 * run({ door, flags, draws }) -> { on, why, written, skipped, failed }.
 * `written` is the entries woven this pass: [{ name, addr, seq }]. `skipped` and `failed` are [{ addr, why }]:
 * skipped = a record with nothing in it; failed = a fold, a declaration or a weave that did not go through.
 * draws is the number of null draws (the rule's 100 unless a test lowers it).
 */
export async function run({ door, flags = {}, draws = NULL_DRAWS }) {
  const out = { on: false, why: door?.why ?? "no door", written: [], skipped: [], failed: [] };
  if (!door?.on) return out;
  out.on = true; out.why = door.why;
  if (flags.documents !== "whole" && flags.documents !== "half") { out.failed.push({ addr: null, why: "documents flag missing" }); return out; }
  const rule = ruleOf(flags);
  const shuffleSeed = flags.shuffle === null || flags.shuffle === undefined ? null : flags.shuffle;

  const actsAll = door.fold({ kind: ACTS_KIND }), documents = door.fold({ kind: DOCUMENT_KIND }), have0 = door.fold({ kind: KINDS_KIND });
  if (!actsAll || !documents || !have0) { out.why = `could not read the log: ${door.counts.lastReason}`; out.failed.push({ addr: null, why: "fold failed" }); return out; }

  // the record: every live text-acts, sorted by address so arrival order does not matter
  const acts = [...latestByAddr(actsAll).values()].sort((a, b) => cmp(a.addr, b.addr));
  const records = recordsOf(flags.documents, { acts, documents, rule });
  const byAddr = new Map(acts.map((e) => [e.addr, e]));
  const ownEntries = () => (door.fold({ kind: KINDS_KIND }) ?? []).filter((e) => e.body?.rule === rule && e.body?.documents === flags.documents);

  let declared = false;
  for (const rec of records) {
    const addr = kindsAddr(rec.sha);
    if ((door.fold({ kind: KINDS_KIND }) ?? have0).some((e) => e.addr === addr)) continue;      // written already: a second pass adds nothing
    if (!rec.cut.length) { out.skipped.push({ addr, why: `${rec.name}: nothing in the record` }); continue; }
    if (!declared) {
      if (!door.declare(KINDS_KIND, KINDS_CELL, KINDS_WHY)) { out.failed.push({ addr, why: "kind not declared" }); out.why = `could not declare ${KINDS_KIND}: ${door.counts.lastReason}`; return out; }
      declared = true;
    }
    // seq = the entries already here with the same rule and documents flag; prev = the record sha of the entry at seq - 1
    const mine = ownEntries();
    const seq = mine.length;
    const prevEntry = seq > 0 ? mine.find((e) => e.body?.seq === seq - 1) ?? null : null;
    const prev = prevEntry ? prevEntry.addr.slice("kinds:".length) : null;
    const inCut = new Set(rec.cut.map(([a]) => a));
    const textActs = acts.filter((e) => inCut.has(`reading:${e.addr.slice(e.addr.lastIndexOf(":") + 1)}`));
    const body = candidatesOf({ textActs, record: rec, flag: flags.documents, seq, prev, prevBody: prevEntry?.body ?? null, shuffleSeed, draws });
    const e = door.weave(kindsInput(body, rec, [...byAddr.values()]));
    if (e) out.written.push({ name: rec.name, addr, seq }); else out.failed.push({ addr, why: `refused: ${door.counts.lastReason}` });
  }
  return out;
}

/** main(argv, { out, err }) -> the exit code (0, 1 or 2). Exported so the exit codes are testable; the script below only exits with it. */
export async function main(argv = process.argv.slice(2), { out = (l) => process.stdout.write(l), err = (l) => process.stderr.write(l) } = {}) {
  const flags = parseFlags(argv);
  if (flags.error) { err(`kind-candidates: ${flags.error}\n`); return 1; }
  const door = await openDoor({ log: process.env.PHAROS_LOG ?? null, dir: process.env.PHAROS || null });
  if (!door.on) { err(`kind-candidates: the door is off: ${door.why}\n`); return 1; }
  const r = await run({ door, flags });
  out(JSON.stringify({ log: door.log, rule: ruleOf(flags), documents: flags.documents, written: r.written, failed: r.failed, skipped: r.skipped }) + "\n");
  return r.failed.length ? 2 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const code = await main();
  process.stdout.write("", () => process.exit(code));
}
