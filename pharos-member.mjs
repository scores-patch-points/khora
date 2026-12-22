// pharos-member.mjs — KHORA ON A SHARED LOG. Whoever runs a tool hands this module to pharos (PHAROS_MEMBERS); pharos calls it when the log is used.
// It answers a read another member put there (`panini.read`: the EOT records of one text) by perceiving it: the text held, the observation and who takes
// part, through spine/perceive.mjs. The read is handed to it in the log; it runs no parser of its own.
import { perceive } from "./spine/perceive.mjs";
import { admitterFor } from "./spine/admit.mjs";

export const does = "perceives each read: holds the text, writes the observation and who takes part";
export const kinds = ["panini.read"];

export async function react(e, { P, h, dir }) {
  const bytes = P.getBlob(h, e.body.records), source = e.body.source;
  if (!bytes) return { quiet: "the read's records are not in the log" };
  const records = JSON.parse(bytes.toString("utf8"));
  const text = records.map((r) => r.surface?.text ?? "").join(" ");
  const admitter = await admitterFor(e.body.language);
  const out = await perceive({ dir, text, source, language: e.body.language, codec: "panini:readDocument", admitter, pharos: P,
    read: async () => ({ eot: records, gaps: (e.body.gaps ?? []).map((gap) => ({ gap })) }) });
  return { wrote: [{ id: out.observation }], said: `${out.sentences} sentence(s), ${out.admitted} admitted${out.gaps.length ? `; gaps: ${[...new Set(out.gaps)].join(", ")}` : ""}` };
}
