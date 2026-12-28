// khora/spine/startle.mjs — SHE IS STARTLED WHEN THE LANGUAGE CHANGES (owner, 2026-12-27: "She should record a startle on perceived language change and pay extra,
// superpositionative attention to those passages"). The reader writes how likely each word is in each language (`panini.word_weights`); she takes it off the log and says
// where what she hears stops being what she was reading. One rule for every pair of languages: the language under each word is hidden and stays unless something makes it
// change (forward and backward over the words). Nothing is collapsed: a startled passage keeps every language with its weight.
//   khora.startle         (SIG·Figure) { saying, source, who, at: [from, to], text, from, to: [{ language, weight }], surely }   one for each passage
//   khora.language_heard  (SIG·Ground) { saying, source, before, ends_in, change, startles }   one for each saying: what she is reading now, for the next one
// THE ONE HAND-SET NUMBER: before anything is on the log a change is expected once in PRIOR words; every word and startle on the log then moves it.
export const PRIOR = Object.freeze({ changes: 1, words: 20 });
export const KINDS = Object.freeze({ "khora.startle": "SIG·Figure", "khora.language_heard": "SIG·Ground" });

const sum = (a) => a.reduce((x, y) => x + y, 0), top = (a) => a.indexOf(Math.max(...a)), norm = (a) => { const s = sum(a); return a.map((x) => x / s); };

/** posteriors(lps, start, change) → for each word the weight of each language, given all the words */
export function posteriors(lps, start, change) {
  const K = start.length, out = K > 1 ? change / (K - 1) : 0;
  const emit = lps.map((lp) => { const m = Math.max(...lp); return lp.map((x) => Math.exp(x - m)); }); // the same scale for every language of one word
  const move = (v) => { const all = sum(v); return v.map((x) => x * (1 - change) + (all - x) * out); };
  const fwd = [], bwd = new Array(lps.length);
  emit.forEach((e, t) => fwd.push(norm((t ? move(fwd[t - 1]) : start).map((p, i) => p * e[i]))));
  for (let t = lps.length - 1; t >= 0; t--) bwd[t] = t === lps.length - 1 ? new Array(K).fill(1) : norm(move(emit[t + 1].map((e, i) => e * bwd[t + 1][i])));
  return fwd.map((f, t) => norm(f.map((x, i) => x * bwd[t][i])));
}

/** startlesOf({ languages, words }, { expected, change }) → { before, ends_in, startles: [{ at, from, to, surely, back }] } */
export function startlesOf({ languages, words }, { expected = null, change }) {
  if (!words.length || !languages.length) return { before: expected, ends_in: expected, startles: [] };
  const K = languages.length, was = languages.indexOf(expected);
  const start = languages.map((_, i) => (was < 0 ? 1 / K : i === was ? 1 - change : change / Math.max(1, K - 1)));
  const G = posteriors(words.map((w) => w.lp), start, change), mean = (g) => languages.map((_, i) => sum(g.map((x) => x[i])) / g.length);
  const opening = was >= 0 ? was : top(G[0]), startles = []; let reading = opening, run = [];
  const close = () => {
    if (!run.length) return; const g = run.map((t) => G[t]), w = mean(g), now = top(w);
    startles.push({ at: [words[run[0]].at[0], words[run.at(-1)].at[1]], from: languages[reading], to: languages.map((language, i) => ({ language, weight: +w[i].toFixed(4) })).sort((a, b) => b.weight - a.weight || a.language.localeCompare(b.language)),
      surely: +(sum(g.map((x) => 1 - x[reading])) / g.length).toFixed(4), back: now === opening && reading !== opening });
    reading = now; run = [];
  };
  G.forEach((g, t) => {
    if (run.length && top(g) !== top(mean(run.map((x) => G[x])))) close(); // a second change inside what was already strange
    if (1 - g[reading] > 0.5) run.push(t); else close();
  });
  close();
  return { before: was >= 0 ? expected : languages[opening], ends_in: languages[top(G.at(-1))], startles };
}

/** startleSaying({ P, h, saying }) → how many startles were written. h: her log, open. Run again it adds nothing. */
export function startleSaying({ P, h, saying }) {
  const all = P.entries(h), s = all.find((e) => e.id === saying && e.kind === "instance.saying"); if (!s) throw new Error("no such saying on the log (instance.saying)");
  if (all.some((e) => e.kind === "khora.language_heard" && e.body.saying === saying)) return 0;
  const heard = all.findLast((e) => e.kind === "panini.word_weights" && e.body.saying === saying); if (!heard) throw new Error("the reader's weights for this saying's words are not on the log");
  const bytes = P.getBlob(h, heard.body.weights); if (!bytes) throw new Error("the weights of this saying's words are not in the log");
  const weights = JSON.parse(bytes.toString("utf8")), source = s.body.source, before = all.filter((e) => e.kind === "khora.language_heard" && e.body.source === source);
  const words = sum(before.map((e) => e.body.words)), changes = sum(before.map((e) => e.body.startles)), change = (PRIOR.changes + changes) / (PRIOR.words + words);
  const r = startlesOf(weights, { expected: before.at(-1)?.body.ends_in ?? null, change });
  for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const fresh = r.startles.filter((x) => !x.back);
  r.startles.forEach((x, i) => P.weave(h, { cell: KINDS["khora.startle"], kind: "khora.startle", addr: `startle:${saying}:${i}`, of: [saying, heard.id], body: { saying, source, who: s.body.who ?? null, ...x, text: s.body.text.slice(x.at[0], x.at[1]) } }));
  P.weave(h, { cell: KINDS["khora.language_heard"], kind: "khora.language_heard", addr: `language_heard:${saying}`, of: [saying, heard.id], body: { saying, source, before: r.before, ends_in: r.ends_in, change: +change.toFixed(5), words: weights.words.length, startles: fresh.length } });
  return fresh.length;
}
