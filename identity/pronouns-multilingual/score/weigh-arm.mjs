// weigh-arm.mjs — THE THREE ROWS ON ONE PRONOUN, for measurement (2026-11-28; exploratory). khora has admitted the mentions; janus lists, for each he/she pronoun, every candidate with what HOLDS of it
// (native/organs/binding-evidence.mjs, slots: its role in each of the last three sentences, its mention count, whether its marks agree, whether it is a co-argument); penelope weighs and tries
// (organs/anaphor-weigh.mjs): a giver's claim is a layer of weight carried with the giver's measured rate and never strikes a candidate out; only a trial on what holds in the marks does.
//   GIVERS (each can be switched off with WEIGH_LAYERS, a comma list of salience,gender,person,hyper,trials; default all):
//     salience          adapters/text/salience-prior.js (trained weights; a log-score per candidate)
//     gender            the canonical name-gender chain (read-process.mjs genderPrior): says yes when the name's class is the pronoun's, no when it is the other. Rate: 68 right of 77 said, pooled over the FRESH and
//                       TEST held-out novels in name-gender/dictionary-en.json's provenance (title, dictionary and Wikidata layers; exploratory)
//     person            adapters/text/name-prior/eng.json: a noun's head lemma counted as a person and as something else in UD English GUM train's gold; a lemma never counted weighs by the table's own totals
//     hyper             name-prior/person-kind-hyper-eng.json (scripts/build-person-kind-hyper.mjs): for a lemma the counts do not hold, whether the hyperlexicon reaches "person"; its rate is the one measured there
//   TRIALS (janus's geometry): number-mismatch (the candidate's own marks carry another Number than the pronoun's); disjoint-reference (a non-reflexive, non-possessive pronoun that is a core argument, and a
//     candidate that is a core argument of the same predicate).
//   INHERITED, NOT YET CONVERTED: names the read's name-personhood ruling calls non-personal are left out of the candidates, as the presence rung leaves them out today. That is a strike by a giver.
// An earlier he/she pronoun counts as a mention of whatever it was taken to mean. Every he/she pronoun is answered with her working claim (abstaining counts against the giver's score); the verdict
// (stands-alone, stands-among) is kept on the guess.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const W = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.."), sib = (r, ...p) => pathToFileURL(path.join(process.env[`${r.toUpperCase()}_HOME`] ?? path.join(W, "..", r), ...p)).href;
const J = await import(sib("janus", "native", "organs", "binding-evidence.mjs")), PW = await import(sib("penelope", "organs", "anaphor-weigh.mjs"));
const { makeSaliencePrior } = await import(W + "/native/adapters/text/salience-prior.js"), { nominalsFromRows } = await import(W + "/native/the-fold/fold-coref.mjs"), { canonicalReaderOptions } = await import(W + "/native/the-fold/read-process.mjs");
const SAL = makeSaliencePrior(), O = canonicalReaderOptions(), PRIOR = JSON.parse(fs.readFileSync(W + "/native/adapters/text/name-prior/eng.json", "utf8")), HF = W + "/native/adapters/text/name-prior/person-kind-hyper-eng.json", HYPER = fs.existsSync(HF) ? JSON.parse(fs.readFileSync(HF, "utf8")) : null;
const TOT = Object.values(PRIOR.words).reduce((a, [p, o]) => [a[0] + p, a[1] + o], [0, 0]), ON_ENV = new Set((process.env.WEIGH_LAYERS ?? "salience,gender,person,hyper,trials").split(",").filter(Boolean)), CORE = new Set(["nsubj", "obj", "iobj"]);
const FOCUS = process.env.FOLD_FOCUS ?? "", GENDER_RATE = { right: 68, of: 77 }, role3 = (r) => (r === "nsubj" ? "S" : r === "obj" || r === "iobj" ? "O" : "X"), best = (a, b) => ("SOX-".indexOf(a) <= "SOX-".indexOf(b) ? a : b);
export const stats = { pronouns: 0, answered: 0, alone: 0, among: 0, none: 0, changed: 0, toNominal: 0, fallen: 0, hyper: HYPER ? "present" : "absent" };

