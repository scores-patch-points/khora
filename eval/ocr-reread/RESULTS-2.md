# RESULTS 2: ocr-reread run 2 (PREREG-2 stamped 2026-11-28T15:17:03Z; FREEZE-2.md) — GATE PASSED

One run on fresh pages: 9 FCIC memoranda not read before, 42 pages, each rendered grey at 80 and 65 dpi and read by tesseract 5.3.4 (`eng`); the PDF's own text layer is the answer key. Split: **fresh**, one genre, one agency, English; the regional prior is from the same agency's memoranda (38 documents in no test split).

| dpi | wrong before (of aligned tokens) | arm | fixed | broken | net | 95% interval (page bootstrap) |
|---|---|---|---|---|---|---|
| 65 | 1,270 of 12,906 | BASE (run 1's rule) | 276 | 103 | +173 | [119, 231] |
| 65 | | KEEP | 70 | 0 | +70 | [49, 93] |
| 65 | | KEEP+REGION | 115 | 0 | +115 | [84, 149] |
| 65 | | KEEP+EXPECT | 100 | 17 | +83 | [56, 109] |
| 65 | | KEEP+REGION+EXPECT | 342 | 13 | **+329** | [256, 406] |
| 65 | | FULL (adds reentry) | 331 | 14 | +317 | [243, 391] |
| 80 | 168 of 13,898 | BASE | 29 | 129 | −100 | [−126, −74] |
| 80 | | KEEP | 5 | 0 | +5 | [1, 10] |
| 80 | | KEEP+REGION | 11 | 0 | +11 | [5, 19] |
| 80 | | KEEP+EXPECT | 15 | 10 | +5 | [−9, 16] |
| 80 | | KEEP+REGION+EXPECT | 55 | 17 | **+38** | [18, 60] |
| 80 | | FULL | 54 | 18 | +36 | [15, 57] |

**Gate.** (1) FULL net > 0 with the interval clear of zero at both resolutions: **holds** (+317 [243, 391]; +36 [15, 57]). (2) FULL over BASE, paired: +144 [86, 209] and +136 [110, 163]: **holds**. (3) the first reading recoverable from the revised text and the rereading: 84 of 84 page readings.

**What each kind of evidence bought (paired difference in net, 65 dpi then 80 dpi; "proved" = interval clear of zero at both):**
- REGION (regional forms): +45 [30, 62], +6 [2, 12]: **proved**.
- EXPECT alone (context from the page itself): +13 [−5, 29], 0 [−15, 11]: **not proved**.
- EXPECT given REGION (context counted from the region's documents): +214 [162, 274], +27 [8, 47]: **proved**, and the largest gain. Expectation is worth little without a regional prior to expect from.
- REENTRY (second collapse with the whole page's counts): −12 [−20, −5], −2 [−7, 2]: **not proved; at 65 dpi it did harm**. 68 slots collapsed differently the second time. As built, reentry counts the page's own misreadings as evidence; the earlier collapse is kept in every row, so nothing was lost by trying. The best arm is KEEP+REGION+EXPECT, without reentry.
- KEEP (scoring "as read" as a candidate) against run 1's rule: −103 [−145, −62] at 65 dpi, +105 [80, 130] at 80 dpi: it stops the harm on clean pages (0 broken at both) and fixes far less on bad ones; it is the floor the other evidence builds on, not a gain by itself.
- HYPERLEXICON: **not run** (typed gap `hyperlexicon_log_absent`: janus's ledger is not on this machine).

**Reading.** With a regional prior and expectation from it, applying the proposals leaves a page closer to what it says at both error rates, and about one error in four is repaired at 65 dpi (342 of 1,270) and one in three at 80 dpi (55 of 168). Most errors remain: 386 slots had no attested form within reach, and split or merged tokens are outside the claim.

**Limits that bound this result.** The regional prior is the test documents' own agency and genre: this is a regional prior ON its region. Nothing here says what happens with a prior from another region, or none close; KEEP alone is what a text with no regional prior gets (+70, +5). The margin fitted to 0, the edge of its grid, so no slot is ever `contested` in these arms: holding is exercised only through `kept-as-read` and `unknown`. Each page is read alone (no context across pages). One engine, one language, clean born-digital pages degraded by resolution only: not real paper damage.

**Falsifier kept.** Fresh pages of another register, read with this FCIC prior, where KEEP+REGION+EXPECT's net is not above KEEP's: the gain would then be the region's, as claimed, and not a general one. Not run.

**Deviations.** In FREEZE-2.md. The gate named FULL; FULL passed, and the arm without reentry scored higher. That is reported, not substituted.
