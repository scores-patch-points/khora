# senses: what khora meets that is not words

Owner, 2026-12-24: music work goes to Khôra, and "she is sensory experience only". These are her senses for music. Each turns bytes into
what was sensed and stops there. Working out what follows from what was heard is Janus's; judging it is Penelope's. The way in is `hear` in
`spine/hear.mjs`. It writes what was sensed to the Pharos log of the instance khora belongs to (found from `PHAROS`; no folder can be handed in, and with no
instance log it refuses), as the member `khora`.

| sense | file | what it gives | came from |
|---|---|---|---|
| a written-down score of notes (Standard MIDI) | `midi/midi.js` | each note as the file states it: its number, when it starts, how long, with an address | Zenodotus `native/adapters/midi/midi.js` (same bytes as eoreader7 2026-09) |
| sound | `audio/wav.js`, `resample.js`, `reduce.js`, `material.js` | samples; loudness and movement by moment (`material.js` needs the system ffmpeg) | Zenodotus `native/adapters/audio/` |
| sound, more finely | `audio/reading.js` with `fft.js`, `window.js`, `chroma.js`, `timbre.js`, `moments.js` | a vector per moment. `chroma.js` folds pitch into twelve classes, which is a received convention | the same |
| overtones | `audio/overtones.js` | whether energy sits at whole multiples of the strongest peak, against a null; how much two pitches' heard partials coincide | the same |
| sound, with no notes at all | `ear/ear.py`, `ear/raw.py` (Python with numpy; decodes with the system ffmpeg) | nameless stretches, cut where the sound is better told as two sounds than one, each compared only with what came before (louder, higher, brighter, rougher, longer; heard already, and where). Pitch stays a continuous number | `~/nexus/sound-door` (2026-12-23, local repo, copied; that folder is left as it is) |
| written music (ABC 2.1, MusicXML; LilyPond is recognised, not read) | `notation/music_abc.js` | notes, rests, bars as written, with typed gaps. Needs its two tables handed in (`KHORA_PRIORS_DIR`) | khora history, branch `claude-code-gate-and-apprentice` (0f53bf51); it was on no main |

Not sensing, kept beside a sense because its test needs it, and the owner may want it elsewhere:
- `midi.js::writeMidi`, `noteName`, `noteNumber`: writing a file and naming notes. The round-trip test pins the reader by the writer.
- `audio/overtones.js::overtoneOverlap`: a nearness between two pitches worked out from the heard profile.
- `notation/measure/`: the instrument that scored the notation reader (the polyglot card, R0 to R5) and the builder of its tables. Its corpus is not on this machine (`MUSIC_ABC_DIR`), so seven of its tests skip.

Fixture: `fixtures/midi/wtk1-prelude1.mid`, public domain (see `SOURCES.md` there). The Goldberg Aria named in `SOURCES.md` is share-alike and was not brought.

Known gaps: `spine/hear.mjs` calls only `reduce` for sound (tones in sound are not sensed through the door yet, and `ear/ear.py` is not called by it: it has no test here, only a run on a made sound); no part of an install calls `hear` yet (the hub has no way to hand her a piece, and no member
answers a "music arrived" entry, because no part writes one), and nothing reads `heard` entries yet (Janus has no member for them).

Patterns (nexus rule 8). Every pattern in `notation/` and `midi/` acts on a music file format (ABC 2.1 fields, bar lines and note letters; MusicXML tags; LilyPond tokens), a note's written id or a file path, never on language. Each file says so at its top or on the line, except `notation/measure/music_abc.mjs`: its leading comment block is a frozen pre-registration whose digest a test pins, so the declaration for that file stands here.
