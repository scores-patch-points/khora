#!/usr/bin/env node
// round33-scaling.mjs <a long plain-text file> — PREREG-ROUND33 H3: how the cost grows with the length of ONE document, for the two ways of getting from text to named beings with places:
//   read  the canonical door (readToWeft): everything pulled forward at read time
//   fold  encode (pharos-reading.mjs readingRows + reading-pack.mjs packRows), then fold (unpackRows + fold-coref.mjs beingsFromRows)
// at prefixes of 160,000 / 320,000 / 640,000 characters of the same file (a scaling probe; nothing is stored). Prints chars/ms and the doubling exponent log2(t(2n)/t(n)).
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const W = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."); const big = fs.readFileSync(process.argv[2], "utf8").split("\r").join("");
const { readToWeft } = await import(W + "/native/the-fold/read-process.mjs"); const { grammarFor, readingRows } = await import(W + "/native/the-fold/pharos-reading.mjs"); const { packRows, unpackRows } = await import(W + "/native/the-fold/reading-pack.mjs"); const { beingsFromRows } = await import(W + "/native/the-fold/fold-coref.mjs");
const G = await grammarFor("eng"); const sizes = [160000, 320000, 640000].filter((n) => n <= big.length); const out = { file: path.basename(process.argv[2]), characters: big.length, rows: [] };
readingRows(G, big.slice(0, 20000)); readToWeft(big.slice(0, 20000), { language: "eng", address: "sc:round33:warm" });   // warm both paths
for (const n of sizes) { const t = big.slice(0, n);
  let t0 = performance.now(); const pack = packRows(readingRows(G, t)); const enc = performance.now() - t0; t0 = performance.now(); const B = beingsFromRows(unpackRows(pack, t)); const fold = performance.now() - t0;
  t0 = performance.now(); const w = readToWeft(t, { language: "eng", address: `sc:round33:${n}` }); const read = performance.now() - t0;
  out.rows.push({ characters: n, encodeMs: Math.round(enc), foldMs: Math.round(fold), readMs: Math.round(read), packBytes: pack.length, foldBeings: B.counts.beings, foldMentions: B.counts.mentions, readCast: (w.cast ?? []).length, readMentions: (w.cast ?? []).reduce((a, c) => a + (c.mentionSpans ?? []).length, 0) }); }
for (let i = 1; i < out.rows.length; i++) { const a = out.rows[i - 1], b = out.rows[i]; b.exponent = { encodeAndFold: +Math.log2((b.encodeMs + b.foldMs) / (a.encodeMs + a.foldMs)).toFixed(2), read: +Math.log2(b.readMs / a.readMs).toFixed(2) }; }
console.log(JSON.stringify(out, null, 1));
