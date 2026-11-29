# PREREG-ROUND33 ADDENDUM-1 — the fold on the trail: khora's own activation, written to the pharos, read by kind (before any run of the trail arms on a scored file)

## Why (the owner, 2026-11-28, after the first run)
"Remember that all writes to pharos." "We need to use the activation system to have it faster and smarter." "Don't build from scratch."
"What's up with the stigmergy?" The first run broke three of the repo's own rules: the scoring script called janus's and penelope's
organs as functions and passed results in memory (nothing was left in the log); it bound no pronoun by khora's activation; and the
candidate list was janus's window, not the measured presence rung.

## What is wired (prior work, reused; nothing new decides anything)
- The activation system: `native/adapters/text/pronouns.js` `resolvePronounsByPresence` (the PRESENCE RUNG over
  `kernel/activation.js`'s decay), with `read-process.mjs` `canonicalReaderOptions` (the language's pronoun register and its measured
  dials, the name ruling, the gender giver chain, the guess dials): the same call `read-core.mjs` makes. Only the inputs differ: the
  mentions are `beingsFromRows` over the rows, the sentences are the cuts.
- The trail (stigmergy: no repo calls another; each reads the log by kind and leaves its trace):
  1. khora `the-fold/pharos-reading.mjs` `writeReading` (existing): `text`, `text-cuts`, `text-reading`.
  2. khora `the-fold/pharos-fold.mjs` `writeFoldReferents` (new wiring): reads those three kinds, writes `text-referents` in the
     canonical shape (referents, held spectrum, faces) plus `guess`.
  3. janus `scripts/binding-run.mjs` (new thin runner over the existing `binding-evidence.mjs`): reads `text-reading` and
     `text-referents`, writes `binding`.
  4. penelope `gym/anaphor-run.mjs` (existing, unchanged): reads those kinds, writes `anaphor-definition`.
  The scorer's writer builds the system file from the log's entries alone (`ARM=trail-names | trail-guess | trail-commit`).
- A trace already in the log is not made again (each step counts what it reused).

## Deviation, recorded before the run
`identity/pronouns-multilingual/score/predict-corefud.mjs` gains the three trail arms after FREEZE-ROUND33; its new hash is in
FREEZE-ROUND33-ADDENDUM-1.md. The round's frozen arms are unchanged in behaviour (the read arms are re-used, not re-run, on dev).
Plumbing was tested on the first two documents of GUM TRAIN (not a scored file), nowhere else.

## Data
- DEV: the file of the first run (UD English GUM dev, heads a171dd27…). The trail arms have not been run on it; `fold-names` (the same
  beings) has, so `trail-names` on dev is expected to equal it and is not evidence. Disclosed, not held-out.
- HELD-OUT: UD English GUM test (master 40854b00…), heads by the same udapi step (fa5d7bd9…): 30 documents, 7,955 gold mentions. Never
  scored for coreference by any arm in this repo's rounds (rounds 24-30 used CorefUD dev files). ONE run, after dev, with nothing
  changed between. The read arms are run on it once for the comparison.

## Hypotheses and what falsifies each (per-document paired bootstrap as in the first run: 10,000 resamples, seed 33)
- H4, the fold on the trail with khora's activation reproduces the read: `trail-guess` minus `read`. FALSIFIED if the 95% interval lies
  wholly below 0 on the held-out file. Stated expectation: still below, by about the names gap H1 found (-1.2), since the pronoun rung
  is now the read's own; a gap much larger than H1's would mean the rung depends on the read's cast in a way the fold's beings miss.
- H5, the trail is real (three controls, each can fail):
  (a) EMPTY LOG: the trail arm over an empty log must give zero mentions. A single mention falsifies "built from the log alone".
  (b) NO JANUS TRACE: penelope's runner over the same log without janus's file. If her verdict counts are the same as with it, janus's
      trace changes nothing she decides, and that is reported as a finding against the trail's middle step.
  (c) REUSE: every step run again over the unchanged log must write nothing; the seconds of both passes are reported.
- H6, cost: the trail's steps in seconds beside the read arm's on the same file (reported). The trail writes the text and the unpacked
  rows into the log (the canonical kinds penelope and janus read today); the log's bytes per character of text are reported. This is
  NOT the corpus form: the corpus keeps packed marks (Zenodotus `encode-corpus.mjs`), and making the canonical readers read the packed
  kind is open.
- `trail-commit` minus `read` is reported; the expectation from the first run stands (penelope holds most pronouns).

## Not claimed
Use reinforcing a trace (a deposit that strengthens the path a recall or a commit followed: `kernel/stigmergy.js`, `organs/trail-weave.mjs`)
is not wired here and nothing is claimed about it.
