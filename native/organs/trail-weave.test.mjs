// trail-weave.test.mjs — Wilson's deposits are woven into the shared log through khora's own door (CONTRACT G.3,
// ledgers/paraphrase-100/seam2). Off without a pointer; off without $KHORA_TRAIL_LOG; on, one entry per deposit with
// the kind declared once; a weave failure is counted and never thrown; the read never waits. The "on" cases use the
// real pharos library ($PHAROS_LIB, else ../pharos) through cli/pharos-door.mjs, and skip typed when it is absent.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { configure, depositLogged, sendDeposit, flush, status, markOf, TRAIL_KIND, TRAIL_CELL } from "./trail-weave.mjs";
import { deposit, routeOrderFor, STIGMERGY_SCHEMA } from "../kernel/stigmergy.js";
import { openDoor } from "../../cli/pharos-door.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LIB = process.env.PHAROS_LIB ?? path.resolve(HERE, "..", "..", "..", "pharos", "lib", "pharos.mjs");
const skip = fs.existsSync(LIB) ? false : `pharos library not found at ${LIB} (set PHAROS_LIB)`;
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "trail-"));
const pointerIn = (dir, sha = null) => {
  const p = path.join(dir, "pharos.json");
  fs.writeFileSync(p, JSON.stringify({ v: 1, kind: "pharos-pointer", lib: LIB, sha256: sha ?? crypto.createHash("sha256").update(fs.readFileSync(LIB)).digest("hex") }));
  return p;
};
/** a pointer FILE that exists (configure checks only existence; the door checks the pin) */
const anyPointer = () => { const d = tmp(), p = path.join(d, "pharos.json"); fs.writeFileSync(p, "{}"); return p; };

const EV = [
  { head: "mayor", route: "wiki", ok: true, ms: 40, at: 1000 },
  { head: "mayor", route: "web", ok: false, ms: 90, at: 2000 },
  { head: "president", route: "local", ok: true, ms: 5, at: 3000 },
];
/** a stand-in door: records weaves; `fail(n)` decides whether the n-th weave is refused */
const fakeDoor = ({ fail = () => false, declareOk = true } = {}) => {
  const woven = [], declared = [], counts = { lastReason: null };
  return {
    woven, declared,
    open: async () => ({ on: true, why: "open", counts,
      declare: (k, c, w) => { declared.push([k, c, w]); return declareOk ? { id: "k" } : (counts.lastReason = "UNDECLARED", null); },
      weave: (input) => { woven.push(input); if (fail(woven.length)) { counts.lastReason = "BAD_ENTRY boom"; return null; } return { id: `e${woven.length}` }; } }),
  };
};
const tally = () => (({ sent, woven, refused, unreachable, skipped }) => ({ sent, woven, refused, unreachable, skipped }))(status());

test("no pointer: the sink is off, says why, weaves nothing, and the deposit still lands in the trails", async () => {
  const f = fakeDoor();
  const s = configure({ pointer: path.join(tmp(), "absent.json"), log: "trails", openDoor: f.open });
  assert.equal(s.on, false); assert.match(s.why, /no pharos pointer/);
  assert.equal(depositLogged({}, EV[0], "t").mayor.length, 1);
  await flush(); assert.equal(f.woven.length, 0);
  assert.deepEqual(tally(), { sent: 0, woven: 0, refused: 0, unreachable: 0, skipped: 0 });
});

test("no $KHORA_TRAIL_LOG: off even with a pointer; a log that is not a plain token is off too", async () => {
  const f = fakeDoor();
  const saved = process.env.KHORA_TRAIL_LOG; delete process.env.KHORA_TRAIL_LOG;
  try {
    const s = configure({ pointer: anyPointer(), openDoor: f.open });
    assert.equal(s.on, false); assert.match(s.why, /KHORA_TRAIL_LOG is not set/);
    depositLogged({}, EV[0], "t"); await flush(); assert.equal(f.woven.length, 0); assert.equal(status().sent, 0);
    const t = configure({ pointer: anyPointer(), log: "../shared", openDoor: f.open });
    assert.equal(t.on, false); assert.match(t.why, /plain token/);
  } finally { if (saved !== undefined) process.env.KHORA_TRAIL_LOG = saved; }
});

test("depositLogged gives exactly the kernel's trails, sink on or off", async () => {
  configure({ pointer: anyPointer(), log: "trails", openDoor: fakeDoor().open });
  let a = {}, b = {}; for (const e of EV) { a = depositLogged(a, e, "t"); b = deposit(b, e); }
  await flush(); assert.deepEqual(a, b);
  assert.deepEqual(routeOrderFor(a, "mayor", { now: 5000, routes: ["web", "wiki"], explore: 0 }), routeOrderFor(b, "mayor", { now: 5000, routes: ["web", "wiki"], explore: 0 }));
});

test("the weave is deferred: depositLogged returns before anything is woven, and the read never awaits it", async () => {
  const f = fakeDoor();
  configure({ pointer: anyPointer(), log: "trails", openDoor: f.open });
  depositLogged({}, EV[0], "t");
  assert.equal(f.woven.length, 0); assert.equal(status().sent, 0);
  await flush();
  assert.equal(f.woven.length, 1);
});

