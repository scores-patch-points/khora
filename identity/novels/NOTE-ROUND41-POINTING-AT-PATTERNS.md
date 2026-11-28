# NOTE — round 41: pointing at patterns, the baseline (EXPLORATORY, 2026-11-28; nothing preregistered)

The owner: "develop the ability to point at patterns." READ AS (the main session's reading, say so if it is wrong): in the cube (`native/kernel/cube.js`) Number=Plur is SIG·Pattern: pointing at a recurrence or a SET. Everything pointed at so far was one individual (he/she). The pronouns that point at sets and events are THEY, WE, IT and the demonstratives. Script: `identity/novels/round41-pattern-baseline.mjs` (classes from the reader's rows, never a word: THEY = PRON, Person=3, Number=Plur; WE = Person=1, Number=Plur; IT = Person=3, Gender=Neut; DEM = PronType=Dem; single-token gold mentions only).
How to read the columns: ANSWERED = the fold gives the pronoun a referent with some other mention; RIGHT = that referent's other mentions are, by majority, mentions of the gold entity; REPRESENTED = some referent of the fold carries the gold entity at all (a noun met once is not listed unless something binds it, so this understates what could be found).

| class | file (split) | n | answered | right | gold entity represented |
|---|---|---|---|---|---|
| THEY | GUM dev (disclosed) | 176 | 166 | 26 (14.8%) | 54 (30.7%) |
| THEY | fresh40 (train, flattered) | 199 | 182 | 8 (4.0%) | 32 (16.1%) |
| THEY | LitBank explore | 647 | 617 | 27 (4.2%) | 62 (9.6%) |
| IT | GUM dev | 254 | 242 | 16 (6.3%) | 60 (23.6%) |
| IT | fresh40 | 345 | 338 | 16 (4.6%) | 67 (19.4%) |
| IT | LitBank explore | 187 | 186 | 1 (0.5%) | 65 (34.8%) |
| DEM | GUM dev | 56 | 0 | 0 | 9 (16.1%) |
| DEM | fresh40 | 81 | 0 | 0 | 9 (11.1%) |
| DEM | LitBank explore | 6 | 0 | 0 | 2 (33.3%) |
| WE | GUM dev | 252 | 252 | 206 (81.7%) | 223 (88.5%) |
| WE | fresh40 | 320 | 316 | 272 (85.0%) | 285 (89.1%) |
| WE | LitBank explore | 484 | 475 | 270 (55.8%) | 302 (62.4%) |

What the gold entities are made of (non-pronoun gold mentions' head rows): THEY: mostly plural nouns (93 of 176 on dev; 272 of 647 on LitBank), then plural noun plus singular noun mixes (groups assembled from several mentions), coordinations, and an unnamed group (15; 35; 127 of 647). IT: mostly a singular name or noun (139 of 254 on dev), then events and clauses and coordinations. DEM: singular nouns, events and clauses, coordinations. WE: mostly NO non-pronoun mention at all (116 of 252; 206 of 320; 311 of 484): a speaker group never named.

**Findings (exploratory).** The fold answers THEY and IT almost every time and is right on 0.5 to 15% of them; it never answers a demonstrative; WE works where the speaker rung works (GUM) and less in novels. The gold set is represented by a referent of the fold for under a third of THEY and IT pronouns, and as little as 9.6% of THEY on LitBank. The loss is mostly LISTING: the set or the event is not a referent. The next step is to put ants on it (colony, same rules): THEY (a group referent: plural nouns, coordinations, a group opened by the pronoun itself, as the slots ant did for he/she), IT (an inanimate focus and the expletive excluded by the rows), DEM (the previous clause as an event referent).
Caveat: single-token gold mentions only; an expletive "it" has no gold mention, so it is not in this table at all.
