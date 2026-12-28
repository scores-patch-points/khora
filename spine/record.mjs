// khora/spine/record.mjs — INS·Pattern for the spine: WHAT KHORA READ GOES INTO THE LOG, layer by layer, and is revised by new entries, never overwritten.
//   khora.sentence       (INS·Ground)   one sentence as one codec parsed it: the parser, and the rows as a blob
//   khora.mention        (INS·Figure)   one admitted participant, standing "possible", resting (`of`) on the sentence entry it was seen in
//   khora.admission_run  (INS·Pattern)  one run: what it read with (parser, rule, and the language's admission habit if one was used), how much it
//                                       admitted, what it could not do (gaps), what it revised
// With a habit (admit.mjs) each mention also says `takes`: whether khora's own rule admits it.
// A later run that no longer admits a mention appends standing "withdrawn" resting on the entry it supersedes; a changed parse supersedes the sentence
// and the mentions seen in it. The newest entry of an address (by its own time) is the current one; everything before stays.
// No writer but khora writes here. Where the log is: opts.dir or KHORA_READING_LOG. The log library is handed in: opts.pharos (the library itself), else
// PHAROS_LIB (its module) or PHAROS_REPO (its checkout), with no default. Either missing is a refusal that says so, never a silent run off the record.
// ── tharp: who else touches what this file does (written by elinor/tharp.mjs; do not edit) ──
// writes khora.sentence; read by: Panini/chain/who.mjs, Panini/scripts/gold-layer.mjs, janus/native/organs/mention-links.mjs, penelope/organs/entity.mjs
// ── /tharp ──
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { NotGiven } from "./needs.mjs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const WRITER = "khora";
export const KINDS = Object.freeze({ "khora.sentence": "INS·Ground", "khora.mention": "INS·Figure", "khora.admission_run": "INS·Pattern" });
const sha = (b) => createHash("sha256").update(b).digest("hex");

async function logLibrary(pharosRepo) {
  // PHAROS_LIB names another door into the same log, with the same calls (pharos lib/scoped.mjs reads it through an index)
  const lib = process.env.PHAROS_LIB ? fileURLToPath(new URL(process.env.PHAROS_LIB, pathToFileURL(`${process.cwd()}/`))) : pharosRepo ? path.join(pharosRepo, "lib", "pharos.mjs") : null;
  if (!lib) throw new NotGiven("the log library", "pass pharos, or set PHAROS_LIB (its module) or PHAROS_REPO (its checkout)");
  if (!existsSync(lib)) throw new Error(`the log library is not at ${lib}: check PHAROS_LIB or PHAROS_REPO`);
  return import(pathToFileURL(lib).href);
}

export async function openReadingLog({ dir = process.env.KHORA_READING_LOG, pharosRepo = process.env.PHAROS_REPO, pharos = null } = {}) {
  if (!dir) throw new Error("no reading log: set KHORA_READING_LOG (a read is not run off the record)");
  const P = pharos ?? await logLibrary(pharosRepo);
  const h = P.open("reading", { dir, writer: WRITER });
  for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  return { P, h };
}

/** instanceLogDir(within) → the folder of THE INSTANCE'S OWN LOG: PHAROS names it (an install sets it when it starts; a member run by pharos is handed it the same way).
 *  khora has no log of her own and no default place. `within` names a folder inside that log (an install keeps a talk in one); it may not lead out of it. */
export function instanceLogDir(within = null) {
  const root = process.env.PHAROS;
  if (!root) throw new NotGiven("the instance's log", "PHAROS is not set: it names the Pharos log of the instance khora belongs to (an install's start sets it). What she hears is written there and nowhere else");
  const base = path.resolve(root), dir = within ? path.resolve(base, String(within)) : base;
  if (dir !== base && !dir.startsWith(base + path.sep)) throw new Error(`khora refused: "${within}" leads out of the instance's log (${base})`);
  return dir;
}

/** the newest standing entry of each address among these kinds (what was taken back is not leaned on: it is read again), by its own time (bulk entries are unchained: the log's order is not the clock's) */
export function newest(P, h, kinds) {
  const want = new Set(kinds), m = new Map(), all = P.entries(h), gone = P.takenBack(all);
  for (const e of all) if (want.has(e.kind) && !gone.has(e.id) && !(m.get(e.addr)?.at > e.at)) m.set(e.addr, e);
  return m;
}

