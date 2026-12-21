import { profiles, stetson } from "./voyages";
import { z } from "zod";
import { download, verifiedBytes } from "./download";

export const voyage =
  "42baed09559468c1b6221c9d7ff2de25dd141b7718344bba491b93b5996df087";
const practice =
  "119a7627d83be19c871a74866dcb95364e40352e9558e64aaac04da9fd8b7752";
const clip = z.strictObject({
  start: z.iso.datetime({ precision: 0 }),
  offset: z.int().nonnegative(),
  name: z.string().min(1),
  file: z
    .string()
    .regex(/^[a-f0-9]{64}\.webm$/)
    .nullable(),
  preview: z
    .string()
    .regex(/^[a-f0-9]{64}\.jpg$/)
    .nullable(),
  samples: z
    .array(
      z.tuple([z.number().positive(), z.number().nonnegative().nullable()]),
    )
    .length(30),
});
export type Cut = z.infer<typeof clip>;
export const footageSchema = z
  .strictObject({
    synthetic: z.boolean(),
    license: z.literal("CC0-1.0").nullable(),
    items: z.array(clip).length(3),
  })
  .refine((data) =>
    data.synthetic
      ? data.license === null && data.items.every((c) => !c.file && !c.preview)
      : data.license !== null &&
        data.items.every((c) => {
          const name = c.name.match(
            /^EX1605L1_VID_20160502T(\d{2})(\d{2})(\d{2})Z_ROVHD_[A-Z_]+_Low\.mov$/,
          );
          return (
            c.file &&
            c.preview &&
            name &&
            Date.parse(c.start) ===
              Date.parse(`2016-05-02T${name[1]}:${name[2]}:${name[3]}Z`) +
                1000 * c.offset
          );
        }),
  );
export async function fetchArchive(synthetic: boolean, signal: AbortSignal) {
  const revision = synthetic ? practice : voyage;
  const params = new URLSearchParams(location.search);
  const requested = params.get("film");
  if (!synthetic && requested === stetson) {
    const [, profile] = await profiles(false, signal);
    const [entry] = profile.clips;
    if (
      !entry?.file ||
      entry.references?.[0].second !== 5 ||
      entry.references[1].second !== 24 ||
      profile.clips.length !== 1 ||
      Date.parse(profile.start) + entry.i * 1000 !==
        Date.parse("2018-06-19T15:38:56.738Z")
    )
      throw Error("Unreviewed Atlantic excerpt");
    const item = clip.parse({
      name: "EX1806_VID_20180619T153500Z_ROVHD_Low.mp4",
      file: entry.file,
      preview: entry.preview,
      start: "2018-06-19T15:38:56Z",
      offset: 236,
      samples: profile.samples.slice(entry.i, entry.i + 30),
    });
    return {
      synthetic: false,
      license: "CC0-1.0" as const,
      items: [item],
      references: entry.references,
      revision: stetson,
    };
  }
  if (requested !== null && requested !== revision)
    throw Error("Unavailable expedition");
  const file = await (
    await download("/footage/latest.json", { pointer: true, signal })
  ).json();
  if (file !== `${revision}.json`) throw Error("Unreviewed footage");
  const bytes = await verifiedBytes(`/footage/${file}`, signal);
  const data = footageSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
  if (data.synthetic !== synthetic) throw Error("Mode mismatch");
  return { ...data, revision };
}
export type Archive = Awaited<ReturnType<typeof fetchArchive>>;
