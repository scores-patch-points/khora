# PREREG-ROUND34 — the fold admits every kind of referent the rows show; the proof that it improves the read (written before any run on the held-out files)

## The claim under test (the owner, 2026-11-28)
"Develop this capacity fully and prove it improved the read ... until it is better than it has ever been." The capacity: reading ENCODES
(the codec's rows); who is mentioned is FOLDED from the rows, bound by khora's own activation (the presence rung), written to the pharos
and read back from it. THE REFERENT RULE says why the read scores low: it admits a being only by a name, and names are 15% of what the
giver counts. The rows already carry the other kinds.

## What is built (frozen with this file; hashes in FREEZE-ROUND34.md)
- `native/the-fold/fold-coref.mjs`: `speakersFromRows` (first person singular, first person plural, second person: one referent each
  per document, as round 30 measured to be as good as the quotation structure), `nominalsFromRows` (common-noun referents; rule "head":
  the same lemma and number is one referent), `neuterFromRows` (it / they: the most recent agreeing mention within 2 sentences, a
  subject first). All read from part of speech, features, relation and lemma; no spelling is matched, no text is searched.
- `native/the-fold/pharos-fold.mjs` `foldReferents({ kinds })`: names and he/she by the presence rung as in round 33, plus those kinds,
  in one `text-referents` entry. The configuration is fixed: `{"speakers":true,"nominals":"head","neuter":{"window":2}}`.
- The scorer's `trail-full` arm builds the system from the pharos log's entries alone.

## Development, disclosed
All choices were made on UD English GUM DEV (the round 33 file), which is therefore NOT evidence: speakers alone 33.57, nominals
strict 33.80, definite 34.69, head 37.58, speakers + head 47.73, + neuter (window 2) 49.53 (windows 1 and 4: 49.45, 49.66; not chosen
between: 2 is kept as first tried). The read on dev: 19.98; with its speaker adapter (SPEAKERS=1, round 30) 29.46.

## Data (one run each, `score/run-round34.sh`)
- FRESH: 40 documents of UD English GUM TRAIN (master 4672bc44…), chosen before any run as the first 40 by sha256 of the document id,
  the two plumbing documents (the file's first two) left out; ids in `fresh40.ids.txt` (687a40ac…); heads by udapi 0.5.2
  `corefud.MoveHead` (24973b91…); 10,950 gold mentions. No coreference arm of this repo has been scored on these documents. Caveat,
  stated: earlier rounds used GUM train for name-admission experiments (`gum-falsify3.mjs`) and the parser is not trained on GUM; if the
  read was shaped by any of this material, that favours the read.
- REUSED: UD English GUM test (round 33 addendum 1 ran the read and the names+he/she trail on it once; the new kinds have never run on it).
- Giver: the official CorefUD scorer 4fd7b0e, CoNLL F1, head match, singletons ignored.

## Hypotheses and what falsifies each (per-document paired bootstrap, 10,000 resamples, seed 33)
- H1, THE FOLD IMPROVES THE READ: `trail-full` minus the read's best configuration (`read` with SPEAKERS=1) on FRESH. HOLDS only if the
  95% interval lies wholly above 0. Anything else falsifies it.
- H2, BETTER THAN IT HAS EVER BEEN: the whole-file CoNLL of `trail-full` on FRESH exceeds every English figure this repo has recorded
  under this giver: LitBank dev 43.85 and GUM dev 33.16 (the noun-phrase rung, committed 25866e8 in another session, unpushed), LitBank
  dev 44.74 (round 30, one speaker referent). FALSIFIED if it does not exceed 44.74. Those are other files; the like-for-like figure is H1.
- H3, THE LINKS ARE REAL, NOT THE MENTIONS: `trail-full` minus `trail-full-null` (the same mentions; among nominal mentions and among
  speaker/addressee mentions the referent each belongs to is permuted). FALSIFIED if the interval includes 0: then the gain is mention
  detection and the linking rule adds nothing.
- H4, FROM THE LOG ALONE AND REUSED: an empty log gives zero mentions; the fold run again writes nothing.
- H5, COST: characters per millisecond of the read, of the fold in memory (`fold-ref`), and the seconds of khora's two steps through the
  log, all on FRESH. The claim "faster than the read" is FALSIFIED for the in-memory fold if its chars/ms is not above the read's, and
  reported as it falls for the trail (round 33 found the trail in canonical kinds no faster than the read).
- Reported, no hypothesis: each kind alone (`fold-ref` speakers, nominals); MUC, B-cubed, CEAFe recall and precision; the mention-kind
  mix of the key; the same on REUSED.

## What is not claimed
- Precision is expected to fall (dev: MUC precision 73.5 for the read, 63.8 for the fold): the fold nominates, it does not commit;
  penelope's commit is not in this arm. No claim that "head" is right for a reader that must be precise.
- One speaker referent per document is wrong for a conversation between several speakers; it is the rule round 30 measured, kept as is.
- Nothing is wired into the canonical read; the reading baseline is untouched. 94 (the bar) is not claimed.
