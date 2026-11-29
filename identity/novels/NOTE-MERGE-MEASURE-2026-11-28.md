# NOTE: the merged read and the canonical fold, measured after main (bdc2d92, chat-engine) was merged in

Stamp: 2026-11-28 (UTC). Code: branch `ccr-40ad7623-3d1ajm` at 7558dca (the merge of main bdc2d92). One command per split:
`identity/pronouns-multilingual/score/run-merge-measure.sh <key.heads.conllu> <split>`. Giver: the official CorefUD scorer
(`identity/givers/corefud-scorer`, ufal 4fd7b0e), CoNLL F1 = mean of MUC, B-cubed, CEAFe; head match, singletons ignored; every mention.
Intervals: `per-doc-conll.py`, paired per-document bootstrap of the mean difference (10,000 resamples of the 30 documents, seed 33),
2.5 and 97.5 percentiles. Not preregistered: this closes the "NOT RE-MEASURED" line the merge left in `eval/reading-baseline/CHANGES.md`;
it is a measurement of a merge, not a test of a hypothesis. The `out/` directories hold GUM text and are not committed.

Keys (sha256 prefix):
- GUM dev, `en_gum-ud-dev.heads.conllu`, a171dd27e2b1, 30 documents. Split: DEV (disclosed).
- GUM test, `en_gum-ud-test.heads.conllu`, fa5d7bd96997, 30 documents. Split: REUSED (it was the held-out file of rounds 33-35 and has been
  scored several times since; it is no longer held-out, and no number below is a held-out number).

Arms: read on = the merged door's read with the speaker rung on (the merged default); read off = `SPEAKERS=off` (the control);
fold canon = the canonical fold with its measured cut, the contraction prior (`FOLD_CLITICS=1 FOLD_LEXICON=1`, tag mcanon);
fold adapter = the same fold with main's adapter tokenizer (`FOLD_LEXICON=1`, tag madapter). Fold kinds as in round 35.

## GUM dev (DEV, disclosed; 2026-11-28; 7558dca; key a171dd27e2b1)

| arm | CoNLL F1 (whole file) | MUC R / P | mean of documents |
|---|---|---|---|
| read, speakers on | 29.50 | 27.36 / 81.37 | 26.64 |
| read, speakers off | 20.01 | 15.22 / 73.72 | 19.14 |
| fold canon (contraction prior) | 54.75 | 66.38 / 64.01 | 53.88 |
| fold adapter (main's tokenizer) | 54.67 | 66.41 / 63.66 | 53.80 |

| paired difference (per document, n = 30) | mean | 95% interval | higher / lower / equal |
|---|---|---|---|
| read on minus read off | +7.50 | [+4.28, +11.15] | 20 / 2 / 8 |
| fold adapter minus fold canon | -0.08 | [-0.23, +0.05] | 5 / 10 / 15 |
| fold canon minus read on | +27.25 | [+22.68, +31.97] | 30 / 0 / 0 |

The dev script was run twice (the first run was cut off before the per-document step). The four whole-file scorer outputs of the second
run are byte-identical to the first run's.

## GUM test (REUSED; 2026-11-28; 7558dca; key fa5d7bd96997; one run)

| arm | CoNLL F1 (whole file) | MUC R / P | mean of documents |
|---|---|---|---|
| read, speakers on | 30.34 | 27.50 / 73.54 | 28.08 |
| read, speakers off | 24.36 | 19.59 / 67.36 | 22.49 |
| fold canon (contraction prior) | 52.59 | 65.74 / 58.93 | 52.08 |
| fold adapter (main's tokenizer) | 52.58 | 65.77 / 58.94 | 52.06 |

| paired difference (per document, n = 30) | mean | 95% interval | higher / lower / equal |
|---|---|---|---|
| read on minus read off | +5.59 | [+2.64, +9.32] | 19 / 0 / 11 |
| fold adapter minus fold canon | -0.02 | [-0.14, +0.10] | 4 / 4 / 22 |
| fold canon minus read on | +24.00 | [+19.09, +28.88] | 29 / 1 / 0 |

## What this says

- Did the merge change the read with speakers off, relative to round 33 (19.98 dev, 24.37 test, before the merge)? Barely: 20.01 on dev
  (+0.03) and 24.36 on test (-0.01), whole-file CoNLL, one run each. No interval was computed for this comparison (the pre-merge
  per-document outputs were not re-made), so it is stated as two small differences of opposite sign, not as "unchanged". They are new rows,
  not the round 33 numbers under the same name.
- The speaker rung, on by default after the merge, is what moved the read: +7.50 [+4.28, +11.15] per document on dev and
  +5.59 [+2.64, +9.32] on test (reused); both intervals exclude zero. On test no document went down.
- Is the adapter tokenizer distinguishable from the contraction-prior cut? No. Dev -0.08 [-0.23, +0.05], test (reused) -0.02
  [-0.14, +0.10]: both intervals include zero, and on test the documents split 4 higher, 4 lower, 22 equal. This is a negative result for
  either cut being better on this giver. Falsifier: a paired per-document interval on a fresh file that excludes zero. The canonical fold
  keeps the contraction-prior cut because it is the one already measured (rounds 34-35), not because this run prefers it.
- The fold stays far above the read with speakers on: +27.25 [+22.68, +31.97] dev, +24.00 [+19.09, +28.88] test (reused). One test
  document scores lower under the fold.
- Against the pre-merge figures recorded for rounds 34-35 on the same test file (fold 52.65, read with speakers 30.35): the merged tree
  gives 52.59 and 30.34. Again new rows; no interval for the before/after difference.

## Not measured

LitBank and the other languages on the merged tree; any fresh (unread) file; the before/after merge difference with an interval.
