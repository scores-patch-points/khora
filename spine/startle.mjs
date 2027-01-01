// khora/spine/startle.mjs — SHE IS STARTLED WHEN THE LANGUAGE CHANGES (owner, 2026-12-27: "She should record a startle on perceived language change and pay extra,
// superpositionative attention to those passages"). The reader writes how likely each word is in each language (`panini.word_weights`); she takes it off the log and says
// where what she hears stops being what she was reading. One rule for every pair of languages: the language under each word is hidden and stays unless something makes it
// change (forward and backward over the words). Nothing is collapsed: a startled passage keeps every language with its weight.
//   khora.startle         (SIG·Figure) { saying, source, who, at: [from, to], text, from, to: [{ language, weight }], surely, unsettled? }   one for each passage
//     `unsettled`: nothing was broken, but no language has SETTLED of the weight over the whole saying ("Lucas canta." is Spanish, Portuguese and Catalan): it is kept open in the
//     same way, every reading with its weight, and what is said next may settle it. It is not counted as a change.
//   khora.language_heard  (SIG·Ground) { saying, source, before, ends_in, ends, met, change, startles }   one for each saying: what she is reading now, for the next one
//   khora.weighed_again   (SIG·Figure) { saying, startle, to: [{ language, weight }] }   (2026-12-31) an earlier passage, weighed again now that `saying` was heard, may be in a language it was hardly thought to
//     be in when it was met: "Clara singt." opens a talk and is taken for English until "Marta schläft." follows. The whole talk is weighed as one, by the same rule as one saying is. An earlier saying that was
//     never in doubt and now is gets its startle then (`again`: the saying that brought it up), with the weights its own words gave it.
// `met`: how likely each language was before the saying's first word, so that what the words themselves said can be told from what was expected.
// `ends`: how likely each language is after the saying's last word (2026-12-29). The next saying starts from all of it, not from the likeliest alone: "Anna met Karl." is as good
// Dutch as English, and a talk that began there was held to be Dutch. SHE IS STARTLED ONLY OUT OF WHAT SHE HELD: with no language over half, the next words settle it and nothing is broken.
// WHAT IS NO LANGUAGE'S WORDS TEACHES NOTHING OF WHAT THE TALK IS IN (2026-12-29). A cipher's letters look a little like some language's, and the next saying was read as that one. Where the words of a saying, by the
// likeliest language's own price of them, cost over WORDLESS bits more than its letters each by their own number, the entry says `no_words`, and neither its languages nor its words are carried on.
// ANY STRETCH IS IN ONE LANGUAGE (owner, 2026-12-30: "we need to assume things are in one language at a time"). What is heard goes on in the language it was in; a change is to one other language for a whole
// stretch, and its words together must outweigh what a change costs. That cost is COUNTED (INSIDE): in the open trees of 43 languages, 7.58 million words, a run of two foreign words or more begins at one word in
// 461 that open a sentence or stand after a mark, and at one in 1,835 elsewhere. A foreign word alone (14,098 of them) is a loan or a name and no change: a stretch has two words or more, unless the saying has only one.
//   The talk's own changes then move the count.
// TYPED GAP, one number set by hand: between two sayings a change is expected once in PRIOR words before anything is on the log (no open talk in several languages was at hand to count it from).
export const PRIOR = Object.freeze({ changes: 1, words: 20 });
export const INSIDE = Object.freeze({ open: 461, elsewhere: 1835 });
export const HELD = 0.5; // she is reading a language when it has more weight than all the others together

export const SETTLED = 0.95; // as sure as Penelope asks to be before she calls (language-held.mjs)
export const RUNNING = 0.05; // what is left over when another is settled: with that much a language is in the running
export const WORDLESS = 20; // DECLARED: bits, a million to one. Of 2100 ordinary sentences in 14 languages 6 or fewer cost so much; the ciphers and junk tried cost 38 to 265
export const KINDS = Object.freeze({ "khora.startle": "SIG·Figure", "khora.language_heard": "SIG·Ground", "khora.weighed_again": "SIG·Figure" });

const sum = (a) => a.reduce((x, y) => x + y, 0), top = (a) => a.indexOf(Math.max(...a)), norm = (a) => { const s = sum(a); return a.map((x) => x / s); };

/** nextOne(languages, used) → where a talk goes when its language changes: to one it has been in, as often as it has been in it, or to any at all, that counting as one saying more.
 *  used: for each saying so far (the device's language as the first of them), [{ language, weight }] */
