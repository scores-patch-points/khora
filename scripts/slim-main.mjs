#!/usr/bin/env node
// scripts/slim-main.mjs: slim khora's main to what the reader, its guards and its doors need, after keeping the full tree in a private archive.
// (2026-11-29, the owner: "put everything non essential into an archive"; the history keeps every file either way.)
//
//   node scripts/slim-main.mjs                       PLAN: print what would be kept and removed. Changes nothing.
//   node scripts/slim-main.mjs --apply               archive the full tree, cut it on a new branch, run npm test before and after, commit if the failing set is identical
//   flags:  --archive <owner/repo>   the private archive (default scores-patch-points/archive)
//           --skip-archive           do NOT push the archive first (only if the owner says the git history is enough)
//           --push                   after a clean verify, push the slim branch to origin (no PR, no merge)
//           --branch <name>          the slim branch (default slim-main)
//
// WHAT IS REMOVED (rules, not a hand list; the plan prints the result):
//   eval/ and identity/ except: the guard inputs (eval/reading-baseline), code and data that eval/ files other code loads (eval/referents, eval/meaning/atoms, eval/competency),
//   identity/givers (runtime lookup tables with provenance), every eval/ or identity/ path the standing docs (CLAUDE.md, README.md) name, and every file a pronoun register
//   cites as its evidence (evaluation.resultsFile: "no unmeasured binding ships"); plus root files that no kept code reaches and no other tracked file names.
// WHAT IS NEVER TOUCHED: everything else (native/, cli/, canon/, vendor/, scripts/, tests/, docs/, plugin and workflow folders).
// SAFETY: it refuses a dirty tree, a branch other than main, a main behind origin, an archive whose main does not equal local main after the push, and a slim tree whose
// failing tests differ in any way from the unslimmed baseline. It never force-pushes, never pushes main, never merges and never rewrites history.
// Node built-ins only.
import fs from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const flag = (n, d = null) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1] ?? d; };
const has = (n) => args.includes(n);
const APPLY = has("--apply"), SKIP_ARCHIVE = has("--skip-archive"), PUSH = has("--push");
const ARCHIVE = flag("--archive", "scores-patch-points/archive"), BRANCH = flag("--branch", "slim-main");
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28 }).trim();
const lines = (s) => s.split("\n").filter(Boolean);
const die = (m) => { console.error(`slim-main: ${m}`); process.exit(1); };

