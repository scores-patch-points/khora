// pharos-member.mjs — KHORA ON A SHARED LOG. Whoever runs a tool hands this module to pharos (PHAROS_MEMBERS); pharos calls it when the log is used.
// It answers a read another member put there (`panini.read`: the EOT records of one text) by perceiving it: the text held, the observation and who takes
// part, through spine/perceive.mjs. The read is handed to it in the log; it runs no parser of its own. The same answer, as a command of her own that folds
// every read on a log, is spine/perceive-read.mjs.
import { perceiveRead } from "./spine/perceive-read.mjs";

export const does = "perceives each read: holds the text, writes the observation and who takes part";
export const kinds = ["panini.read"];

export async function react(e, { P, h, dir }) {
  const out = await perceiveRead(e, { P, h, dir });
  if (out.quiet) return out;
  return { wrote: [{ id: out.observation }], said: `${out.sentences} sentence(s), ${out.admitted} admitted${out.gaps.length ? `; gaps: ${[...new Set(out.gaps)].join(", ")}` : ""}` };
}