export function nextOne(languages, used = []) {
  const n = new Map(); for (const u of used) for (const x of u) n.set(x.language, (n.get(x.language) ?? 0) + x.weight);
  return norm(languages.map((l) => (n.get(l) ?? 0) + 1 / languages.length));
}

/** opensAt(text, words) → the same words, each saying whether it opens: the first, or with a mark between it and the word before */
export const opensAt = (text, words) => words.map((w, i) => (!i || !w.at || /\p{P}/u.test(text.slice(words[i - 1].at[1], w.at[0])) ? { ...w, opens: true } : w)); // regex-ok: punctuation of any script

/** posteriors(lps, start, cost, to) → for each word the weight of each language, given all the words, any stretch being in one language and of two words or more. start: { stays, comes }, for each language how likely
 *  the saying goes on in it, and how likely it comes to it here. cost: how likely a change is before each word. to: where a change goes (nextOne).
 *  Two states for a language: just come to (the next word is in it too), and in it */
export function posteriors(lps, start, cost, to = start.stays.map(() => 1 / start.stays.length)) {
  const K = start.stays.length, N = lps.length, one = N === 1, zero = new Array(K).fill(0);
  const emit = lps.map((lp) => { const m = Math.max(...lp); return lp.map((x) => Math.exp(x - m)); }); // the same scale for every language of one word
  const F = [], B = new Array(N), scaled = (a, b) => { const all = sum(a) + sum(b); return [a.map((x) => x / all), b.map((x) => x / all)]; };
  emit.forEach((e, t) => { if (!t) { F.push(scaled(start.stays.map((p, i) => p * e[i]), start.comes.map((p, i) => p * e[i]))); return; } const [s, c] = F[t - 1], all = sum(s) * cost[t]; F.push(scaled(s.map((x, i) => (x * (1 - cost[t]) + c[i]) * e[i]), to.map((p, i) => all * p * e[i]))); });
  B[N - 1] = [new Array(K).fill(1), one ? new Array(K).fill(1) : zero];
  for (let t = N - 2; t >= 0; t--) { const e = emit[t + 1], [s, c] = B[t + 1], come = cost[t + 1] * sum(to.map((p, i) => p * e[i] * c[i])), on = e.map((x, i) => x * s[i]); B[t] = scaled(on.map((x) => x * (1 - cost[t + 1]) + come), on); }
  const each = F.map(([s, c], t) => norm(s.map((x, i) => x * B[t][0][i] + c[i] * B[t][1][i])));
  /** the words a..b taken as one passage in one language: what led to it, all of its words together, what came after. An average over its words would let a name that could be anybody's
   *  ("Tom") make a plain passage look unsure */
  each.passage = (a, b) => { const from = a ? F[a - 1][0].map((x, i, S) => x * (1 - cost[a]) + F[a - 1][1][i] + sum(S) * cost[a] * to[i]) : start.stays.map((x, i) => x + start.comes[i]), l = from.map((x, i) => Math.log(x) + sum(lps.slice(a, b + 1).map((w) => w[i])) + Math.log(B[b][0][i])), m = Math.max(...l); return norm(l.map((x) => Math.exp(x - m))); };
  return each;
}

/** heardAgain({ languages, words }, past) → the same words, each worth more in a language this talk has already said it in (2026-12-29). "Is Ben a baker?" is good Hungarian until one
 *  remembers that "Ben is a baker." was just said in English. A word is either new, and worth what the reader says, or one said again, as often as this talk says a word again: then it is as
 *  likely in a language as it was of that language's words so far. Only sayings whose language is settled count: a guess is no evidence for itself. Doubtful ones that share words are linked
 *  by Penelope (penelope.languages_together). A name (`name`, from the reader) said in one language may be said again in any.
 *  past: for each saying so far { words: [{ form, name? }], ends: [{ language, weight }] } */
export function heardAgain({ languages, words }, past = []) {
  past = past.filter((x) => Math.max(...x.ends.map((e) => e.weight)) >= SETTLED);
  const size = new Map(), count = new Map(), key = (w) => String(w.form ?? "").toLowerCase(); let again = 0, n = 0;
  for (const x of past) { for (const w of x.words) { const k = key(w); n++; if (count.has(k)) again++; if (!count.has(k)) count.set(k, new Map()); const c = count.get(k), name = w.name ?? 0; for (const e of x.ends) c.set(e.language, (c.get(e.language) ?? 0) + e.weight * (1 - name)); c.set("", (c.get("") ?? 0) + name); }
    for (const e of x.ends) size.set(e.language, (size.get(e.language) ?? 0) + e.weight * x.words.length); }
  if (!n) return { languages, words };
  const often = (PRIOR.changes + again) / (PRIOR.words + n);
  return { languages, words: words.map((w) => { const c = count.get(key(w)); if (!c) return w; return { ...w, lp: w.lp.map((x, i) => { const l = languages[i], said = (c.get(l) ?? 0) / Math.max(size.get(l) ?? 0, 1) + (c.get("") ?? 0) / n; return Math.log((1 - often) * Math.exp(x) + often * said); }) }; }) };
}

