# PREREG-ROUND34 ADDENDUM-1 — the same fold through a binary log of packed marks: is the trail as cheap as the fold? (before any run on the held-out files)

Round 34 held on score and failed on cost: the fold in memory was 6.5 times faster than the read, but through the log khora's two steps
took 23.8 s against the read's 20.1 s (FRESH), because the log held the text and the rows as JSON (5.8 MB for 190,598 characters) and a
JSON-lines file is read whole by every backward question.

## What changes (nothing that decides a referent)
- `the-fold/pharos-fold.mjs` `writeMarks`: the encoding is one `text-marks` entry and a blob of packed rows (reading-pack.mjs); the
  text is not written. `writeFoldReferents({ textOf })` folds from the marks, opened against the text at its source.
- The log is binary (PHAROS_FORMAT=phb), so pharos latestOf can stop early.
- `foldReferents`, the kinds and their configuration are those frozen in FREEZE-ROUND34.md, unchanged.
Plumbing was tested on the two GUM train plumbing documents only.

## Hypotheses and what falsifies each (FRESH and REUSED, the round 34 files; one run, `score/run-round34-packed.sh`)
- A1, THE SAME READING: the system file the scorer's `trail-full` arm writes from the packed binary log is BYTE-IDENTICAL to round 34's
  (so the score is 46.05 and 48.08 again). One differing line falsifies it.
- A2, CHEAPER THAN THE READ: the wall seconds of khora's two steps (one process: load the codec, encode, pack, write, fold, write) are
  below the read arm's seconds measured in round 34 on the same file (20.1 s FRESH, 18.1 s REUSED). FALSIFIED if not below.
- Reported: the log's bytes and bytes per character of text; the second pass (must write nothing) and its seconds; the share of bytes
  the backward questions touched.
