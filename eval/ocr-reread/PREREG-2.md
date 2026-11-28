# PREREG 2: which evidence makes the rereading worth applying? (2026-11-28)

Run 1 (RESULTS.md) failed its gate: net +84 at 65 dpi, −71 at 80 dpi; the rule repaired right words. The owner the same day: "Rereading is where predictive processing and the regional priors and the hyperlexicon prove their worth."

**Organ.** `rereadOdds` in `native/the-fold/ocr-reread.mjs`: the same open slots, collapsed by log odds against KEEPING the first reading, with a measured token error rate.
**Arms.** BASE (run 1, frozen) · KEEP (codec forms only) · KEEP+REGION (forms of 38 FCIC memoranda that are in no test split) · KEEP+EXPECT (what follows what, from the page itself, causal) · KEEP+REGION+EXPECT · FULL (adds REENTRY: every slot collapsed again with the whole page's counts). HYPERLEXICON is **not run**: janus's ledger is not on this machine (typed gap `hyperlexicon_log_absent`); the organ takes it as an injected `lexicon`.
**Fitted on development pages only** (the 10 documents of run 1, in sample): the error rate `perr` and one `margin` per arm (grid 0,1,2,3,4,6,8, by greatest net). The character channel is run 1's.

**Data.** Fresh: 9 FCIC memoranda with embedded fonts (of 12 drawn as every fifth of the 66 not used before; 3 without embedded fonts dropped by that file property alone, before any was opened), up to 6 pages each, 80 and 65 dpi, tesseract 5.3.4. Not OCRed and not read when this was stamped. Same genre and agency as the regional prior: this tests a regional prior ON its region, which is the claim; it says nothing about another region.

**Gate (fresh pages, BOTH resolutions).** 1. FULL net > 0 and the lower end of its 95% interval (page bootstrap, 2000 draws, fixed seed) > 0. 2. FULL net > BASE net, paired interval clear of 0. 3. The first reading recoverable exactly from the revised text and the rereading on every page.
**Worth of each kind of evidence (reported, each with its paired interval; "proved" only if the interval is clear of 0 at both resolutions):** REGION = (KEEP+REGION) − KEEP · EXPECT = (KEEP+EXPECT) − KEEP · EXPECT given REGION · REENTRY = FULL − (KEEP+REGION+EXPECT).

**Falsifiers.** FULL net ≤ 0 at either resolution: still not to be applied. A worth whose interval includes 0: that evidence did not prove itself here, and is reported so.
**Not measured.** The hyperlexicon; any region other than the prior's own; other engines, languages, genres; real paper damage; segmentation; the parse of a revised text; context across pages (each page is read alone).
**One run** after the stamp and the freeze.

**Stamp.** sha256 of this file above this line: `fada6ef27633354169c89a211fc3061435f47886b41516a2dcb3a7c780512cd5`, 2026-11-28T15:17:03Z. Fresh pages not yet OCRed.
