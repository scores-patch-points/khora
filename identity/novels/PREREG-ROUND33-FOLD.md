# PREREG-ROUND33 — encode at read time, bind at fold time (written before any run of the fold arms on the scored file)

## The claim under test (the owner's, 2026-11-28)
"As things get smarter, they should get more efficient." The read should not pull everything forward: reading ENCODES (the codec's rows,
each with its address); who a mention is gets decided LATER, by a fold over those marks: khora nominates the named beings from the rows,
janus lists every candidate a pronoun could bind to and picks none, penelope commits or holds. The fold never scans the text and never
matches a spelling.

## What is built (frozen with this file; hashes in FREEZE-ROUND33.md)
- `native/the-fold/reading-pack.mjs`: the reading's rows packed as marks (labels, heads, addresses; no token text).
- `native/the-fold/fold-coref.mjs` `beingsFromRows`: named beings from rows (PROPN runs; one name one being on the codec's lemmas; a
  name that fits two beings is held open, not joined).
- janus `native/organs/binding-evidence.mjs` `bindingsOf` (unchanged, window as it declares: 3 sentences) and penelope
  `organs/anaphor-commit.mjs` `decide` (unchanged). Only he/she-class pronouns (the row's own Gender=Masc|Fem) are offered, the class the
  read's rung binds. A pronoun counts as a mention only if penelope COMMITS it.
- The writer `identity/pronouns-multilingual/score/predict-corefud.mjs` gained `COREFUD_FILE` and `ARM`; `fra/lib-corefud.mjs` reads any
  entity id; `score/per-doc-conll.py`, `score/run-round33.sh`, `identity/novels/round33-scaling.mjs` are new.

## Data and giver
- Scored file: UD English GUM, dev, master (sha256 ed955aa3…c7ce), with each mention's head written by udapi 0.5.2 `corefud.MoveHead`
  into the CorefUD column layout (sha256 a171dd27…b6b3). 30 documents, 7,909 gold mentions. Split: DEV. It is NOT the CorefUD 1.3 file
  of rounds 24 and 30, so every number here is a new row and is not compared with 19.62 or 29.18.
- Sighted status: the canonical read was tuned on other GUM material and scored on CorefUD-GUM dev before; the fold organs have never been
  run on this file. Format self-test done before this file was stamped: gold written as system scores 99.65 (the shortfall is English
  multiword tokens, the same for every arm). No fold arm has been scored.
- Giver: the official CorefUD scorer (`identity/givers/corefud-scorer`, 4fd7b0e), CoNLL F1, head match, singletons ignored.
- The parser the marks come from: `ud-parser-eng-ewt` (trained on EWT, not on GUM), on khora's own tokens, not gold tokens.

## Arms (one run each, `score/run-round33.sh`)
- `read`: the canonical door's cast and its pronoun guess (what rounds 24-30 scored).
- `read-names`: that cast alone (the control for names).
- `fold-names`: nothing read by the door; marks -> `beingsFromRows`.
- `fold`: `fold-names` plus the pronouns penelope commits.

## Hypotheses and what falsifies each
- H1, names from marks reproduce the read's names. Measure: per-document CoNLL, paired, `fold-names` minus `read-names`; bootstrap over
  the 30 documents (10,000 resamples, seed 33), 95% interval. FALSIFIED if the interval lies wholly below 0: then the encoding or the
  fold loses evidence the read uses for names.
- H2, the fold with penelope's commits reproduces the read's whole score. Same measure, `fold` minus `read`. FALSIFIED if the interval
  lies wholly below 0. Stated expectation, before the run: H2 WILL be falsified, because penelope commits only when exactly one candidate
  survives and never by activation, while the read's guess answers every pronoun. The commit counts (committed, held, new) are reported.
- H3, the cost. (a) On the scored file, characters per millisecond of each arm (reported). (b) On one long Zenodotus document
  (`identity/novels/round33-scaling.mjs`, prefixes of 160,000 / 320,000 / 640,000 characters): the doubling exponent of encode-plus-fold
  and of the canonical read. FALSIFIED if the encode-plus-fold exponent is not below the read's on the same prefixes in the same run.
  (c) The marks' size as a share of the text's characters (reported; no threshold).
- Every result, including a falsified hypothesis, is recorded in NOVELS-RESULTS-ROUND33.md with the scorer's own lines.

## What is not claimed
- No claim about pronouns other than he/she-class, descriptions, or first and second person: the fold arms do not nominate them here.
- No precision figure for penelope's commits: the scorer gives none for a mention kind; the mention-kind mix of the key is printed.
- Nothing is wired into the canonical read; the reading baseline is untouched.
