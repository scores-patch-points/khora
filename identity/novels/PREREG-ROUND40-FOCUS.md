# PREREG-ROUND40-FOCUS — the observer's cheap layer: a he/she pronoun points at the one candidate in focus

Written 2026-11-28 after the DEV and SECOND-LOOK numbers below and before any run on the confirmation files.

## The idea (the owner's ruling, 2026-11-28)
"Make it all work the way a person does, not so it mimics a person, but because that is what the writer expects the observer to do."
A writer's "he" promises that, reading with ordinary means, the observer lands on exactly one person. The cheap layer: of the
candidates janus lists (names and nouns mentioned in the last two sentences), keep those that stand after janus's trials (number
of the marks; two arguments of one verb are not one), set aside those that any reader's defaults rule out (a name of the other
gender class by the name-gender chain; a head noun that is mostly not a person by GUM-train counts: at least 5 seen and one side
at least twice the other, a declared dial that defines the reference), and keep those that were the SUBJECT of this sentence so
far or of the one before (its focus). Exactly one left: the pronoun POINTS at it. Otherwise the fold's own guess stands, unchanged.
Code: `identity/pronouns-multilingual/score/weigh-arm.mjs` with `FOLD_FOCUS=subject`, layers `gender,person,hyper,trials`; the
scorer of pronouns `identity/novels/round40-focus-count.mjs`. CONTROL (a wrong notion of focus): the same rule with OBJECT.
Not tested here: the weighing by givers, the salience prior, any listing change.

## What was seen (design files, already looked at; exploratory)
GUM dev (30 documents, disclosed): the fold's guess right on 135 of 277 he/she pronouns; subject focus 153 (better 33, worse 15,
p = 0.013); POINTED 152, pointing right 93, the fold's guess on those 75; control (object) 123 (better 5, worse 17).
GUM train fresh40 (40 documents, second look): fold 134 of 288; subject focus 142 (better 21, worse 13, p = 0.229); POINTED 154,
right 92 against the fold's 84; control 112 (better 1, worse 23). The groups and the layer set were chosen after looking at these.

## Confirmation files
PRIMARY: the original LitBank coreference (github.com/dbamman/litbank at 3e50db0, `coref/conll` with `original/`), 100 books, the
first ~2,000 words of each, converted by `identity/pronouns-multilingual/score/litbank-to-conllu.mjs` (210,532 tokens, all
aligned to the original text, 8,562 sentences, 29,103 mentions) to a key with sha256
f4ff157f50e05096ca00376376ea62df8d18838d4bd2237727a73d77c1b967fa. NOT the CorefUD 1.3 English-LitBank of rounds 24 and 30 (LINDAT
is refused by this machine's proxy); a new key, no gold mention heads, so the official scorer is not run on it. Split label: NOT
READ for this hypothesis. Disclosures: the fold's presence-rung dials and speakers rung were developed with the CorefUD LitBank
dev in view; the salience prior (not used by this arm) was trained partly on LitBank-derived data; the name-gender chain's corpus
layer reads `corpus-eng.json`, which does not exist (the file is `corpus-en.json`), so that layer is silently absent in this run.
SECONDARY: UD English GUM train fresh40b (40 documents, key sha256 361780098de3…), for the official scorer (CoNLL F1). Its
documents are GUM TRAIN, from which the name and person priors were compiled (the paired comparison shares them; absolute levels
are flattered). It has not been read for pronoun choice.

## Hypotheses, one run each, each with what falsifies it
- **H1 (pronoun choice on unseen novels).** On LitBank he/she pronouns with a gold mention at their span, focus=subject is right
  on more than the fold's guess. FALSIFIED if better <= worse, or the exact two-sided sign test on (better, worse) gives p >= 0.05.
- **H2 (the pointed group).** On the pronouns it POINTS at, the pointing is right more often than the fold's guess is on those
  same pronouns. FALSIFIED if not higher.
- **H3 (control must do worse; specificity).** focus=object is right on fewer pronouns than the fold's guess. FALSIFIED if it is
  right on as many or more: then the gain is not about subject focus and H1's reading is void.
- **H4 (no harm to the whole, GUM fresh40b, official scorer).** CoNLL F1 of the fold with focus=subject minus the fold's, paired per
  document (10,000 resamples, seed 33): FALSIFIED if the 95% interval lies wholly below zero. Also reported, not a hypothesis:
  whether H1's count replicates on fresh40b.
Reported, not hypotheses: the share POINTED; right rates by group (pointed, contested, open); per genre in GUM.

## What would change the plan
If H1 or H2 is falsified on LitBank the design-file gain is treated as a dev artefact and the idea goes back to the drawing board
(the ledger: dev-only gains survived 3 of 20; gains seen on dev and tested on unseen data survived 5 of 8). If H3 fails the idea
is about the wrong thing.

## Freeze
Code frozen at the khora commit that adds this file; `FREEZE-ROUND40.md` names it with the three other heads. No change between
the freeze and the run; a slip is logged as a deviation.
