#!/usr/bin/env node
// round38-audience-probe.mjs <key.conllu with heads> [work dir] — EXPLORATORY: THE THREE SHIFTS on a control where sameness across texts is known.
// THE CONTROL: each document is cut in two at its middle sentence and the halves are read as two separate texts. A gold coreference chain that crosses the cut says which referent of the first half IS which referent of
// the second. Nothing of the gold reaches the shifts; it only scores them.
//   DAY       khora the-fold/pharos-fold.mjs foldText: each half's marks and referents into the pharos (ids scoped to the half: nothing is the same across halves by its id).
//   NIGHT     janus organs/referent-stops.mjs: from the log, every pair of referents of the two halves that carry one key is NOMINATED, with its stops under each ground (key, agreement, kind, corroboration), written
//             as `sameness-candidate`. No choice.
//   SHIFTS    penelope gym/shifts-run.mjs, as a process through her own door: the audience judges each pair under her ladder (`equivalence-judgement`, EVA), the weaving defines it committed, held or refused
//             (`referent-sameness`, DEF), the unweaving takes back what a re-judgement no longer supports (REC).
// Scored: of the pairs the night nominates, how many are the same by gold (the baseline "one key, one referent"), and the same within each of the audience's verdict classes. A referent the gold does not hold (no gold
// mention at any of its spans) cannot be scored and is counted apart.
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const W = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), sib = (r, ...p) => path.join(process.env[`${r.toUpperCase()}_HOME`] ?? path.join(W, "..", r), ...p);
process.env.PHAROS_FORMAT ??= "phb"; const dir = process.argv[3] ?? fs.mkdtempSync(path.join(os.tmpdir(), "audience-")), LOG = "shifts";
const { parseCorefUD } = await import(W + "/identity/pronouns-multilingual/fra/lib-corefud.mjs"); const F = await import(W + "/native/the-fold/pharos-fold.mjs"); const A = await import(W + "/native/the-fold/fold-assertions.mjs"); const { unpackRows } = await import(W + "/native/the-fold/reading-pack.mjs");
const P = await import(pathToFileURL(sib("pharos", "lib", "pharos.mjs")).href), J = await import(pathToFileURL(sib("janus", "native", "organs", "referent-stops.mjs")).href);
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
const record = J.recordOf(perText), cands = J.candidateEntries(pairs, (x) => factsBy.get(`${x.text}/${x.ref}`), { record });
if (!P.ground(h).kinds.some((k) => k.name === J.KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${J.KIND}`, body: { name: J.KIND, cell: J.CELL, why: "janus's nomination: two referents of different texts that carry one key, with the stop under each ground; no choice made", schema: { latest: "at" } } });
P.weaveMany(h, cands); const nightMs = Date.now() - t1;
// ── PENELOPE'S THREE SHIFTS (her own runner, as a process, through her own door: gym/shifts-run.mjs reads the candidates from the log by kind; the audience judges, the weaving defines, the unweaving has nothing to take back on a first pass)
const t2 = Date.now(), crypto = await import("node:crypto"), { spawnSync } = await import("node:child_process"), lib = sib("pharos", "lib", "pharos.mjs"), ptr = path.join(dir, "penelope-pharos.json");
fs.writeFileSync(ptr, JSON.stringify({ lib, sha256: crypto.createHash("sha256").update(fs.readFileSync(lib)).digest("hex") }));
const run = spawnSync(process.execPath, [sib("penelope", "gym", "shifts-run.mjs"), "--json"], { env: { ...process.env, PENELOPE_PHAROS_JSON: ptr, PHAROS: dir, PHAROS_LOG: LOG }, encoding: "utf8", maxBuffer: 1 << 28 }); if (run.status !== 0) { console.error("penelope's shifts failed:", run.stderr.slice(0, 600), run.stdout.slice(0, 600)); process.exit(1); }
const shifts = JSON.parse(run.stdout), hp = P.open(LOG, { dir, writer: "probe-reader" }), last = (kind) => { const m = new Map(); for (const e of P.fold(hp, { kind }).entries ?? []) m.set(e.addr, e); return m; };
const cs = last(J.KIND), js = last("equivalence-judgement"), ds = last("referent-sameness"), judged = [...cs.values()].map((c) => ({ c, j: js.get(`pair:${c.body.pid}`)?.body, d: ds.get(`same:${c.body.pid}`)?.body })).filter((x) => x.j && x.d); const audienceMs = Date.now() - t2;
// ── SCORE (the only place the gold is read)
const entOf = (text, ref) => { const g = gold.get(text), n = new Map(); for (const [a, b] of factsBy.get(`${text}/${ref}`)?.spans ?? []) { const e = g.get(`${a}:${b}`) ?? g.get(`:${b}`); if (e != null) n.set(e, (n.get(e) ?? 0) + 1); } return [...n].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null; };
const cls = (j, d) => (d.verdict === "refused" ? `refused at ${d.refusedAt}` : `${d.verdict}, same up to ${d.sameUpTo ?? "nothing"}`);
const tally = {}, byKind = {}, cross = {}; let unscored = 0; const ex = {};
for (const { c, j, d } of judged) { const ea = entOf(c.body.a.text, c.body.a.ref), eb = entOf(c.body.b.text, c.body.b.ref); if (ea == null || eb == null) { unscored++; continue; } const same = ea === eb, k = cls(j, d), kk = String(c.body.key).split(":")[1];
  const T = (tally[k] ??= { pairs: 0, same: 0 }); T.pairs++; if (same) T.same++; const K = (byKind[kk] ??= { pairs: 0, same: 0 }); K.pairs++; if (same) K.same++; const X = (cross[`${kk}, ${k}`] ??= { pairs: 0, same: 0 }); X.pairs++; if (same) X.same++; if (process.env.PROBE_SHOW && !same && kk === 'name') console.log('NAME-DIFF', JSON.stringify([texts.find((t) => t.sha === c.body.a.text).text.slice(...(factsBy.get(`${c.body.a.text}/${c.body.a.ref}`).spans[0])), ea, texts.find((t) => t.sha === c.body.b.text).text.slice(...(factsBy.get(`${c.body.b.text}/${c.body.b.ref}`).spans[0])), eb, factsBy.get(`${c.body.a.text}/${c.body.a.ref}`).spans.length, factsBy.get(`${c.body.b.text}/${c.body.b.ref}`).spans.length])); if (process.env.PROBE_SHOW && d.verdict === 'committed') console.log('COMMIT', same, kk, c.body.stops.token.why.slice(0, 150)); if (!same && (ex[k] ??= []).length < 3) ex[k].push(`${c.body.key} (${j.rungs.map((r) => `${r.rung}:${r.verdict}`).join(" ")})`); }
const all = Object.values(tally).reduce((a, t) => ({ pairs: a.pairs + t.pairs, same: a.same + t.same }), { pairs: 0, same: 0 }), pct = (t) => (t.pairs ? +(100 * t.same / t.pairs).toFixed(1) : null);
console.log(JSON.stringify({ documents: docs.length, texts: texts.length, referents: factsBy.size, nominated: pairs.length, unscored_no_gold: unscored, scored: all.pairs, baseline_one_key_one_referent_precision: pct(all), ms: { day: dayMs, night: nightMs, shifts: audienceMs }, shifts: { audience: shifts.audience, weaving: shifts.weaving, unweaving: shifts.unweaving, door: shifts.door }, log_bytes: fs.readdirSync(dir).reduce((n, f) => { const s = fs.statSync(path.join(dir, f)); return n + (s.isFile() ? s.size : 0); }, 0), dir }, null, 1));
console.log("by the key's kind:", Object.entries(byKind).map(([k, t]) => `${k} ${t.same}/${t.pairs} (${pct(t)}%)`).join("; "));
for (const [k, t] of Object.entries(tally).sort()) console.log(`  ${k}: ${t.same}/${t.pairs} same by gold (${pct(t)}%)`);
for (const [k, t] of Object.entries(cross).sort()) console.log(`    ${k}: ${t.same}/${t.pairs} (${pct(t)}%)`);
for (const [k, v] of Object.entries(ex)) console.log(`  not the same, ${k}: ${v.join(" | ")}`);