test("each deposit is one weave input: kind, cell, addr, the old body, basis with schema and witness; the kind declared once", async () => {
  const f = fakeDoor();
  configure({ pointer: anyPointer(), log: "trails", openDoor: f.open });
  for (const e of EV) depositLogged({}, e, "hard-read");
  await flush();
  assert.equal(f.woven.length, 3); assert.equal(f.declared.length, 1);
  assert.deepEqual(f.declared[0].slice(0, 2), [TRAIL_KIND, TRAIL_CELL]); assert.ok(f.declared[0][2].length > 10);
  assert.deepEqual(f.woven[0], { cell: TRAIL_CELL, kind: TRAIL_KIND, addr: "trail:mayor", body: { head: "mayor", route: "wiki", ok: true, ms: 40, at: 1000, organ: "hard-read" }, basis: { schema: STIGMERGY_SCHEMA, witness: "observed: the organ tried this route for this head and read its outcome" } });
  assert.deepEqual(f.woven.map((w) => w.body.at), [1000, 2000, 3000]);
  assert.deepEqual(tally(), { sent: 3, woven: 3, refused: 0, unreachable: 0, skipped: 0 });
  assert.deepEqual(markOf({ head: "h", route: "r", ok: false, ms: 1, at: 2, veto: true }, "x y").body, { head: "h", route: "r", ok: false, ms: 1, at: 2, organ: "x y", veto: true });
  assert.equal("by" in markOf(EV[0], "t"), false);   // the writer is khora, by the door; no byline field in the input
});

test("a refused weave is counted with its reason and never thrown; the next deposit is still woven", async () => {
  const f = fakeDoor({ fail: (n) => n === 1 });
  configure({ pointer: anyPointer(), log: "trails", openDoor: f.open });
  const trails = depositLogged({}, EV[0], "t"); sendDeposit(EV[1], { organ: "t" });
  await flush();
  assert.equal(trails.mayor.length, 1);
  assert.deepEqual(tally(), { sent: 2, woven: 1, refused: 1, unreachable: 0, skipped: 0 });
  assert.equal(status().lastReason, "BAD_ENTRY boom");
});

test("a door that throws or cannot be opened is counted once as unreachable, the rest skipped, nothing thrown", async () => {
  configure({ pointer: anyPointer(), log: "trails", openDoor: async () => { throw new Error("import failed"); } });
  for (const e of EV) sendDeposit(e, { organ: "t" });
  await flush();
  assert.deepEqual(tally(), { sent: 0, woven: 0, refused: 0, unreachable: 1, skipped: 2 });
  assert.match(status().lastReason, /import failed/);
  const f = fakeDoor({ declareOk: false });
  configure({ pointer: anyPointer(), log: "trails", openDoor: f.open });
  sendDeposit(EV[0], { organ: "t" }); await flush();
  assert.equal(status().refused, 1); assert.match(status().lastReason, /could not declare/); assert.equal(f.woven.length, 0);
});

test("on, through the real door: one entry per deposit by writer khora, the kind declared once, and the trails fold back out of the log", { skip }, async () => {
  const d = tmp(), dir = path.join(d, "log");
  configure({ pointer: pointerIn(d), log: "trails", dir });
  assert.equal(status().on, true);
  let mem = {}; for (const e of EV) mem = depositLogged(mem, e, "hard-read");
  await flush();
  assert.deepEqual(tally(), { sent: 3, woven: 3, refused: 0, unreachable: 0, skipped: 0 }, String(status().lastReason));
  const reader = await openDoor({ pointer: path.join(d, "pharos.json"), log: "trails", dir, writer: "reader" });
  const deps = reader.fold({ kind: TRAIL_KIND });
  assert.equal(deps.length, 3);
  assert.ok(deps.every((e) => e.by === "khora" && e.cell === TRAIL_CELL));
  assert.deepEqual(deps.map((e) => e.addr), ["trail:mayor", "trail:mayor", "trail:president"]);
  assert.equal(reader.fold({ kind: "kind" }).filter((e) => e.body.name === TRAIL_KIND).length, 1);
  let back = {}; for (const e of deps) back = deposit(back, e.body);   // the log alone carries the state
  assert.deepEqual(back, mem);
  // a second configured run on the same log declares nothing new
  configure({ pointer: path.join(d, "pharos.json"), log: "trails", dir });
  depositLogged({}, { head: "judge", route: "wiki", ok: true, ms: 1, at: 4000 }, "hard-read"); await flush();
  assert.equal(reader.fold({ kind: "kind" }).filter((e) => e.body.name === TRAIL_KIND).length, 1);
  assert.equal(reader.fold({ kind: TRAIL_KIND }).length, 4);
});

test("on, but the pointer's pin does not match the library: counted unreachable, nothing written, nothing thrown", { skip }, async () => {
  const d = tmp(), dir = path.join(d, "log");
  configure({ pointer: pointerIn(d, "0".repeat(64)), log: "trails", dir });
  depositLogged({}, EV[0], "t"); depositLogged({}, EV[1], "t");
  await flush();
  assert.deepEqual(tally(), { sent: 0, woven: 0, refused: 0, unreachable: 1, skipped: 1 });
  assert.match(status().lastReason, /not the pinned one/);
  assert.equal(fs.existsSync(dir), false);
});
