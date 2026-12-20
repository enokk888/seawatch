import { z } from "zod";
import { download, verifiedBytes } from "./download";

const id = z.string().min(1);
const total = z.int().nonnegative();
const count = z
  .object({
    id,
    code: id,
    name: id,
    taxon: id,
    count: total,
    status: z.enum(["absent", "present"]),
  })
  .refine((row) => row.count > 0 === (row.status === "present"));
const measurement = z.object({
  id,
  measurementType: id,
  measurementUnit: id,
  measurementDeterminedDate: z.iso.date(),
  measurementValue: id,
});
const sample = z
  .object({
    id,
    site: id,
    locality: id,
    deployed: z.iso.date(),
    recovered: z.iso.date(),
    method: z.enum(["Block", "Sandwich"]),
    zone: z.enum(["H", "W", "C"]),
    temperature: z.number().nullable(),
    months: z.string().regex(/^(Pre|[0-9]+)$/),
    sampler: id,
    depth: z.tuple([total, total]),
    uncertainty: total,
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    measurements: z.record(
      z.enum(["zone", "temperature", "sampler", "months", "habitat"]),
      measurement,
    ),
    rows: z.array(count).min(1),
  })
  .refine(
    (e) =>
      e.deployed < e.recovered &&
      e.depth[0] <= e.depth[1] &&
      e.measurements.zone.measurementDeterminedDate === e.deployed &&
      e.measurements.temperature.measurementDeterminedDate === e.recovered,
  );
export type VentSample = z.infer<typeof sample>;
export type Specimen = z.infer<typeof count>;
const pack = z.object({
  synthetic: z.boolean(),
  credit: id,
  dataset: id,
  package: id.optional(),
  sha: id.optional(),
  reviewedAt: z.iso.datetime().optional(),
  basis: z.literal("PreservedSpecimen"),
  events: z.array(sample).min(1),
  totals: z.object({
    events: total,
    rows: total,
    measurements: total,
    absent: total,
    present: total,
    names: total,
    categories: total,
    missing: total,
  }),
});
export type VentPack = z.infer<typeof pack> & { revision: string };
export async function openVents(
  synthetic: boolean,
  signal: AbortSignal,
): Promise<VentPack> {
  const file = z
    .string()
    .regex(/^[a-f0-9]{64}\.json$/)
    .parse(
      await (
        await download("/vents/latest.json", { pointer: true, signal })
      ).json(),
    );
  // This pilot admits only the reviewed derivative. Changing data requires a new audit.
  if (
    !synthetic &&
    file !==
      "8d3732d1e8851e9f662d246aaac624ba98465f82ce886c8805831e59b4326107.json"
  )
    throw Error("Unreviewed vent snapshot");
  const bytes = await verifiedBytes(`/vents/${file}`, signal);
  const data = pack.parse(JSON.parse(new TextDecoder().decode(bytes)));
  if (data.synthetic !== synthetic) throw Error("Mismatched vent snapshot");
  return { ...data, revision: file.slice(0, -5) };
}
