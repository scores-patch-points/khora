# NOVELS-RESULTS-ROUND33 — encode at read time, bind at fold time (one run, 2026-11-28)

Preregistration PREREG-ROUND33-FOLD.md 9337ed60 (2026-11-28T16:39:07Z); freeze FREEZE-ROUND33.md. Split: DEV. File: UD English GUM dev
(master, sha256 ed955aa3…), heads written by udapi 0.5.2 `corefud.MoveHead` (a171dd27…): 30 documents, 136,770 characters, 7,909 gold
mentions; 5,067 in chains of 2+ (named 15.0%, third-person pronoun 15.7%, speaker/addressee 25.2%, nominal 37.7%, other 6.5%). Giver: the
official CorefUD scorer 4fd7b0e, head match, singletons ignored. A NEW ROW: not the CorefUD 1.3 file of rounds 24 and 30. Format self-test
(gold as system): 99.65. Scorer lines: `identity/pronouns-multilingual/score/out/round33/` (the key and system files hold GUM text and are not committed).

| arm | CoNLL F1 | MUC R / P | with singletons | chars/ms |
|---|---|---|---|---|
| read (cast + pronoun guess) | 19.98 | 15.19 / 73.50 | 19.92 | 8.9 |
| read-names (cast) | 14.80 | 9.49 / 70.28 | 15.90 | 9.2 |
| fold-names (marks -> beingsFromRows) | 13.43 | 9.14 / 73.28 | 15.35 | 82.9 |
| fold (fold-names + penelope's commits) | 13.56 | 9.21 / 71.99 | 15.41 | 72.0 |

- **H1 (names from marks reproduce the read's names): FALSIFIED, narrowly.** Per document, fold-names minus read-names: mean -1.18, 95%
  bootstrap interval [-2.32, -0.07]; higher on 11 documents, lower on 16, equal on 3. The fold names 715 beings and holds 11 names open
  as ambiguous. Not diagnosed: which evidence the read's cast uses that the rows do not carry (candidates: its name rulings, its alias
  repair, the EWT-trained parser's PROPN tags on GUM).
- **H2 (the fold with penelope's commits reproduces the read): FALSIFIED, as stated beforehand.** fold minus read: mean -5.76, interval
  [-8.28, -3.60]; lower on 25 of 30. Of 269 he/she-class pronouns offered, penelope committed 13, held 226, called 30 new: she commits
  only when exactly one candidate survives, and janus lists every being named within three sentences.
- **H3 (cost): holds as registered; not linear.** (a) above. (b) One Zenodotus document (48137, Franklin, 866,197 characters), prefixes:

  | characters | encode ms | fold ms | read ms | pack bytes | exponent encode+fold | exponent read |
  |---|---|---|---|---|---|---|
  | 160,000 | 1,866 | 25 | 9,676 | 118,802 | | |
  | 320,000 | 3,660 | 44 | 21,399 | 239,052 | 0.97 | 1.15 |
  | 640,000 | 8,776 | 116 | 69,653 | 476,661 | 1.26 | 1.70 |

  Encode-plus-fold is below the read's exponent on both doublings and 7.8 times faster at 640,000 characters; 1.26 on the second doubling
  is not linear (not diagnosed; the sentence and token addresses are found by a forward `indexOf` in `readingRows`). (c) The marks are
  104.5% of the text's characters on GUM's short documents (5.20 bytes a row: the per-document label tables dominate) and 74% on the long
  document (3.59 bytes a row, 77% of the text, on 40 Old Bailey documents: Zenodotus `scripts/encode-corpus.mjs`).

## Findings outside the hypotheses
- `native/organs/coref.js` `resolvePage` (the older coreference over parses) gives a plain name with no head noun a second, nameless
  entity and leaves the named one orphaned (the `else` chain after the name branch), so later mentions of the name and every pronoun miss
  it. Seen on a five-sentence smoke text with UD rows; not fixed and not used here.
- The writer's entity-id reader accepted only `e<digits>`; it now reads any id before the first hyphen (CorefUD, udapi, UD GUM).
- Not done in this round: the candidates and penelope's decisions were computed in memory and not woven into the pharos; binding by the
  existing activation organs (kernel/activation.js and the presence rung) at fold time is the next addendum, to be built on that prior
  work, not beside it.

# ADDENDUM-1 — the fold on the trail: khora's own activation, through the pharos (2026-11-28)

Addendum PREREG-ROUND33-FOLD-ADDENDUM-1.md bd32d30a (2026-11-28T17:00:33Z); freeze FREEZE-ROUND33-ADDENDUM-1.md. One run on each file.
The system file of every trail arm is built from the pharos log's entries alone. Scorer lines:
`identity/pronouns-multilingual/score/out/round33-trail-dev/` and `…-test/`.

| arm | DEV (GUM dev, disclosed) CoNLL | HELD-OUT (GUM test, 30 documents, 7,955 gold mentions) CoNLL |
|---|---|---|
| read (the door: cast + pronoun guess) | 19.98 | 24.37 |
| read-names | 14.80 | 18.70 |
| trail-names (the log: beings from the rows) | 13.43 | 15.97 |
| trail-guess (the log: + the presence rung's guess) | 18.36 | 21.73 |
| trail-commit (the log: + penelope's commits) | 13.61 | 16.39 |

Per document, paired, 95% bootstrap interval:

| difference | DEV | HELD-OUT |
|---|---|---|
| trail-guess minus read | -1.46 [-2.56, -0.34] | -2.28 [-4.84, +0.08] |
| trail-names minus read-names | -1.18 [-2.32, -0.07] | -2.37 [-4.95, -0.00] |
| trail-commit minus read | -5.70 [-8.16, -3.60] | -7.15 [-10.98, -3.63] |

- **H4 (the fold on the trail, with khora's activation, reproduces the read): NOT FALSIFIED on the held-out file, by a hair.** The interval
  [-4.84, +0.08] includes 0; the mean is 2.28 below the read and 17 of 30 documents are lower. On dev (disclosed) the interval is wholly
  below 0. What the rung added to the names is the same on both sides (read: +5.67 held-out; trail: +5.76), so the whole gap is the
  NAMES gap H1 found (held-out -2.37): the presence rung works as well on the fold's beings as on the read's cast. The work left is in
  nominating beings from rows, not in binding.
- **H5 (the trail is real):**
  (a) EMPTY LOG: zero mentions on both files. Holds.
  (b) NO JANUS TRACE: penelope's verdict counts are IDENTICAL with and without janus's `binding` entries (dev 13 committed / 270 held /
      15 new; held-out 17 / 289 / 4). **A finding against the trail's middle step as it stands:** janus's entries (1,793 and 1,568
      anaphors, 3.8 and 4.3 MB) change nothing penelope decides here. Read from her organ: a name carries no gender in the rows, so
      janus's agreement is "unknown" (a hole removes nothing), and for disjoint reference she falls back to the rows when janus's
      clauseMate is null. Only the counts were compared, not each verdict.
  (c) REUSE: every step run again wrote nothing (khora 30 of 30 reused; janus 1,793 and 1,568 already; penelope 298 and 310 already).
      Seconds, first pass then second, held-out: khora 15.3 then 2.2; janus 3.2 then 1.1; penelope 6.6 then 1.6.
- **H6 (cost): the trail in its canonical kinds is NOT cheaper than the read.** Held-out: the read arm 16.5 s (8.7 chars/ms); the trail's
  first pass 25.0 s (khora 15.3, janus 3.2, penelope 6.6), its second pass 4.9 s. The first run's ninefold gain (encode and fold in
  memory, 82.9 chars/ms) is spent on writing: the log holds 14.6 MB for 143,216 characters of text (about 100 bytes a character: the
  text itself, the rows as JSON, one entry per anaphor from janus and one per pronoun from penelope), and each write re-reads the log.
  The packed marks (3.6 bytes a row) are the corpus form, and neither janus's nor penelope's runner reads them yet.
- **trail-commit:** penelope committed 13 of 298 (dev) and 17 of 310 (held-out) pronouns; she holds the rest, by her own rule.

## What this leaves open
- Being nomination from rows is the gap (about -1.2 to -2.4 CoNLL against the read's cast): undiagnosed.
- Janus's binding entries cost more than penelope's use of them returns; either they carry a fact she can act on (a gender for a name,
  from a giver) or they are written only for the pronouns she holds.
- The trail's kinds must be readable in the packed form before the corpus can go through it.
- Use reinforcing a trace (kernel/stigmergy.js deposits, organs/trail-weave.mjs) is not wired; nothing is claimed about it.
