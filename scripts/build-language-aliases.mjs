#!/usr/bin/env node
// scripts/build-language-aliases.mjs <language-codes-full.csv> [--pharos <dir>] — the language alias table, LanguageAliases@1 (2026-11-28).
// Every label a caller or a catalog writes for a language, mapped to its ISO 639-3 identity and to khora's prior stem, each alias with its
// GIVER, its SCHEME and the time it was declared (`asOf`). Written to native/priors-shipped/language-aliases.json (read by
// native/the-fold/language-grammar.js stemOf, only for a label the registry does not resolve) and, with --pharos, woven into a pharos as
// `language-alias` entries (DEF·Figure, addr language-label:<key>): append-only, time-stamped, content-addressed; a later correction is a new
// entry and a withdrawal a typed retraction, so the history of what a label was taken to mean is kept.
//
// Givers:
//   ISO 639-2: the Library of Congress registry as packaged by datasets/language-codes (data/language-codes-full.csv; ODC-PDDL-1.0): alpha2
//              (ISO 639-1), alpha3-b and alpha3-t (ISO 639-2 B and T), English names. The stem each row reaches is khora's own resolution
//              (language-grammar.js stemOfWithoutAliases: the registry, the priors on disk), never assigned here.
//   CATALOG:   labels written in a corpus's own frontmatter that no code table holds, declared below by hand, each with its reason.
// A key two rows claim for different languages is NOT aliased; it is listed under `ambiguous`.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { stemOfWithoutAliases } = await import(path.join(ROOT, "native/the-fold/language-grammar.js"));
const args = process.argv.slice(2); const csvFile = args[0]; const pi = args.indexOf("--pharos"); const PHAROS_DIR = pi > 0 ? args[pi + 1] : null;
if (!csvFile) { console.error("usage: build-language-aliases.mjs <language-codes-full.csv> [--pharos <dir>]"); process.exit(2); }
const asOf = new Date().toISOString();
const bytes = fs.readFileSync(csvFile); const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
const key = (label) => String(label ?? "").trim().toLowerCase().split(/\s+/).join(" ");   // regex-ok: whitespace in a catalog label

// the CSV's own quoting: fields in double quotes, separated by commas (a file format)
const parseLine = (line) => { const out = []; let cur = "", q = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === ",") { out.push(cur); cur = ""; } else cur += c; } out.push(cur); return out; };
const lines = bytes.toString("utf8").split("\n").filter(Boolean); const head = parseLine(lines[0]);
const rows = lines.slice(1).map((l) => Object.fromEntries(parseLine(l).map((v, i) => [head[i], v])));
const LOC = { giver: "Library of Congress ISO 639-2 registry (datasets/language-codes data/language-codes-full.csv)", licence: "ODC-PDDL-1.0", sha256, url: "https://github.com/datasets/language-codes" };

const CATALOG = [   // labels from Zenodotus frontmatter that no code table holds; each declared by hand, with its reason
  { label: "English (translation of Ukrainian/Russian testimony)", languages: ["eng"], note: "the text is English; the source language is recorded by translation_of, not by language" },
  { label: "English (translation of ancient Egyptian)", languages: ["eng"], note: "the text is English; the source language is recorded by translation_of" },
  { label: "German (original)", languages: ["deu"], note: "German; '(original)' marks the text as the original, not a translation" },
  { label: "zh (Classical Chinese)", languages: ["lzh"], note: "Literary (Classical) Chinese, ISO 639-3 lzh, not modern Mandarin" },
  { label: "Sanskrit (IAST)/Sanskrit", languages: ["san"], script: "Latn (IAST romanization)", note: "Sanskrit written in IAST; whether a Sanskrit prior reads the romanization is the reader's competency, not this alias" },
  { label: "Sanskrit (IAST, accented)", languages: ["san"], script: "Latn (IAST romanization, accented)", note: "as above, with Vedic accents" },
  { label: "Sumerian (cuneiform transliteration)", languages: ["sux"], script: "Latn (transliteration)", note: "Sumerian, ISO 639-3 sux" },
  { label: "Akkadian (cuneiform transliteration) + English", languages: ["akk", "eng"], mixed: true, note: "interlinear: Akkadian transliteration with an English translation; two languages, no single stem" },
  { label: "Avestan (transliterated) + English", languages: ["ave", "eng"], mixed: true, note: "interlinear: Avestan transliteration with an English translation; two languages, no single stem" },
];

