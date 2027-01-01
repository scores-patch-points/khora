#!/usr/bin/env node
// khora/spine/asked-step.mjs — KHÔRA'S STEP FOR WHAT ANOTHER PART ASKS HER TO PERCEIVE (owner, 2026-12-25: "repos should never call each other and all just write to an instances shared
// pharos"). A part that wanted a text taken into its own thinking used to load her code from a checkout and hand her a reader. Now it writes the text, whose it is and what the reader
// made of it as an entry; this step perceives it through her one door (perceive.mjs), writes her own entries where the ask says, and answers with which observation it became.
//   <part>.to_perceive → khora.perceived   (INS·Figure)   on the log named "perceived": every ask with no answer is answered, by an entry that rests on it
//     ask     { within, asks, n }   `within`: the folder inside this log's own folder where the thinking stands (null: this one). `asks`: a blob, a JSON list, each
//             { text, source, language, codec, eot, gaps } (the reader's records of the text, or of the sentences of it that count) or { text, source, language, codec, failed } (it could not be read, and why)
//     answer  { ask, n, answers }   `answers`: a blob, a JSON list in the same order, each { v: { observation, doc, sentences, admitted, gaps } } or { gap }: why it was not perceived
//             { ask, refused }      the whole ask could not be done. Nothing waits for ever
//             an ask that says pack: "br" has its list packed (brotli), and so is the answer, whose body says it too
//             or an ask of { sentences } alone, [{ order, rows }]: who takes part in them by her own rule, for a study: { v: { mentions } }, and nothing is held or written
// usage: node spine/asked-step.mjs <logdir> [--stay]     --stay: goes on answering until it is stopped, or until whoever started it with a pipe on its input is gone. Run again it adds nothing.
// env: PHAROS_LIB (the log library's module; no default). TYPED GAP: she admits by her own rule alone and says so (no_admission_habit), as perceive-saying.mjs does.
import { existsSync, fstatSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { brotliCompressSync, brotliDecompressSync, constants as Z } from "node:zlib";
import { perceive } from "./perceive.mjs";
import { ownRule } from "./admit.mjs";
import { beingsOf } from "./beings.mjs";
export const ASKS = ".to_perceive", ANSWER = "khora.perceived", CELL = "INS·Figure", LOG = "perceived";
const said = (e) => String(e?.message ?? e).slice(0, 200);

/** an ask that says pack: "br" has its list packed on the log, and its answer is packed too (its body says so): what is written stays small */
const tight = (x, pack) => { const b = Buffer.from(JSON.stringify(x)); return pack ? brotliCompressSync(b, { params: { [Z.BROTLI_PARAM_QUALITY]: 9, [Z.BROTLI_PARAM_SIZE_HINT]: b.length } }) : b; }, loose = (b, pack) => { if (pack != null && pack !== "br") throw new Error(`no such way of packing: ${pack}`); return JSON.parse((pack ? brotliDecompressSync(b) : b).toString("utf8")); };
/** openStep({ P, dir }) → { answerAll() → how many were answered } */
export function openStep({ P, dir }) {
  const h = P.open(LOG, { dir, writer: "khora", members: false, only: (k) => k === ANSWER || k.endsWith(ASKS) /* of the log, what is asked and answered here, and no more */ }), done = new Set(), base = path.resolve(dir);
  if (!P.hasKind(h, ANSWER)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${ANSWER}`, body: { name: ANSWER, cell: CELL } });
  async function take({ within = null, asks, pack }) {
    const to = within ? path.resolve(base, String(within)) : base; if (to !== base && !to.startsWith(base + path.sep)) throw new Error("the folder named leads out of this log");
    const list = loose(P.getBlob(h, asks), pack), out = []; if (!Array.isArray(list)) throw new Error("the asks are not a list");
    for (const a of list) try { if (a.sentences) out.push({ v: { mentions: beingsOf(a.sentences).mentions } }); else out.push({ v: await perceive({ dir: to, text: a.text, source: a.source, language: a.language, codec: a.codec, admitter: ownRule(a.language), pharos: P,
      reading: { failed: a.failed ?? null, eot: a.eot ?? [], gaps: a.gaps ?? [] } }) }); } catch (e) { out.push({ gap: said(e) }); }
    return out;
  }
  async function answerAll() {
    const all = P.entries(h), gone = P.takenBack(all); let n = 0; for (const e of all) if (e.kind === ANSWER && e.by === "khora" && !gone.has(e.id)) done.add(e.body.ask);
    for (const e of all) if (e.kind.endsWith(ASKS) && !gone.has(e.id) && !done.has(e.id)) {
      let body; try { const out = await take(e.body); const { pack } = e.body; body = { ask: e.id, n: out.length, ...(pack ? { pack } : {}), answers: P.putBlob(h, tight(out, pack)) }; } catch (x) { body = { ask: e.id, refused: said(x) }; }
      P.weaveUnchained(h, { cell: CELL, kind: ANSWER, addr: `perceived:${e.id}`, of: [e.id], body }); done.add(e.id); n++;
    }
    return n;
  }
  return { answerAll };
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) { // run as a command, by whatever path
  const [dir, stay, more] = process.argv.slice(2), lib = process.env.PHAROS_LIB, refuse = (why) => { console.error(`refused: ${why}`); process.exit(2); };
  if (!dir || more || (stay && stay !== "--stay")) refuse("usage: node spine/asked-step.mjs <logdir> [--stay]"); if (!lib) refuse("set PHAROS_LIB to the log library's module: she holds no log library of her own");
  let step; try { step = openStep({ P: await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href), dir: path.resolve(dir) }); } catch (e) { refuse(said(e)); }
  const input = fstatSync(0); if (stay && (input.isFIFO() || input.isSocket())) { process.stdin.resume(); process.stdin.on("end", () => process.exit(0)); }
  let n = await step.answerAll(); console.log(JSON.stringify({ khora: "perceived", answered: n }));
  let idle = 0; while (stay) { await new Promise((r) => setTimeout(r, idle < 250 ? 10 : 200)); n = await step.answerAll(); idle = n ? 0 : idle + 1; }
}
