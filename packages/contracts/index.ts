import { z } from "zod";
export const manifest = z.object({
  version: z.literal(1),
  revision: z.string().regex(/^[0-9a-f]{64}$/),
  synthetic: z.boolean(),
});
const id = z.number().int().positive();
export const observation = z.object({
  id,
  members: z.array(id).nonempty(),
  lon: z.number().gte(3).lt(4),
  lat: z.number().gte(42.2).lt(42.8),
  cruise: z.string().min(1),
  dive: z.string().min(1),
  method: z.string(),
  date: z.iso.date(),
  status: z.enum(["positive", "absence", "review"]),
  depth: z.number().min(0).max(11000).nullable(),
  flags: z.enum(["00", "10", "01", "11"]),
  description: z.string(),
});
export const release = z.object({
  rows: z.array(observation),
  elevation: z.array(z.int().min(-11000).max(9000)).length(34560),
  tid: z.array(z.int().nonnegative()).length(34560),
});
export type Row = z.infer<typeof observation>;
export type Pack = z.infer<typeof release>;
export type Status = Row["status"];
export const statusLabels = {
  positive: "Coral detected",
  absence: "Reported absence",
  review: "Needs review",
};
export const credits = {
  survey:
    "Fabri, Lartaud & Michez (2025) · SEANOE · CC BY 4.0 · https://doi.org/10.17882/105454",
  terrain:
    "GEBCO Bathymetric Compilation Group 2026 (2026) GEBCO_2026 Grid, NERC EDS British Oceanographic Data Centre NOC · https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa",
};
const source = z.strictObject({
  id: z.string().min(1),
  kind: z.enum(["survey", "terrain"]),
  version: z.string().min(1),
  citation: z.string().min(1),
  url: z.url({ protocol: /^https$/ }).nullable(),
  terms: z.url({ protocol: /^https$/ }).nullable(),
  hashes: z.array(manifest.shape.revision),
  transforms: z.array(z.string()).nonempty(),
});
const quality = z.strictObject({
  raw: id,
  representatives: id,
  repeats: z.int().nonnegative(),
  missingDepth: z.int().nonnegative(),
  positive: z.int().nonnegative(),
  absence: z.int().nonnegative(),
  review: z.int().nonnegative(),
});
export const releaseV2 = z
  .strictObject({
    ...release.shape,
    version: z.literal(2),
    synthetic: z.boolean(),
    sources: z.array(source).length(2),
    surveySource: z.string(),
    terrainSource: z.string(),
    qc: quality,
  })
  .superRefine((pack, ctx) => {
    const error = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    if (
      pack.surveySource === pack.terrainSource ||
      !pack.sources.some(
        (s) => s.id === pack.surveySource && s.kind === "survey",
      ) ||
      !pack.sources.some(
        (s) => s.id === pack.terrainSource && s.kind === "terrain",
      )
    )
      error("Invalid source references");
    for (const s of pack.sources) {
      if (
        pack.synthetic
          ? s.url || s.hashes.length
          : !s.url ||
            !s.terms ||
            s.hashes.length !== (s.kind === "survey" ? 1 : 2)
      )
        error("Inconsistent source metadata");
    }
    const seen = new Set<number>();
    const totals = { positive: 0, absence: 0, review: 0, missingDepth: 0 };
    for (const row of pack.rows) {
      if (
        row.members[0] !== row.id ||
        (row.status === "positive") !== (row.flags !== "00")
      ) {
        error("Inconsistent observation");
        return;
      }
      for (const n of row.members) {
        if (seen.has(n) || n > pack.qc.raw) {
          error("Repeated or unknown row ID");
          return;
        }
        seen.add(n);
      }
      totals[row.status]++;
      if (row.depth === null) totals.missingDepth++;
    }
    const expected = {
      ...totals,
      raw: seen.size,
      representatives: pack.rows.length,
      repeats: seen.size - pack.rows.length,
    };
    for (const k of Object.keys(expected) as (keyof typeof expected)[])
      if (pack.qc[k] !== expected[k]) error(`Inconsistent QC total: ${k}`);
  });
export type Snapshot = z.infer<typeof releaseV2>;

export async function load() {
  const requested = new URLSearchParams(location.search).get("release");
  const pinned =
    requested === null ? null : manifest.shape.revision.parse(requested);
  const latest = await fetch("/latest.json", { cache: "no-store" })
    .then(async (response) => {
      if (!response.ok) throw Error("Release unavailable");
      return manifest.parse(await response.json()).revision;
    })
    .catch((error) => {
      if (!pinned) throw error;
      return null;
    });
  const revision = manifest.shape.revision.parse(pinned ?? latest);
  const data = await fetch(`/${revision}.bin`);
  if (!data.ok || !data.body) throw Error("Snapshot unavailable");
  const bytes = await new Response(
    data.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
  const digest = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
  if (digest !== revision) throw Error("Corrupt snapshot");
  const payload = JSON.parse(new TextDecoder().decode(bytes));
  if (payload.version !== undefined)
    return { ...releaseV2.parse(payload), latest, revision };
  // The initial pilot had no embedded manifest. Only the audited real pack is trusted as real.
  const synthetic =
    revision !==
    "1e4bf13353ee35486c82fc7dd88e35670bb3a7ed8ddda1f8e0f557b17e74e40b";
  return {
    ...release.parse(payload),
    latest,
    version: 1 as const,
    synthetic,
    revision,
    sources: [],
    qc: null,
  };
}
