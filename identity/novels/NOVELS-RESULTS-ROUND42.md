# NOVELS-RESULTS-ROUND42 — the giver's order and the person gate, alone and stacked, on unseen novels (one run each, 2026-11-29)

Preregistration PREREG-ROUND42-STACK.md e768b563… (2026-11-29T00:09:07Z); freeze FREEZE-ROUND42.md (khora c6f9e31; janus 9ab8560, penelope 24c00f5, pharos 52aacce local). One run per file; no deviation. Counts and per-arm outputs: `identity/pronouns-multilingual/score/out/round42/` (`sealed-litbank.json`, `fresh40b.json`; the scorer outputs of the whole-document arms hold GUM text and are git-ignored).
Exact sign tests are computed from the counts with integer arithmetic (the script rounds to 6 places, so it prints "0" for anything below 5e-7).

## PRIMARY: the SEALED LitBank half (45 books; key sha256 50d0915d…; NOT READ for this hypothesis before this run), 3,499 he/she pronouns with a gold mention

| arm | right | of 3,499 |
|---|---|---|
| the fold's guess | 1,221 | 34.9% |
| cheap layer (round 40) | 1,290 | 36.9% |
| ORDER | 1,351 | 38.6% |
| GATE | 1,355 | 38.7% |
| **STACK** | **1,413** | **40.4%** |
| controls: inverted order | 1,049 | 30.0% |
| random order (mean of seeds 1..5) | 1,142.8 | 32.7% |
| random gate (same number withheld per document) | 1,307 | 37.4% |
| STACK with the random gate | 1,372 | 39.2% |
| STACK with random order (mean of seeds 1..5) | 1,271.8 | 36.3% |

Paired better / worse (exact two-sided sign test):

| comparison | better / worse | p |
|---|---|---|
| STACK vs cheap | 181 / 58 | 6.6e-16 |
| ORDER vs cheap | 91 / 30 | 2.5e-08 |
| GATE vs cheap | 92 / 27 | 1.7e-09 |
| STACK vs ORDER | 91 / 29 | 1.2e-08 |
| STACK vs GATE | 89 / 31 | 1.1e-07 |
| ORDER vs inverted order | 327 / 25 | 2.9e-68 |
| ORDER vs random order, seeds 1..5 | 242/26, 229/19, 228/20, 210/18, 235/20 | all below 1e-41 |
| GATE vs random gate | 79 / 31 | 5.3e-06 |
| STACK vs STACK with the random gate | 103 / 62 | 0.0018 |
| STACK vs STACK with random order, seeds 1..5 | 160/22, 176/23, 164/17, 154/19, 149/16 | all below 1e-26 |
| STACK vs fold | 310 / 118 | 5.7e-21 |

The gate withheld 171 pointings (GATE) and 173 (STACK); of the withheld pointings 28 were right (16.4%). STACK points at 2,200 pronouns against the cheap layer's 1,862.

## SECONDARY: GUM train fresh40b (key sha256 36178009…; GUM TRAIN: the person counts and the name prior were compiled from these documents, so levels are flattered; REUSED for round 40, first run of these arms), 315 pronouns
fold 156; cheap 185; ORDER 189; GATE 189; STACK 193; inverted 155; random order mean 173.4. STACK vs cheap 9 / 1 (p = 0.021); ORDER vs cheap 4 / 0 (p = 0.125); GATE vs cheap 5 / 1 (p = 0.22); STACK vs STACK with random gate 3 / 1 (p = 0.63).
Official scorer (CoNLL F1, head match, singletons ignored), whole file: fold 53.36 (the round 40 value, reproduced), STACK 53.54. Paired per document, STACK minus fold: mean +0.25, 95% interval [+0.07, +0.50], higher on 12, lower on 4, equal on 24 of 40.

