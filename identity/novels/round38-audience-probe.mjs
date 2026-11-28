#!/usr/bin/env node
// round38-audience-probe.mjs <key.conllu with heads> [work dir] — EXPLORATORY: THE THREE SHIFTS on a control where sameness across texts is known.
// THE CONTROL: each document is cut in two at its middle sentence and the halves are read as two separate texts. A gold coreference chain that crosses the cut says which referent of the first half IS which referent of
// the second. Nothing of the gold reaches the shifts; it only scores them.
//   DAY       khora the-fold/pharos-fold.mjs foldText: each half's marks and referents into the pharos (ids scoped to the half: nothing is the same across halves by its id).
//   NIGHT     janus organs/referent-stops.mjs: from the log, every pair of referents of the two halves that carry one key is NOMINATED, with its stops under each ground (key, agreement, kind, corroboration), written
//             as `sameness-candidate`. No choice.
//   AUDIENCE  penelope organs/equivalence.mjs: a declared ladder over those grounds; judge gives each pair "same up to <rung>", its limit and the rungs left undecided; written as `equivalence-judgement` (marksFor).
// Scored: of the pairs the night nominates, how many are the same by gold (the baseline "one key, one referent"), and the same within each of the audience's verdict classes. A referent the gold does not hold (no gold
// mention at any of its spans) cannot be scored and is counted apart.
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const W = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), sib = (r, ...p) => path.join(process.env[`${r.toUpperCase()}_HOME`] ?? path.join(W, "..", r), ...p);
process.env.PHAROS_FORMAT ??= "phb"; const dir = process.argv[3] ?? fs.mkdtempSync(path.join(os.tmpdir(), "audience-")), LOG = "shifts";
const { parseCorefUD } = await import(W + "/identity/pronouns-multilingual/fra/lib-corefud.mjs"); const F = await import(W + "/native/the-fold/pharos-fold.mjs"); const A = await import(W + "/native/the-fold/fold-assertions.mjs"); const { unpackRows } = await import(W + "/native/the-fold/reading-pack.mjs");
const P = await import(pathToFileURL(sib("pharos", "lib", "pharos.mjs")).href), J = await import(pathToFileURL(sib("janus", "native", "organs", "referent-stops.mjs")).href), E = await import(pathToFileURL(sib("penelope", "organs", "equivalence.mjs")).href);
const docs = parseCorefUD(process.argv[2]), texts = [], gold = new Map();   // gold: text sha -> Map "a:b" -> entity
// ── DAY
const t0 = Date.now();
for (const doc of docs) { const mid = Math.floor(doc.sents.length / 2); for (const [h, ss] of [["a", doc.sents.slice(0, mid)], ["b", doc.sents.slice(mid)]]) { const offs = []; let o = 0; for (const s of ss) { offs.push(o); o += s.text.length + 1; } const text = ss.map((s) => s.text).join(" ");
    const r = await F.foldText(text, { log: LOG, dir, writer: "khora", source: `probe:${doc.id}:${h}` }); if (r.gap) { console.error(doc.id, h, r.gap); continue; } const g = new Map(); ss.forEach((s, i) => s.mentions.forEach((m) => { g.set(`${offs[i] + m.c0}:${offs[i] + m.c1}`, m.ent); g.set(`:${offs[i] + m.c1}`, g.get(`:${offs[i] + m.c1}`) ?? m.ent); })); gold.set(r.sha, g); texts.push({ doc: doc.id, half: h, sha: r.sha, text }); } }
const dayMs = Date.now() - t0;
// ── NIGHT (reads the log only, and each text at its source to open the packed marks)
const t1 = Date.now(), h = P.open(LOG, { dir, writer: "janus" }), factsBy = new Map(), perText = [];
for (const t of texts) { const mk = P.latestOf(h, { kind: "text-marks", addr: `marks:${t.sha}` }).entries[0], rf = P.latestOf(h, { kind: "text-referents", addr: `referents:${t.sha}` }).entries[0]; if (!mk || !rf) continue; const rows = [...unpackRows(P.getBlob(h, mk.body.blob), t.text)], body = F.referentsOf(P, h, rf, t.text);
  const facts = [...A.factsOfReferents(rows, { ...body, same: rf.body.same ?? body.same }, { scope: t.sha }).values()]; for (const f of facts) factsBy.set(`${t.sha}/${f.ref}`, { ...f, spans: body.referents.find((r) => r.ref === f.ref)?.spans ?? [] }); perText.push({ text: t.sha, doc: t.doc, facts }); }
