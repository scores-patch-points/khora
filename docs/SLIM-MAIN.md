# Slimming main: how, and how to hand it to a new agent (2026-11-29)

**What this is.** khora's tree held about 5,670 tracked files; the reader, its guards and its doors are about 2,600 of them. The rest is the research record (experiment runs, preregistrations, results, cached outputs) and loose root scripts. The owner asked for main to be cleaned up, with the history keeping everything. `scripts/slim-main.mjs` does it by rules, not by a hand list, and refuses to commit unless `npm test` fails in exactly the way it did before.

**What it removed in the first run** (khora `e3afbcd`, 5,670 to 2,594 tracked files): `eval/keyed` (1,531), `identity/novels` (370), `identity/pronouns-multilingual` (259), most of the rest of `eval/` and `identity/`, and 35 root files that nothing kept reaches. Every number: `node scripts/slim-main.mjs` (plan mode).

**The pre-cleanup commit is `e3afbcd`.** Anything removed is there: `git show e3afbcd:<path>`, or `git checkout e3afbcd -- <path>`.

## Do it (a new agent, or the owner)

Needs: a khora checkout on `main`, equal to `origin/main`; the reader's priors (`KHORA_PRIORS_DIR`, today `janus/priors`); pharos beside khora or `PHAROS_HOME`; Node 20+.

1. **Plan, change nothing.** `node scripts/slim-main.mjs`. Read the counts and the top folders.
2. **Archive first, if the owner wants a second copy** (the owner said git history is enough, so this is optional): the private repo is `scores-patch-points/archive`. A cloud session cannot see it until the Claude GitHub App is installed on it (https://github.com/apps/claude/installations/select_target); a local machine with `gh` logged in can push to it. `node scripts/slim-main.mjs --apply` pushes `main` and the tags there and refuses to cut unless the archive's main equals local main. Use `--skip-archive` only when the owner says so.
3. **Cut and verify.** `node scripts/slim-main.mjs --apply [--skip-archive] --push`. It runs every step of the `native-kernel` workflow (check-wiring, the guards, native test, organ gate, Heimdall gate, root gate, code gate) before and after the cut, on a new branch (`slim-main`), and commits only if each step has the same test count, failing set and exit status. About 10 minutes. If it exits 2, nothing is committed: read what changed, add the missing path to the keep rules in the script (see "What it keeps"), and run again.
4. **Open a PR** from the pushed branch and say in it: the counts, `e3afbcd` as the pre-cleanup commit, and that the failing set is unchanged. **Do not merge without the owner's word.** `native-kernel` is red on main: it stops at the organ gate (7 known failures) and SKIPS the Heimdall, root and code gates, so a red check on this PR does not prove the cut is clean. Compare the organ gate's test count on the PR with main's (CI log: `# tests N`): a lower count means test files stopped loading.
5. **After merge**, in pharos run `node gu/bin/gu.mjs where`. gǔ pins khora files by sha256; the cut keeps every file gǔ loads, so it should report `entry-match` (khora's commit moved) and nothing drifted. Re-pin with `node gu/bin/gu.mjs pin` and commit `gu/gu.json` to refresh the commit.

## What it keeps (and why: each was found by a test failing the first time)

- `eval/reading-baseline`: the guard that the reading-critical files hash to what was recorded.
- `eval/referents`, `eval/meaning/atoms`, `eval/competency`: code and data other kept code loads or the docs cite (`referent-read.mjs`, `identity-seat.mjs`, `PRESENCE-DIALS-B.json`, `coref-ranker.json`).
- `identity/givers`: lookup tables with provenance that the reader loads at run time.
- Every `eval/` or `identity/` path that `CLAUDE.md` or `README.md` names (the test "every repo path CLAUDE.md names exists" fails otherwise).
- Every file a pronoun register cites as its evidence (`evaluation.resultsFile`; the test "no unmeasured binding ships" fails otherwise).
- **Everything kept code imports or reads from `eval/` or `identity/`**, found by scanning every kept source file for a path into those folders and following imports (a native test imported `eval/cast`; the first cut removed it and the whole test file stopped loading, 21 tests vanished).
- Root files reachable from kept code, plus tests of modules that stay.

## What to watch for

- A cut that "passes" because a test file now fails to load shows up as a lower test count; the script compares the count as well as the failing names.
- Known failures on `e3afbcd`: the organ gate has 7 (CI), and the root gate has 7 locally (five `opencode-gather-reason` tests, `janus finds a second maker of one made thing`, `the shipped grc register is the unmeasured baseline today`). They fail without the cut too. Do not fix them in this change.
- **Count, not just failures.** The first two attempts both looked green locally and were wrong: one broke `check-wiring`, the other removed `eval/cast` and silently dropped 21 organ tests (478 to 458). A cut is clean only if every step's test COUNT is unchanged.
- Do not rewrite history, force-push, or push `main`: the script does none of these and neither should you.
- Doing this to another repo (janus, penelope, pharos): copy the script, change the keep rules for that repo's guards, run plan mode first, and expect its tests to name what you missed.
