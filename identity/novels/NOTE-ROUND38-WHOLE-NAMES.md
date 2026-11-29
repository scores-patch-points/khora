# NOTE, round 38: the whole name as the key (`names: "whole"`), EXPLORATORY

2026-11-28. Split: **DEV, disclosed** (UD English GUM dev, 30 documents, `/home/user/data/gum-corefud/en_gum-ud-dev.heads.conllu`); the
rule was written while reading these documents, so every number here is exploratory. No preregistration, no fresh run. Code read at
`55f6d38` (branch `ccr-40ad7623-3d1ajm`), changes uncommitted. Follows `NOTE-ROUND38-THREE-SHIFTS.md`, ADDENDUM 2, item (1).

## What `ref` hashed, and why fragments became keys

`fold-coref.mjs beingsFromRows`: `ref = ref:name:sha16(key)`, where `key` is the lemmas of the FIRST name the being met, a name being
the contiguous PROPN run (parts joined by flat, flat:name, compound). Three causes, read from the rows:

1. The run is PROPN only. The codec reads "United States" as `United/ADJ/amod States/PROPN` (lemma `State`), so the name IS the bare
   head; the same for "National Library", "British Library", "European Union" (35 such adjectives on dev).
2. A name continued by a particle is cut there: "Earl of Clare", "Court of Appeal", "Wealth of Nations" (11 on dev) are keyed "Earl",
   "Court", "Wealth".
3. The fold is causal. A short name met before the longer one that holds it keeps its being, the longer one joins it, and the ref
   stays the fragment's hash ("Tagore" before "Rabindranath Tagore": key `Tagore`; the other order: key `Rabindranath Tagore`). A
   title is hashed into the key ("Professor Eastman").

## What was built (off by default)

`beingsFromRows(rows, { names: "whole", language | nameParts })` -> `native/the-fold/fold-names.mjs wholeNameBeings`. The header of
that file is the rule. In short: the whole name = the PROPN run, less leading titles of the language's NamePartsPrior@1, plus the
capitalised-lemma adjectives the parse hangs on it, plus one continuation by a linking particle; names are settled longest first over
the whole text (one longer being: join; two: held open; none: its own); the key and ref are the being's longest whole name; mention
spans are not moved; `aliases: [[refA, refB]]` for a name in a parenthesis directly after another (not merged). Measurement switch:
`FOLD_NAMES=whole FOLD_NAMES_LANG=en`. With neither option nor switch the output is identical on all 30 dev documents (compared
against the file at `55f6d38`).

Declared dials: (a) an adjective is part of a name when the codec's LEMMA for it is not lower case; (b) only LEADING titles are left
out; (c) one continuation, never two; (d) a name is never joined through a continuation.

Reused: `name-spans.js` `namePartsFrom`, `foldToken`, `NAME_PARTICLES`; `prior-source.mjs`. Not reused: `nameSpans`/`nameNesting`
(they cut a surface with a pattern and assume head = last word), `cast-identity.js` (its steps scan the text's capitals; none takes
rows), `referents-in-order.mjs` (causal; titles by lower-case recurrence of the form), `aliases.js` (not row-based).

## Numbers (all DEV, exploratory, 2026-11-28)

Fixed giver, arm `fold-ref` with the round-37 kinds (`FOLD_CLITICS=1 FOLD_LEXICON=1`, kinds as in the harness line), head match,
singletons ignored:

| | MUC R / P / F1 | B-cubed F1 | CEAFe F1 | CoNLL F1 |
|---|---|---|---|---|
| today (tag `nmbase`) | 66.38 / 64.01 / 65.17 | 52.77 | 46.32 | **54.75** |
| `names: whole` (tag `nmwhole`) | 66.38 / 64.15 / 65.24 | 52.75 | 46.39 | **54.80** |

+0.05: no measurable change inside a text (B-cubed recall 53.53 -> 53.32, precision 52.03 -> 52.20). The key matters across texts,
not within one.

