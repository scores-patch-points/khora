#!/usr/bin/env node
// khora/spine/case-told.mjs — A THING SHE IS SHOWN, CASE BY CASE, TAKEN IN AS IT WAS GIVEN. Every entry names who gave it. Nothing here says what sort of thing it is.
//   khora.frame INS·Ground    doc, directions, places, sides, regions, marks, doers, ground, giver: how it is laid out
//   khora.shown INS·Ground    doc, case, scene (things and their marks), steps, giver: one case, or one doing with what lay there before it
//   khora.outcome SIG·Figure  doc, case, answer, after, outcomes, giver: what came of it
//   khora.unread  SIG·Ground  doc, of (the asking), giver: a try nobody could take as a case of this thing
//   khora.asked SIG·Ground    doc, id, ask, body, giver: what somebody asks about it. Taken in only when she has done with trying (`tries_done` on the log), so no try is aimed at it
// A frame is one entry, not one for every place, so that twenty-four cases do not become thousands of entries; places and sides keep the ids they were given.
//   node spine/case-told.mjs <logdir> <file.json>     env: PHAROS_LIB or PHAROS_REPO; no default
import { readFileSync } from "node:fs"; import path from "node:path"; import { openReadingLog } from "./record.mjs";
export const KINDS = Object.freeze({ "khora.frame": "INS·Ground", "khora.shown": "INS·Ground", "khora.outcome": "SIG·Figure", "khora.asked": "SIG·Ground", "khora.unread": "SIG·Ground" });
const things = (s) => (s?.things ?? []).map((t) => ({ ...(t.id ? { id: t.id } : {}), ...(t.at != null ? { at: t.at } : {}), marks: t.marks }));
export function takeIn({ P, h }, x) {
  for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const all = P.entries(h), had = new Map(all.map((e) => [e.addr, e])), doc = x.doc, giver = x.giver; let added = 0; if (!giver || !doc) throw new Error("a case handed in names its thing and who gave it");
  const put = (kind, addr, body, of = []) => { const e = had.get(addr); if (e) return e; added++; const n = P.weave(h, { cell: KINDS[kind], kind, addr, body, ...(of.length ? { of } : {}) }); had.set(addr, n); return n; };
  if (x.frame) { const f = x.frame; put("khora.frame", `frame:${doc}`, { doc, directions: f.directions, places: f.places, sides: f.sides, regions: f.regions, marks: f.marks, doers: f.doers ?? [], ground: f.ground ? { things: things(f.ground) } : null, giver, door: x.door ?? null }); }
  const F = had.get(`frame:${doc}`), one = (id, scene, steps, result) => { const c = put("khora.shown", `case:${doc}:${id}`, { doc, case: id, things: things(scene), uses: scene?.uses ?? null, steps, by_trying: !!x.trying, giver }, [F.id]); put("khora.outcome", `outcome:${doc}:${id}`, { doc, case: id, answer: result.answer, after: result.after ? things(result.after) : null, outcomes: result.outcomes ?? [], giver }, [c.id]); };
  for (const c of x.cases ?? []) { if (c.steps?.some((s) => s.result)) c.steps.forEach((s, i) => one(`${c.id}.${i + 1}`, s.before, [s.doing], s.result)); else one(c.id, c.scene, c.steps ? c.steps.map((s) => s.doing) : null, c.result); }
  if (x.unread) put("khora.unread", `unread:${doc}:${x.unread.of}`, { doc, of: x.unread.of, giver }, [F.id, x.unread.of]); // a try that whoever has hands could not take
  if (x.questions?.length) { const done = all.find((e) => e.kind === "penelope.tries_done" && e.body.doc === doc); if (!done) throw new Error("not yet: she is still trying things, and a question is put to her after"); for (const q of x.questions) put("khora.asked", `asked:${doc}:${q.id}`, { doc, id: q.id, ask: q.ask, body: q, giver }, [F.id, done.id]); }
  return { added };
}
if (process.argv[1]?.endsWith("case-told.mjs")) { const [dir, file] = process.argv.slice(2); if (!dir || !file) { console.error("refused: usage: node spine/case-told.mjs <logdir> <file.json>"); process.exit(2); } const { P, h } = await openReadingLog({ dir: path.resolve(dir), pharos: null }); console.log(JSON.stringify({ khora: "took in", ...takeIn({ P, h }, JSON.parse(readFileSync(file, "utf8"))) })); }
