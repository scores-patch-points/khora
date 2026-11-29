// gum-blocks.mjs — the BLOCKS a GUM document declares, read from the corpus file's own structure lines (# newpar_block = p (2 s) | head | item | sp who:::"#Dan" whom:::"#Jennifer" (1 s) ...), with their character spans in
// the text the scoring writer builds (sentences joined by one space). These lines are GUM's record of the source document's markup (paragraphs, headings, list items, and in a transcript whose turn it is); they are not the
// coreference annotation. blocksOfDoc(doc) -> [{ at, end, kind, who, whom }] in text order. `whom` is kept only when the block names exactly one addressee.
export function blocksOfDoc(doc) {
  const out = []; let o = 0, cur = null;
  for (const s of doc.sents) { const nb = s.lines.find((l) => l.startsWith("# newpar_block"));
    if (nb) { const v = nb.slice(nb.indexOf("=") + 1).trim(), kind = v.split(" ")[0]; const grab = (key) => { const i = v.indexOf(`${key}:::"`); if (i < 0) return null; const j = v.indexOf('"', i + key.length + 4); return j < 0 ? null : v.slice(i + key.length + 4, j); };
      const who = grab("who"), whomRaw = grab("whom"), whom = whomRaw && !whomRaw.includes(" ") && !whomRaw.includes(",") ? whomRaw : null; cur = { at: o, end: o, kind, who: who ?? null, whom: who ? whom : null }; out.push(cur); }
    if (!cur) { cur = { at: o, end: o, kind: "p", who: null, whom: null }; out.push(cur); }
    cur.end = o + s.text.length; o += s.text.length + 1; }
  return out;
}
