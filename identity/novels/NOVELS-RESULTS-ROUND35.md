# NOVELS-RESULTS-ROUND35 — a better encoding and three more things read off the rows (one run on each held-out file, 2026-11-28)

Preregistration PREREG-ROUND35-CODEC.md (stamped); freeze FREEZE-ROUND35.md. Giver: the official CorefUD scorer 4fd7b0e, CoNLL F1,
head match, singletons ignored. Every fold arm is built from a compact packed binary pharos log. Scorer lines:
`identity/pronouns-multilingual/score/out/round35-freshb/` and `…-test/`.

| arm | REUSED (GUM test, 30 documents; the clean file) | FRESH-B (40 new GUM train documents, 12,192 gold mentions) | DEV (not evidence) |
|---|---|---|---|
| the read, its best configuration (SPEAKERS=1) | 30.35 | 26.11 | 29.46 |
| the fold, round 34 | 48.08 | 47.40 | 49.53 |
| **the fold, round 35** | **52.65** | **53.36** | 54.75 |
| round 35, links permuted (control) | 35.38 | 34.91 | |

MUC recall / precision: REUSED read 27.50/73.54, round 34 55.78/59.21, round 35 65.90/58.96; FRESH-B 22.98/80.29, 54.77/61.54,
65.43/61.99. With singletons included: REUSED 28.96, 45.67, 49.56; FRESH-B 24.72, 45.36, 49.84.

- **H1 (better than round 34): HOLDS on both files.** Per document, round 35 minus round 34: REUSED +4.83, 95% bootstrap interval
  [+3.51, +6.20], higher on 27 of 30; FRESH-B +6.03 [+4.91, +7.17], higher on 39 of 40. Recall rose ten points with precision level.
- **H2 (still better than the read): HOLDS.** REUSED +24.04 [+19.17, +28.90], 29 of 30; FRESH-B +28.48 [+24.06, +32.92], 39 of 40.
- **H3 (the links are real): HOLDS.** Against the permuted control: REUSED +17.28 [+14.96, +19.50], 30 of 30; FRESH-B +18.23
  [+16.03, +20.38], 40 of 40.
- **H4 (not slower, not bigger): HOLDS as registered.** khora's two steps, round 34 then round 35: REUSED 5.3 s then 6.9 s; FRESH-B
  6.5 s then 8.3 s. The differences (1.6 s, 1.8 s) are inside the lexicon's one-time load (2.2 s); the second pass is 1.1 s and 1.6 s.
  The log: REUSED 220,016 then 232,816 bytes; FRESH-B 318,480 then 336,904 (1.60 bytes for a character of text), 5.8% more for the
  added mentions.

## Where the gain came from (DEV, disclosed in the preregistration)
Most of it is the ENCODING, not new rules: splitting contractions by the existing contraction prior (+1.9) and loading the parser with
the lexicon it was trained with (+2.0; tag agreement with gold 89.0% to 93.4%). Then: a noun met once is listed when an it/they or an
apposition names it, and appositions (+0.7); nouns that modify nouns (+0.6).

## Negative results (DEV; each lower than its base, not chosen)
- Relative pronouns bound to the noun their clause modifies: 54.13 to 52.97 (and 51.94 to 51.03 before the lexicon). On this giver they
  cost precision; the published sieve's "precise construct" does not transfer to GUM's mention scheme as scored here.
- Names inside names (a shorter name that stands on its own elsewhere): 54.13 to 54.07.
- An indefinite article opens a new referent (`headnew`): 54.13 to 53.80.
- He/she with no answer from the presence rung, nominated like it/they: 54.18 (within noise; left out).

## Corrections to earlier records
- Round 34's FRESH and this round's FRESH-B are GUM train documents, and `adapters/text/name-prior/eng.json` (the name ruling the
  presence rung applies) was built from GUM train. Both the read and the fold's he/she step use it, so neither is favoured, but those
  files are not clean for that step. GUM test is not in GUM train; the REUSED column is the clean comparison in both rounds.
- NOVELS-RESULTS-ROUND34.md cites "round 33 addendum 2" for the early stop on a binary log. There is no such file: the measurement is
  in the khora commit 799b30d message and in `native/tests/pharos-fold.test.mjs` (test 6-8).

## Open, in order of expected gain
- Third-person pronouns are found 92% of the time and linked rightly 58% (round 34 dev table): the choosing step. Prior work to wire,
  not rebuild: the salience prior on the unmerged fold-iterate branch (he/she 0.763 with gold candidates on CorefUD dev, exploratory).
- Nouns met once that gold links to a synonym or a description (298 of 1,909 on dev): needs a kind or synonymy giver; the Wiktionary
  pack is not on this machine.
- The parser: 93.4% tag agreement; a prior pooled over EWT and GUM train exists in janus's experiments (GUM overlap to manage).
- The bar is 94. The best published figure found for English GUM under this giver is about 77 (a neural system; from a search snippet,
  not checked against the paper). This is 52.65.
