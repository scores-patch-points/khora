# Result: the Wiktionary fallback for the Pāṇini role labeller's noun class (exploratory; not preregistered)

What: for a noun WordNet misses, ask the local Wiktionary slim pack (snapshot 2026-10-01 v2, sha256 3ca48e8a84125a07279c756e408b219939bb96820851d7ae6d6bb6abb95ba478), read the first noun gloss with the reader, take the root noun, use its WordNet class (native/adapters/text/panini-wikt.mjs).

Measure: the PropBank crosswalk of PREREG-PANINI-LABELLER on the Treebank sample, labeller with the fallback off vs on, same rows, same scorer (eval_panini.py).
- dev (wsj 0001-0100, exploratory, 7,056 gold arguments): kāla recall 42.7% -> 42.8%; adhikaraṇa precision with kāla credit 75.6% -> 75.9%; every other role identical.
- test (wsj 0101-0199, REUSED: this split was already run once for the labeller's preregistered test): kāla recall 45.3% -> 45.4%; adhikaraṇa credit precision 72.4% -> 72.7%; every other role identical.

Finding (negative/neutral): the fallback is correct to wire and nearly inert here, because WordNet already knows almost every noun in this sample. It changes a label only where WordNet misses. It is not evidence that Wiktionary improves the labeller on this data.
Falsifier: a corpus where WordNet's miss rate is high (domain text, social media, newer vocabulary) should show a larger change; if it does not, the gloss-head step is not adding information.
Known weak spots seen in a spot check: "yesterday" (a WordNet-known noun, fallback not consulted) but fallback gave "abstract"; "teleconference" -> "person" when asked directly (head noun "conference"/"meeting" read as a group): the gloss-head rule is crude and unmeasured outside this table.
Raw output: scratchpad wikt/res-{off,on}-{dev,test}.txt (ephemeral); regenerate with the scripts in the archive.
