#!/usr/bin/env node
// eval/eyes-reconcile/measure.mjs: does reconciling several eyes on one page find the best eye's errors, and does the plurality repair them?
//   node measure.mjs fit  <eyes-dev.json>                 -> the base eye per resolution = the eye that finds most page words on DEVELOPMENT pages (in sample) -> fitted.json
//   node measure.mjs test <eyes.json> --label fresh       -> ONE scoring run
// Input rows are Alhazen eval/eyes-ocr.cjs output: { doc, page, dpi, gold, eyes: { name: text } }. Tokens are compared without edge punctuation, typographic apostrophes folded, aligned in order to the page's own.
// DETECT: is "another eye read this token differently" a detector of the base eye's wrong tokens? recall = wrong tokens that are slots / wrong tokens; precision = slots that are wrong / slots (both over base tokens aligned
//   one-to-one with the page). NULL: the same number of slots placed at random among those tokens (1000 seeded shuffles); the bar is the null's 97.5th percentile of recall.
// VOTE: the plurality rule applied (eyes-reconcile.mjs revisedByPlurality): fixed (wrong before, right after), broken (right before, wrong after), net, with a page-bootstrap interval.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { tokensOf } from "../../native/the-fold/ocr-reread.mjs"; import { reconcileEyes, revisedByPlurality } from "../../native/the-fold/eyes-reconcile.mjs";
const HERE = path.dirname(fileURLToPath(import.meta.url)), [mode, file] = process.argv.slice(2), label = process.argv.includes("--label") ? process.argv[process.argv.indexOf("--label") + 1] : mode;
const APOS = new Map([["’", "'"], ["‘", "'"], ["`", "'"]]), fold = (s) => [...s].map((c) => APOS.get(c) ?? c).join(""), rows = JSON.parse(fs.readFileSync(file, "utf8"));
function align(a, b) { const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0, ri = 0, rj = 0; const flush = () => { if (i - ri === j - rj) for (let k = 0; k < i - ri; k++) out.push([ri + k, rj + k]); }; while (i < n && j < m) { if (a[i] === b[j]) { flush(); out.push([i, j]); i++; j++; ri = i; rj = j; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; } i = n; j = m; flush(); return out; }
const cores = (t) => tokensOf(t).map((x) => fold(x.core)), found = (gold, text) => { const g = cores(gold).filter(Boolean), o = cores(text).filter(Boolean); return align(g, o).filter(([i, j]) => g[i] === o[j]).length; };
const rng = (seed) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
function boot(n, f, B = 2000) { const r = rng(20261128), xs = []; for (let b = 0; b < B; b++) xs.push(f(Array.from({ length: n }, () => Math.floor(r() * n)))); xs.sort((a, b) => a - b); return [xs[Math.floor(B * 0.025)], xs[Math.floor(B * 0.975)]]; }
const dpis = [...new Set(rows.map((r) => r.dpi))].sort((a, b) => b - a);
if (mode === "fit") { const base = {}, table = {};
  for (const dpi of dpis) { const rs = rows.filter((r) => r.dpi === dpi), per = {}; let gold = 0; for (const r of rs) { gold += cores(r.gold).filter(Boolean).length; for (const [k, t] of Object.entries(r.eyes)) per[k] = (per[k] ?? 0) + found(r.gold, t); } table[dpi] = { pageWords: gold, found: per }; base[dpi] = Object.entries(per).sort((a, b) => b[1] - a[1])[0][0]; }
  fs.writeFileSync(path.join(HERE, "fitted.json"), JSON.stringify({ fittedOn: `${path.basename(file)}: ${rows.length} page readings of ${new Set(rows.map((r) => r.doc)).size} development documents (in sample)`, base, table }, null, 1) + "\n"); console.log(JSON.stringify({ base, table }));
} else { const F = JSON.parse(fs.readFileSync(path.join(HERE, "fitted.json"), "utf8")), res = {};
  for (const dpi of dpis) { const b = F.base[dpi], rs = rows.filter((r) => r.dpi === dpi), pages = [];
    for (const r of rs) { const text = r.eyes[b], rc = reconcileEyes(r.eyes, { base: b }), B = tokensOf(text), V = tokensOf(revisedByPlurality(text, rc)), g = cores(r.gold), slotAt = new Set(rc.tokens.map((t) => t.at[0])), p = { tokens: 0, wrong: 0, tp: 0, fp: 0, fixed: 0, broken: 0, flags: [], bad: [], rawFound: found(r.gold, r.eyes.raw ?? ""), gold: g.filter(Boolean).length, slots: rc.counts.dissent };
      if (V.length !== B.length) throw new Error("a revision changed the token count");
      for (const [gi, bi] of align(g, B.map((t) => fold(t.core)))) { if (!g[gi]) continue; const before = fold(B[bi].core) === g[gi], after = fold(V[bi].core) === g[gi], slot = slotAt.has(B[bi].at[0]); p.tokens++; p.flags.push(slot); p.bad.push(!before); if (!before) p.wrong++; if (slot && !before) p.tp++; if (slot && before) p.fp++; if (!before && after) p.fixed++; if (before && !after) p.broken++; }
      pages.push(p); }
    const sum = (k, ps = pages) => ps.reduce((a, x) => a + x[k], 0), flags = pages.flatMap((p) => p.flags), bad = pages.flatMap((p) => p.bad), nFlag = flags.filter(Boolean).length, r = rng(7), nullRecall = [];
    for (let t = 0; t < 1000; t++) { const idx = bad.map((_, i) => i); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } let hit = 0; for (let k = 0; k < nFlag; k++) if (bad[idx[k]]) hit++; nullRecall.push(sum("wrong") ? hit / sum("wrong") : 0); } nullRecall.sort((a, c) => a - c);
    const net = (ps) => sum("fixed", ps) - sum("broken", ps), rd = (x) => Math.round(x * 1e4) / 1e4;
    res[dpi] = { baseEye: b, pages: pages.length, documents: new Set(rs.map((x) => x.doc)).size, pageWords: sum("gold"), rawEyeFound: sum("rawFound"), baseAlignedTokens: sum("tokens"), baseWrong: sum("wrong"),
      detect: { slotsAmongAligned: nFlag, wrongThatAreSlots: sum("tp"), recall: rd(sum("wrong") ? sum("tp") / sum("wrong") : 0), precision: rd(nFlag ? sum("tp") / nFlag : 0), nullRecall975: rd(nullRecall[974]), nullRecallMean: rd(nullRecall.reduce((a, c) => a + c, 0) / 1000) },
      vote: { fixed: sum("fixed"), broken: sum("broken"), net: net(pages), netInterval95: boot(pages.length, (ix) => net(ix.map((i) => pages[i]))) } }; }
  console.log(`# ${label}`); console.log(JSON.stringify(res, null, 1)); fs.writeFileSync(path.join(HERE, `result-${label}.json`), JSON.stringify({ label, fitted: F, result: res }, null, 1) + "\n"); }
