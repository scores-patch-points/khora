#!/usr/bin/env node
// litbank-split.mjs <litbank-all.coref.conllu> <half: explore|sealed> <out.conllu> — a deterministic split of the 100 LitBank books: a book goes to EXPLORE when the first hex digit of sha256(its document id) is even and to SEALED when odd. Decided before any look at any
// book's pronouns beyond the single preregistered round 40 run (which used all 100 for ONE hypothesis). The explorers (the ants, 2026-11-28) are given only the explore half; the sealed half is not materialised by anyone until a confirmation run, when this same script writes it again.
import fs from "node:fs"; import crypto from "node:crypto";
const [inp, half, out] = process.argv.slice(2); if (!["explore", "sealed"].includes(half)) { console.error("half is explore or sealed"); process.exit(2); }
const parts = fs.readFileSync(inp, "utf8").split("# newdoc "), head = parts.shift(), keep = parts.filter((p) => { const id = p.slice(p.indexOf("id = ") + 5, p.indexOf("\n")).trim(), d = parseInt(crypto.createHash("sha256").update(id).digest("hex")[0], 16); return (d % 2 === 0) === (half === "explore"); });
fs.writeFileSync(out, head + keep.map((p) => "# newdoc " + p).join("")); console.log(JSON.stringify({ half, books: keep.length, out, sha256: crypto.createHash("sha256").update(fs.readFileSync(out)).digest("hex").slice(0, 16) }));
