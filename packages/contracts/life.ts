import { z } from "zod";
const asset = z.string().regex(/^[a-f0-9]{64}\.(?:bin|png|jpg|json)$/);
export const lifeManifest = z.object({
  version: z.literal(1),
  synthetic: z.boolean().default(false),
  grids: asset.optional(),
  world: z.object({ grid: asset, places: asset }).optional(),
  images: z.object({
    world: asset,
    basin: asset.optional(),
    gulf: asset.optional(),
    origins: asset,
    lion: asset,
    monterey: asset,
    habitat: asset,
    confidence: asset,
    legend: asset,
  }),
  regions: z.object({ lion: asset, monterey: asset }),
});
const text = z.string();
const id = z.int().positive();
const taxon = z.object({
  id,
  name: text,
  label: text,
  group: z.enum(["Animals", "Plants & algae", "Corals", "Sponges", "Plankton"]),
  family: text,
  clade: text,
  authority: text,
  citation: text,
  aliases: z.array(text),
});
const source = z.object({
  title: text,
  credit: text,
  license: text,
  url: z.url({ protocol: /^https$/ }),
});
const record = z.object({
  id: text.min(1),
  taxon: id,
  original: text,
  source: text,
  lon: z.number().min(-180).max(180),
  lat: z.number().min(-90).max(90),
  name: text,
  date: text,
  year: z.int().nullable(),
  lo: z.number().nonnegative().nullable(),
  hi: z.number().nonnegative().nullable(),
  event: text,
  accuracy: text,
  method: text,
  flags: z.array(text),
});
export const lifeRegion = z
  .object({
    rows: z.array(record).nonempty(),
    taxa: z.array(taxon).nonempty(),
    sources: z.record(text, source),
    excluded: z.record(text, z.int().nonnegative()),
    review: z.array(id),
  })
  .refine((pack) => {
    const ids = new Set(pack.taxa.map((t) => t.id));
    return (
      ids.size === pack.taxa.length &&
      new Set(pack.rows.map((r) => r.id)).size === pack.rows.length &&
      pack.rows.every(
        (r) =>
          ids.has(r.taxon) &&
          Object.hasOwn(pack.sources, r.source) &&
          (r.lo === null || r.hi === null || r.lo <= r.hi),
      )
    );
  }, "Broken occurrence references");
export type Region = z.infer<typeof lifeRegion>;
export type Manifest = z.infer<typeof lifeManifest>;
export type Species = Region["taxa"][number];
export type Occurrence = Region["rows"][number];

export const gazetteer = z
  .array(
    z.strictObject({
      id: z.int().positive(),
      name: z.string().min(1),
      lon: z.number().min(-180).max(180),
      lat: z.number().min(-90).max(90),
    }),
  )
  .nonempty()
  .refine((rows) => new Set(rows.map((r) => r.id)).size === rows.length);
export type Place = z.infer<typeof gazetteer>[number];

export const observationGrids = z.record(
  z.string().regex(/^[1-9]\d*$/),
  z.object({
    raw: z.string().regex(/^[a-f0-9]{64}$/),
    cells: z
      .array(
        z.tuple([
          z.int().min(0).max(255),
          z.int().min(0).max(127),
          z.int().positive(),
        ]),
      )
      .min(1)
      .max(32768)
      .refine(
        (rows) =>
          new Set(rows.map(([x, y]) => y * 256 + x)).size === rows.length,
      ),
  }),
);
export type ObservationGrids = z.infer<typeof observationGrids>;
