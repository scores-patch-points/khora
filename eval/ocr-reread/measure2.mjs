#!/usr/bin/env node
// eval/ocr-reread/measure2.mjs: run 2. Which evidence makes the rereading worth applying? Same score and alignment as measure.mjs (fixed, broken, net per one-to-one aligned token).
//   node measure2.mjs fit  <dev-pairs.json> <region-prior.json>     -> perr measured, one margin fitted per arm on DEVELOPMENT pages -> fitted-run2.json
//   node measure2.mjs test <pairs.json> <region-prior.json> --label fresh
// ARMS: BASE (run 1's organ and dials, frozen) · KEEP (odds against keeping the first reading; codec forms only) · KEEP+REGION · KEEP+EXPECT (context from the page itself, causal) · KEEP+REGION+EXPECT ·
//       FULL = KEEP+REGION+EXPECT+REENTRY · HYPERLEXICON: NOT RUN here (typed gap: janus's ledger is not on this machine).
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { rereadOcr, rereadOdds, revisedText, tokensOf, formsOf, channelOf, vocabFor } from "../../native/the-fold/ocr-reread.mjs";
const HERE = path.dirname(fileURLToPath(import.meta.url)), [mode, file, regionFile] = process.argv.slice(2), label = process.argv.includes("--label") ? process.argv[process.argv.indexOf("--label") + 1] : mode;
const APOS = new Map([["’", "'"], ["‘", "'"], ["`", "'"], ["“", '"'], ["”", '"']]), fold = (s) => [...s].map((c) => APOS.get(c) ?? c).join("");
const pairs = JSON.parse(fs.readFileSync(file, "utf8")), V = formsOf("eng"), region = JSON.parse(fs.readFileSync(regionFile, "utf8")), ch = channelOf(JSON.parse(fs.readFileSync(path.join(HERE, "channel-tesseract-dev.json"), "utf8"))), run1 = JSON.parse(fs.readFileSync(path.join(HERE, "fitted-dials.json"), "utf8")).dials;
const vCodec = vocabFor(V.forms), vRegion = vocabFor(V.forms, region), vRegionNoPairs = vocabFor(V.forms, { forms: region.forms, giver: region.giver });
vCodec.reach = vRegionNoPairs.reach = vRegion.counts;   // one search over the largest vocabulary, filtered per arm
const ARMS = { KEEP: { vocab: vCodec }, "KEEP+REGION": { vocab: vRegionNoPairs }, "KEEP+EXPECT": { vocab: vCodec, expect: true }, "KEEP+REGION+EXPECT": { vocab: vRegion, expect: true }, FULL: { vocab: vRegion, expect: true, reentry: true } };
function align(a, b) { const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0, ri = 0, rj = 0; const flush = () => { if (i - ri === j - rj) for (let k = 0; k < i - ri; k++) out.push([ri + k, rj + k]); else out.push({ seg: [i - ri, j - rj] }); };
  while (i < n && j < m) { if (a[i] === b[j]) { flush(); out.push([i, j]); i++; j++; ri = i; rj = j; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  i = n; j = m; flush(); return out; }
const AL = pairs.map((r) => { const g = tokensOf(r.gold), o = tokensOf(r.ocr); return { g, o, al: align(g.map((t) => fold(t.core)), o.map((t) => fold(t.core))) }; });
function score(revise) { return pairs.map((r, idx) => { const { g, o, al } = AL[idx], v = tokensOf(revise(r.ocr, idx)), s = { doc: r.doc, dpi: r.dpi, tokens: 0, wrongBefore: 0, fixed: 0, broken: 0 }; if (v.length !== o.length) throw new Error("a revision changed the token count");
    for (const a of al) { if (a.seg) continue; const G = fold(g[a[0]].core), before = fold(o[a[1]].core) === G, after = fold(v[a[1]].core) === G; s.tokens++; if (!before) s.wrongBefore++; if (!before && after) s.fixed++; if (before && !after) s.broken++; } return s; }); }
const sum = (ps, k) => ps.reduce((a, p) => a + p[k], 0), net = (ps) => sum(ps, "fixed") - sum(ps, "broken");
function boot(n, f, B = 2000) { let seed = 20261128; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32, xs = []; for (let b = 0; b < B; b++) xs.push(f(Array.from({ length: n }, () => Math.floor(rnd() * n)))); xs.sort((a, b) => a - b); return [xs[Math.floor(B * 0.025)], xs[Math.floor(B * 0.975)]]; }
const atMargin = (rr, m) => ({ tokens: rr.tokens.map((r) => ({ ...r, status: r.cands.length && r.cands[0][1] >= m && (r.cands.length === 1 || r.cands[0][1] - r.cands[1][1] >= m) ? "proposed" : "held", proposed: r.cands[0]?.[0] })) });
const base = (t) => revisedText(t, rereadOcr(t, { channel: ch, dials: run1, forms: V.forms }));
if (mode === "fit") {
  const b = score((t) => t), perr = Math.round((sum(b, "wrongBefore") / sum(b, "tokens")) * 1e4) / 1e4, fitted = { fittedOn: `${path.basename(file)} (development pages, in sample)`, perr, region: { giver: region.giver, documents: region.documents, tokens: region.tokens }, margins: {}, dev: {} };
  for (const [name, o] of Object.entries(ARMS)) { const open = pairs.map((r) => rereadOdds(r.ocr, { ...o, channel: ch, perr, margin: 0 })); let best = null;
    for (const m of [0, 1, 2, 3, 4, 6, 8]) { const ps = score((t, i) => revisedText(t, atMargin(open[i], m))), n = net(ps); if (!best || n > best.net) best = { margin: m, net: n, fixed: sum(ps, "fixed"), broken: sum(ps, "broken") }; }
    fitted.margins[name] = best.margin; fitted.dev[name] = best; console.log(name, JSON.stringify(best)); }
  const pb = score(base); fitted.dev.BASE = { net: net(pb), fixed: sum(pb, "fixed"), broken: sum(pb, "broken") }; console.log("BASE", JSON.stringify(fitted.dev.BASE), "perr", perr);
  fs.writeFileSync(path.join(HERE, "fitted-run2.json"), JSON.stringify(fitted, null, 1) + "\n");
} else {
  const F = JSON.parse(fs.readFileSync(path.join(HERE, "fitted-run2.json"), "utf8")), per = { BASE: score(base) }, statuses = {};
  for (const [name, o] of Object.entries(ARMS)) { const rrs = pairs.map((r) => rereadOdds(r.ocr, { ...o, channel: ch, perr: F.perr, margin: F.margins[name] })); per[name] = score((t, i) => revisedText(t, rrs[i])); statuses[name] = rrs.reduce((a, rr) => { for (const k of ["proposed", "contested", "unknown", "kept-as-read", "reentered"]) a[k] = (a[k] ?? 0) + rr.counts[k]; return a; }, {}); }
  const res = {};
  for (const dpi of [...new Set(pairs.map((p) => p.dpi))].sort((a, b) => b - a)) { const idx = pairs.map((p, i) => (p.dpi === dpi ? i : -1)).filter((i) => i >= 0), pick = (name) => idx.map((i) => per[name][i]); res[dpi] = { pages: idx.length, documents: new Set(idx.map((i) => pairs[i].doc)).size, tokens: sum(pick("BASE"), "tokens"), wrongBefore: sum(pick("BASE"), "wrongBefore"), arms: {}, worth: {} };
    for (const name of Object.keys(per)) { const ps = pick(name); res[dpi].arms[name] = { fixed: sum(ps, "fixed"), broken: sum(ps, "broken"), net: net(ps), netInterval95: boot(ps.length, (ix) => net(ix.map((i) => ps[i]))) }; }
    // what each kind of evidence buys: the paired difference in net between two arms, page by page
    for (const [what, a, b] of [["REGION", "KEEP+REGION", "KEEP"], ["EXPECT", "KEEP+EXPECT", "KEEP"], ["EXPECT given REGION", "KEEP+REGION+EXPECT", "KEEP+REGION"], ["REENTRY", "FULL", "KEEP+REGION+EXPECT"], ["KEEP over run 1", "KEEP", "BASE"], ["FULL over run 1", "FULL", "BASE"]]) { const A = pick(a), B = pick(b), dn = (ix) => ix.reduce((s, i) => s + (A[i].fixed - A[i].broken) - (B[i].fixed - B[i].broken), 0); res[dpi].worth[what] = { netGain: dn(A.map((_, i) => i)), interval95: boot(A.length, dn) }; } }
  console.log(`# ${label}`); console.log(JSON.stringify({ result: res, statuses }, null, 1)); fs.writeFileSync(path.join(HERE, `result-run2-${label}.json`), JSON.stringify({ label, fitted: F, result: res, statuses, hyperlexicon: { gap: "hyperlexicon_log_absent", why: "janus's hyperlexicon door needs its log (about 12 GB) on the machine; not here. Arm not run." } }, null, 1) + "\n");
}
