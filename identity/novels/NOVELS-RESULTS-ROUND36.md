# NOVELS-RESULTS-ROUND36 — blocks the document declares, episodes the reader finds (one run on each held-out file, 2026-11-28)

Preregistration PREREG-ROUND36-BLOCKS-EPISODES.md (stamped); freeze FREEZE-ROUND36.md. Scorer lines and the per-document episode
figures: `identity/pronouns-multilingual/score/out/round36-test/` and `…-freshc/`. A mostly NEGATIVE round: two of its three
hypotheses are falsified.

## Coreference (official CorefUD scorer 4fd7b0e, CoNLL F1, head match, singletons ignored; compact packed binary logs)

| arm | REUSED (GUM test, clean) | FRESH-C (40 new GUM train documents) | DEV (not evidence) |
|---|---|---|---|
| the fold, round 35 | 52.65 | 50.06 | 54.75 |
| the fold, round 36 (I and you by the document's declared speaker turns) | 53.03 | 50.28 | 55.90 |

- **H1 (declared turns improve the reading): FALSIFIED.** Per document, round 36 minus round 35: REUSED +0.32, 95% bootstrap interval
  [-0.11, +0.82] (higher on 7, lower on 3, equal on 20 of 30); FRESH-C +0.18 [-0.16, +0.54] (7, 8, 25 of 40). Both intervals include 0.
  The +1.15 seen on dev did not carry: most documents declare no speaker turn, so the fold is unchanged on them, and where turns exist
  the gain is small and not reliable. Falsifier met as registered.

## Episodes (no gold for episodes; two external witnesses)

| | DEV (not evidence) | REUSED | FRESH-C |
|---|---|---|---|
| carry episodes: starts on a declared block start / random placement | 37.1% / 36.2% | 40.6% / 38.9% | 40.6% / 40.8% |
| per-document lift over random, points | -0.5 [-8.3, +7.2] | +6.0 [-1.5, +14.4] | +2.4 [-3.6, +9.2] |
| gold centre CONTINUES at carry-episode starts / elsewhere | 10.0% / 22.2% | 12.9% / 23.0% | 17.1% / 18.8% |
| per-document difference, points | -7.7 [-14.9, -0.0] | -10.7 [-16.4, -5.2] | -1.5 [-7.5, +4.7] |
| surprise episodes: on a block start / random | 32.2% / 32.8% | 34.8% / 35.7% | 34.6% / 39.7% |
| gold centre continues at surprise-episode starts / elsewhere | 13.3% / 20.5% | 24.3% / 20.9% | 25.2% / 18.0% |
| for comparison: gold centre continues at DECLARED block starts | 14.5% | 12.9% | 14.5% |

- **H2 (carry episodes begin where the gold centre does not continue): FALSIFIED.** It holds on REUSED ([-16.4, -5.2]) and fails on
  FRESH-C ([-7.5, +4.7]); the registration required both. The carry boundary is not a reliable witness of an attention shift.
- **H3 (episodes are not the declared blocks): HOLDS as expected.** The lift over random placement includes 0 on both files. What the
  reader finds by carry is not where the author breaks the text; about one block start in five is also an episode start, as chance gives.
- **Surprise episodes show nothing.** On neither held-out file do they fall on block starts more than chance, and on both the gold
  centre continues MORE often at their starts than elsewhere. Over the codec's lemmas, the surprise segmenter does not find discourse
  boundaries in this material.
- **The declared block is the steadier witness (reported, not registered).** The gold centre continues at 12.9% to 14.5% of declared
  block starts on all three files, against 18% to 23% elsewhere. No interval was computed for this.

## Cost
Round 36 is slower and bigger than round 35 for no reliable gain: khora's two steps 7.6 s against 6.4 s (REUSED) and 9.7 s against
7.6 s (FRESH-C), mostly the surprise segmenter's shuffles; the log 278,583 against 237,654 bytes and 392,913 against 329,408 (the
declared blocks and the episode boundaries).

## What stands, and what to do with it
- Built, tested, kept: the two NAMES and their separation (block: declared; episode: found), declared blocks carried with the marks,
  speakers by declared turn (off by default), `episodesByCarry`, `episodesBySurprise`, `blocksOfText`.
- Not to be switched on: `"speakers":"turn"` and `"episodes"` in the scored configuration. Round 35's configuration stays the fold's.
- Earlier, on dev: offering it/they only candidates of its own block or episode changed nothing (55.88, 55.84 against 55.90).
- What the round does show: the document's own blocks carry real signal (pronouns cross them at 15% where chance is 35%; names cross
  at 44%; the gold centre rarely continues across one), while neither blind finder reproduces them or the gold shifts reliably. The
  next attempt at episodes should start from the declared blocks and ask which adjacent blocks belong together and which block holds
  two episodes, with the gold centering transitions as the witness, and not try to find boundaries from nothing.
- Caveat on the terms: van Dijk and Grosz and Sidner are cited from memory; the sources were not re-read.

## After the round: two exploratory probes of "the change to the holograph" (GUM DEV only; not preregistered; not evidence)

The owner's direction after reading the above: measure the change to the holograph, so that an episode is where a change is more than
a difference that makes no difference to an observer that can learn. The repo already separates the two quantities
(`kernel/bayes-surprise.js`: surprisal, how unexpected; Bayesian surprise, how far belief moved), and round 36's surprise finder used
the first. Two quick probes of the second, each a boundary at a local peak at or above the 95% quantile of the same learner on the
shuffled sentence order (`identity/novels/round36-holograph-probe.mjs` holds the second; the first is described here):

| what is admitted per sentence | boundaries | on a declared block start / random | gold centre continues at starts / elsewhere |
|---|---|---|---|
| five facts (root's lemma and tense; subject's referent and person; object's referent), nothing fades | 61 | 34.4% / 34.7% | 19.7% / 20.1% |
| the same, fading over 8 sentences | 62 | 37.1% / 34.8% | 22.6% / 20.0% |
| who is mentioned (one slot over referents, one admission per mention), nothing fades | 68 | 32.4% / 33.8% | 20.6% / 20.1% |
| the same, fading over 16 and over 64 mentions | 45, 61 | 31.1% / 36.7%, 32.8% / 34.4% | 26.7% / 19.9%, 26.2% / 19.9% |

Every per-document interval includes 0. NEITHER PROBE FINDS ANYTHING, and neither is yet the idea. Both look for a one-sentence
spike, and a sum of bits over a sentence's mentions grows with the sentence's length. A learner absorbs a spike. What a learner cannot
absorb is a change of regime: after it, the old expectations keep failing and a fresh start keeps doing better. That is a comparison
over the sentences that FOLLOW a candidate boundary (the continuing observer against one restarted there), not a peak at it; it has
not been built. Stopping here on dev: two formulations tried, further tries on this file would be tuning.
