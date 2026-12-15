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
    "GEBCO Compilation Group (2026) GEBCO_2026 Grid · https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa",
};
export async function load() {
  const response = await fetch("/latest.json", { cache: "no-store" });
  if (!response.ok) throw Error("Release unavailable");
  const meta = manifest.parse(await response.json());
  const requested =
    new URLSearchParams(location.search).get("release") || meta.revision;
  const revision = manifest.shape.revision.parse(requested);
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
  return {
    ...release.parse(JSON.parse(new TextDecoder().decode(bytes))),
    ...meta,
    revision,
  };
}
