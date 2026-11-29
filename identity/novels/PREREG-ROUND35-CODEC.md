# PREREG-ROUND35 — a better encoding and three more things read off the rows (written before any run on the held-out files)

## Why
Round 34 left the fold at 46.05 on unseen documents. Two things found since, both in the ENCODING, not in the rules:
- the fold loaded the parser prior WITHOUT the lexicon its tagger was trained with (the canonical read loads it); on GUM dev the fold's
  part-of-speech tags agreed with gold on 88.4% of tokens;
- English contractions ("I'm", "it's", "don't") reached the parser as one token, so the pronoun in them was lost and the clause read worse,
  though janus already holds the measured split (priors/contractions-eng.json, the one the canonical read's ear uses).

## What is built (frozen with this file; hashes in FREEZE-ROUND35.md)
- `pharos-reading.mjs` `grammarFor(code, { clitics, lexicon })`: the contraction prior's MARKED suffixes as the tokenizer's suffix
  clitics; the lexicon the prior's meta names, through `openModelFile`. Off, the rows are what they were.
- `fold-coref.mjs`: `nominalsFromRows({ compounds })` (a noun that modifies a noun is a mention); `constructsFromRows` (an apposition is
  its head; a relative pronoun is the noun its clause modifies); `nestedNames`; rule `headnew`; `neuterFromRows({ gendered })`.
- `pharos-fold.mjs` `foldReferents({ kinds })`: `admit` (a noun met once is listed when an it/they or an apposition names it),
  `constructs`, `nested`; an apposition is written as `same` (a pair a reader merges), never a merge in the entry.
- The configuration, fixed: codec `{ clitics: true, lexicon: true }`; kinds
  `{"speakers":true,"nominals":"head","compounds":true,"neuter":{"window":2},"admit":true,"constructs":{"appositions":true}}`.

## Development, disclosed (UD English GUM DEV; not evidence)
Round 34's configuration: 49.53. Tag agreement with gold: 88.4% -> 89.0% (clitics) -> 93.4% (and the lexicon). CoNLL: clitics 51.47;
and the lexicon 53.47; + admit and appositions 54.13; + compounds 54.75 (chosen). Tried and NOT chosen, each lower than its base:
relative pronouns (54.13 -> 52.97; before the lexicon 51.94 -> 51.03), names inside names (54.07), `headnew` (53.80), he/she with no
answer nominated like it/they (54.18: within noise, left out); compounds before the lexicon lost 0.07 and after it gained 0.62.
The encoding's steady speed on one 320,000-character book: 89.6 chars/ms before, 87.1 with clitics and the lexicon (the lexicon adds
about 2 s to the first load).

## Data (one run each, `score/run-round35.sh`)
- FRESH-B: the next 40 documents of UD English GUM train in the round 34 order (positions 41-80 by sha256 of the document id; ids in
  `fresh40b.ids.txt` 18132d3f…; heads file 36178009…; 12,192 gold mentions). Never scored by any arm.
- REUSED: UD English GUM test (rounds 33 and 34 ran on it; nothing was chosen on it).
- A LEAK TO KNOW ABOUT, found after round 34: `adapters/text/name-prior/eng.json` (the name ruling the presence rung applies) was built
  from GUM train. It is used by the read AND by the fold's he/she step, so on any GUM-train file both arms see it; it cannot favour
  one over the other by construction, but FRESH and FRESH-B are not clean for either arm's he/she binding. GUM test is not in GUM
  train: REUSED is the clean file for that step, and round 34's figures there (48.08 against 30.35) stand without this caveat.

## Hypotheses and what falsifies each (per-document paired bootstrap, 10,000 resamples, seed 33)
- H1, BETTER THAN ROUND 34: `trail-full` under round 35 minus `trail-full` under round 34 (the same documents, compact packed binary
  logs). HOLDS only if the 95% interval lies wholly above 0 on REUSED (the clean file) AND on FRESH-B.
- H2, STILL BETTER THAN THE READ: round 35 minus the read's best configuration, wholly above 0 on both.
- H3, THE LINKS ARE REAL: round 35 minus its permuted-links control, wholly above 0.
- H4, NOT SLOWER, NOT BIGGER: khora's two steps' wall seconds and the log's bytes under round 35 against round 34's on the same file,
  reported; the claim "the better encoding costs no steady speed" is FALSIFIED if round 35's seconds exceed round 34's by more than the
  one-time lexicon load measured above (2.2 s).

## Not claimed
Precision of a committed reading; any language but English; anything about the canonical read (untouched).
