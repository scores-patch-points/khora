# NOTE — the three shifts, and the first audience (EXPLORATORY, 2026-11-28; not preregistered)

The owner (2026-11-28): "instead of day and night we have 3 shifts. Penelope did do things besides weaving and unweaving." She also
questioned the stranger, set the bow, tested the bed, sorted true dreams from false, and held open for years.

## The shifts (each writes to the pharos; each is told apart by what it may decide)

| | DAY: the loom | NIGHT: the unweaving | THE AUDIENCE |
|---|---|---|---|
| holon | khora | janus | penelope |
| unit | one text | the record | one claim about one pair of referents |
| woken by | a text arriving | a judge improving | a nomination, or an asker |
| may decide | nothing | what to nominate; what no longer stands | same up to which ground; held; refused |
| must never | bind across texts, judge | decide sameness, read a text again | take a key (a name) as proof |
| built on | `the-fold/pharos-fold.mjs` foldText (marks, referents; ids scoped to the text) | janus `native/organs/referent-stops.mjs` nominate, stopsFor (`sameness-candidate`, CON·Figure) | penelope `organs/equivalence.mjs` declareLadder, judge, rejudge, marksFor (`equivalence-judgement`, EVA·Figure), which existed since 2026-11-14 |

The audience was not built: it was found. Penelope's equivalence judge already says "same up to <rung>" over a declared ladder of
grounds, names the rungs left undecided (a hold that says which trial would settle it) and re-judges under a longer ladder. What was
missing was the finder's stops for a pair of REFERENTS; that is janus's new organ, fed by `the-fold/fold-assertions.mjs`
factsOfReferents (key, Gender, Number, typed assertions with frames, same-thing keys). Grounds, loosest first: key, agreement, kind,
corroboration. NOT YET: her own mark door (`organs/weave-mark.mjs`) is pinned to a pharos hash this checkout does not have, so the
probe weaves her marks with the pharos library directly (a deviation); no penelope runner; no TAPESTRY or GLAUCA entry.

## The control and the result (split DEV, disclosed: UD English GUM dev, 30 documents, heads a171dd27…; one look, then one fix)

`round38-audience-probe.mjs`: each document is cut at its middle sentence and the halves are read as two texts; a gold chain that
crosses the cut says which referents are one. 60 texts, 1,689 referents. Day 6.8 s, night 0.6 s, audience 0.03 s; log 0.73 MB.
After the first look I/we/you keys were taken out of nomination (who they are is set by the speaker, never by the key).

The night nominates 159 pairs; 126 can be scored (33 have no gold mention at any span).

| | pairs | same by gold |
|---|---|---|
| baseline: one key, one referent | 126 | 57 (45.2%) |
| key is a name | 34 | 23 (67.6%) |
| key is a common noun's head | 92 | 34 (37.0%) |
| audience: same up to agreement only | 90 | 43 (47.8%) |
| audience: same up to corroboration | 35 | 13 (37.1%) |
| audience: refused at agreement | 1 | 1 (100%: a wrong refusal) |

**NEGATIVE.** Corroboration as built does not mark sameness: pairs that share a fact beyond the key are the same LESS often (37.1%)
than pairs that do not (47.8%); for names 4 of 9 against 18 of 24. A shared verb or modifier lemma ("say", "new") is common, not
telling. The one refusal (he against she) was wrong, so it rests on a wrong pronoun binding. No kind stop was ever decided.

What the bed test teaches and this ground lacks: the token must be one ONLY the true referent would hold. A fact corroborates in
proportion to how rare it is among the referents it could have been said of. That is a measured quantity (the fact's surprisal over
the record, with a shuffled null for chance sharing), not a threshold; it is the next ground to build, preregistered.

Cautions on the scoring: a name inside a longer gold mention is mapped to the mention that ends where it ends, which may be another
entity (names at 67.6% is lower than expected and is not diagnosed); a common noun's head as a key ("people", "time") nominates
many pairs that nobody would propose.

Falsifier for any later claim of the audience: on a fresh split of this control, pairs it calls "same up to" its strictest ground
must be the same by gold more often than the baseline, with a paired interval excluding zero, and its refusals must be mostly right.

## CORRECTION (the owner, 2026-11-28, after this note): the three shifts all happen in penelope

The table above gives the day to khora and the night to janus. That is wrong. The three shifts are PENELOPE's own (her Generate
mode: weaving, unweaving, the audience); she calls on khora and janus inside them. Khora and janus each have their own three core
moves, their mode across the three domains (`kernel/cube.js`): khora Differentiate (NUL, SEG, DEF), janus Relate (SIG, CON, EVA).
Read so, what was built stands under other names: `foldText` is khora's cut; janus `nominate` is a SIG (these two may be one) and
`stopsFor` a CON with the weighing left open; the runner that orders them into shifts is not built and belongs in penelope.
