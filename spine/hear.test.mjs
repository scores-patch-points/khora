// What khora writes when she meets music, and what she may not write. The log library is handed in (PHAROS_LIB); without it the log tests are skipped.
// The fixture is a real, public-domain file (senses/fixtures/midi/SOURCES.md). Nothing here says whether what she sensed is good for anything downstream.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { hear, sensedOfTones, senseFor, KINDS } from "./hear.mjs";

const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const PRELUDE = new Uint8Array(fs.readFileSync(new URL("../senses/fixtures/midi/wtk1-prelude1.mid", import.meta.url)));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "khora-hear-"));
const log = (dir) => P.entries(P.open("reading", { dir, writer: "khora" }));
const tone = (pitch, on, dur = 1) => ({ pitch, on, dur });
// the instance's log is named by PHAROS: each test is its own instance, with its own log folder
const hearAt = (dir, args) => { process.env.PHAROS = dir; return hear(args); };
const KEPT = process.env.PHAROS; test.after(() => { if (KEPT === undefined) delete process.env.PHAROS; else process.env.PHAROS = KEPT; });

test("sums over tones are counts, sums and subtractions on the numbers given, and nothing else", () => {
  const s = sensedOfTones([tone(60, 0), tone(62, 1), tone(64, 2), tone(60, 3), tone(62, 4), tone(64, 5), tone(65, 6, 3)]);
  assert.equal(s.tones_met, 7); assert.equal(s.different_tones, 4); assert.equal(s.met_again, 3);
  assert.deepEqual(s.came_to_rest_on, [65]); assert.deepEqual(s.sounded_longest, { tone: 65, for: 3 });
  assert.deepEqual(s.steps, [{ value: -4, times: 1 }, { value: 1, times: 1 }, { value: 2, times: 4 }]);
  assert.deepEqual(s.longest_run_met_before, { length: 2, at: 4, first_met_at: 1 }, "two steps up by two had gone by before; the next tone is new, so the run stops");
  assert.deepEqual(sensedOfTones([]), { tones_met: 0 });
});

test("the same tones moved up or down give the same steps, lengths and returns: only the tones' own numbers move", () => {
  const a = [60, 64, 67, 64, 60, 64, 67].map((p, i) => tone(p, i)), b = a.map((t) => ({ ...t, pitch: t.pitch + 5 }));
  const sa = sensedOfTones(a), sb = sensedOfTones(b);
  assert.deepEqual(sa.steps, sb.steps); assert.deepEqual(sa.lengths, sb.lengths); assert.deepEqual(sa.longest_run_met_before, sb.longest_run_met_before);
  assert.notDeepEqual(sa.came_to_rest_on, sb.came_to_rest_on);
});

test("the sense is told by the file's first bytes; text is not guessed to be music", () => {
  assert.equal(senseFor(PRELUDE), "midi");
  assert.equal(senseFor(new TextEncoder().encode("X:1\nK:C\nCDEF|")), null);
});

test("a sound from nobody is refused before anything is written", needs, async () => {
  for (const source of [null, "", " "]) { const dir = tmp(); await assert.rejects(() => hearAt(dir, { bytes: PRELUDE, source, pharos: P }), /who brought it/); assert.equal(fs.readdirSync(dir).length, 0); }
});

