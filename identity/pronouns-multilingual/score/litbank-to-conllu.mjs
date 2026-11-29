#!/usr/bin/env node
// litbank-to-conllu.mjs <litbank checkout> <out.conllu> — the original LitBank coreference (Bamman, Lewke and Mansoor 2020; github.com/dbamman/litbank, `coref/conll/*.conll` beside `original/*.txt`) as one CoNLL-U-shaped key that
// lib-corefud.mjs parseCorefUD reads: one document per book (its first ~2,000 words), one sentence per CoNLL block, `# text` taken from the ORIGINAL text by aligning each token to it in order (so spacing and quotes are the
// book's own; line breaks of the print become spaces, one for one, so offsets hold), mentions in MISC as Entity=(e<id> ... e<id>). Tokens carry NO parse: upos, feats, head are "_" (our reader parses the text itself;
// the gold here is only the mention spans and their entity). NOT the CorefUD 1.3 English-LitBank of rounds 24 and 30 (that copy is at LINDAT, which this machine's proxy refuses): a NEW KEY with its own sha256; the official
// scorer needs gold mention heads, which this key does not carry, so it is not used with it. Prints the alignment rate; a token not found in the text falls back to the sentence's tokens joined by spaces for that sentence.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
const [src, out] = process.argv.slice(2), dir = path.join(src, "coref", "conll"), books = fs.readdirSync(dir).filter((f) => f.endsWith(".conll")).sort(), lines = [];
let tokens = 0, aligned = 0, sentences = 0, fallbackSents = 0, mentions = 0; const pronounLike = new Set();
const nf = (x) => x.split("\u2019").join("'").split("\u2018").join("'").split("\u201c").join('"').split("\u201d").join('"');
const anns = (col) => (col === "" || col === "_" ? [] : col.split("|"));
for (const f of books) { const id = f.replace(/_brat\.conll$/, ""), orig = fs.readFileSync(path.join(src, "original", id + ".txt"), "utf8").split("\n").join(" "), norm = orig.split("\u2019").join("'").split("\u2018").join("'").split("\u201c").join('"').split("\u201d").join('"');   // matching only: the same characters one for one, so offsets are the same in `orig`, which is what the text is cut from   // a print line break is one space: offsets are the same as in the file
  lines.push(`# newdoc id = ${id}`); let cur = 0, n = 0; const blocks = []; let block = [];
  for (const ln of fs.readFileSync(path.join(dir, f), "utf8").split("\n")) { if (ln.startsWith("#")) continue; if (!ln.trim()) { if (block.length) blocks.push(block); block = []; continue; } const c = ln.split("\t"); block.push({ form: c[3], coref: c[c.length - 1].trim() }); } if (block.length) blocks.push(block);
  for (const b of blocks) { sentences++; n++; let at = cur, ok = true; const start = [], end = [];
    for (const t of b) { tokens++; const i = norm.indexOf(nf(t.form), at); if (i >= 0 && i - at <= 80) { start.push(i); end.push(i + t.form.length); at = i + t.form.length; aligned++; } else { ok = false; start.push(-1); end.push(-1); } }
    let text; if (ok) { text = orig.slice(start[0], end.at(-1)); cur = end.at(-1); } else { fallbackSents++; text = b.map((t) => t.form).join(" "); }
    lines.push(`# sent_id = ${id}-${n}`, `# text = ${text}`);
    b.forEach((t, k) => { const parts = []; for (const a of anns(t.coref)) { if (a.startsWith("(") && a.endsWith(")")) { parts.push(`(e${a.slice(1, -1)})`); mentions++; } else if (a.startsWith("(")) { parts.push(`(e${a.slice(1)}`); mentions++; } else if (a.endsWith(")")) parts.push(`e${a.slice(0, -1)})`); }
      lines.push([k + 1, t.form, "_", "_", "_", "_", "_", "_", "_", parts.length ? `Entity=${parts.join("")}` : "_"].join("\t")); }); lines.push(""); } }
fs.writeFileSync(out, lines.join("\n") + "\n"); const sha = crypto.createHash("sha256").update(fs.readFileSync(out)).digest("hex");
console.log(JSON.stringify({ books: books.length, sentences, tokens, tokensAligned: aligned, alignedPct: +(100 * aligned / tokens).toFixed(2), sentencesFallback: fallbackSents, mentions, out, sha256: sha }));