/** the name of a document: made of its sentences' texts */
export const docOf = (sentences) => sha(sentences.map((s) => s.text).join("\n")).slice(0, 32);

/**
 * depositAdmission(log, { sentences: [{ order, text, rows }], parser, mentions, gaps, source, habit }) → { run, doc, sentences, admitted, withdrawn, unchanged }
 *   mentions and gaps are beings.mjs::beingsOf's output over the same sentences, or admit.mjs's with the habit it names.
 */
// ── tharp 2x2x2: what depositAdmission is (a proposed reading of the code; "inside" = what it does itself, "outside" = what it is to others; that pairing is not settled) ──
//            one                                                             many
// inside  actual    writes a sentence or mention only when it is new or changed     logs the run: counts and gaps; withdraws mentions no longer admitted
// inside  possible  can supersede an old parse without erasing it                   can be given a habit that says which mentions khora would take
// outside actual    each sentence gets an address others can point to               the one record of what khora read, for Panini, janus and penelope
// outside possible  a later run may revise or withdraw any mention                  mentions can yet be linked (janus) and believed (Penelope); neither is done here
// ── /tharp 2x2x2 ──
export function depositAdmission({ P, h }, { sentences, parser, mentions, gaps = [], source = null, habit = null }) {
  const doc = docOf(sentences);
  const sentAddr = (order) => `sha256:${doc}#s${order}`;
  const have = newest(P, h, ["khora.sentence", "khora.mention"]);
  const sentId = new Map(), sentBatch = [];
  for (const s of sentences) {
    const addr = sentAddr(s.order), rows = Buffer.from(P.canonical(JSON.parse(JSON.stringify(s.rows ?? []))), "utf8"), hash = sha(rows), prior = have.get(addr);
    if (prior && prior.body.rows === hash && prior.body.parser === parser) { sentId.set(s.order, prior.id); continue; }
    P.putBlob(h, rows);
    sentBatch.push({ order: s.order, input: { cell: "INS·Ground", kind: "khora.sentence", addr, body: { parser, words: (s.rows ?? []).length, rows: hash, source }, ...(prior ? { of: [prior.id] } : {}) } });
  }
  if (sentBatch.length) { P.weaveMany(h, sentBatch.map((x) => x.input)); const now = newest(P, h, ["khora.sentence"]); for (const x of sentBatch) sentId.set(x.order, now.get(x.input.addr).id); }
  const batch = [], seen = new Set(); let admitted = 0, unchanged = 0, withdrawn = 0;
  for (const m of mentions) {
    const addr = `${sentAddr(m.order)}t${m.id}:${m.kind}`, on = sentId.get(m.order), prior = have.get(addr); seen.add(addr);
    if (prior && prior.body.standing === "possible" && prior.of.includes(on)) { unchanged++; continue; }
    batch.push({ cell: "INS·Figure", kind: "khora.mention", addr, body: { standing: "possible", kind: m.kind, relation: m.relation, person: m.person, number: m.number, gender: m.gender, ...(m.takes === undefined ? {} : { takes: m.takes }) }, of: prior ? [on, prior.id] : [on] }); admitted++;
  }
  const mine = new Set(sentences.map((s) => sentAddr(s.order)));
  for (const [addr, e] of have) if (e.kind === "khora.mention" && !seen.has(addr) && e.body.standing === "possible" && mine.has(addr.split("t")[0])) {
    batch.push({ cell: "INS·Figure", kind: "khora.mention", addr, body: { ...e.body, standing: "withdrawn" }, of: [e.id] }); withdrawn++;
  }
  if (batch.length) P.weaveMany(h, batch);
  const rule = readFileSync(path.join(HERE, "beings.mjs")); P.putBlob(h, rule);
  const run = P.weave(h, { cell: "INS·Pattern", kind: "khora.admission_run", addr: `sha256:${doc}`, body: { at: new Date().toISOString(), source, parser, rule: sha(rule), habit: habit?.sha256 ?? null, ...(habit ? { habitFrom: habit.treebank, habitLicence: habit.licence } : {}), sentences: sentences.length, mentions: mentions.length, admitted, withdrawn, unchanged,
    gaps: [...gaps.slice(0, 20), { gap: "not_linked", detail: "janus has not related these mentions" }, { gap: "no_belief", detail: "Penelope holds nothing about them" }] } });
  return { run: run.id, doc, sentences: sentences.length, admitted, withdrawn, unchanged };
}
