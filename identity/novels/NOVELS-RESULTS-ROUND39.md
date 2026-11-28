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

# ADDENDUM-1 — a measurement bug in the "ceiling", found the same day (2026-11-28)

**What was wrong.** The figure "gold entity among the candidates" (77.6% dev, 64.1% test) and the sentence "for 36% of pronouns the
right referent is not among those listed" were computed from the fold's referent list. A common noun met once is a candidate for
the weighing but is not in that list unless it is chosen, so its mentions were not counted, and the ceiling was too low.
`weigh-arm.mjs` now records every candidate's own mentions in its trace (`candidateSpans`), and `round39-pronoun-count.mjs` and
`round39-ceiling.mjs` read those.

**Corrected (UD English GUM, one run each, exploratory; the arm and the test file are the ones above):**

| | DEV | TEST (reused) |
|---|---|---|
| he/she pronouns with a gold mention | 277 | 295 |
| gold entity among the candidates, before | 215 (77.6%) | 189 (64.1%) |
| gold entity among the candidates, corrected | 220 (79.4%) | 213 (72.2%) |
| the weighing right | 159 | 157 |
| the fold's guess right | 135 | 155 |

**What stands and what does not.** H1, H2, H3 and the control are unaffected: they count the CHOSEN referent, and a chosen noun is
added to the list with its mentions. What is withdrawn is the reading "more than a third of these pronouns cannot be answered by
any choice": it is 28% on test (82 of 295) and 21% on dev. The second cause stated above (common nouns admitted as candidates
let in more wrong than right) rests on the chosen-referent counts and stands.

**Where the pronouns with no right candidate go (test, 82; classes from the reader's rows, gold read only to classify):**
45 have a he/she pronoun as the entity's nearest earlier mention and that pronoun's referent is not a candidate (a pronoun chain
that never reached a name); 27 of the 82 have no earlier mention the fold admitted at all (the entity first appears as a phrase
such as "this guy in his fifties" or "the younger John Edleston"); 6 have no earlier mention; the rest lie 3 to 15 sentences back,
beyond janus's window of 2.

**What it leaves, and the order I would take it in.** Of the 213 pronouns whose right referent IS listed, 157 are chosen right, so
56 are chosen wrong with the right one on the table (a choice problem); 82 cannot be right (a listing problem: khora admits too few
referents, mostly a pronoun that opens a chain with no name before it, and singly mentioned person phrases). The listing problem is
khora's row and must be fixed there; no weighing in penelope's row can answer a pronoun whose referent was never listed.
Falsifier for a listing change: the share of he/she pronouns whose gold entity is among the candidates, on GUM documents not used
here, rises above 72.2% with the choice unchanged.
