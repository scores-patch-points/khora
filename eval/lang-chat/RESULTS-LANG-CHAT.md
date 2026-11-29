# RESULTS: PREREG-LANG-CHAT (2026-11-29), ONE run

Stamps: `STAMP.txt` (sha256 of items.json and the preregistration, UTC). Code: khora `bdc2d92` plus the uncommitted change that became the commit holding this file (engine.mjs `lang`, thread-lang.mjs, thread.mjs gate). Raw: `RESULTS-RAW.json`. Split: FRESH to this code, EXPLORATORY (items by the code's author).

| | answerable items | CORRECT | WRONG | GAP | control CORRECT | control WRONG |
|---|---|---|---|---|---|---|
| fra | 12 | 11 | 0 | 1 | 0 | 0 |
| deu | 11 (+1 built-in no-answer item) | 10 (+1 correct gap) | 0 | 1 | 0 | 1 |
| spa | 12 | 11 | 0 | 1 | 0 | 0 |
| pooled | 35 (+1) | 32 (+1) | 0 | 3 | 0 | 1 |

H1 holds on this set: 32 of 35 answerable questions exactly right, no wrong answer, and the control (each question asked of another document's fold) answers none right. The falsifier (WRONG > CORRECT, or control within 1 item) did not trip.

## What this does not show

- 30 of the 36 items ask for the AGENT of a transitive verb ("who ..."). The set is subject-heavy and the sentences are simple, by the author. It measures that the wiring and the question-word mark work, not coverage of the language.
- A WRONG answer was found on DEVELOPMENT data, before the freeze, and is NOT in the fresh set: German "Was gab Maria Peter?" over "Maria gab Peter ein Buch." answers "Maria" (the German parser tags the interrogative `Was` as the subject `nsubj` with Case=Nom, so the asked role is the agent). Object questions ("what") are the weak part and are not yet measured.
- The 3 GAPs: French inverted question "Que Paul a-t-il écrit ?" (`no_question_word`: the parser marks no interrogative on `Que`); German "Wer aß das Essen?" over "Die Gäste aßen das Essen." (`no_answer`: the question's lemma "essen" against the text's plural form; one miss, cause not isolated); Spanish "¿Quién perdió la llave?" over "... Lea perdió la llave." (`no_answer`, cause not isolated).
- Yes/no questions are not answered (`no_question_word`), by design here. Pronouns are not bound. Languages with no UD parser (Greek, Russian) stay `no_codec`.

## Row 2: after the fix, REUSED items (2026-11-29)

The same 36 items run again after one change: an answer never repeats a participant the question names (non-English only; engine.mjs). The items are NOT fresh any more (I had seen the results), so this row is REUSED, EXPLORATORY and says only that the change did not move this set: `RESULTS-RAW-2-after-fix.json`. The German object question that was WRONG on development data ("Was gab Maria Peter?") is not in this set; its fix is a regression test (`thread-lang.test.mjs`): it was answered "Maria", it is now a typed gap `no_answer`. It is a gap and not the right answer ("ein Buch"): the parser tags `Was` as the subject and fuses "Maria Peter" into one name, and that is the parser's error.

The 3 GAPs of row 1 are parser errors, not engine errors, checked on the rows: German "aß" is lemmatized "itzen" (the text's "aßen" stays "aßen", so the question's verb finds no frame); Spanish "Lea" is lemmatized as the verb "leer" (the name is read as an imperative), so the frame has no subject; French "Que" is tagged SCONJ, not an interrogative, so the question has no question word. Fixing them means retraining the codecs, not changing the engine.