// ---- the plan: which tracked files stay and which go (pure; reads the tree, writes nothing)
export function plan() {
  const tracked = new Set(lines(git("ls-files")));
  const keep = new Set();
  for (const d of ["eval/reading-baseline", "eval/referents", "eval/meaning/atoms", "eval/competency", "identity/givers"]) for (const f of tracked) if (f.startsWith(`${d}/`)) keep.add(f);
  for (const md of ["CLAUDE.md", "README.md"]) {
    if (!fs.existsSync(md)) continue;
    for (const m of fs.readFileSync(md, "utf8").matchAll(/[A-Za-z0-9_./-]+\/[A-Za-z0-9_.-]+\.(?:md|mjs|js|json|sh|jsonl)/g)) { const p = m[0].replace(/^\.\//, ""); if (tracked.has(p) && /^(eval|identity)\//.test(p)) keep.add(p); }   // regex-ok: repo paths in a doc, not language
  }
  const regDir = "native/adapters/text/pronoun-registers";
  for (const f of tracked) if (f.startsWith(`${regDir}/`) && f.endsWith(".json")) { try { const r = JSON.parse(fs.readFileSync(f, "utf8"))?.evaluation?.resultsFile; if (r && tracked.has(r)) keep.add(r); } catch { /* an unreadable register keeps nothing extra */ } }
  const remove = new Set([...tracked].filter((f) => /^(eval|identity)\//.test(f) && !keep.has(f)));   // regex-ok: a path prefix

  // root files: reachable from kept code (named in a kept area, then followed through relative imports) stay
  const root = new Set([...tracked].filter((f) => !f.includes("/")));
  const areas = ["native/", "cli/", "claude-code/", "integrations/", "scripts/", "tests/", ".github/", ".claude/", ".claude-plugin/", "opencode/", "senses/", "browser/", "assay/", "cube-tools/", "khora/", "docs/"];
  const seen = new Set();
  for (const f of tracked) if (areas.some((a) => f.startsWith(a)) || f === "package.json") { let t; try { t = fs.readFileSync(f, "utf8"); } catch { continue; } if (t.length > 3e6) continue; for (const r of root) if (t.includes(r)) seen.add(r); }
  const q = [...seen];
  while (q.length) { const f = q.pop(); if (!/\.m?js$/.test(f)) continue; const t = fs.readFileSync(f, "utf8"); for (const m of t.matchAll(/(?:from\s+|import\s*\(\s*|require\s*\(\s*)['"]\.\/([^'"/]+)['"]/g)) for (const c of [m[1], `${m[1]}.mjs`, `${m[1]}.js`]) if (root.has(c) && !seen.has(c)) { seen.add(c); q.push(c); } }   // regex-ok: import specifiers
  const protectedRoot = new Set(["README.md", "CLAUDE.md", "LICENSE", "install.sh", "openapi.yaml", "package.json", "package-lock.json", ".gitignore", "setup-proxy.sh", "local-up.sh", "holon.json"]);
  const rootCut = [];
  for (const f of [...root].filter((f) => !seen.has(f) && !protectedRoot.has(f)).sort()) {
    const base = f.replace(/\.[^.]+$/, "");   // regex-ok: a file extension
    const named = spawnSync("git", ["grep", "-l", "-F", "--", f, "--", ".", ":!eval", ":!identity", `:!${f}`, `:!${base}.test.mjs`, ":!*.md"], { encoding: "utf8" }).stdout.trim();
    if (!named) rootCut.push(f);
  }
  const docs = ["README.md", "CLAUDE.md"].map((d) => (fs.existsSync(d) ? fs.readFileSync(d, "utf8") : "")).join("\n");
  const namedInDocs = (f) => docs.includes(f);   // found in CI on the first run: README links two design docs that the first cut had removed
  const cutSet = new Set(rootCut.filter((f) => !namedInDocs(f)));
  for (const f of [...cutSet]) { if (f.endsWith(".test.mjs")) { const subject = f.replace(/\.test\.mjs$/, ".mjs"); if (root.has(subject) && !cutSet.has(subject)) continue; } remove.add(f); }   // a test of a module that stays, stays
  return { tracked: tracked.size, keep, remove: [...remove].sort() };
}

const failing = (log) => lines(log).filter((l) => /^not ok \d+ - /.test(l) && !l.includes("# TODO")).map((l) => l.replace(/^not ok \d+ - /, "").slice(0, 90)).sort();   // regex-ok: TAP lines, not language
const SUITES = ["test", "test:organs", "test:heimdall", "test:code"];   // the npm scripts the native-kernel workflow runs, in its order
const wiringOk = () => spawnSync("node", ["scripts/check-wiring.mjs"], { encoding: "utf8" }).status === 0;   // CI's first step: no NEW script or doc may name a missing file
const runSuite = (name, label) => { console.error(`slim-main: npm run ${name} (${label}) ...`); const r = spawnSync("npm", ["run", name, "--if-present"], { encoding: "utf8", maxBuffer: 1 << 29, timeout: 1500000 }); const out = (r.stdout ?? "") + (r.stderr ?? ""); const m = out.match(/^# tests (\d+)[\s\S]*?^# pass (\d+)[\s\S]*?^# fail (\d+)/m); return { suite: name, tests: m ? +m[1] : null, fail: m ? +m[3] : null, status: r.status, failing: failing(out) }; };   // regex-ok: TAP summary
const runAll = (label) => ({ wiring: wiringOk(), suites: SUITES.map((n) => runSuite(n, label)) });
const pruneScripts = (removed) => {   // a package.json script that names a removed file would fail CI's wiring check: drop it, and say which
  const raw = fs.readFileSync("package.json", "utf8"), pkg = JSON.parse(raw), dropped = [];
  for (const [k, v] of Object.entries(pkg.scripts ?? {})) if ([...removed].some((f) => String(v).includes(f))) { dropped.push(k); delete pkg.scripts[k]; }
  if (dropped.length) fs.writeFileSync("package.json", JSON.stringify(pkg, null, raw.startsWith('{\n  ') ? 2 : 1) + "\n");
  return dropped;
};
const runTests = (label) => { console.error(`slim-main: npm test (${label}) ...`); const r = spawnSync("npm", ["test"], { encoding: "utf8", maxBuffer: 1 << 29, timeout: 1500000 }); const out = (r.stdout ?? "") + (r.stderr ?? ""); const m = out.match(/^# tests (\d+)[\s\S]*?^# pass (\d+)[\s\S]*?^# fail (\d+)/m); return { tests: m ? +m[1] : null, pass: m ? +m[2] : null, fail: m ? +m[3] : null, failing: failing(out) }; };   // regex-ok: TAP summary

const p = plan();
console.log(JSON.stringify({ trackedBefore: p.tracked, remove: p.remove.length, trackedAfter: p.tracked - p.remove.length, keptUnderEvalIdentity: [...p.keep].length, removeByTopFolder: Object.fromEntries(Object.entries(p.remove.reduce((o, f) => { const k = f.includes("/") ? f.split("/").slice(0, 2).join("/") : "(root files)"; o[k] = (o[k] ?? 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 12)) }, null, 1));
if (!APPLY) { console.error("slim-main: PLAN only. Nothing changed. Re-run with --apply to archive, cut and verify."); process.exit(0); }

// ---- apply
if (git("status", "--porcelain")) die("the working tree is not clean: commit or stash first");
if (git("rev-parse", "--abbrev-ref", "HEAD") !== "main" && !has("--from-here")) die("run this on main (or pass --from-here to cut from the current branch)");
git("fetch", "origin", "main");
if (!has("--from-here") && git("rev-parse", "HEAD") !== git("rev-parse", "origin/main")) die("main is not equal to origin/main: pull first");
const before = git("rev-parse", "HEAD");

if (!SKIP_ARCHIVE) {
  const url = `https://github.com/${ARCHIVE}.git`;
  if (!lines(git("remote")).includes("archive")) git("remote", "add", "archive", url);
  console.error(`slim-main: pushing the full tree (${before.slice(0, 7)}) and tags to ${ARCHIVE} ...`);
  git("push", "archive", `${before}:refs/heads/main`); git("push", "archive", "--tags");
  const remote = git("ls-remote", "archive", "refs/heads/main").split(/\s+/)[0];   // regex-ok: ls-remote output
  if (remote !== before) die(`the archive's main (${remote}) is not ${before}: nothing was removed`);
  console.error("slim-main: archive verified.");
}
const base = runAll("baseline, before the cut");
if (base.suites[0].tests === null) die("could not read the baseline test summary");
if (!base.wiring) console.error("slim-main: note: check-wiring already fails on the unslimmed tree; it will be compared, not required");
git("checkout", "-b", BRANCH);
for (let i = 0; i < p.remove.length; i += 500) git("rm", "-q", "--", ...p.remove.slice(i, i + 500));
const droppedScripts = pruneScripts(p.remove); if (droppedScripts.length) { git("add", "package.json"); console.error(`slim-main: dropped package.json scripts that named removed files: ${droppedScripts.join(", ")}`); }
const after = runAll("after the cut");
const same = (!base.wiring || after.wiring) && base.suites.every((b, i) => { const a = after.suites[i]; return a.tests === b.tests && JSON.stringify(a.failing) === JSON.stringify(b.failing) && a.status === b.status; });
console.log(JSON.stringify({ before: base, after, droppedScripts, identical: same }, null, 1));
if (!same) { console.error(`slim-main: the failing set or the test count CHANGED. Nothing committed; the cut is staged on ${BRANCH}. Restore with: git reset --hard && git checkout main`); process.exit(2); }
git("commit", "-q", "-m", `slim main: remove ${p.remove.length} non-essential files (${p.tracked} -> ${p.tracked - p.remove.length} tracked)\n\nThe full tree at ${before} is in ${SKIP_ARCHIVE ? "git history only" : `${ARCHIVE} (main = ${before}) and in git history`}.\nnpm test, test:organs, test:heimdall, test:code and check-wiring: the same counts and the same failing set before and after.`);
console.error(`slim-main: committed on ${BRANCH}.`);
if (PUSH) { git("push", "-u", "origin", BRANCH); console.error(`slim-main: pushed ${BRANCH}. Open a PR; do not merge without the owner.`); } else console.error(`slim-main: not pushed. To push: git push -u origin ${BRANCH}`);
