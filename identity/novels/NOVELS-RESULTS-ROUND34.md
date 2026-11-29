# NOVELS-RESULTS-ROUND34 — the fold admits every kind of referent the rows show (one run on each held-out file, 2026-11-28)

Preregistration PREREG-ROUND34-KINDS.md cb342b31 (2026-11-28T17:33:47Z); freeze FREEZE-ROUND34.md. Giver: the official CorefUD scorer
4fd7b0e, CoNLL F1, head match, singletons ignored. The fold's configuration, fixed on dev before the run:
`{"speakers":true,"nominals":"head","neuter":{"window":2}}`. `trail-full` is built from the pharos log's entries alone. Scorer lines:
`identity/pronouns-multilingual/score/out/round34-fresh/` and `…-test/`.

| arm | FRESH (40 GUM train documents, never scored; 10,950 gold mentions) | REUSED (GUM test, 30 documents) | DEV (development, not evidence) |
|---|---|---|---|
| read (the door: names + he/she guess) | 21.98 | 24.37 | 19.98 |
| read, its best configuration (SPEAKERS=1) | 27.62 | 30.35 | 29.46 |
| **trail-full (the fold, every kind, from the log)** | **46.05** | **48.08** | 49.53 |
| trail-full-null (the same mentions, links permuted) | 32.62 | 33.46 | |
| fold, speakers only added | 33.03 | 34.04 | 33.57 |
| fold, nominals only added | 34.97 | 37.96 | 37.58 |

MUC / B-cubed / CEAFe recall and precision, FRESH: read+speakers 24.16/74.55, 16.20/61.69, 12.66/56.62; trail-full 51.79/59.23,
39.10/49.08, 36.82/42.26. With singletons included: 26.80 and 44.88. The key's mentions in chains of 2+ (FRESH, 6,716): named 19.0%,
third-person pronoun 14.3%, speaker/addressee 22.1%, nominal 37.7%, other 7.0%.

- **H1 (the fold improves the read): HOLDS.** FRESH, per document, trail-full minus the read's best configuration: mean +19.84, 95%
  bootstrap interval [+15.14, +24.90]; higher on 38 of 40 documents, lower on 2. Against the plain read: +25.53 [+20.36, +30.73].
  REUSED: +19.22 [+14.00, +24.49], higher on 27 of 30.
- **H2 (better than it has ever been): HOLDS.** 46.05 on FRESH exceeds every English figure recorded under this giver in this repo
  (44.74, LitBank dev, round 30; 43.85 and 33.16, the unpushed noun-phrase rung). Those are other files; H1 is the like-for-like figure.
- **H3 (the links are real): HOLDS.** trail-full minus the permuted control: FRESH +13.22 [+11.53, +14.96], higher on 40 of 40; REUSED
  +14.55 [+12.21, +16.90], 30 of 30. About 13 of the points are the linking; the rest of the gain over the read is finding the mentions.
- **H4 (from the log alone, and reused): HOLDS, with a deviation.** An empty log gives zero mentions on both files. DEVIATION: the frozen
  `trail-write.mjs` (hash 79876462… in the freeze) lost its own summary line to a comment I had added on the same line, so the reuse control
  printed nothing. Fixed after the run (now 4b9093b2…; the fold call is unchanged) and the reuse step alone was run again over the
  untouched logs: FRESH written 0, reused 40, log bytes 5,811,378 before and after; REUSED written 0, reused 30, 4,315,504 before and
  after (`reuse-after-fix.txt`). The scored arms read the log and are not affected.
- **H5 (cost): the fold in memory is faster than the read; through the log it is not.** FRESH (190,598 characters): the read 9.5
  chars/ms (20.1 s); the fold in memory 62.2 chars/ms (3.1 s, 6.5 times the read); khora's two steps through the log 23.8 s first pass,
  4.4 s second. REUSED: 7.9 chars/ms (18.1 s); 54.4 (2.6 s); 16.2 s and 2.9 s. The log is JSON lines here: pharos reads a JSON-lines file
  whole, so every backward question touched the whole file (touched = total); the early stop needs the binary log.

## What it is, plainly
The read's score was low because it admitted only names. Reading the other kinds off the parser's rows, with no text search, takes the
official score on unseen documents from 27.6 to 46.1. Precision falls (MUC 74.6 to 59.2): the fold nominates and does not commit.

## Open
- The bar is 94; this is 46. The largest uncounted parts: nominal mentions the head rule does not link (synonyms, descriptions of a
  named being), third-person pronouns beyond the nearest agreeing mention, "other" (7%).