/** startlesOf({ languages, words }, { expected, change }) → { before, ends_in, ends, startles: [{ at, from, to, surely, back }] }
 *  expected: null, a language, or [{ language, weight }] as `ends` gives it; what is missing of the whole weight is shared by every language alike.
 *  change: how likely the language changes between two sayings; within one it is INSIDE's count, moved by the talk's own: heardWords words so far, with `inside` changes in the middle of a saying
 *  heard: false when nothing has been heard yet and `expected` is only the device's language: it leans the first saying and cannot be broken */
export function startlesOf({ languages, words }, { expected = null, change, used = [], line = HELD, heard = true, heardWords = 0, inside = 0 }) {
  const given = Array.isArray(expected) ? expected : expected ? [{ language: expected, weight: 1 }] : [], likeliest = given[0]?.language ?? null;
  if (!words.length || !languages.length) return { before: likeliest, ends_in: likeliest, ends: given, startles: [] };
  const K = languages.length, by = new Map(given.map((x) => [x.language, x.weight])), known = languages.map((l) => by.get(l) ?? 0), all = sum(known), rest = Math.max(0, 1 - all) / K, p = norm(known.map((x) => x + rest));
  const to = nextOne(languages, used), stays = p.map((x) => x * (1 - change)), comes = to.map((x) => x * change), start = stays.map((x, i) => x + comes[i]), cost = words.map((w) => (1 + inside) / ((w.opens ? INSIDE.open : INSIDE.elsewhere) + heardWords)), held = heard && Math.max(...p) > line ? top(p) : -1;
  const G = posteriors(words.map((w) => w.lp), { stays, comes }, cost, to), mean = (g) => languages.map((_, i) => sum(g.map((x) => x[i])) / g.length);
  const weighed = (w) => languages.map((language, i) => ({ language, weight: +w[i].toFixed(4) })).sort((a, b) => b.weight - a.weight || a.language.localeCompare(b.language));
  const first = held >= 0 ? 0 : G.findIndex((g) => Math.max(...g) > 0.5), opening = held >= 0 ? held : first < 0 ? top(mean(G)) : top(G[first]), startles = []; let reading = opening, run = [];
  const close = () => {
    if (!run.length) return; if (run.length === 1 && words.length > 1) { run = []; return; } /* a word alone is a loan or a name */ const g = run.map((t) => G[t]), w = G.passage(run[0], run.at(-1)), now = top(w);
    startles.push({ at: [words[run[0]].at[0], words[run.at(-1)].at[1]], from: languages[reading], to: weighed(w),
      surely: +(sum(g.map((x) => 1 - x[reading])) / g.length).toFixed(4), back: now === opening && reading !== opening });
    reading = now; run = [];
  };
  if (first >= 0) G.forEach((g, t) => {
    if (t < first) return; // nothing is held yet, so nothing is broken
    if (run.length && top(g) !== top(mean(run.map((x) => G[x])))) close(); // a second change inside what was already strange
    if (1 - g[reading] > 0.5) run.push(t); else close();
  });
  close();
  // ONE WORD DOES NOT CARRY A TALK INTO ANOTHER LANGUAGE unless it is all but certain: a name is a common word somewhere ("Marta." is March in Serbian)
  if (words.length === 1 && held >= 0 && top(G[0]) !== held && Math.max(...G[0]) < SETTLED) return { before: likeliest, ends_in: likeliest, ends: given, startles: [] };
  const over = G.passage(0, words.length - 1); if (!startles.length && words.length > 1 && Math.max(...over) < SETTLED) startles.push({ at: [words[0].at[0], words.at(-1).at[1]], from: languages[top(over)], to: weighed(over), surely: +(1 - Math.max(...over)).toFixed(4), back: false, unsettled: true });
  const ends = languages.map((language, i) => ({ language, weight: +G.at(-1)[i].toFixed(4) })).filter((x) => x.weight > 0).sort((a, b) => b.weight - a.weight || a.language.localeCompare(b.language));
  const met = languages.map((language, i) => ({ language, weight: +start[i].toFixed(6) })).filter((x) => x.weight > 0);
  // what the words are worth, each stretch in the language it is in and every change paid for
  const tops = G.map(top), price = sum(tops.map((l, t) => words[t].lp[l] + (t && l !== tops[t - 1] ? Math.log(cost[t] * to[l]) : 0)));
  return { before: languages[opening], ends_in: ends[0].language, ends, met, startles, price };
}

