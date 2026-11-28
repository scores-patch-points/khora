# RESULTS: eyes-reconcile run 1 (PREREG stamped 2026-11-28T20:10:38Z; FREEZE.md) — GATE PASSED, with a caveat that matters

One run on fresh pages: 5 FCIC memoranda not used by any earlier run, 17 pages, each rendered grey at 80 and 65 dpi, four eyes (raw, otsu, up3, up3otsu) read by tesseract 5.3.4 (`eng`); the PDF's text layer is the answer key. Split: **fresh**; small (5 documents), one genre, one agency, English. Base eye, fitted on development pages: `up3` at both resolutions.

| dpi | page words | raw eye finds | base (up3) tokens aligned | base wrong | slots (dissent) | wrong that are slots | recall | null recall (mean; 97.5th) | precision | vote fixed / broken | vote net [95%] |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 65 | 3,870 | 3,149 | 3,542 | 49 | 731 | 37 | **0.755** | 0.204; 0.306 | 0.051 | 7 / 3 | +4 [−2, 10] |
| 80 | 3,870 | 3,554 | 3,557 | 19 | 176 | 15 | **0.790** | 0.053; 0.158 | 0.085 | 8 / 1 | +7 [1, 15] |

**Gate.** (1) DETECT: recall above the null's 97.5th percentile at both resolutions: **holds** (0.755 against 0.306; 0.790 against 0.158). (2) VOTE DOES NOT HARM: the interval is not wholly below zero at either: **holds**; "the vote helps" is supported only at 80 dpi (+7 [1, 15]); at 65 dpi it is not shown (+4 [−2, 10]).

**Reading.**
- Looking again is the large effect, and it is not this organ's: the enlarged eye leaves 49 and 19 wrong tokens where the raw render misses 721 and 316 page words.
- Dissent among the eyes does locate most of what the best eye still gets wrong (about three in four), far above chance.
- **The caveat: precision is 5% and 9%.** Of 731 slots at 65 dpi, 694 are places where the base eye was RIGHT and a weaker eye was wrong. A slot here mostly records a weaker eye's mistake. Opening all of them marks one token in five as uncertain at 65 dpi to catch 37 errors. As a signal of where the page is unreliable it is real; as a list of where the best eye is wrong it is mostly false alarms.
- The plurality repairs little (7 and 8 tokens) and breaks little (3 and 1): the eyes share their mistakes, as the preregistration warned (same pixels, same engine).

**What would make the slots worth their cost (not built, not measured).** Open a slot only where the dissenting reading has TWO eyes (most of the 694 are one weak eye alone); weight an eye by its trail (kernel/stigmergy.js: an eye's agreement with the plurality is a verified outcome per fault); collapse with ocr-reread's evidence (regional forms, expectation); a second engine as a truly different sense.

**Falsifier kept.** A fresh run where recall is at or below the null's 97.5th percentile, or the vote's interval is wholly below zero. Neither occurred.
**Not measured.** As in the preregistration: independent instruments, real paper damage, other languages and genres, split or merged tokens (328 and 313 page words have no one-to-one base token and are outside every number here).
**Deviations.** None after the stamp. The fresh set is 5 documents because 9 of the 14 unused memoranda have no embedded fonts.
