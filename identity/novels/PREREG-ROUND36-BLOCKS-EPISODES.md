# PREREG-ROUND36 — blocks the document declares, episodes the reader finds (written before any run on the held-out files)

## The direction (the owner, 2026-11-28)
"We definitely need to use DMD to find the sections within a document, and we should have it respect whatever asserted structure it
offers the reader, and see what's meaningful there ... But also it should emergently discover these small sub-holons ... think of what
is the best term to call these sections, and to distinguish between self-declared ones and emergent ones."

## Terms, fixed here
- A **block** is what the DOCUMENT declares: a paragraph, a heading, a list item, a quotation, a speaker's turn. Evidence, not truth.
- An **episode** is what the READER finds, from the reading and blind to the blocks. Its **focus space** is the referents alive in it.
(The distinction is van Dijk's, episode and paragraph; the focus space is Grosz and Sidner's. Cited from memory, not re-read today.)

## What is built (frozen with this file; hashes in FREEZE-ROUND36.md)
- `native/the-fold/fold-episodes.mjs`: `blocksOfText` (layout blocks of a plain text); `episodesByCarry` (the difference that makes a
  difference, as "where": a boundary where the next two sentences mention nothing the two before did, a local minimum at or below the
  alpha quantile of the carry the SHUFFLED sentence order gives); `episodesBySurprise` (`kernel/surprise-segments.js`, unchanged, over
  the codec's lemmas). Window 2 is declared from a measurement (96% of he/she/it/they links reach no further, GUM dev); alpha 0.05,
  draws 20, seed 1, order 3, minLength 3 are the surprise rules received from pharos, not set here.
- `fold-coref.mjs` `speakersFromRows({ blocks })`: in a block that declares its speaker, I is that speaker and you is the one addressed
  (the same referent as that speaker's own I). `neuterFromRows({ groupOf })`.
- `pharos-fold.mjs`: `writeMarks({ blocks })` keeps the declared blocks with the marks; `foldReferents({ blocks, kinds })` with
  `speakers: "turn"`, `episodes`, `neuter.scope`. The scorer's writer reads GUM's own structure lines (`# newpar_block`: p, head,
  item, list, figure, quote, sp who/whom) through `score/gum-blocks.mjs`.
- Configuration, fixed: round 35's, with `"speakers":"turn"` and `"episodes":"both"`.

## Development, disclosed (UD English GUM DEV; not evidence)
- Declared blocks carry meaning: of links to the previous sentence, 15% of he/she/it/they cross a block boundary where 35% of all
  adjacent sentence pairs do; names cross 44% (a new block re-establishes a name).
- Coreference: round 35's configuration 54.75; speakers by declared turn 55.90 (chosen). It/they offered only candidates of its own
  block 55.88, of its own episode 55.84 (NOT chosen: no gain).
- Episodes against declared blocks: by carry 259 boundaries, 37.1% on a block start where random placement gives 36.2% (per-document
  lift -0.5 points, interval [-8.3, +7.2]); by surprise 90 boundaries, 32.2% against 32.8% (+1.6 [-8.1, +11.7]). No agreement.
- Episodes against GUM's gold centering transitions: the centre CONTINUES (continue or retain) at 10.0% of carry-episode starts
  against 22.2% of other sentences (per document -7.7 points, [-14.9, -0.0]); by surprise 13.3% against 20.5% (-10.6 [-19.2, -1.5]).
  For comparison it continues at 14.5% of declared block starts.

## Data (one run each, `score/run-round36.sh`)
- REUSED: UD English GUM test (clean: not in GUM train). FRESH-C: GUM train positions 81-120 in the round 34 order
  (`fresh40c.ids.txt` 9e69b463…; heads file 9716188a…; 11,264 gold mentions), never scored. The GUM-train caveat of round 35 holds
  for FRESH-C's he/she step. 75 train documents remain unscored after this round.
- WHAT THE NEW ARM IS GIVEN THAT NO EARLIER ARM WAS: the document's declared blocks, including, in transcripts, whose turn each block
  is and whom it addresses. That is structure the source document carries (a transcript's speaker labels), not coreference annotation,
  but it is new information: the comparison is "the same fold with and without the document's declared structure".

## Hypotheses and what falsifies each (per-document paired bootstrap, 10,000 resamples, seed 33)
- H1, DECLARED TURNS IMPROVE THE READING: `trail-full` under round 36 minus round 35, 95% interval wholly above 0 on REUSED and on
  FRESH-C. Anything else falsifies it.
- H2, EPISODES BEGIN WHERE THE CENTRE DOES NOT CONTINUE: for carry episodes, the share of episode starts whose gold transition is
  continue or retain, minus that share over the document's other sentences, per document; HOLDS only if the interval lies wholly
  below 0 on both files. (On dev its upper end touched 0.)
- H3, EPISODES ARE NOT THE DECLARED BLOCKS: stated expectation from dev, that the per-document lift of carry-episode starts over random
  placement on declared block starts has an interval that INCLUDES 0. FALSIFIED if the interval lies wholly above 0 (then the reader's
  episodes do track the author's blocks) or wholly below (they avoid them).
- Reported, no hypothesis: the same two measures for surprise episodes; MUC, B-cubed, CEAFe; seconds and log bytes.

## Not claimed
That either kind of episode is "right": there is no gold for episodes here, only two external witnesses (declared blocks, gold
transitions). Nothing about languages other than English or about plain-text blocks (`blocksOfText` is built and unit-tested, not scored).
