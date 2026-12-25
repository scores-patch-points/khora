// khora/spine/hear.mjs — HEARING, khora's second declared way of sensing (the first is perceive.mjs, for words). A piece of music (a written-down score of
// notes, or sound) is sensed ONCE, and only what was sensed is written: to the Pharos log of the instance she belongs to, and nowhere else
// (owner, 2026-12-24: "Khora can hear but it writes what she hears to an instance's pharos").
//   held_sound      (NUL·Ground)  the exact bytes, kept before anything is sensed
//   hearing_failed  (NUL·Figure)  the sense refused these bytes (not a file of that kind, a prior not handed in), and what it said: a refusal is not silence
//   heard           (INS·Figure)  who brought it, which sense met it, the events as that sense gave them (a blob), and plain sums over them
// SENSORY ONLY (owner, 2026-12-24: "She is sensory experience only"). What is written: the tones met (as the numbers the bytes carry), how long each
// sounded, the step from each tone to the next, where the sounding came to rest, and what had been met before WHEN it came round again. What is never
// written here: a note's name, a key, a scale, a mode, a chord, a metre, a kind, an expectation, a liking. Working out what follows from what was heard is
// Janus's; judging it is Penelope's; both read these entries from the log.
// The senses are khora's own (senses/): nothing of another repo is reached for. A notation's tables are a prior and are handed in (KHORA_PRIORS_DIR).
// Where the log is: PHAROS, the instance's own (record.mjs::instanceLogDir); no folder argument, no place of her own, a refusal without it. She writes as
// "khora" through pharos's weave. The log library is the instance's, handed in or named by PHAROS_LIB / PHAROS_REPO.
// Where the bytes are: handed in as bytes, a blob in her own file of that log, addressed by hash; handed in as a file, left where their owner keeps them,
// and the entry holds the address and the sha256.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { openReadingLog, instanceLogDir } from "./record.mjs";
import { parseMidi } from "../senses/midi/midi.js";
import { sniffWav, decodeWav } from "../senses/audio/wav.js";
import { monoSum } from "../senses/audio/resample.js";
import { reduce } from "../senses/audio/reduce.js";
import { read as readNotation, loadPriors } from "../senses/notation/music_abc.js";

export const KINDS = Object.freeze({ held_sound: "NUL·Ground", heard: "INS·Figure", hearing_failed: "NUL·Figure" });
export const SENSES = Object.freeze(["midi", "wav", "notation"]);

const tally = (xs) => { const m = new Map(); for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return [...m].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([value, times]) => ({ value, times })); };

/** sensedOfTones(tones) → plain sums over a run of tones, each { pitch, dur, on } (numbers as the sense gave them; `on` may be null), in the order met.
 *  Nothing is named and nothing is inferred: every figure is a count, a sum or a subtraction on those numbers. */
export function sensedOfTones(tones) {
  const n = tones.length;
  if (!n) return { tones_met: 0 };
  const sounding = new Map();
  for (const t of tones) sounding.set(t.pitch, (sounding.get(t.pitch) ?? 0) + t.dur);
  const steps = []; for (let i = 1; i < n; i += 1) steps.push(tones[i].pitch - tones[i - 1].pitch);
  const timed = tones.every((t) => typeof t.on === "number");
  const waits = []; if (timed) for (let i = 1; i < n; i += 1) waits.push(tones[i].on - tones[i - 1].on);
  // where it came to rest: the tone or tones whose sounding ends last (with no clock, the last tone met)
  const end = timed ? Math.max(...tones.map((t) => t.on + t.dur)) : null;
  const rest = timed ? [...new Set(tones.filter((t) => t.on + t.dur === end).map((t) => t.pitch))].sort((a, b) => a - b) : [tones[n - 1].pitch];
  let longest = [...sounding].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  // (of runs equally long, the one that came round first is given, against its earliest first meeting)
  // what had been met before, as it came round: a tone met again; and the longest run of (step, length) that had already gone by, with where it was first met
  const seen = new Set(); let again = 0; for (const t of tones) { if (seen.has(t.pitch)) again += 1; else seen.add(t.pitch); }
  const tok = tones.map((t, i) => `${i ? t.pitch - tones[i - 1].pitch : "first"}|${t.dur}`);
  let best = { length: 0, at: null, first_met_at: null }, prev = new Uint32Array(n + 1);
  for (let i = n - 1; i >= 1; i -= 1) {           // run starting at i against every earlier start j < i (prev holds the row for i + 1)
    const row = new Uint32Array(n + 1);
    for (let j = i - 1; j >= 1; j -= 1) { if (tok[i] === tok[j]) { row[j] = 1 + (i + 1 < n ? prev[j + 1] : 0); if (row[j] >= best.length) best = { length: row[j], at: i, first_met_at: j }; } }
    prev = row;
  }
  return {
    tones_met: n, different_tones: sounding.size, lowest: Math.min(...sounding.keys()), highest: Math.max(...sounding.keys()),
    met_again: again, came_to_rest_on: rest, sounded_longest: { tone: longest[0], for: longest[1] },
    tones: [...sounding].sort((a, b) => a[0] - b[0]).map(([tone, sounded]) => ({ tone, sounded, times: tones.filter((t) => t.pitch === tone).length })),
    steps: tally(steps), lengths: tally(tones.map((t) => t.dur)), ...(timed ? { waits: tally(waits) } : {}),
    longest_run_met_before: best.length ? best : null,
  };
}