export function weighPronouns({ text, rows, body, language = "eng", layers = null, trace = null }) {   // layers: a list overriding WEIGH_LAYERS for this call; trace: an array that receives one record per pronoun weighed
  const ON = layers ? new Set(layers) : ON_ENV;
  const names = body.referents.filter((r) => !r.kind), cast = names.map((r) => ({ ref: r.ref, surface: r.face, mentionSpans: r.spans }));
  let gender = new Map(); try { const gf = O.genderPrior(language); if (typeof gf === "function") gender = gf({ text, cast }) ?? new Map(); } catch { gender = new Map(); }
  let np = new Set(); try { const nf = O.namePersonhood(language); if (typeof nf === "function") np = new Set(nf({ text, cast }) ?? []); } catch { np = new Set(); }
  const nominal = nominalsFromRows(rows, { rule: "head", compounds: true }), isName = new Set(names.map((r) => r.ref));
  const beings = [...names.filter((r) => !np.has(r.ref)).flatMap((r) => r.spans.map(([at, end]) => ({ being: r.ref, at, end }))), ...nominal.mentions.map((m) => ({ being: m.being, at: m.at, end: m.end }))];
  const spansOf = (ref) => beings.filter((b) => b.being === ref).map((b) => [b.at, b.end]);   // every mention of a candidate, names and nouns alike (a noun met once is a candidate though it is not listed in body.referents)
  const ev = J.bindingsOf(rows, beings, { window: 2, kinds: ["pronoun"], slots: true }), taken = new Map(), guess = new Map((body.guess ?? []).map((g) => [g.at[0], g])), byRef = new Map(body.referents.map((r) => [r.ref, r]));
  for (const x of ev.anaphors) { const a = x.anaphor; if (!(a.gender === "Masc" || a.gender === "Fem") || a.person !== "3") continue; stats.pronouns++;
    const C = new Map();
    for (const c of x.candidates) { if (c.direction !== "before") continue; const ref = c.ref.being ?? taken.get(`${c.ref.anaphor.s}:${c.ref.anaphor.id}`); if (!ref) continue;
      const m = C.get(ref) ?? C.set(ref, { ref, slots: ["-", "-", "-"], mentions: 0, trials: [], head: null }).get(ref); (c.slots ?? []).forEach((s, j) => { m.slots[j] = best(s, m.slots[j]); }); m.mentions += c.mentions ?? 0;
      if (c.ref.being) { m.head = c.head ?? m.head; if (ON.has("trials")) m.trials.push({ rule: "number-mismatch", failed: c.agreement?.number === "mismatch", from: "janus.binding" }); }
      if (ON.has("trials")) m.trials.push({ rule: "disjoint-reference", failed: c.clauseMate === true && !a.reflexive && !a.possessive && CORE.has(a.role) && CORE.has(c.role), from: "janus.binding" }); }
    if (!C.size) { stats.none++; trace?.push({ at: a.at, end: a.end, form: a.form, top: null, verdict: 'none-stands', candidates: [], fallen: [] }); continue; }
    const cs = [...C.values()], sal = ON.has("salience") ? SAL.rank({ anaphorRole: role3(a.role), candidates: cs.map((c) => ({ id: c.ref, roles: c.slots, mentions: c.mentions })) }) : null, salOf = new Map((sal?.ranked ?? []).map((r) => [r.id, r.score]));
    for (const c of cs) { c.layers = []; if (sal && !sal.open) c.layers.push(PW.layerFromScore({ giver: "salience-prior", score: salOf.get(c.ref) }));
      if (isName.has(c.ref)) { const g = gender.get(c.ref); if (ON.has("gender") && (g === "m" || g === "f")) c.layers.push(PW.layerFromRate({ giver: "name-gender-chain", says: (g === "f") === (a.gender === "Fem"), ...GENDER_RATE })); }
      else if (ON.has("person")) { const lemma = String(c.head?.lemma ?? "").toLowerCase(), n = PRIOR.words[lemma];
        if (n) c.layers.push(PW.layerFromCounts({ giver: "person-kind-counts", yes: n[0], no: n[1] }));
        else if (ON.has("hyper") && HYPER && lemma in HYPER.words) { const says = HYPER.words[lemma], [of, right] = says ? HYPER.measured.says_person : HYPER.measured.says_not; c.layers.push({ ...PW.layerFromRate({ giver: "person-kind-hyper", says: true, right, of }), says, weight: says ? Math.log((right + 1) / (of + 2)) : Math.log(1 - (right + 1) / (of + 2)) }); }
        else c.layers.push(PW.layerFromCounts({ giver: "person-kind-base", yes: TOT[0], no: TOT[1] })); } }
    // WHAT ANY READER BRINGS (exploratory, 2026-11-28): the cheap layer of the writer's contract includes shared lexical knowledge, applied as a REVISABLE default, never as a strike: does the name's gender agree with the pronoun (the chain's class), and is the head noun mostly a person (the GUM train counts: at least 5 seen and one side at least twice the other, a declared dial that defines the reference)
    for (const c of cs) { let gs = null, ks = null; if (isName.has(c.ref)) { const g = gender.get(c.ref); if (g === "m" || g === "f") gs = (g === "f") === (a.gender === "Fem"); } else { const n = PRIOR.words[String(c.head?.lemma ?? "").toLowerCase()]; if (n && n[0] + n[1] >= 5) ks = n[0] >= 2 * n[1] ? "person" : n[1] >= 2 * n[0] ? "not" : null; } c.defaults = { gender: gs, kind: ks }; }
    // THE OBSERVER'S CHEAP LAYER (FOLD_FOCUS=subject, exploratory 2026-11-28; FOLD_FOCUS=object is the control: a wrong notion of focus). The writer's "he" promises that exactly one person fits what the reader has in focus: a candidate that stands after janus's trials, is not set aside by what any reader brings (a name of the other class, a noun that is mostly not a person), and was the subject (control: the object) of this sentence so far or the one before. Exactly one: the pronoun POINTS at it, no weighing. Otherwise the fold's own guess stands, unchanged, for the contested and the open cases (what a deeper layer would settle is not done here).
    if (FOCUS) { const fits = cs.filter((c) => !c.trials.some((t) => t.failed) && !(c.defaults.gender === false || c.defaults.kind === "not")), foc = fits.filter((c) => c.slots.slice(0, 2).includes(FOCUS === "object" ? "O" : "S")), key = `${a.s}:${a.id}`;
      trace?.push({ at: a.at, end: a.end, form: a.form, top: foc.length === 1 ? foc[0].ref : (guess.get(a.at)?.ref ?? null), verdict: foc.length === 1 ? "pointed" : foc.length > 1 ? "contested" : "open", inFocus: foc.length, candidates: cs.map((c) => c.ref), candidateSpans: Object.fromEntries(cs.map((c) => [c.ref, spansOf(c.ref)])), fallen: [] });
      if (foc.length === 1) { const ref = foc[0].ref; stats.pointed = (stats.pointed ?? 0) + 1; if ((guess.get(a.at)?.ref ?? null) !== ref) stats.changed++; guess.set(a.at, { at: [a.at, a.end], ref, confident: true, verdict: "pointed", standing: 1 }); taken.set(key, ref);
        if (!byRef.has(ref)) { const r = { ref, face: null, kind: "nominal", spans: nominal.mentions.filter((m) => m.being === ref).map((m) => [m.at, m.end]), pronouns: [] }; byRef.set(ref, r); body.referents.push(r); } }
      else { stats[foc.length > 1 ? "contested" : "open"] = (stats[foc.length > 1 ? "contested" : "open"] ?? 0) + 1; const g = guess.get(a.at)?.ref; if (g) taken.set(key, g); }
      continue; }
    const w = PW.weigh({ pronoun: { form: a.form, at: [a.at, a.end] }, candidates: cs }), d = PW.decide(w); stats.fallen += w.fallen.length;
    trace?.push({ at: a.at, end: a.end, form: a.form, top: w.top, verdict: d.verdict, candidates: cs.map((c) => c.ref), candidateSpans: Object.fromEntries(cs.map((c) => [c.ref, spansOf(c.ref)])), candidateDefaults: Object.fromEntries(cs.map((c) => [c.ref, c.defaults])), candidateSlots: Object.fromEntries(cs.map((c) => [c.ref, c.slots])), fallen: w.fallen.map((f) => f.ref), weight: w.confidence });
    if (w.top == null) { stats.none++; continue; }
    stats.answered++; if (d.verdict === "stands-alone") stats.alone++; else stats.among++; const was = guess.get(a.at)?.ref ?? null; if (was !== w.top) stats.changed++; if (!isName.has(w.top)) stats.toNominal++;
    guess.set(a.at, { at: [a.at, a.end], ref: w.top, confident: d.verdict === "stands-alone", verdict: d.verdict, standing: d.standing }); taken.set(`${a.s}:${a.id}`, w.top);
    if (!byRef.has(w.top)) { const r = { ref: w.top, face: null, kind: "nominal", spans: nominal.mentions.filter((m) => m.being === w.top).map((m) => [m.at, m.end]), pronouns: [] }; byRef.set(w.top, r); body.referents.push(r); } }
  body.guess = [...guess.values()].sort((p, q) => p.at[0] - q.at[0]); (body.fold.gaps ??= []); body.fold.weigh = { layers: [...ON], by: "janus binding-evidence slots + penelope anaphor-weigh" };
  return body;
}
