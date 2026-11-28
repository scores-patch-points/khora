# NOTE — what is said of a referent, typed by the kārakas (EXPLORATORY, 2026-11-28; not preregistered, nothing scored)

The owner's statement: surprise is how much an assertion changes the reader's hold on ONE referent, and it depends on the frame
("doctor" after "pharmacist" is a kind contradicted in one frame and a change across frames; "tired" after "hungry" is a state
changing). Built: `native/the-fold/fold-assertions.mjs` (`assertionsFromRows`, `movementOf`) over `karakaRows` and the fold's
referents; test `native/tests/fold-assertions.test.mjs` (the toy cases behave as stated).

Probe (`round37-assertions-probe.mjs`), split DEV (UD English GUM dev, 30 documents, heads a171dd27…), no gold used:
1,461 sentences, 1,193 say something of a referent; 1,582 referents, 1,154 have something said of them. Typed: acts 1,367; of 907;
undergoes 871; quality 764; receives 144; kind 128 (first 113, contradicted 9, changed-across-frames 5, same 1); state 86 (first 70,
changed 12, same 4); instrument 45; source 27.

Read by eye, the 9 contradictions are mostly NOT contradictions; each names a missing piece:
- "I — Lauren -> Sahar -> Lahore" (podcast): one speaker referent per document, so two speakers' self-introductions collide
  (round 36's turn speakers would separate them; a place said with a copula is not a kind).
- "things — pail -> mop": a list of members read as kinds of the whole.
- "you — trouble -> thinking": "in trouble" and a progressive read as kind predicates (parser and copula class).
- Kinds have no grain: "doctor" after "surgeon" would be a contradiction; a kind giver (is-a) is absent — TYPED GAP.
States changing (hungry -> smart -> tired; smart -> stupid) read as intended.

Negative so far: on real text the verdicts measure the referent fold's and the parser's errors more than the text's surprises. Falsifier
for any later claim: a hand-labelled sample of kind pairs where the verdict must beat "every second kind is a contradiction".
