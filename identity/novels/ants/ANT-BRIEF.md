# ANT-BRIEF — the colony's protocol (2026-11-28)

The owner: "if we're still not great, we should send wilson ants at the problems." Read as: E.O. Wilson's colony and our own stigmergy.
Many cheap, independent foragers, each trying ONE idea; each leaves a trail entry (what it tried, what it measured, what it could not
break); success is recruited to a stronger test, failure is recorded and left to fade. Castes: SCOUTS map where the losses are,
FORAGERS test one hypothesis each, SOLDIERS (a second wave, not in this one) try to break what a forager found.

## The problem
He/she (third-person singular) pronoun resolution. The reader lists candidate referents and picks one. Measured so far (right = the
chosen referent's own mentions are, by majority, mentions of the pronoun's gold entity; gold read only to score):
GUM dev 135 of 277 (48.7%) for the fold's guess; GUM test 155 of 295 (52.5%); LitBank (100 novels) 2,856 of 7,800 (36.6%).
The observer's cheap layer ("focus": one candidate that stands after trials and defaults and was the subject of this or the previous
sentence; the pronoun points at it) is right 153 of 277 on dev and 3,016 of 7,800 on LitBank: real, small. Two losses, measured on
GUM test: LISTING (the right referent is not among the candidates: 82 of 295; 45 of those are a chain of pronouns that never reached a name,
27 have no earlier mention the fold admitted, e.g. "this guy in his fifties", "the younger John Edleston", about 12 lie beyond the window of
2 sentences) and CHOICE (the right one is listed and not chosen: 56 of 295). Read `identity/novels/NOTE-ROUND39B-THE-WRITERS-CONTRACT.md`,
`NOVELS-RESULTS-ROUND39.md` (with its addendum) and `NOVELS-RESULTS-ROUND40.md`.

## Data you may use (explore) and may not (sealed)
- MAY: GUM dev key `/home/user/data/gum-corefud/en_gum-ud-dev.heads.conllu` (30 documents); GUM train fresh40 `…/en_gum-ud-train-fresh40.heads.conllu` (40);
  fresh40c `…/en_gum-ud-train-fresh40c.heads.conllu` (40); the LitBank EXPLORE half `/home/user/data/litbank-raw/litbank-explore.conllu` (55 books).
  The GUM train files are the documents the name and person priors were compiled from: absolute levels there are flattered; always compare arms on the SAME file.
- MAY NOT, for any reason: GUM test, GUM train fresh40b, anything under `/home/user/data/litbank-raw/private/` or `/home/user/data/litbank-raw/src/` (the sealed half is
  those books: reading them spoils the confirmation), any other corpus. No downloads. If you think you need data you may not use, say so in your report.

## Setup (your own copy; never edit the shared tree)
`git -C /home/user/khora worktree add --detach /tmp/claude-0/-home-user/50a5e45a-b0c3-55af-8ccc-736bbb40de4d/scratchpad/ants/<your-name> HEAD` and work ONLY there.
Environment for every command: `export KHORA_PRIORS_DIR=/home/user/janus/priors PHAROS_HOME=/home/user/pharos JANUS_HOME=/home/user/janus PENELOPE_HOME=/home/user/penelope`.
Tools (in your worktree): `identity/pronouns-multilingual/score/weigh-arm.mjs` (janus's candidate listing with slots, defaults, trials; penelope's weighing; `FOLD_FOCUS=subject` is the cheap layer,
`FOLD_FOCUS=object` the control; it takes `layers` and a `trace` and returns the body with `guess` rewritten); `identity/novels/round40-focus-count.mjs <key>` (three arms per file: fold, focus=subject, focus=object; right counts, paired better/worse, exact sign test);
`identity/novels/round39-pronoun-count.mjs` (arms by layers, "gold among candidates", buckets by how many stand); `identity/novels/round39-ceiling.mjs` (why the right referent is not listed, by class; `CHAIN=1` for the chain view);
`native/the-fold/fold-coref.mjs` (beingsFromRows, nominalsFromRows, neuterFromRows, constructsFromRows); `native/the-fold/pharos-fold.mjs` (foldReferents); `native/kernel/activation.js` (the decay the presence rung uses; PRIOR WORK: reuse, do not rebuild);
`native/adapters/text/pronouns.js` (resolvePronounsByPresence); janus `native/organs/binding-evidence.mjs` (bindingsOf, `slots`). A run over one file takes minutes; cache what you can.

## The rules (the house rules; each cost a round)
1. STATE YOUR HYPOTHESIS AND WHAT WOULD FALSIFY IT IN YOUR REPORT FILE BEFORE YOU RUN IT. At most THREE variants of your idea; list EVERY variant you tried, including the ones that failed, with the number of times you looked at each file.
2. Every number with its split label (DEV = disclosed, explore, one of: GUM dev, fresh40, fresh40c, LitBank-explore) and the same arms on the same file. Compare to the fold's guess AND to the observer's cheap layer (`FOLD_FOCUS=subject`) as baselines, and include a CONTROL that must do worse (a shuffled or wrong version of your signal).
3. No regular expressions or string matching on language: classes come from the reader's rows (upos, feats, deprel, lemma compared exactly). A pattern on a file format is declared `// regex-ok: <why>`. No hand-set thresholds without calling them a declared dial with the reason; prefer units of the data's own spread or a shuffled null. No model, no embeddings.
4. A gain on one file is a lead, not a result: report it on at least two files. A gain that fits the files you tuned on and not a second is the usual outcome (the ledger: dev-only gains survived 3 of 20): say so plainly.
5. Do NOT commit, do NOT push, do NOT touch any repo other than your own worktree, do NOT edit `/home/user/khora` itself. Write your code in your worktree; save `git -C <worktree> diff > /tmp/claude-0/-home-user/50a5e45a-b0c3-55af-8ccc-736bbb40de4d/scratchpad/ants/<your-name>.patch` (include new files via `git add -N`).
6. Quote the trace of what you found, not a conclusion: a count, a file, a split. A negative result is a finding: record it with its falsifier. If your tool or the data does what the brief says it does not, say so.
7. Stop when you have an answer, or after about 30 tool calls, whichever comes first. Do not widen your hypothesis to rescue it.

## What to return (at most 450 words) and write to `<worktree>/ANT-REPORT.md`
Name; hypothesis; what would falsify it; every variant tried; per file: baseline fold right, observer's cheap layer right, yours right, paired better/worse, exact sign test, the control, and the LISTING coverage (share of pronouns whose gold entity is among the candidates) if your idea changes the listing; your verdict
(RECRUIT: shows on two or more files with its control worse / DROP / INCONCLUSIVE); the patch path; and ONE thing a soldier should try to break it with.
