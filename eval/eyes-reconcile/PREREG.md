# PREREG: do several eyes on one page locate the best eye's errors, and does their plurality repair them? (2026-11-28)

**Why.** Exploratory, in sample (Alhazen `eval/EYES-OCR-NOTE.md`): at 65 dpi an enlarged eye found 4,218 of 4,253 page words where the raw render found 3,012; two or more eyes agreed on 4,188, FEWER than the enlarged eye alone. So agreement is not obviously better than the best single eye. What it might still buy is knowing WHERE the best eye is unreliable (the owner: read unreliable OCR without losing the first reading), and that is the claim tested.

**Organ.** `native/the-fold/eyes-reconcile.mjs`: a base eye's text is the first reading and is never changed; a base token another aligned eye read differently is an open slot (kernel/undecided.js) carrying which eyes read what; `pluralityRule` chooses a reading with at least two eyes and a strict lead.
**Eyes.** Alhazen `eval/eyes-ocr.cjs`: raw, otsu, up3, up3otsu, each read by tesseract 5.3.4 (`eng`). They are the same pixels and the same engine: NOT independent witnesses.
**Fitted on development pages only** (the 10 development memoranda of eval/ocr-reread, in sample): the base eye per resolution = the eye that finds most page words there. Nothing else is fitted; the rule has no dial.

**Data.** Fresh: the FCIC memoranda not used by any earlier run (the remainder of the 66 after ocr-reread's fresh and prior sets), those with embedded fonts, up to 4 pages each, at 80 and 65 dpi. Downloaded; not OCRed and not read when this was stamped.

**Claims and gate (fresh pages, BOTH resolutions).**
1. DETECT: dissent locates the base eye's errors: recall (wrong base tokens that are slots / wrong base tokens) is above the 97.5th percentile of a null that places the same number of slots at random (1000 seeded shuffles). **Gate.**
2. VOTE DOES NOT HARM: the plurality's net (fixed − broken) has a 95% interval (page bootstrap, 2000 draws) not wholly below zero. **Gate.** "The vote helps" is claimed only where the interval is wholly above zero.
3. Reported, not gated: precision of the slots; how far the base eye is ahead of the raw render (page words found).

**Falsifiers.** Recall at or below the null's 97.5th percentile: dissent among these eyes says nothing about where the best eye is wrong. A vote interval wholly below zero: applying the plurality damages the best eye, and the slots must stay open.
**Not measured.** Independent instruments (a second engine); real paper damage (these are clean pages rendered small); other languages and genres; split or merged tokens (an eye abstains there); a collapse that uses the codec, a regional prior or expectation (ocr-reread's evidence) on these slots.
**One run** after the stamp and the freeze.

**Stamp.** sha256 of this file above this line: `6eed6728a6fc27f27eb6645e59e5a84d822b5ab7c1faf4ceccd23f5edb4823e7`, 2026-11-28T20:10:38Z. Fresh pages not yet OCRed.