/** weighedAgain(sayings, { expected, change, used, heardWords, inside }) → for each saying, [{ language, weight }], likeliest first: the talk so far weighed as one, what came after a saying bearing on it as much as what
 *  came before. sayings: [{ languages, words }] in the order said, all with the same languages; the rest as startlesOf takes it, for the first of them */
export function weighedAgain(sayings, { expected = null, change, used = [], heardWords = 0, inside = 0 }) {
  const languages = sayings[0]?.languages ?? []; if (!languages.length) return [];
  const K = languages.length, known = languages.map((l) => (expected ?? []).find((x) => x.language === l)?.weight ?? 0), rest = Math.max(0, 1 - sum(known)) / K, p = norm(known.map((x) => x + rest)), to = nextOne(languages, used);
  const within = (w) => (1 + inside) / ((w.opens ? INSIDE.open : INSIDE.elsewhere) + heardWords), all = sayings.flatMap((s) => s.words.map((w, i) => ({ lp: w.lp, cost: i ? within(w) : change }))); if (!all.length) return sayings.map(() => []);
  const G = posteriors(all.map((w) => w.lp), { stays: p.map((x) => x * (1 - change)), comes: to.map((x) => x * change) }, all.map((w) => w.cost), to); let n = 0;
  return sayings.map((s) => { if (!s.words.length) return []; const a = n; n += s.words.length; const w = G.passage(a, n - 1); return languages.map((language, i) => ({ language, weight: +w[i].toFixed(4) })).sort((x, y) => y.weight - x.weight || x.language.localeCompare(y.language)); });
}

/** wordless(text, weights, price) → whether the saying's words cost over WORDLESS bits more than its symbols, each by how often it has come so far; what stands in no word is priced as a symbol.
 *  price: what the words are worth stretch by stretch (startlesOf), so that a saying in several languages, one after another, is not taken for no language's */
export function wordless(text, { languages, words }, price = -Infinity) {
  if (!words?.length || !words.every((w) => w.at && w.lp)) return false; const cs = [...text], K = new Set(cs).size, n = new Map(); let at = 0, all = 0, rest = 0;
  cs.forEach((c, i) => { const v = n.get(c) ?? 0, b = -Math.log2((v + 0.5) / (i + K / 2)); n.set(c, v + 1); all += b; if (c !== " " && !words.some((w) => w.at[0] <= at && at < w.at[1])) rest += b; at += c.length; });
  return -Math.max(price, ...languages.map((_, j) => sum(words.map((w) => w.lp[j])))) / Math.LN2 + rest - all > WORDLESS;
}

