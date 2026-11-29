# PREREG: answering who/what questions in French, German, Spanish (2026-11-29)

Hypothesis H1: with `makeLangThread` (native/chat/thread-lang.mjs, engine `lang` option), a wh-question over a short document in the SAME language is answered with the exact span that fills the asked role, in more than the control does.

- Data: `items.json`, written BEFORE the run, 4 documents x 3 questions x 3 languages = 36 items. Written by the author of the code, so it is FRESH to this code (never run) but not independent: its limit is that the author chose simple sentences. Split: fresh, exploratory.
- Gold: the exact surface span of the filler (folded: lower case, accents stripped).
- Outcomes per item: CORRECT (answer equals gold), WRONG (an answer that is not gold), GAP (a typed `unread`). A WRONG answer is the failure that matters; a GAP is honest.
- Control (built to fail): each question asked of the fold of a DIFFERENT document of the same language. Expected CORRECT near 0; if the control scores like the real run, the test measures nothing.
- No threshold is set by hand. Report counts per language and pooled, with the control beside them, and every WRONG item verbatim.
- Frozen: the code at the commit recorded in RESULTS; ONE run. A slip is logged as a deviation, never hidden.
- Falsifier of H1: WRONG > CORRECT in any language, or control CORRECT within 1 item of the real run.
