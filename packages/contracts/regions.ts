import { z } from "zod";
import { download, verifiedBytes } from "./download";
const positive = z.int().positive();
const text = z.string().min(1);
const month = z.object({
  date: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  percent: z.int().min(0).max(100).nullable(),
  sd: z.number().min(0).max(100).nullable(),
  flags: z.int().min(0).max(255),
});
const transect = z.object({
  site: text,
  zone: text,
  transect: text,
  field: z.iso.date(),
  indexed: z.iso.date(),
  event: text,
  depth: z.number().nonnegative().nullable(),
  error: z.number().nonnegative().nullable(),
  occurrence: text,
  obis: text,
  method: text,
  bins: z.array(z.tuple([positive, positive])).min(1),
});
const terrain = z
  .object({
    n: positive,
    elevation: z.array(z.int().negative()),
    tid: z.array(z.union([z.literal(40), z.literal(44)])),
  })
  .refine(
    (t) =>
      t.n * t.n === t.elevation.length &&
      t.elevation.length === t.tid.length &&
      t.tid.includes(44),
  );
export const regionsSchema = z.object({
  synthetic: z.boolean(),
  checked: z.iso.date(),
  kelp: z.array(transect).min(1),
  arctic: z.array(month).min(1),
  abyss: terrain,
  queries: z.record(z.string(), z.url({ protocol: /^https$/ })),
});
export type Regions = z.infer<typeof regionsSchema> & { revision: string };
export type Destination = "kelp" | "arctic" | "abyss";
export async function openRegions(
  synthetic: boolean,
  signal: AbortSignal,
): Promise<Regions> {
  const pin = synthetic
    ? "a166145ad0df6f339791321e3bb81425bb1da472ce876f9cb959b7987e252816"
    : "abe1c57bd4b2c66cc0d47c7901fd099a0802510781f6c604f72b079d4d7a8a75";
  const file = await (
    await download("/regions/latest.json", { pointer: true, signal })
  ).json();
  if (file !== `${pin}.json`) throw Error("Unreviewed regional release");
  const bytes = await verifiedBytes(`/regions/${file}`, signal);
  const data = regionsSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
  if (data.synthetic !== synthetic) throw Error("Mode mismatch");
  return { ...data, revision: pin };
}
