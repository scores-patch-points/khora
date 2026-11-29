# PREREG-ROUND39-WEIGH — penelope's weighing of he/she pronouns over janus's geometry, against the fold's guess

Written 2026-11-28 after the DEV look below and before any run on the confirmation file.

## What is tested
The measuring arm `identity/pronouns-multilingual/score/weigh-arm.mjs` with ALL layers and trials (salience prior; name-gender
chain at 68 of 77; person-kind counts from GUM train; the hyperlexicon person layer; trials number-mismatch and
disjoint-reference), over janus `binding-evidence.mjs` `slots` and penelope `organs/anaphor-weigh.mjs` (GL-AW-01), replacing the
canonical fold's guess (the presence rung) for he/she pronouns. Nothing else in the canonical fold changes.

## What was seen on DEV (disclosed; UD English GUM dev, 30 documents; `round39-pronoun-count.mjs`; five arms were looked at)
277 he/she pronouns with a gold mention at their span. The fold's guess right on 135 (48.7%). All layers: 159 (57.4%); better on
59, worse on 35 (exact sign test p = 0.017, one of five arms looked at, so not a result). Salience alone 112; salience and gender
108; salience and person-kind 149; everything but salience 75. The gold entity was among janus's candidates for 215 (77.6%): the
ceiling of any choice. When she said stands-alone she was right 5 of 12 times; stands-among 154 of 262. CoNLL F1 54.75 -> 55.07.

## The confirmation file
UD English GUM test, 30 documents, heads fa5d7bd9… (`/home/user/data/gum-corefud/en_gum-ud-test.heads.conllu`). Split label:
REUSED FILE (scored for CoNLL in rounds 33 to 35 and the merge measurement), FIRST RUN OF THIS MEASURE AND THIS ARM on it. It is
chosen over the unused GUM train documents because the person-kind counts and the name prior were compiled from all of GUM train.

## Hypotheses, each with what falsifies it (one run)
- **H1 (pronoun choice).** On he/she pronouns with a gold mention at their span, the weighing is right on more than the fold's
  guess. FALSIFIED if better <= worse, or the exact two-sided sign test on (better, worse) gives p >= 0.05.
- **H2 (no harm to the whole).** CoNLL F1 (official scorer, head match, singletons ignored) with the weighing is not below the
  canonical fold's: paired per document (10,000 resamples, seed 33), FALSIFIED if the 95% interval of weighing minus fold lies
  wholly below zero.
- **H3 (her strongest word means something).** stands-alone is right more often than stands-among. On dev it was not (5 of 12
  against 154 of 262), so this is registered expecting it to FAIL; it is FALSIFIED if the stands-alone rate is not above the
  stands-among rate, and with fewer than 20 stands-alone cases it is reported as UNDECIDED whatever the rates.
- **Control (must do worse).** Everything but salience (the arm that was worst on dev) is right on fewer pronouns than the
  weighing. If it is not, the layers are not doing what is claimed and H1's reading is void.
Also reported, not hypotheses: the share with the gold entity among the candidates; right when a name was chosen and when a
common noun was chosen; the single-layer arms.

## Freeze
The code is frozen at the commit that adds this file and `FREEZE-ROUND39.md` names the three heads. No change between the freeze
and the run; a slip is logged as a deviation.
