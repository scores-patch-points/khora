# NOVELS-RESULTS-ROUND40 — the observer's cheap layer against the fold's guess (one run each, 2026-11-28)

Preregistration PREREG-ROUND40-FOCUS.md 3767c287… (2026-11-28T23:03:40Z); freeze FREEZE-ROUND40.md (khora d985359). One run on each file.
Scorer output lines: `identity/pronouns-multilingual/score/out/round40/` (counts) and, git-ignored, `…/GUMUD-train-fresh40b-fold-ref-r40fold` and `…-r40focus`.

**What was run.** For he/she pronouns with a gold mention at their span: the fold's guess (the presence rung); focus=subject (a pronoun POINTS at the one candidate that stands after janus's trials, is not set aside by name gender or by a noun's person counts, and was the subject of this sentence so far or the one before; otherwise the fold's guess stands); focus=object (the control). Gold read only to score.

## PRIMARY: LitBank, original annotation, 100 books (first ~2,000 words each); split NOT READ for this hypothesis
Key: litbank-all.coref.conllu sha256 f4ff157f… (built by `litbank-to-conllu.mjs` from github.com/dbamman/litbank 3e50db0; NOT the CorefUD 1.3 English-LitBank of rounds 24 and 30, which this machine cannot fetch; no gold heads, so no official scorer here). 7,800 he/she pronouns with a gold mention.

| arm | right | of 7,800 | against the fold: better / worse | exact two-sided sign test |
|---|---|---|---|---|
| the fold's guess | 2,856 | 36.6% | | |
| focus=subject | 3,016 | 38.7% | 643 / 483 | p = 2.1e-6 |
| focus=object (control) | 2,254 | 28.9% | 95 / 697 | p = 6e-114 (worse) |

POINTED (exactly one candidate in focus): 4,111 of 7,800 (52.7%); pointing right 1,703 (41.4%), the fold's guess on those same pronouns right 1,543 (37.5%).

## SECONDARY: GUM train fresh40b (40 documents; GUM TRAIN, so the name and person priors saw these documents)
315 he/she pronouns with a gold mention: fold right 156 (49.5%); focus=subject 185 (58.7%), better 36, worse 7, p = 9.0e-6; control 121 (38.4%), better 3, worse 38. POINTED 179 of 315: pointing right 123, the fold's guess on those 94.
Official scorer (CoNLL F1, head match, singletons ignored), whole file: fold 53.36, focus 53.47. Paired per document, focus minus fold: mean +0.16, 95% interval [-0.02, +0.39], higher on 10, lower on 7, equal on 23 of 40.

## Hypotheses
- **H1 (pronoun choice on unseen novels): HOLDS.** better 643 > worse 483, p = 2.1e-6.
- **H2 (the pointed group): HOLDS.** 1,703 right against the fold's 1,543 on the same 4,111 pronouns.
- **H3 (control must do worse): HOLDS.** 2,254 against the fold's 2,856, and a wrong notion of focus (the object) loses on every file.
- **H4 (no harm to the whole): NOT FALSIFIED.** The interval [-0.02, +0.39] is not wholly below zero; the mean is +0.16. The gain is not shown on the whole-document score either: it is within noise.
- Reported: H1's count replicates on fresh40b (36 against 7).

## What this says, and what it does not
The idea is real. On novels the fold never saw, a pronoun that has exactly one person in focus does better by pointing than by the fold's guess, and a wrong notion of focus does worse, so the gain is about subject focus and not about adding a rule. It holds on three files (dev, fresh40 in direction, fresh40b) and on the unseen novels.
It is small, and the base is low. On LitBank the fold gets 36.6% of he/she pronouns right and the rule 38.7%: +160 pronouns of 7,800. The pointing is right only 41.4% of the time when it points. On GUM the whole-document score moves by +0.16 CoNLL. Novels are the harder case: the right referent is often a person who is never named, so the cheap layer's one candidate in focus is frequently the wrong one. The cheap layer is a floor, not a solution; the escalation to deeper layers is where the remaining pronouns are.

## Deviations (logged, none hidden)
1. The first version of the sign test in `round40-focus-count.mjs` overflowed to NaN on the 1,126 non-tied LitBank pairs. The counts were not affected; the exact p-values above were computed from the same counts with exact integer arithmetic, and the script was then changed to do the same. A change to the script after the freeze.
2. The LitBank key is built from the original annotation, not the CorefUD copy the earlier rounds used; the official scorer was therefore not run on LitBank. A CorefUD LitBank key would give a CoNLL figure on the same file the earlier rounds scored.

## Ledger
Claims preregistered with a falsifier before the run: four. Held: three; the fourth was not falsified. Dev and second-look files had shown the direction (dev p = 0.013; fresh40 p = 0.229, not significant), and the confirmation did not need the second look to agree.