const ratio = (s) => { const [a, b] = String(s).split("/"); return b ? Number(a) / Number(b) : Number(a); };

/** the senses, each: bytes → { sense, unit, events, sensed, gaps } or { refused: { type, detail } } */
const SENSE = {
  midi(bytes) {
    const r = parseMidi(bytes);
    if (r.refused) return { refused: r.refused };
    const events = r.notes.map((e) => ({ at: e.at, on: e.tick, dur: e.dur, pitch: e.pitch, velocity: e.velocity, channel: e.channel, track: e.track }));
    return { sense: "midi", unit: { time: "ticks", ticks_per_beat: r.ticksPerBeat, tone: "the number the file carries" }, events, sensed: sensedOfTones(events), gaps: [] };
  },
  wav(bytes, { frameSamples = 400 } = {}) {
    if (!sniffWav(bytes)) return { refused: { type: "not_wav", detail: "the bytes are not a RIFF/WAVE container" } };
    const w = decodeWav(bytes), mono = monoSum(w.channelData);
    const loud = reduce(mono, { frameSamples, channel: "rms" }), moving = reduce(mono, { frameSamples, channel: "flux" });
    const events = loud.map((v, i) => ({ at: `wav:f${i}`, on: i * frameSamples, loud: v, moving: moving[i] }));
    const top = loud.reduce((b, v, i) => (v > loud[b] ? i : b), 0);
    return { sense: "wav", unit: { time: "samples", samples_per_second: w.sampleRate, frame: frameSamples, channels_heard_as_one: w.channels }, events,
      sensed: { moments: loud.length, seconds: mono.length / w.sampleRate, loudest_at: loud.length ? events[top].at : null, loudest: loud.length ? loud[top] : null,
        mean_loud: loud.length ? loud.reduce((a, b) => a + b, 0) / loud.length : null, mean_moving: moving.length ? moving.reduce((a, b) => a + b, 0) / moving.length : null },
      gaps: [{ gap: "tones_not_sensed", detail: "this door senses loudness and movement in sound; senses/audio/reading.js and overtones.js sense more and are not called here yet" }] };
  },
  notation(bytes, { priors } = {}) {
    const r = readNotation(Buffer.from(bytes).toString("utf8"), priors ? { priors } : {});
    if (!r.system) return { refused: { type: r.gaps[0]?.reason ?? "not_read", detail: r.gaps[0]?.reason === "no_standard_prior" ? "the notation's tables were not handed in: set KHORA_PRIORS_DIR, or pass priors" : "the writing was not recognised as a notation this sense reads" } };
    const events = r.beings.filter((b) => b.kind === "note").map((b) => ({ at: `text:${b.span[0]}-${b.span[1]}`, on: null, dur: ratio(b.dur), pitch: b.midi, line: b.line, measure: b.measure }));
    if (!events.length) return { refused: { type: r.gaps[0]?.reason ?? "no_tones", detail: "no tone was read from this writing" } };
    return { sense: "notation", unit: { time: "quarter lengths, as written", tone: "the number the written sign stands for under the handed-in tables", system: r.system }, events,
      sensed: { ...sensedOfTones(events), silences_written: r.beings.filter((b) => b.kind === "rest").length, bars_written: r.beings.filter((b) => b.kind === "measure").length },
      gaps: r.gaps.map((g) => ({ gap: g.reason, count: g.count })) };
  },
};