test("a real piece: the bytes are held, then one entry of what was sensed rests on them; no name of a note, key, scale, mode, chord or metre is written", needs, async () => {
  const dir = tmp(), out = await hearAt(dir, { bytes: PRELUDE, source: "test", pharos: P });
  const all = log(dir), held = all.find((e) => e.kind === "held_sound"), heard = all.find((e) => e.kind === "heard");
  assert.equal(held.cell, KINDS.held_sound); assert.equal(heard.cell, KINDS.heard); assert.deepEqual(heard.of, [held.id]); assert.equal(out.heard, heard.id);
  const h = P.open("reading", { dir, writer: "khora" });
  assert.ok(Buffer.from(P.getBlob(h, held.body.blob)).equals(Buffer.from(PRELUDE)), "the bytes held are the bytes given");
  const events = JSON.parse(P.getBlob(h, heard.body.events).toString("utf8"));
  assert.equal(events.length, heard.body.sensed.tones_met); assert.ok(events.length > 500);
  assert.ok(events.every((e) => Number.isInteger(e.pitch) && Number.isInteger(e.on) && Number.isInteger(e.dur) && typeof e.at === "string"));
  assert.deepEqual(Object.keys(heard.body).sort(), ["events", "gaps", "held", "sense", "sensed", "source", "unit"]);
  assert.deepEqual(Object.keys(heard.body.sensed).sort(), ["came_to_rest_on", "different_tones", "highest", "lengths", "longest_run_met_before", "lowest", "met_again", "sounded_longest", "steps", "tones", "tones_met", "waits"]);
  const said = JSON.stringify(heard.body);
  for (const word of ["major", "minor", "key", "scale", "mode", "chord", "metre", "meter", "c4", "kind"]) assert.ok(!said.includes(`"${word}"`), `nothing is called ${word}`);
  assert.ok(!all.some((e) => e.kind === "observation" || e.kind === "khora.sentence"), "a piece of music is not read as words");
});

test("the same piece met twice is sensed the same, and each meeting is its own entry", needs, async () => {
  const dir = tmp(), a = await hearAt(dir, { bytes: PRELUDE, source: "test", pharos: P }), b = await hearAt(dir, { bytes: PRELUDE, source: "test", pharos: P });
  assert.deepEqual(a.sensed, b.sensed); assert.notEqual(a.heard, b.heard);
});

test("bytes no sense meets, and a file a sense refuses, leave the bytes and a word that it failed: never an empty hearing", needs, async () => {
  const dir = tmp(), page = new TextEncoder().encode("<!DOCTYPE html>");
  const none = await hearAt(dir, { bytes: page, source: "test", pharos: P }); assert.equal(none.heard, null); assert.deepEqual(none.gaps, ["no_sense"]);
  const bad = await hearAt(dir, { bytes: page, source: "test", sense: "midi", pharos: P }); assert.equal(bad.heard, null); assert.deepEqual(bad.gaps, ["not_smf"]);
  const all = log(dir); assert.equal(all.filter((e) => e.kind === "held_sound").length, 2); assert.equal(all.filter((e) => e.kind === "hearing_failed").length, 2); assert.ok(!all.some((e) => e.kind === "heard"));
});

test("sound: a made tone that swells is sensed as loudness and movement by moment, with the gap that tones were not sensed", needs, async () => {
  const rate = 8000, n = rate, pcm = Buffer.alloc(44 + n * 2);
  pcm.write("RIFF", 0); pcm.writeUInt32LE(36 + n * 2, 4); pcm.write("WAVEfmt ", 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22);
  pcm.writeUInt32LE(rate, 24); pcm.writeUInt32LE(rate * 2, 28); pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34); pcm.write("data", 36); pcm.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i += 1) pcm.writeInt16LE(Math.round(20000 * (i / n) * Math.sin((2 * Math.PI * 440 * i) / rate)), 44 + i * 2);
  const dir = tmp(), out = await hearAt(dir, { bytes: new Uint8Array(pcm), source: "test", pharos: P });
  assert.equal(out.sense, "wav"); assert.equal(out.sensed.moments, 20); assert.equal(out.sensed.seconds, 1); assert.equal(out.sensed.loudest_at, "wav:f19"); assert.deepEqual(out.gaps, ["tones_not_sensed"]);
});

const TUNE = new TextEncoder().encode("X:1\nT:t\nM:4/4\nL:1/4\nK:G\nG A B c | d2 B2 | F G z G |]\n");
const TABLES = process.env.KHORA_PRIORS_DIR && fs.existsSync(path.join(process.env.KHORA_PRIORS_DIR, "notation-music_abc-standard.json"));