- One speaker referent per document is wrong for multi-party conversation.
- The trail must be as cheap as the fold: packed marks in a binary log, read by latestOf (round 33 addendum 2 measured the early stop
  on a binary log), and the canonical readers (janus, penelope) reading the packed kind.
- Nothing here is in the canonical read. Putting it there is a reading change: measure, then re-record the baseline.

# ADDENDUM-1 — the same fold through a binary log of packed marks (one run on each file, 2026-11-28)

Addendum PREREG-ROUND34-KINDS-ADDENDUM-1.md (stamped; hashes in FREEZE-ROUND34-ADDENDUM-1.md). Scorer lines:
`identity/pronouns-multilingual/score/out/round34-packed-fresh/` and `…-test/`.

| | FRESH (190,598 characters) | REUSED (143,216 characters) |
|---|---|---|
| the read arm (round 34) | 20.1 s | 18.1 s |
| the trail, JSON kinds (round 34): first pass, second pass | 23.8 s, 4.4 s | 16.2 s, 2.9 s |
| **the trail, packed marks in a binary log: first pass, second pass** | **7.2 s, 3.0 s** | **6.4 s, 1.9 s** |
| the log's bytes: JSON kinds, packed | 5,811,378; 836,542 (4.4 a character) | 4,315,504; 619,631 (4.3 a character) |
| CoNLL of trail-full from the packed log | 46.05 | 48.08 |

- **A1 (the same reading): HOLDS.** The system file written from the packed binary log is byte-identical to round 34's on both files.
- **A2 (cheaper than the read): HOLDS.** 7.2 s against 20.1 s on FRESH (2.8 times faster), 6.4 s against 18.1 s on REUSED, the codec's
  load included; the read's seconds are round 34's, from the same machine an hour earlier, not re-measured beside this run.
- The second pass wrote nothing on both files. The backward questions touched 89% of what they could have read on the first pass (the
  question "is there an earlier trace?" has no answer yet, and absence is proven only by reading to the start) and 62% on the second.

So, on unseen documents, the fold through the pharos is both the better reading (46.05 against 27.62) and the cheaper one (7.2 s
against 20.1 s), and what it leaves in the log is 4.4 bytes for a character of text, none of it the text.

# ADDENDUM-2 — smaller: the same reading in a fraction of the bytes (one run on each file, 2026-11-28)

Addendum PREREG-ROUND34-KINDS-ADDENDUM-2.md (stamped; hashes in FREEZE-ROUND34-ADDENDUM-2.md). Scorer lines:
`identity/pronouns-multilingual/score/out/round34-compact-packed-fresh/` and `…-test/`.

| | FRESH (190,598 characters) | REUSED (143,216 characters) |
|---|---|---|
| the log, JSON kinds (round 34) | 5,811,378 bytes (30.5 a character) | 4,315,504 |
| the log, packed marks, JSON referents (addendum 1) | 836,542 (4.4) | 619,631 (4.3) |
| **the log, packed marks and packed referents** | **294,009 (1.54)** | **220,016 (1.54)** |
| khora's two steps, first pass / second pass (addendum 1) | 7.2 s / 3.0 s | 6.4 s / 1.9 s |
| **khora's two steps, first pass / second pass** | **6.9 s / 1.5 s** | **5.9 s / 1.1 s** |
| CoNLL of trail-full from this log | 46.05 | 48.08 |

- **B1 (the same reading): HOLDS.** The system file is byte-identical to round 34's on both files.
- **B2 (smaller): HOLDS.** 2.8 times smaller than addendum 1 and 19.8 times smaller than the JSON kinds. Of the 294,009 bytes on FRESH
  the packed rows are 172,142 (0.90 a character on these short documents, where each pack carries its own label tables).
- **B3 (not slower): HOLDS; it is a little faster** (less to write, and less for a backward question to read).
- On one long document (the 320,000-character book, not a scored file) the two packs are 0.84 bytes for a character of text: rows 0.66,
  referents 0.18; a harder squeeze of the rows later (`repack`, quality 11) gives 0.59 + 0.18.
- What is no longer in the log: the held spectrum. A reader that needs it (penelope) must fold it again from the marks for the text it
  asks about; her runner does not do that yet.
- Found while packing, not acted on (it would change the reading): an it/they that names a nominal met only once makes that nominal a
  referent with two mentions, but the fold lists a nominal only when the noun recurs, so that link is nominated and then has no partner
  in the scored system.
