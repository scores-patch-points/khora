# NOTE — round 39b: the writer's contract, and what a reader's focus does to a pronoun (EXPLORATORY, 2026-11-28)

The owner (2026-11-28): "make it all work the way a person does, not so it mimics a person, but because that is what the writer
expects the observer to do."

**The principle.** A writer chooses "he" because they expect the observer, reading with the cheapest ordinary means, to land on
exactly one person. The pronoun is a promise about the observer's state. So the reader is not imitating a human; it is the other
half of a protocol, and the protocol is checkable: when the cheap layer leaves zero or several, either the observer's state is
wrong or the writer is deliberately asking for a deeper layer. The three rows are three depths of that expectation:
Existence "you will notice someone is here and it is the one still in focus"; Structure "agreement, binding and roles will hold
it to one"; Interpretation "what you know of the world settles it". The writer uses the cheapest layer that suffices, so the
reader escalates only when the cheaper layer fails.

**What was measured (UD English GUM; DEV = GUM dev 30 documents, disclosed; SECOND LOOK = GUM train fresh40, 40 documents, which
the name and person priors were compiled from, so absolute levels are optimistic for the lexical defaults; both exploratory, one
run each, nothing preregistered; he/she pronouns with a gold mention at their span: 277 and 288).** For each pronoun, how many
candidates stand after each cheap layer, and how often the gold entity is the one that stands (gold read only to score).

| cheap layer (what must hold of a candidate) | 0 stand | exactly 1 | 2 or more |
|---|---|---|---|
| marks and janus's trials only, DEV | 3 | 12 (gold is it: 5) | 262 |
| the same, SECOND LOOK | 4 | 23 (gold is it: 11) | 261 |
| plus any reader's defaults (name gender; noun mostly not a person), DEV | 5 | 15 (gold: 7) | 257 |
| the same, SECOND LOOK | 12 | 45 (gold: 22) | 231 |
| plus IN FOCUS (subject of this sentence so far or the one before), DEV | 55 (19.9%) | 150 (54.2%; gold 96 = 64.0%) | 72 (26.0%) |
| the same, SECOND LOOK | 86 (29.9%) | 150 (52.1%; gold 89 = 59.3%) | 52 (18.1%) |

- **Compatibility alone does not keep the writer's promise.** With agreement, binding and lexical defaults, 80 to 95% of pronouns
  still have two or more candidates, because the candidate list is "everything mentioned in the last two sentences".
- **Focus does.** Adding one condition a reader always applies, that the candidate was the subject of this or the previous
  sentence, leaves exactly one for 52 to 54% of pronouns, and that one is right 64.0% (96 of 150) on DEV and 59.3% (89 of 150) on
  the SECOND LOOK. The fold's guess on the same 150 pronouns is right 76 times (50.7%) and 80 times (53.3%).
- **The other two groups say where to escalate.** Two or more in focus (26.0% and 18.1% of pronouns): the gold is among them for
  48 of 72 and 34 of 52, and the fold's guess is right on 39 and 25. Nothing in focus (19.9% and 29.9%): the gold is by definition
  not in focus (an object continuation, an antecedent further back, or never listed); the fold's guess is right on 20 of 55 and 29
  of 86.
- **A hybrid, computed after seeing the groups, so NOT a result:** the in-focus pointing where exactly one is in focus, the fold's
  guess elsewhere, right 155 against the fold's 135 on DEV and 143 against 134 on the SECOND LOOK. For comparison the weighing of
  round 39 was 159 on DEV and 135 on the SECOND LOOK.

**What this does not show.** The one-in-focus rule is right only about 60%: when a writer's "he" is the object of the last
sentence, the cheap layer misses it by design. The groups were chosen by looking at these two files. The default thresholds
(at least 5 seen, one side at least twice the other) are a declared dial that defines the reference, not a tuned number. No
held-out file has been read for this hypothesis; GUM test was read for the listing diagnostic and is not clean for it.

**Data constraint, to be decided.** Unseen English coreference data on this machine is GUM only: dev and test are spent for this
family of hypotheses, and the three fresh sets are train documents whose counts built the name and person priors (the paired
comparison shares those priors, but the absolute level is flattered). LitBank is named in earlier rounds and is not on this
machine; fetching it needs the owner's word.

**What it asks for next (not built).** A focus state carried sentence to sentence, as the owner's helix says (a sentence's figure
updates the episode's ground), with the pronoun opening a slot when nothing is in focus; the cheap pointing resolves the
exactly-one-in-focus majority; only the contested groups go to Penelope's weighing, with her givers as layers and trials as
knock-outs; the pointing is Existence (khora), the "she is Anna" is Interpretation (penelope). Falsifier for that claim, to be
preregistered on a file not read for it: the focus-carried resolver is right on more he/she pronouns than the fold's guess, paired
per document, interval excluding zero, and the escalated group is right more often with the givers than without.
