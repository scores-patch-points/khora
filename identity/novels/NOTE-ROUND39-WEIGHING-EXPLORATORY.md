# NOTE — round 39: the three rows on one pronoun (EXPLORATORY, 2026-11-28; DEV only; not preregistered)

The owner's rulings of the day: a body is a row (khora Existence, janus Structure, penelope Interpretation); "name gender is a EVA
that is always revisable"; DEF, EVA and REC "can be wrong, and they can be true vs false, which is different from what geometrically
holds in SEG CON SYN"; "falsification is the only way penelope can say if something is true".

Built to that: janus `binding-evidence.mjs` `slots` (what holds of each candidate: its role in each of the last three sentences, its
mention count, its head's lemma); penelope `organs/anaphor-weigh.mjs` (GL-AW-01: a giver's claim is a layer of weight with the
giver's measured record and never strikes a candidate out; only a trial on the marks knocks out; "stands-alone" only when one is
left); the measuring arm `identity/pronouns-multilingual/score/weigh-arm.mjs` (`FOLD_WEIGH=1`, layers by `WEIGH_LAYERS`).
Givers: the salience prior; the name-gender chain (68 right of 77, held-out novels, exploratory); person-kind counts from GUM train
gold; the hyperlexicon's "is a kind of person" for lemmas the counts lack.

**The hyperlexicon as a person giver, measured first** (`scripts/build-person-kind-hyper.mjs`; reference: GUM TRAIN counts): of 8,174
noun lemmas it says anything of 360 (4.4%); on the 114 the counts are decided about it agrees on 98; it says "person" of 5 (all 5
right) and "not" of 109 (93 right). Too sparse to matter: a typed gap in coverage, not in correctness.

**Split DEV (disclosed), UD English GUM dev, 30 documents, official scorer, CoNLL F1, one run per arm:**

| arm | CoNLL F1 |
|---|---|
| canonical fold (the presence rung's guess) | 54.75 |
| weighing: salience only | 54.33 |
| salience + name gender | 54.27 |
| salience + name gender + trials | 54.46 |
| salience + person-kind | 54.82 |
| everything but salience | 54.43 |
| all layers and trials (with or without the hyperlexicon layer) | 55.07 |

No per-document interval was computed, so +0.32 is NOT a finding. What can be said: no single giver helps on its own (salience
alone is below the rung's guess); the combination is at or slightly above it; the hyperlexicon layer changed nothing.

Not done: the interval; a pronoun-level count of right and wrong; a held-out run (none is warranted yet); her own runner writing
`anaphor-weighing` entries; converting the inherited strike (non-personal names left out) into a layer.
Falsifier for any later claim: a preregistered run on GUM documents not yet used, weighing minus the fold's guess, paired per
document, interval excluding zero.