## Hypotheses
- **H1 (the stack beats the cheap layer on unseen novels): HOLDS.** 181 better against 58 worse.
- **H2 (ORDER replicates): HOLDS.** 91 / 30.
- **H3 (GATE replicates): HOLDS.** 92 / 27.
- **H4 (the parts add): HOLDS.** STACK is above ORDER alone (91 / 29) and above GATE alone (89 / 31).
- **H5 (the controls do worse): HOLDS for every control.** ORDER beats the inverted order and each of the five random orders; GATE beats the random gate (79 / 31); STACK beats the stack with the random gate (103 / 62) and with each of five random orders. The weakest margin is the random gate under the stack (p = 0.0018), which is the part of the gate's gain that depends on WHICH pointings are withheld rather than how many.
- **H6 (no harm on GUM): NOT FALSIFIED.** STACK is above the cheap layer on fresh40b (9 / 1, p = 0.021); not a claim of gain.
- **H7 (no harm to the whole document): NOT FALSIFIED.** The interval [+0.07, +0.50] lies above zero.

## What this says, and what it does not
- **It confirms the claim as stated, on unseen novels, against every control.** The explore half and the sealed half agree closely in size: STACK minus the cheap layer is +154 of 4,301 (3.6 points) on explore and +123 of 3,499 (3.5 points) on sealed; ORDER +72 (1.7) and +61 (1.7); GATE +84 (2.0) and +65 (1.9). The preregistered controls, which were the soldiers' attacks, hold too.
- **The absolute level is still low.** The best arm is right on 40.4% of he/she pronouns on novels (the fold 34.9%, the cheap layer 36.9%), so about three in five are still wrong. This is a measured improvement of about 5.5 points over the fold on novels, not a solution; the bar is 94.
- **It is a claim about novels.** On the GUM files the components were flat on dev and small on fresh40b (+0.25 CoNLL, interval above zero but a quarter of a point on a train file). The two rules repair false strikes that GUM's text hardly produces.
- **What it does not isolate.** Which of the name-gender chain's layers carries the order was not preregistered here (the soldier's split on the explore half had the Wikidata snapshot with the largest lift). The chain's corpus layer is silently absent (a filename bug), so the giver measured is the dictionary, the title list and the snapshot. The person counts are GUM-train counts, applied to novels.
- **Not done:** the stack in Penelope's row. Everything here ran in khora's measuring arm; the order is a giver's weighing and belongs in her weighing organ, the gate is a trial-or-layer question (a pointing at a thing with no person count is withheld: by the owner's ruling a giver's claim weighs and never strikes, so the gate, as built, is a strike by a giver and is the next thing to convert).

## Falsifier of the next step
The conversion of the gate to a weighed layer in Penelope's organ (GL-AW-01) must keep STACK's sealed-half advantage over the cheap layer (the same 3,499 pronouns, fresh seeds for the controls): fewer than 90% of the 123 right answers kept, or the gate's weighed form not beating its random control, falsifies the conversion.

# ERRATUM-1 (2026-11-29): the corpus layer of the gender chain is not "silently absent", and its absence protects this result
The disclosure in PREREG-ROUND42-STACK.md and the limits above called the gender chain's corpus layer "silently absent (a filename bug)". That was wrong in two ways. (1) It is not silent: `genderPriorChainFor("eng").layers` reports `corpus: "absent: name-gender/corpus-eng.json"`. (2) It is not simply a bug: `native/adapters/text/name-gender/corpus-en.json` was built from the bound pronouns of Dracula, Emma, Treasure Island and War and Peace, and three of them are LitBank books (`120_treasure_island`, `158_emma`, `345_dracula`). Had the layer loaded, a table made from those books' own pronouns would have fed their gender answers and could have flattered the novel measurements (rounds 40 and 42, explore and sealed halves alike). Which half holds each of the three was not checked. The giver measured in rounds 40 and 42 is therefore the dictionary, the title list and the Wikidata snapshot only, as the results say; no number above changes. The layer stays off; the hazard is now in khora's `CLAUDE.md` known traps.
