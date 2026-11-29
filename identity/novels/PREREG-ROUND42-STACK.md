# PREREG-ROUND42-STACK — the giver's order and the person gate, alone and stacked, on unseen novels

Written 2026-11-29 after the colony's explore-data work (identity/novels/ants/TRAIL.jsonl) and before any run on the sealed file.

## The claim
In NOVELS, for he/she pronouns, two small rules improve on the observer's cheap layer (a pronoun POINTS at the one candidate in focus that stands after trials and defaults; otherwise the fold's guess stands: round 40) and improve more when stacked:
- **ORDER** (ant-gender V2, survived soldier-gender): the name-gender giver strikes no name; among candidates in focus it ORDERS them (agree with the pronoun's gender class, then silent, then disagree) and the pronoun points at the top one when exactly one tops. The owner's ruling: name gender is a revisable claim, a layer, never a strike.
- **GATE** (ant-gate V1, broken in part: LitBank-only): a pointing at a COMMON NOUN with no person count in native/adapters/text/name-prior/eng.json (GUM TRAIN counts, person count > 0 is the declared dial) is withheld and the fold's guess stands; a name always passes.
- **STACK**: ORDER first, then GATE on the single candidate that results.
It is a claim about NOVELS only. It makes no claim about GUM; GUM showed these two rules flat on the explore files, and the explanation (GUM's gender strikes are almost never false) is a reading, not a result.
Code: identity/pronouns-multilingual/score/weigh-arm.mjs (weighPronouns with per-call focus, order, gate); scorer identity/novels/round42-stack-count.mjs (one process, one reading per document, every arm and control on the same reading; scoring as round 40: a pronoun with a gold mention at its span is RIGHT when the chosen referent's spans are, by majority, gold mentions of the pronoun's entity).

## What was seen (explore; exploratory; the stack was looked at ONCE, after the components were reproduced)
LitBank explore half (55 books, 4,301 he/she pronouns): fold 1,635; cheap 1,726; ORDER 1,798; GATE 1,810; STACK 1,880 (better than cheap 290, worse 136); inverted order 1,477; random order (seeds 1..5) mean 1,564.2; random gate 1,721; STACK with the random gate 1,792; STACK with random order (mean of seeds 1..5) 1,737. GUM dev (277): fold 135, cheap 153, ORDER 152, GATE 152, STACK 151 (flat). The plumbing reproduces the ants' and the soldier's component numbers exactly.

## The confirmation files
PRIMARY: the SEALED LitBank half: 45 books of the 100 in litbank-all.coref.conllu (github.com/dbamman/litbank 3e50db0, converted by litbank-to-conllu.mjs), selected by litbank-split.mjs (sha256 of the book id, first hex digit odd; the rule was fixed before any book's pronouns were looked at); written to /home/user/data/litbank-raw/private/litbank-sealed.conllu, sha256 50d0915d5cc13919008ece166d9b5561eae8baacae7560727091401af32a8d31. Split label: NOT READ for this hypothesis (no pronoun count, no run, no look; its books were part of the round 40 whole-set run for ONE other hypothesis, the cheap layer). Disclosures: the name-gender chain's corpus layer is silently absent (filename bug, corpus-eng.json against corpus-en.json); the person counts come from GUM TRAIN; the fold's dials were developed with CorefUD LitBank dev in view.
SECONDARY (no-harm check): GUM train fresh40b (40 documents, key sha256 361780098de380f143c3f5cd6eb5cd1058fc0cf6cd70261f237665ffb08d9ddf). Label: GUM TRAIN, the documents the person counts and the name prior were compiled from (levels flattered); REUSED for round 40 (the cheap layer), FIRST run of ORDER, GATE and STACK on it.

## Hypotheses, one run each, each with what falsifies it (exact two-sided sign tests on paired per-pronoun better/worse)
- **H1 (the stack beats the cheap layer on unseen novels).** FALSIFIED if STACK better <= worse against the cheap layer, or p >= 0.05.
- **H2 (ORDER replicates).** FALSIFIED if ORDER better <= worse against the cheap layer, or p >= 0.05.
- **H3 (GATE replicates).** FALSIFIED if GATE better <= worse against the cheap layer, or p >= 0.05.
- **H4 (the parts add).** STACK better than ORDER alone AND better than GATE alone (each better > worse, p < 0.05). FALSIFIED if either fails.
- **H5 (the controls must do worse).** (a) ORDER beats the inverted order and beats the random order for EACH of seeds 1..5; (b) GATE beats the random gate (the same number withheld per document, drawn at random among the pointings); (c) STACK beats the stack with the random gate and the stack with random order for EACH of seeds 1..5. Each at better > worse, p < 0.05. FALSIFIED if any one fails: then that component's reading is void.
- **H6 (no harm on GUM, secondary).** On fresh40b, STACK against the cheap layer: FALSIFIED if worse > better with p < 0.05. (Not a claim of gain.)
- **H7 (no harm to the whole document, secondary).** On fresh40b with the official CorefUD scorer (CoNLL F1, head match, singletons ignored), per-document paired (10,000 resamples, seed 33), STACK minus the fold: FALSIFIED if the 95% interval lies wholly below zero. Run: ARM=fold-ref with FOLD_FOCUS=subject CLASS_ARM=v2 FOLD_GATE=counts FOLD_WEIGH=1 WEIGH_LAYERS=gender,person,hyper,trials against the same arm without FOLD_WEIGH, canonical kinds and codec, per identity/novels/FREEZE-ROUND40.md.
Reported, not hypotheses: pointed counts, how many pointings the gate withheld and how many of those were right, right counts of every arm and control, per file.

## What would change the plan
If H1 is falsified the explore gain was a LitBank-explore artefact (the ledger: gains seen on explore and tested on unseen data survived 5 of 8 times; dev-only 3 of 20) and the pair goes back to the drawing board. If H1 holds and H5 fails for a component, that component's mechanism is not what was claimed. A claim that survives is a claim about novels, with the person counts and the giver as its givers.

## Freeze
Code frozen at the khora commit that adds this file; FREEZE-ROUND42.md names it with the other heads. No change between the freeze and the run; a slip is logged as a deviation.