const aliases = new Map(), ambiguous = [];
const add = (k, row) => {
  if (!k) return;
  const prev = aliases.get(k);
  if (prev && prev.languages.join("+") !== row.languages.join("+")) { ambiguous.push({ key: k, claims: [prev.languages, row.languages] }); aliases.delete(k); return; }
  if (!prev && !ambiguous.some((a) => a.key === k)) aliases.set(k, row);
};
for (const r of rows) {
  const iso3 = r["alpha3-t"] || r["alpha3-b"]; if (!iso3) continue;
  const names = String(r.English ?? "").split(";").map((x) => x.trim()).filter(Boolean);
  const stem = stemOfWithoutAliases(iso3) ?? (r.alpha2 ? stemOfWithoutAliases(r.alpha2) : null) ?? names.map((n) => stemOfWithoutAliases(n)).find(Boolean) ?? null;
  const base = { languages: [iso3], stem, giver: LOC.giver, asOf };
  if (r.alpha2) add(key(r.alpha2), { ...base, key: key(r.alpha2), label: r.alpha2, scheme: "iso639-1" });
  if (r["alpha3-b"]) add(key(r["alpha3-b"]), { ...base, key: key(r["alpha3-b"]), label: r["alpha3-b"], scheme: "iso639-2b" });
  if (r["alpha3-t"]) add(key(r["alpha3-t"]), { ...base, key: key(r["alpha3-t"]), label: r["alpha3-t"], scheme: "iso639-2t" });
  for (const n of names) add(key(n), { ...base, key: key(n), label: n, scheme: "name-en" });
}
for (const c of CATALOG) {
  const stem = c.mixed ? null : stemOfWithoutAliases(c.languages[0]);
  const row = { key: key(c.label), label: c.label, languages: c.languages, stem, scheme: "catalog", giver: "Zenodotus frontmatter label, declared by hand (scripts/build-language-aliases.mjs CATALOG)", asOf, note: c.note, ...(c.script ? { script: c.script } : {}), ...(c.mixed ? { mixed: true } : {}) };
  aliases.set(row.key, row);   // a declared catalog label is the source's own word for its text: it is kept even if a code reads the same
}
const list = [...aliases.values()].sort((a, b) => (a.key < b.key ? -1 : 1));
const out = { schema: "LanguageAliases@1", built: asOf, says: "a label for a language -> its ISO 639-3 identity and khora's prior stem (null when no POS prior is filed), with the giver, scheme and time of each",
  builder: "scripts/build-language-aliases.mjs", givers: [LOC, { giver: "Zenodotus frontmatter labels, declared by hand", count: CATALOG.length }],
  counts: { aliases: list.length, withStem: list.filter((a) => a.stem).length, mixed: list.filter((a) => a.mixed).length, ambiguous: ambiguous.length }, aliases: list, ambiguous };
const dest = path.join(ROOT, "native/priors-shipped/language-aliases.json"); fs.writeFileSync(dest, JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify({ dest, built: asOf, ...out.counts }));

if (PHAROS_DIR) {   // the same aliases woven into a pharos: append-only and time-stamped, so a later run that changes one is a new entry beside the old
  const P = await import(path.join(process.env.PHAROS_HOME ? path.resolve(process.env.PHAROS_HOME) : path.join(ROOT, "..", "pharos"), "lib", "pharos.mjs"));
  const h = P.open("language-aliases", { dir: path.resolve(PHAROS_DIR), writer: "khora-aliases", format: "phb" });
  P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:language-alias", body: { name: "language-alias", cell: "DEF·Figure" } });
  const n = P.weaveMany(h, list.map((a) => ({ cell: "DEF·Figure", kind: "language-alias", addr: `language-label:${a.key}`, body: a, basis: { builder: out.builder, schema: out.schema, built: asOf, ...(a.scheme === "catalog" ? {} : { sha256: LOC.sha256 }) } })));
  console.log(JSON.stringify({ pharos: h.file, woven: n }));
}
