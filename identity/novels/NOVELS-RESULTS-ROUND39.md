# NOVELS-RESULTS-ROUND39 — penelope's weighing of he/she pronouns against the fold's guess (one run, 2026-11-28)

Preregistration PREREG-ROUND39-WEIGH.md 94141a14… (2026-11-28T22:44:13Z); freeze FREEZE-ROUND39.md (khora 090d6b6, janus 9ab8560,
penelope 2fd9f0f, pharos 52aacce local). File: UD English GUM test, 30 documents, heads fa5d7bd9…. Split: REUSED FILE, first run
of this measure and arm. One run; no deviation.

295 he/she pronouns with a gold mention at their span.

| arm | right | of 295 | against the fold: better / worse | exact sign test |
|---|---|---|---|---|
| the fold's guess (presence rung) | 155 | 52.5% | | |
| weighing, all layers and trials | 157 | 53.2% | 49 / 47 | p = 0.919 |
| control: everything but salience | 114 | 38.6% | 39 / 80 | |
| salience only | 117 | 39.7% | 41 / 79 | |
| salience + name gender | 105 | 35.6% | 32 / 82 | |
| salience + person-kind | 155 | 52.5% | 47 / 47 | |

CoNLL F1 (official scorer): fold 52.59; weighing 52.09; per document, weighing minus fold: mean -0.52, 95% interval
[-1.34, +0.15]; higher on 6, lower on 9, equal on 15.

- **H1 (pronoun choice): FALSIFIED.** 49 better against 47 worse, p = 0.919. On dev it had been 59 against 35 (p = 0.017, one of
  five arms looked at). The dev gain did not transfer.
- **H2 (no harm to the whole): NOT FALSIFIED.** The interval includes zero; the mean is below it.
- **H3 (stands-alone means something): FALSIFIED, as expected.** stands-alone right 10 of 22; stands-among 147 of 265. When she
  says the only one left standing she is right LESS often. The two trials knock out the right candidate, or leave a wrong one
  alone, as often as not.
- **Control: holds.** Everything but salience is right on 114, below the weighing's 157: the layers do change the choice.

What else the run shows (reported, not hypotheses):
- **The ceiling moved.** The gold entity was among janus's candidates for 189 of 295 (64.1%); on dev it was 215 of 277 (77.6%).
  More than a third of these pronouns cannot be answered right by ANY choice among the candidates listed.
- **Choosing a common noun is the loss.** When the weighing chose a common noun it was right 21 of 112 times (18.8%); when it
  chose a name, 136 of 175 (77.7%). On dev the same two figures were 56 of 128 and 103 of 146.
- **No single giver helps alone on either file;** salience alone and salience with name gender are well below the fold's guess.

## What this says
The rows now hand over to each other as ruled, and it buys nothing on unseen text. Two causes are measured, not guessed:
(1) candidates: for 36% of pronouns the right referent is not among those listed (a window of three sentences, names and nouns
only: earlier pronoun chains, speakers and referents further back are missing); (2) admitting common nouns as candidates lets in
far more wrong ones than right ones, and the person-kind counts do not separate them well enough.
Negative results to keep: a combination chosen on dev (five arms looked at) lost its gain on the confirmation file; "stands-alone"
as built is not evidence.

Falsifier of the next attempt: the same count on GUM documents not used for this, with the share of pronouns whose gold entity is
among the candidates reported first; a change to the choice is not tested until that share is above the fold's own right rate
by a margin the run can show.
