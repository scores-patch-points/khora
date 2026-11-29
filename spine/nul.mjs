// khora/spine/nul.mjs — NUL (Existence · Differentiate): hold the original, mark the script, attribute the language.
// The first operator of khora's read. One action per grain, in helix order:
//   NUL·Ground  hold    keep the original text exactly as given, addressed by hash
//   NUL·Figure  script  mark the characters and the writing system they belong to
//   NUL·Pattern language attribute the language and dialect, or a typed gap (never English by default)
// Pure orchestration over khora's own organs (native/); no reader, no model, no pharos write. The language gate is
// reading.js::readerFor (the canonical door); this module names it as NUL so the spine reads as the cube.
import { createHash } from "node:crypto";
import { readerFor } from "../../Zenodotus/native/reading.js";

/** hold(text) -> { text, sha } — NUL·Ground. The original, kept exactly as given; everything after points back to it. */
export function hold(text) {
  const t = String(text ?? "");
  return { text: t, sha: createHash("sha256").update(t).digest("hex").slice(0, 16) };
}

/** place(text) -> { language, gap, evidence } — NUL·Figure + NUL·Pattern. The script is read off the evidence the gate
 *  reports (script vs detector); the language is attributed or gapped (no_language, no_codec), never guessed. */
export async function place(text) {
  const r = await readerFor(String(text ?? ""), {});
  return { language: r.language ?? null, gap: r.gap ?? null, evidence: r.evidence ?? r.gap?.evidence ?? null };
}
