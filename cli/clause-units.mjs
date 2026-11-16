#!/usr/bin/env node
// cli/clause-units.mjs — the khora runner of seam 2's clause units (ledgers/paraphrase-100/seam2/CONTRACT.md A.4).
// For every `text` entry in the shared log that has a live `text-reading` and no live `clause-units`, re-read the text
// with readFull (only for byte offsets, for speaker frames), check the re-read rows equal the log's rows, cut the LOG's
// rows into clause units by UD-CLAUSE@1 (native/organs/clause-units.mjs), and weave one `clause-units` entry through
// khora's own door (cli/pharos-door.mjs). Rerunning adds nothing. Khora reads no other repo's kinds and calls no repo.
//
//   node cli/clause-units.mjs                                  UD-CLAUSE@1
//   node cli/clause-units.mjs --rule RANDOM-CUT@1 --seed <s>   the null (same unit counts and sizes, cut at random)
//
//   log name  $PHAROS_LOG       log directory  $PHAROS       pointer  $KHORA_PHAROS_JSON
//   priors    $KHORA_PRIORS_DIR (default ~/Documents/janus/priors, the same rule as cli/paraphrase-read.mjs)
//
// Exit codes: 0 everything ready was written; 1 the door is off or the arguments are refused (nothing written);
// 2 some text failed or was skipped (each printed: reading-drift, no-dependency-rows, a read that threw, a refused weave).
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openDoor } from "./pharos-door.mjs";
import { TEXT_KIND, READING_KIND, textOf } from "../native/organs/text-reading.mjs";
import { UNIT_RULE, NULL_RULE, UNITS_KIND, UNITS_CELL, UNITS_WHY, cutPlan, cutOne, unitsInput } from "../native/organs/clause-units.mjs";

/** parseArgs(argv) -> { ok: true, rule, seed } | { ok: false, why } */
export function parseArgs(argv = []) {
  let rule = UNIT_RULE, seed = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--rule") rule = argv[++i];
    else if (argv[i] === "--seed") seed = argv[++i];
    else return { ok: false, why: `unknown argument ${argv[i]}` };
  }
  if (rule !== UNIT_RULE && rule !== NULL_RULE) return { ok: false, why: `unknown rule ${rule} (known: ${UNIT_RULE}, ${NULL_RULE})` };
  if (rule === NULL_RULE && (typeof seed !== "string" || !seed)) return { ok: false, why: `${NULL_RULE} needs --seed <string>` };
  if (rule === UNIT_RULE && seed !== null) return { ok: false, why: `${UNIT_RULE} takes no seed` };
  return { ok: true, rule, seed };
}

/** cutTexts({ door, readFull, rule, seed }) -> { on, why, texts, read, woven, failed: [{ addr, why }], skipped: [{ addr, why }] }. readFull is injected so the loop is testable. */
export async function cutTexts({ door, readFull, rule = UNIT_RULE, seed = null }) {
  const none = { texts: 0, read: 0, woven: 0, failed: [], skipped: [] };
  if (!door?.on) return { on: false, why: door?.why ?? "no door", ...none };
  const texts = door.fold({ kind: TEXT_KIND }), readings = door.fold({ kind: READING_KIND }), units = door.fold({ kind: UNITS_KIND });
  if (!texts || !readings || !units) return { on: true, why: `could not read the log: ${door.counts.lastReason}`, ...none, failed: [{ addr: null, why: "fold failed" }] };
  const { todo, skipped } = cutPlan({ texts, readings, units, textOf });
  if (todo.length && !door.declare(UNITS_KIND, UNITS_CELL, UNITS_WHY)) {
    return { on: true, why: `could not declare ${UNITS_KIND}: ${door.counts.lastReason}`, ...none, texts: texts.length, failed: todo.map((t) => ({ addr: t.addr, why: "kind not declared" })), skipped };
  }
  let read = 0, woven = 0; const failed = [];
  for (const item of todo) {
    let R;
    try { R = await readFull(item.text, { language: item.language }); read += 1; }
    catch (e) { failed.push({ addr: item.addr, why: `readFull threw: ${e?.message ?? e}` }); continue; }
    const cut = cutOne(item, R, { rule, seed });
    if (!cut.ok) { skipped.push({ addr: item.addr, why: cut.why }); continue; }
    const e = door.weave(unitsInput(item, cut));
    if (e) woven += 1; else failed.push({ addr: item.addr, why: `refused: ${door.counts.lastReason}` });
  }
  return { on: true, why: door.why, texts: texts.length, read, woven, failed, skipped };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.ok) { console.error(`clause-units: ${args.why}`); process.exit(1); }
  const door = await openDoor({ log: process.env.PHAROS_LOG ?? null, dir: process.env.PHAROS || null });
  if (!door.on) { console.error(`clause-units: the door is off: ${door.why}`); process.exit(1); }
  process.env.KHORA_PRIORS_DIR ||= path.join(os.homedir(), "Documents", "janus", "priors");
  const { readFull } = await import("../native/reading-full.js");   // after the priors dir is set: the reader reads it at load
  const r = await cutTexts({ door, readFull, rule: args.rule, seed: args.seed });
  const line = JSON.stringify({ log: door.log, rule: args.rule, seed: args.seed, texts: r.texts, read: r.read, woven: r.woven, failed: r.failed, skipped: r.skipped });
  process.stdout.write(line + "\n", () => process.exit(r.failed.length || r.skipped.length ? 2 : 0));   // flush before exit: the reader may hold handles open
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
