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
