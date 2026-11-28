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