Beings (names only, `beingsFromRows` over the 30 documents): 572 -> 583; held open as ambiguous 7 -> 13. Bare-fragment beings (a
being whose key is one lemma that is a word of a longer name of the same text): 30 -> 17 by each mode's own inventory of names;
against the whole-name inventory today's count is 59 (59 -> 17). The 17 left: 6 are the complement of a continuation, kept apart on
purpose ("Appeal" / "Court of Appeal", "Florence" / "Stones of Florence"); the rest fit two or more longer names and are held open
("University", "Australia", "Iodine", "Norton", "Emperor", "Congress", "Cyclone", "Phailin", "Student", "Athens", "Coron"). Names whose
key changed: 73. Aliases declared by a parenthesis: 1 (National Library of the Netherlands = Koninklijke Bibliotheek; right).

Ten keys that changed (mention: before -> after): States: `State` -> `United State`; Library: `Library` -> `British Library`;
Union: `Union` -> `European Union`; Tagore: `Tagore` -> `Rabindranath Tagore`; Miss Chaworth: `Miss Chaworth` -> `Mary Chaworth`;
Lord Diplock: `Lord Diplock` -> `Diplock`; Court: `Court` -> `Court of Appeal`; Department: `Department` -> `Department of Homeland
Security`; Columbia Lottery Corporation: `Lottery Corporation` -> `British Columbia Lottery Corporation`; South Australia:
`Australia` -> `South Australia`.

The audience probe (`round38-audience-probe.mjs`, half-documents; same DEV file):

| | referents | nominated | scored | all same by gold | names same by gold |
|---|---|---|---|---|---|
| today | 1689 | 157 | 126 | 45.2% | 23/34 (67.6%) |
| `names: whole` | 1694 | 147 | 118 | 44.9% | 19/26 (73.1%) |

## Negative, and not done

- **The gain on names is small and costs recall.** 8 name pairs are no longer nominated: 4 were different things, 4 were the SAME
  by gold. The mechanism: a half that says only the short name and a half that also says the long one now carry two keys (the 4 lost pairs were not listed one by one). 26 pairs is too few to
  call 73.1% against 67.6% a difference. Falsifier: a fresh split where the share of same-by-gold name pairs does not rise, or
  where the same pairs lost outnumber the different pairs lost.
- **Still nominated and not the same (7):** "States" (gold gives two entities), "President" (not in the titles prior, and here a
  name), "Year", "Education", "Americans", "Clare", "Mangal Shobhajatra". A whole-name key does not touch these.
- **A place joins the thing named after it**, as today, and now takes its key: "Cambridge" -> `Cambridge Whig Club`, "Dhaka" ->
  `Dhaka University`, "Sydney" -> `Sydney Morning Herald`, "Harrow" -> `Harrow School`. The rule "a fragment of exactly one longer
  name joins it" is the cause; cast-identity's FOLD step has the exception (a one-word name beside that name plus common nouns),
  which needs word classes this fold does not read yet. Not done.
- **Chained names are not split** ("Spain Marshall Plan", "State Congress", "York willhappen", "BEHALF of PETITIONERS Mr"): the
  parser's run is taken as given. referents-in-order's side-by-side splitting was not ported.
- Not done: "also known as" / "known as" declarations (the prior's confirm rates are 0.10 and 0.17 on 10 and 6 fires: too thin to
  build on); initials; a nominal title ("Madam Speaker", "President Bush" with the title read as NOUN) is outside the PROPN run and
  untouched; titles in other languages (typed gap `no_name_parts_prior`).
- The parenthetical alias fired once on dev: nothing can be said of its precision here (the prior's own 0.4776 is on its corpus).
- `native/tests/reading-baseline.test.mjs` is red: `fold-coref.mjs` is a reading-critical file and its text changed (default output
  did not). Not re-recorded, by instruction. `fold-names.mjs` is not yet in `READING_FILES`.
