# PREREG-ROUND34 ADDENDUM-2 — smaller: the same reading in a fraction of the bytes (before any run on the held-out files)

Measured before this was written, on one 320,000-character Zenodotus book (not a scored file): the packed rows 242,163 bytes, the
text-referents body 2,921,808 bytes of JSON, 82% of it the held spectrum (for every he/she pronoun, every being present).

## What changes (nothing that decides a referent)
- `reading-pack.mjs`: a pack is squeezed with Brotli at quality 9 (211,474 bytes for those rows in 93 ms; deflate was 242,163 in 66 ms);
  `repack` squeezes harder later (quality 11: 188,147 in 1,586 ms). A column per field was tried and was no smaller (189,820).
- `pharos-fold.mjs` `packReferents` / `unpackReferents` (Referents@1): who is mentioned where, as binary; the held spectrum is NOT
  stored (a function of the marks; folded again on ask). `writeFoldReferents({ compact: true })` writes the entry as a blob.
- `foldReferents` no longer writes the sentence index on an it/they nomination (unused by any reader).
On that book the two packs together are 267,688 bytes: 0.84 bytes for a character of text.

## Hypotheses (FRESH and REUSED, the round 34 files; one run, `TRAIL_COMPACT=1 score/run-round34-packed.sh`)
- B1, THE SAME READING: the system file written from the compact log is byte-identical to round 34's. One differing line falsifies it.
- B2, SMALLER: the log's bytes are below addendum 1's on the same file (836,542 FRESH; 619,631 REUSED). FALSIFIED if not below.
  Reported: bytes for a character of text.
- B3, NOT SLOWER: the wall seconds of khora's two steps are not above addendum 1's by more than its own second-pass time (3.0 s FRESH,
  1.9 s REUSED: the only spread measured so far). FALSIFIED if above.