const pairs = []; const byDoc = new Map(); for (const t of perText) (byDoc.get(t.doc) ?? byDoc.set(t.doc, []).get(t.doc)).push(t); for (const ts of byDoc.values()) pairs.push(...J.nominate(ts));
const cands = J.candidateEntries(pairs, (x) => factsBy.get(`${x.text}/${x.ref}`));
if (!P.ground(h).kinds.some((k) => k.name === J.KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${J.KIND}`, body: { name: J.KIND, cell: J.CELL, why: "janus's nomination: two referents of different texts that carry one key, with the stop under each ground; no choice made", schema: { latest: "at" } } });
P.weaveMany(h, cands); const nightMs = Date.now() - t1;
// ── AUDIENCE (reads the candidates from the log by kind)
const t2 = Date.now(), hp = P.open(LOG, { dir, writer: "penelope" }), ladder = E.declareLadder({ rungs: [...J.GROUNDS], by: "penelope.audience (round 38 probe)", why: "loosest to strictest: a shared key is the weakest claim of sameness, agreement can only refuse it, a shared kind and then a shared fact beyond the key are what the two texts independently say of the one thing" });
const judged = [], marks = []; for (const c of P.fold(hp, { kind: J.KIND }).entries ?? []) { const j = E.judge({ pid: c.body.pid, ladder, stops: c.body.stops }); judged.push({ c, j }); marks.push(...E.marksFor({ judgement: j, log: LOG, stopsBasis: c.id }).map((m) => ({ cell: m.cell, kind: m.kind, addr: m.addr, body: m.body, of: [c.id], basis: { ...m.basis, witness: m.witness, asked_by: m.by } }))); }
for (const m of E.marksFor({ ladder, log: LOG })) { if (!P.ground(hp).kinds.some((k) => k.name === m.kind)) P.weave(hp, { cell: "DEF·Figure", kind: "kind", addr: `kind:${m.kind}`, body: { name: m.kind, cell: m.cell, why: m.declare.why } }); P.weave(hp, { cell: m.cell, kind: m.kind, addr: m.addr, body: m.body }); }
if (marks.length && !P.ground(hp).kinds.some((k) => k.name === marks[0].kind)) P.weave(hp, { cell: "DEF·Figure", kind: "kind", addr: `kind:${marks[0].kind}`, body: { name: marks[0].kind, cell: marks[0].cell, why: "a pair's verdict as a function of the rung, with its first difference and its limit", schema: { latest: "at" } } });
P.weaveMany(hp, marks); const audienceMs = Date.now() - t2;
// ── SCORE (the only place the gold is read)
const entOf = (text, ref) => { const g = gold.get(text), n = new Map(); for (const [a, b] of factsBy.get(`${text}/${ref}`)?.spans ?? []) { const e = g.get(`${a}:${b}`) ?? g.get(`:${b}`); if (e != null) n.set(e, (n.get(e) ?? 0) + 1); } return [...n].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null; };
const cls = (j) => (j.differentFrom ? `refused at ${j.differentFrom}` : j.sameUpTo === "corroboration" ? "same up to corroboration" : j.sameUpTo === "kind" ? "same up to kind" : j.sameUpTo === "agreement" ? "same up to agreement" : "same up to key only (held)");
const tally = {}, byKind = {}, cross = {}; let unscored = 0; const ex = {};
for (const { c, j } of judged) { const ea = entOf(c.body.a.text, c.body.a.ref), eb = entOf(c.body.b.text, c.body.b.ref); if (ea == null || eb == null) { unscored++; continue; } const same = ea === eb, k = cls(j), kk = String(c.body.key).split(":")[1];
  const T = (tally[k] ??= { pairs: 0, same: 0 }); T.pairs++; if (same) T.same++; const K = (byKind[kk] ??= { pairs: 0, same: 0 }); K.pairs++; if (same) K.same++; const X = (cross[`${kk}, ${k}`] ??= { pairs: 0, same: 0 }); X.pairs++; if (same) X.same++; if (!same && (ex[k] ??= []).length < 3) ex[k].push(`${c.body.key} (${j.rungs.map((r) => `${r.rung}:${r.verdict}`).join(" ")})`); }
const all = Object.values(tally).reduce((a, t) => ({ pairs: a.pairs + t.pairs, same: a.same + t.same }), { pairs: 0, same: 0 }), pct = (t) => (t.pairs ? +(100 * t.same / t.pairs).toFixed(1) : null);
console.log(JSON.stringify({ documents: docs.length, texts: texts.length, referents: factsBy.size, nominated: pairs.length, unscored_no_gold: unscored, scored: all.pairs, baseline_one_key_one_referent_precision: pct(all), ms: { day: dayMs, night: nightMs, audience: audienceMs }, log_bytes: fs.readdirSync(dir).reduce((n, f) => { const s = fs.statSync(path.join(dir, f)); return n + (s.isFile() ? s.size : 0); }, 0), dir }, null, 1));
console.log("by the key's kind:", Object.entries(byKind).map(([k, t]) => `${k} ${t.same}/${t.pairs} (${pct(t)}%)`).join("; "));
for (const [k, t] of Object.entries(tally).sort()) console.log(`  ${k}: ${t.same}/${t.pairs} same by gold (${pct(t)}%)`);
for (const [k, t] of Object.entries(cross).sort()) console.log(`    ${k}: ${t.same}/${t.pairs} (${pct(t)}%)`);
for (const [k, v] of Object.entries(ex)) console.log(`  not the same, ${k}: ${v.join(" | ")}`);