/** startleSaying({ P, h, saying }) → how many startles were written. h: her log, open. Run again it adds nothing. */
export function startleSaying({ P, h, saying }) {
  const all = P.entries(h), s = all.find((e) => e.id === saying && e.kind === "instance.saying"); if (!s) throw new Error("no such saying on the log (instance.saying)");
  if (all.some((e) => e.kind === "khora.language_heard" && e.body.saying === saying)) return 0;
  const heard = all.findLast((e) => e.kind === "panini.word_weights" && e.body.saying === saying); if (!heard) throw new Error("the reader's weights for this saying's words are not on the log");
  const bytes = P.getBlob(h, heard.body.weights); if (!bytes) throw new Error("the weights of this saying's words are not in the log");
  const weights = JSON.parse(bytes.toString("utf8")), source = s.body.source, before = all.filter((e) => e.kind === "khora.language_heard" && e.body.source === source && !e.body.no_words);
  const words = sum(before.map((e) => e.body.words)), changes = sum(before.map((e) => e.body.startles)), change = (PRIOR.changes + changes) / (PRIOR.words + words);
  // BEFORE ANYTHING IS HEARD the device's language is one that may be used, not a talk under way (2027-01-01): it is expected as much as the language is expected to change, and the rest of the weight is every language's alike.
  // It stood at the whole weight, so "Alba sang vor Ines." opened a talk as English at 0.84 though the reader read it as German, and what was reasoned under that heavier reading was said. The reader expects it so too (its likelyLanguage).
  const device = heard.body.local ? [{ language: heard.body.local, weight: change }] : null;
  const local = heard.body.local ? [[{ language: heard.body.local, weight: 1 }]] : [], used = [...local, ...before.map((e) => e.body.ends ?? [{ language: e.body.ends_in, weight: 1 }])];
  const past = before.flatMap((e) => { const w = all.find((x) => x.kind === "panini.word_weights" && x.body.saying === e.body.saying), b = w && P.getBlob(h, w.body.weights); return b ? [{ words: JSON.parse(b.toString("utf8")).words, ends: e.body.ends ?? [{ language: e.body.ends_in, weight: 1 }] }] : []; });
  const r = startlesOf(heardAgain({ ...weights, words: opensAt(s.body.text, weights.words) }, past), { heardWords: words, inside: sum(before.map((e) => e.body.inside ?? 0)), used, expected: before.length ? before.at(-1).body.ends ?? before.at(-1).body.ends_in : device, change, heard: !!before.length });
  for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const fresh = r.startles.filter((x) => !x.back && !x.unsettled), inside = fresh.filter((x) => x.at[0] > (weights.words[0]?.at[0] ?? 0)).length;
  r.startles.forEach((x, i) => P.weave(h, { cell: KINDS["khora.startle"], kind: "khora.startle", addr: `startle:${saying}:${i}`, of: [saying, heard.id], body: { saying, source, who: s.body.who ?? null, ...x, text: s.body.text.slice(x.at[0], x.at[1]) } }));
  P.weave(h, { cell: KINDS["khora.language_heard"], kind: "khora.language_heard", addr: `language_heard:${saying}`, of: [saying, heard.id], body: { saying, source, before: r.before, ends_in: r.ends_in, ends: r.ends, ...(r.met ? { met: r.met } : {}), change: +change.toFixed(5), words: weights.words.length, startles: fresh.length, ...(inside ? { inside } : {}), ...(wordless(s.body.text, weights, r.price) ? { no_words: true } : {}) } });
  againOnLog({ P, h, saying, source, weights: { ...weights, words: opensAt(s.body.text, weights.words) }, before, change, local, device, all });
  return fresh.length;
}

/** what the sayings before this one may be in, now that it was heard: written only where a language comes into the running that was not */
function againOnLog({ P, h, saying, source, weights, before, change, local, device = null, all }) {
  const said = (id) => all.find((x) => x.id === id), read = (id) => { const w = all.find((x) => x.kind === "panini.word_weights" && x.body.saying === id), b = w && P.getBlob(h, w.body.weights); if (!b) return null; const v = JSON.parse(b.toString("utf8")); return { ...v, words: opensAt(said(id).body.text, v.words) }; }, same = weights.languages.join(" ");
  const past = before.map((e) => ({ e, w: read(e.body.saying) })).filter((x) => x.w?.words.length && x.w.languages.join(" ") === same); if (!past.length || !weights.words.length) return; // read by another set of languages: not weighed with these
  const each = weighedAgain([...past.map((x) => x.w), weights], { expected: device, change, used: local });
  past.forEach(({ e }, i) => {
    const mine = all.filter((x) => x.kind === "khora.startle" && x.body.saying === e.body.saying && !x.body.back); if (mine.length > 1) return; // it holds more than one passage: which of them the talk bears on is not told here
    const was = mine[0]?.body.to ?? e.body.ends ?? [], last = all.findLast((x) => x.kind === "khora.weighed_again" && x.body.startle === mine[0]?.id)?.body.to ?? [], had = (l) => [was, last].some((v) => (v.find((x) => x.language === l)?.weight ?? 0) >= RUNNING);
    if (!was.length || !each[i].some((x) => x.weight >= RUNNING && !had(x.language))) return;
    const s = said(e.body.saying), startle = mine[0] ?? P.weave(h, { cell: KINDS["khora.startle"], kind: "khora.startle", addr: `startle:${s.id}:again`, of: [s.id, saying], body: { saying: s.id, source, who: s.body.who ?? null, at: [0, s.body.text.length], from: was[0].language, to: was, surely: +(1 - was[0].weight).toFixed(4), back: false, unsettled: true, again: saying, text: s.body.text } });
    P.weave(h, { cell: KINDS["khora.weighed_again"], kind: "khora.weighed_again", addr: `weighed_again:${startle.id}:${saying}`, of: [startle.id, saying], body: { saying, startle: startle.id, to: each[i].filter((x) => x.weight > 0) } });
  });
}