/** which sense these bytes are for, by the file's own first bytes; a caller may say instead */
export function senseFor(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b.length >= 4 && b[0] === 0x4d && b[1] === 0x54 && b[2] === 0x68 && b[3] === 0x64) return "midi";
  if (sniffWav(b)) return "wav";
  return null;
}

/** hear({ bytes | file, source, sense, within, pharos, priors }) → { heard, held, sense, events, sensed, gaps }
 *  WHERE IT IS WRITTEN: the Pharos log of the instance khora belongs to (PHAROS; record.mjs::instanceLogDir), as the writer "khora", through pharos's own
 *  weave. There is no folder argument: a caller cannot point her at another log, and with no instance log she refuses before anything is written.
 *    bytes    the file as it is: held in the instance's own store (a blob in her log file), and the entry holds its address
 *    file     instead of bytes, a path: the bytes STAY in their owner's storage, and the entry holds where they are and their sha256 (for anything large)
 *    source   who brought it (a thing from nobody is not taken in)
 *    sense    "midi" | "wav" | "notation"; left out, the file's first bytes say (a notation is text and must be named)
 *    within   a folder inside the instance's log (an install keeps a talk in one); it may not lead out of it
 *    pharos   the instance's log library, already loaded (else PHAROS_LIB / PHAROS_REPO)
 *    priors   for "notation": the tables, already loaded (else KHORA_PRIORS_DIR) */
export async function hear({ bytes = null, file = null, source, sense = null, within = null, pharos = null, priors = null, ...other } = {}) {
  if ("dir" in other) throw new TypeError("hear: a log folder cannot be handed in. What khora hears is written to her instance's Pharos (PHAROS); name a folder inside it with `within`");
  if (typeof source !== "string" || !source.trim()) throw new TypeError("hear: who brought it is needed (source); a sound from nobody is not taken in");
  if (file != null) { if (bytes != null) throw new TypeError("hear: bytes or a file, not both"); bytes = new Uint8Array(fs.readFileSync(file)); }
  if (!(bytes instanceof Uint8Array) || !bytes.length) throw new TypeError("hear: the bytes are needed");
  const dir = instanceLogDir(within);
  const { P, h } = await openReadingLog({ dir, pharos });
  for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const n = P.count ? P.count(h) : P.entries(h).length;
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const kept = file != null ? { at: pathToFileURL(path.resolve(file)).href } : { blob: P.putBlob(h, Buffer.from(bytes)) };
  const held = P.weave(h, { cell: "NUL·Ground", kind: "held_sound", addr: `held:${n}`, body: { source, ...kept, sha256, bytes: bytes.length } });
  const fail = (type, why) => { P.weave(h, { cell: "NUL·Figure", kind: "hearing_failed", addr: `failed:${n}`, of: [held.id], body: { source, sense: which ?? null, gap: type, why: String(why).slice(0, 400) } }); };
  const which = sense ?? senseFor(bytes);
  if (!which || !SENSE[which]) { fail("no_sense", `no sense of khora's meets these bytes (it has: ${SENSES.join(", ")})`); return { heard: null, held: held.id, sense: null, events: 0, sensed: null, gaps: ["no_sense"] }; }
  let out;
  try { out = SENSE[which](bytes, which === "notation" ? { priors: priors ?? (process.env.KHORA_PRIORS_DIR ? loadPriors() : null) } : {}); }
  catch (e) { fail("hearing_failed", e?.message ?? e); throw e; }
  if (out.refused) { fail(out.refused.type, out.refused.detail); return { heard: null, held: held.id, sense: which, events: 0, sensed: null, gaps: [out.refused.type] }; }
  const blob = P.putBlob(h, Buffer.from(JSON.stringify(out.events), "utf8"));
  const heard = P.weave(h, { cell: "INS·Figure", kind: "heard", addr: `heard:${n}`, of: [held.id], body: { source, held: held.id, sense: out.sense, unit: out.unit, events: blob, sensed: out.sensed, gaps: out.gaps } });
  return { heard: heard.id, held: held.id, sense: out.sense, events: out.events.length, sensed: out.sensed, gaps: out.gaps.map((g) => g.gap) };
}
