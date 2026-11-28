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

## CORRECTION (2026-11-28, later): the frame's time and cause participants are withdrawn
Another session's measurement (40 English texts, consistency only, no gold roles; reported by message, scratchpad only, not in a repo) found that 58-63% of kāla is the marker "as" (a table bug: "as" is in ENG_MARK and missing from ENG_CASE) and 64% of hetu is "if" (a condition, not a cause); adhikaraṇa (in, at, on) is 86% contested; kartṛ and karman are decided by relation and voice (92% and 79+14%, karman includes clauses 20-23% of the time); apādāna and karaṇa are the cleanest obliques; sampradāna and adhikaraṇa carry a contested band. My frames used adhikaraṇa, kāla and hetu lemmas together with the tense, so some "changed across frames" verdicts above rested on those. `fold-assertions.mjs` now keeps only the tense and adhikaraṇa in the frame; the toy cases (tense Past against Pres) are unchanged and the test passes. The probe was not re-run, so the counts above are NOT restated. The table bug is in a reading file and is the other session's finding to fix.

## CORRECTION 2 (2026-11-28, later): adhikaraṇa withdrawn from the frame too; where a hole can flag a parser error
The same session's masked-subtree experiment (exploratory, English, 40 texts, 24,319 holes, no gold roles, a frozen RoBERTa-base inside spaCy en_core_web_trf fine-tuned for parsing, not masked prediction; reported by message, scratchpad only) recovers the kāraka from the context alone with the marker removed at: kartṛ 77%, karman 63%, hetu 50%, prayojana 44%, apādāna 28%, sampradāna 22%, kāla 19%, adhikaraṇa 18%, karaṇa 17% (macro-F1 0.347 against 0.106 shuffled and 0.241 for position only). Unsupervised clusters of the holes are structural (subject, object, possessor, modifier, post-noun "of", fronted adverbial clause, one post-verb oblique lump), cluster-to-label NMI 0.18 to 0.21, no stable number of clusters. Two consequences for this file: (1) "the hole disagrees with the label" can flag a parser error only for kartṛ and karman; for the obliques the context cannot tell instrument from place from recipient from source, so a disagreement there says nothing about the parser; (2) `fold-assertions.mjs` now keeps only the TENSE in the frame (kāla, hetu and adhikaraṇa are all withdrawn); the toy cases, which differ in tense, are unchanged and the test passes. The probe above was not re-run and its counts are not restated.

## CORRECTION 3 (2026-11-28, later): the marker-kept rerun gives no independent check on an oblique label
The same session reran the masked-subtree experiment keeping the preposition and masking only the noun phrase under it (exploratory, English, 40 texts, no gold roles, 10,646 oblique units with a kept marker, 7 roles; reported by message, scratchpad only). Leave-one-text-out macro-F1: shuffled labels 0.093; the marker word alone 0.849 (CIRCULAR: karaka-total assigns the label from that very word); the hole with the marker visible 0.816; hole plus marker word 0.945. Per-role recall from the hole with the marker visible: karaṇa 84, sampradāna 70, apādāna 84, adhikaraṇa 79, kāla 84, hetu 94, prayojana 85 (marker masked earlier: 17, 22, 28, 18, 19, 50, 44). So the roles are recoverable once the marker is in the ground, but the label was computed from the marker, so this mostly recovers the rule, not the truth. The test that could have given a flag, whether the hole separates place from time inside the contested markers (in, at, on; trained on holes after uncontested markers, applied to 1,801 unseen units, validated by whether the removed span's last word is a time or a place word built from other texts' uncontested markers): NO separation (predicted time-like: time word 6.1%, place word 3.0%; predicted place-like: time word 7.4%, place word 5.6%); the most "time-like" spans were manner phrases ("in a hoarse growl"). A third test (to and for, recipient against purpose) was not run: a design error of that session's, reported. Consequence for this file: the oblique roles stay withdrawn; the clean results remain only kartṛ and karman recoverable from context alone (77% and 63%); apādāna and karaṇa are marker-clean, which is consistency and not correctness.