test("a written tune with no tables for its notation is refused by name", needs, async () => {
  const out = await hearAt(tmp(), { bytes: TUNE, source: "test", sense: "notation", pharos: P, priors: { standard: null } });
  assert.equal(out.heard, null); assert.deepEqual(out.gaps, ["no_standard_prior"]);
});

test("a written tune, with its notation's tables handed in (KHORA_PRIORS_DIR): its tones are met in the order written", { skip: !P ? "PHAROS_LIB was not given" : !TABLES ? "no notation tables in KHORA_PRIORS_DIR (notation-music_abc-standard.json)" : false }, async () => {
  const out = await hearAt(tmp(), { bytes: TUNE, source: "test", sense: "notation", pharos: P });
  assert.equal(out.sensed.tones_met, 9); assert.equal(out.sensed.silences_written, 1); assert.equal(out.sensed.bars_written, 3); assert.deepEqual(out.sensed.came_to_rest_on, [67]);
  assert.ok(out.sensed.tones.some((t) => t.tone === 66), "the sharp the heading writes is on the tone it falls on");
});

test("where it is written: the instance's log (PHAROS) and nowhere else. No instance log, a folder handed in, or a way out of the log are each refused before anything is written", needs, async () => {
  const kept = process.env.PHAROS, readingLog = process.env.KHORA_READING_LOG, elsewhere = tmp();
  try {
    delete process.env.PHAROS; process.env.KHORA_READING_LOG = elsewhere; // her other door's log setting is not a way round
    await assert.rejects(() => hear({ bytes: PRELUDE, source: "test", pharos: P }), (e) => e.code === "NOT_GIVEN" && e.need.includes("instance"));
    const home = tmp(); process.env.PHAROS = home;
    await assert.rejects(() => hear({ dir: elsewhere, bytes: PRELUDE, source: "test", pharos: P }), /cannot be handed in/);
    await assert.rejects(() => hear({ within: path.join("..", path.basename(elsewhere)), bytes: PRELUDE, source: "test", pharos: P }), /leads out of the instance's log/);
    assert.equal(fs.readdirSync(elsewhere).length, 0); assert.equal(fs.readdirSync(home).length, 0);
    const out = await hear({ within: "talk", bytes: PRELUDE, source: "test", pharos: P });
    assert.ok(out.heard); assert.deepEqual(fs.readdirSync(home), ["talk"]); assert.ok(fs.readdirSync(path.join(home, "talk")).includes("khora.phb"), "written as khora, in the instance's log");
    assert.ok(log(path.join(home, "talk")).filter((e) => e.kind === "held_sound" || e.kind === "heard").every((e) => e.by === "khora"));
  } finally { if (kept === undefined) delete process.env.PHAROS; else process.env.PHAROS = kept; if (readingLog === undefined) delete process.env.KHORA_READING_LOG; else process.env.KHORA_READING_LOG = readingLog; }
});

test("a file handed in by its path stays where its owner keeps it: the entry holds its address and sha256, and no copy of its bytes", needs, async () => {
  const dir = tmp(), keep = tmp(), file = path.join(keep, "prelude.mid"); fs.writeFileSync(file, PRELUDE);
  const out = await hearAt(dir, { file, source: "test", pharos: P }), held = log(dir).find((e) => e.kind === "held_sound");
  assert.ok(out.heard); assert.equal(held.body.blob, undefined); assert.ok(held.body.at.startsWith("file://") && held.body.at.endsWith("/prelude.mid"));
  assert.match(held.body.sha256, /^[0-9a-f]{64}$/); assert.equal(held.body.bytes, PRELUDE.length);
  assert.ok(fs.statSync(path.join(dir, "khora.phb")).size < 100000, "the log holds what was sensed, not the file");
});
