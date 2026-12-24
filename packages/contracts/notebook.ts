import { z } from "zod";
import { manifest, observation } from "./index";

const short = z.string().max(512);
const note = z.string().max(20000);
const title = z.string().trim().min(1).max(120);
const date = z.iso.datetime();
const query = z.strictObject({
  x: z.number().min(3).max(4),
  y: z.number().min(42.2).max(42.8),
  z: z.number().min(0.55).max(25),
  layer: z.enum(["Coverage", "Origins", "Relief"]),
  cruise: short,
  year: z.string().regex(/^(\d{4})?$/),
  dive: short,
  depth: z.enum(["all", "known", "shallow", "mid", "deep", "floor", "unknown"]),
  show: z.array(observation.shape.status).max(3),
  grid: z.union([z.literal(500), z.literal(1000)]),
  frontier: z.enum(["oldest", "visits", "records"]).optional(),
  scope: z.literal("picked").optional(),
  candidate: z
    .string()
    .regex(/^\d{1,8},\d{1,8}$/)
    .optional(),
  cells: z.array(z.string().regex(/^\d{1,8},\d{1,8}$/)).max(2),
});
const count = z.int().nonnegative();
const base = z.strictObject({
  label: title,
  releaseId: manifest.shape.revision,
  synthetic: z.boolean(),
  query,
  record: observation
    .pick({
      id: true,
      members: true,
      date: true,
      status: true,
      depth: true,
      cruise: true,
      dive: true,
      lat: true,
      lon: true,
    })
    .strict()
    .nullable(),
  citations: z
    .array(
      z.strictObject({
        source: short,
        version: short,
        citation: z.string().min(1).max(2000),
      }),
    )
    .min(1)
    .max(10),
  summary: z.strictObject({
    records: count,
    positive: count,
    absence: count,
    review: count,
    missing: count,
    events: count,
  }),
  savedAt: date,
});
export const entry = base
  .extend({
    annotation: note,
    area: z
      .strictObject({
        west: z.number().min(3),
        east: z.number().max(4),
        south: z.number().min(42.2),
        north: z.number().max(42.8),
        records: count,
      })
      .refine((a) => a.west < a.east && a.south < a.north)
      .nullable()
      .default(null),
  })
  .refine(
    ({ summary: s, area, record }) =>
      (!area || area.records <= s.records) &&
      (!record || record.members[0] === record.id) &&
      s.records === s.positive + s.absence + s.review &&
      s.missing <= s.records &&
      s.events <= s.records,
  );
export type Entry = z.infer<typeof entry>;
const fields = {
  id: z.uuid(),
  title,
  notes: note,
  createdAt: date,
  modifiedAt: date,
};
export const investigation = z.strictObject({
  ...fields,
  schemaVersion: z.literal(2),
  hypothesis: note,
  entries: z.array(entry).max(100),
});
export type Investigation = z.infer<typeof investigation>;
// Compatibility format v1 holds one view and a project-level note.
const legacy = z.strictObject({
  ...fields,
  schemaVersion: z.literal(1),
  view: base,
});
export function parseBook(input: unknown): Investigation {
  const parsed = legacy.safeParse(input);
  if (!parsed.success) return investigation.parse(input);
  const { view, ...old } = parsed.data;
  return investigation.parse({
    ...old,
    schemaVersion: 2,
    hypothesis: "",
    entries: [{ ...view, annotation: "" }],
  });
}
export function shareCopy(book: Investigation, includeWriting: boolean) {
  return includeWriting
    ? book
    : {
        ...book,
        notes: "",
        hypothesis: "",
        entries: book.entries.map((e) => ({ ...e, annotation: "" })),
      };
}
export function restoreQuery(item: Entry) {
  const { show, cells, ...filters } = item.query;
  const q = new URLSearchParams({
    release: item.releaseId,
    show: show.join(","),
  });
  for (const [key, value] of Object.entries(filters)) q.set(key, String(value));
  if (item.record) q.set("id", String(item.record.id));
  for (const cell of cells) q.append("cell", cell);
  return q;
}
