#!/usr/bin/env node
// build-person-kind-hyper.mjs <out.json> — A GIVER'S CLAIM, MEASURED BEFORE IT MAY WEIGH (2026-11-28). For every noun lemma the person prior holds (adapters/text/name-prior/eng.json: counts of a head word
// as a person and as something else in UD English GUM train's gold entity types), ask the hyperlexicon (janus native/organs/hyperlexicon/traverse.mjs over the Wiktionary log) whether the lemma's English
// node reaches the node "person" by "is a kind of" links in at most three steps. Writes the answers, and the giver's RATE: among words the counts are decided about (one side at least twice the other,
// at least 5 seen: declared here to define the reference, not used to rank anything), how often "reaches person" agrees with "mostly a person". A lemma with no node or no link is SILENT, not "no".
// Lemmas are compared exactly as the hyperlexicon holds them; no pattern is applied to language.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const W = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), JANUS = process.env.JANUS_HOME ?? path.join(W, "..", "janus"), LOG = process.env.HYPERLEXICON ?? "/home/user/.cache/janus-hyperlexicon/v1", ZEN = process.env.ZENODOTUS_HOME ?? path.join(W, "..", "Zenodotus");
const { openHyperlexicon } = await import(pathToFileURL(path.join(JANUS, "native/organs/hyperlexicon/traverse.mjs")).href); const H = await openHyperlexicon(LOG, { zen: ZEN });
const prior = JSON.parse(fs.readFileSync(path.join(W, "native/adapters/text/name-prior/eng.json"), "utf8")), STEPS = 3, TARGET = "person";
const nodesOf = (w) => { const u = H.usesOf(w, {}, { limit: 1 }); if (u?.type == null) return []; return H.candidatesOf(u.type).filter((c) => c.lang === "en" && c.kind === "lemma").map((c) => c.node).filter((n) => H.relations(n).lemma === w); };
const reaches = (w) => { let front = nodesOf(w); if (!front.length) return null; const seen = new Set(front); let any = false;
  for (let d = 0; d < STEPS; d++) { const next = []; for (const n of front) for (const r of H.relations(n).rel ?? []) if (r.rel === "hyper") { any = true; if (r.to_lemma === TARGET) return true; if (!seen.has(r.to)) { seen.add(r.to); next.push(r.to); } } front = next; if (!front.length) break; }
  return any ? false : null; };
const words = {}, t0 = Date.now(); let said = 0, right = 0, of = 0, yesRight = 0, yesOf = 0, noRight = 0, noOf = 0;
for (const [w, [p, o]] of Object.entries(prior.words)) { const r = reaches(w); if (r === null) continue; words[w] = r; said++; const decided = p + o >= 5 && (p >= 2 * o || o >= 2 * p); if (!decided) continue; const isP = p > o; of++; if (r === isP) right++; if (r) { yesOf++; if (isP) yesRight++; } else { noOf++; if (!isP) noRight++; } }
const out = { schema: "PersonKindHyper@1", language: "eng", provenance: { giver: "janus hyperlexicon v1 (Wiktionary-en 2026-10-01): hyper links, at most 3 steps, to the lemma \"person\"", reference: "UD English GUM train gold entity types via adapters/text/name-prior/eng.json (decided words: at least 5 seen, one side at least twice the other)", split: "TRAIN (the reference is train; dev and test documents are not read)", built: new Date().toISOString(), words_asked: Object.keys(prior.words).length, said, seconds: Math.round((Date.now() - t0) / 1000) },
  measured: { agree: [of, right], says_person: [yesOf, yesRight], says_not: [noOf, noRight] }, words };
fs.writeFileSync(process.argv[2], JSON.stringify(out)); console.log(JSON.stringify({ ...out.provenance, measured: out.measured }));
