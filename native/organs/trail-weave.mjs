// organs/trail-weave.mjs — Wilson's deposits, woven into the shared log (pharos) through khora's own door.
// Handle: Wilson (the environment is the medium) under Grassé (the stigmergic log).
//
// Before this file the kernel trails (kernel/stigmergy.js) were persisted only in each organ's own JSON file
// (current-facts' environment file, hard-read's learned file, the notebook's swarm-trails.json). Here every
// deposit is ALSO woven as an entry of the shared log. The organs' own files stay exactly as they were: the
// entry in pharos is a second, shared record, not yet the source the order is read from.
//
// MOVED 2026-11-15 (seam 2, ledgers/paraphrase-100/seam2/CONTRACT.md G.3). This file used to post each deposit
// over HTTP to Penelope's mark door (/v1/weave/mark, $PENELOPE_WEAVE_URL). The user's ruling superseded that
// route: no repo reports to another; each writes its own entries to the log through its own door. So khora now
// weaves its deposits itself, as writer `khora`, through cli/pharos-door.mjs (opened lazily, by a dynamic import,
// on the first deposit). The HTTP path and $PENELOPE_WEAVE_URL are gone from this file.
//
// OFF UNLESS BOTH khora's pharos pointer exists ($KHORA_PHAROS_JSON, else <this checkout>/pharos.json, the door's
// own rule) AND $KHORA_TRAIL_LOG names a log (a plain token). Off, it says why in status() and counts nothing as
// sent, so no reading run starts writing to a shared log by surprise.
// A deposit must never break or slow a read: deposits are queued and woven on a deferred tick (setImmediate),
// awaited by no caller. A door that cannot be opened (its pin does not match) is counted `unreachable` once and the
// rest `skipped`; a refused or failed weave is counted `refused` with `lastReason`. Nothing here ever throws.
//
// THE ENTRY, kind `trail-deposit` (declared once per log, with its why):
//   cell  SIG·Ground   a mark left in the ground for whoever comes next. A proposal of this file, not measured.
//   addr  trail:<head>
//   body  { head, route, ok, ms, at, organ, veto? }   (the old mark's body, unchanged)
//   basis { schema: EOStigmergy@1, witness: "observed: ..." }  the organ tried the route and read its outcome
//   log   $KHORA_TRAIL_LOG   directory $PHAROS (pharos's default ~/.pharos/<log> when unset)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { STIGMERGY_SCHEMA, deposit } from "../kernel/stigmergy.js";

export const TRAIL_KIND = "trail-deposit";
export const TRAIL_CELL = "SIG·Ground";
const WHY = "one resolution attempt left in the environment by an organ: which route was tried for which head, whether it resolved, and what it cost";
const WITNESS = "observed: the organ tried this route for this head and read its outcome";
const TOKEN = /^[A-Za-z0-9._-]+$/;
const HERE = path.dirname(fileURLToPath(import.meta.url));
const env = (k) => (typeof process !== "undefined" ? process.env?.[k] : undefined);
const defaultOpen = async (o) => (await import("../../cli/pharos-door.mjs")).openDoor(o);

const state = { on: false, why: "not configured", log: null, pointer: null, sent: 0, woven: 0, refused: 0, unreachable: 0, skipped: 0, lastReason: null };
let cfg = { pointer: null, log: null, dir: null, open: defaultOpen }, door = null, dead = false, declared = false, chain = Promise.resolve();

/** configure({ pointer, log, dir, openDoor }) -> status. Called once at load from the environment; tests call it again. */
export function configure(o = {}) {
  const pointer = o.pointer ?? env("KHORA_PHAROS_JSON") ?? path.join(HERE, "..", "..", "pharos.json");
  const log = o.log ?? env("KHORA_TRAIL_LOG") ?? null;
  cfg = { pointer, log, dir: o.dir ?? (env("PHAROS") || null), open: o.openDoor ?? defaultOpen };
  door = null; dead = false; declared = false; chain = Promise.resolve();
  const hasPointer = Boolean(pointer) && fs.existsSync(pointer);
  const why = !hasPointer ? `no pharos pointer at ${pointer}: deposits stay in the organs' own files only`
    : !log ? "KHORA_TRAIL_LOG is not set: deposits stay in the organs' own files only"
    : !TOKEN.test(log) ? `KHORA_TRAIL_LOG must be a plain token: ${log}`
    : `weaving to log ${log} through khora's door`;
  Object.assign(state, { on: hasPointer && Boolean(log) && TOKEN.test(log), why, log: log ?? null, pointer, sent: 0, woven: 0, refused: 0, unreachable: 0, skipped: 0, lastReason: null });
  return status();
}

/** markOf(entry, organ) -> the weave input for one deposit (the name is kept; it is an entry now, not a mark). Pure. */
export function markOf(entry, organ) {
  const head = String(entry?.head ?? "");
  return {
    cell: TRAIL_CELL, kind: TRAIL_KIND, addr: `trail:${head}`,
    body: { head, route: String(entry?.route ?? ""), ok: Boolean(entry?.ok), ms: Number(entry?.ms ?? 0), at: Number(entry?.at ?? 0), organ: String(organ), ...(entry?.veto ? { veto: true } : {}) },
    basis: { schema: STIGMERGY_SCHEMA, witness: WITNESS },
  };
}

/** the door, opened once on the first deposit; the kind declared once. null when it cannot be opened (counted). */
async function doorOnce() {
  if (door || dead) return door;
  let d = null;
  try { d = await cfg.open({ pointer: cfg.pointer, log: cfg.log, dir: cfg.dir }); }
  catch (e) { d = { on: false, why: String(e?.message ?? e) }; }
  if (!d?.on) { dead = true; state.unreachable += 1; state.lastReason = d?.why ?? "door off"; state.why = `the door could not be opened: ${state.lastReason}`; return null; }
  door = d;
  return door;
}

/** sendDeposit(entry, { organ }) -> void. Queues one weave on a deferred tick; never throws, never awaited by the caller. */
export function sendDeposit(entry, { organ = "unknown" } = {}) {
  if (!state.on) return;
  const input = markOf(entry, organ);
  chain = chain.then(() => new Promise((r) => setImmediate(r))).then(async () => {
    try {
      const wasDead = dead;
      const d = await doorOnce();
      if (!d) { if (wasDead) state.skipped += 1; return; }
      state.sent += 1;
      if (!declared) {   // once per configured door: declare() folds the log, so it is not asked again per deposit
        if (!d.declare(TRAIL_KIND, TRAIL_CELL, WHY)) { state.refused += 1; state.lastReason = `could not declare ${TRAIL_KIND}: ${d.counts?.lastReason ?? "refused"}`; return; }
        declared = true;
      }
      const e = d.weave(input);
      if (e) state.woven += 1; else { state.refused += 1; state.lastReason = d.counts?.lastReason ?? "refused"; }
    } catch (e) { state.refused += 1; state.lastReason = String(e?.message ?? e); }
  });
}

/** depositLogged(trails, entry, organ) -> new trails. The kernel's pure deposit, plus the same deposit woven to the
 *  log when the sink is on. This is the one call an organ makes; the kernel stays pure. */
export function depositLogged(trails, entry, organ) {
  const at = entry?.at ?? Date.now();
  sendDeposit({ ...entry, at }, { organ });
  return deposit(trails, { ...entry, at });
}

/** flush() -> resolves when every queued weave has settled (tests, and a caller about to exit). */
export const flush = () => chain;
export const status = () => ({ ...state });

configure();
