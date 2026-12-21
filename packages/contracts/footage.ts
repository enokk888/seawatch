import { vega, vegaProfile } from "./voyages";
import { profiles, stetson, firstStetson, type Profile } from "./voyages";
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
export type Cut = z.infer<typeof clip> & {
  references?: Profile["clips"][number]["references"];
};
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
export const takes = [
  { clock: "15:15:00", offset: 126, length: 60, photos: [6, 55] },
  { clock: "15:30:00", offset: 105, length: 30, photos: [2, 22] },
  { clock: "15:35:00", offset: 236, length: 30, photos: [5, 24] },
];
export const vegaTakes = [
  { clock: "14:40:00", offset: 220, length: 30, photos: [3, 27] },
  { clock: "16:45:00", offset: 150, length: 30, photos: [4, 28] },
  { clock: "18:00:00", offset: 40, length: 30, photos: [4, 29] },
];
export function atlanticClips(profile: Profile, revision = stetson) {
  const scarp = revision === vega;
  const date = scarp ? "2018-11-11" : "2018-06-19";
  const expected = scarp
    ? vegaTakes
    : revision === firstStetson
      ? takes.slice(-1)
      : takes;
  if (profile.clips.length !== expected.length)
    throw Error("Incomplete Atlantic sequence");
  return expected.map(({ clock, offset, length, photos }, index) => {
    const { i, file, preview, references } = profile.clips[index];
    const start = Date.parse(`${date}T${clock}Z`) + offset * 1000;
    if (
      !file ||
      !references ||
      references.some((r, k) => r.second !== photos[k]) ||
      Date.parse(profile.start) + i * 1000 !== start + (scarp ? 292 : 738)
    )
      throw Error("Unreviewed Atlantic excerpt");
    const item = clip
      .extend({ samples: clip.shape.samples.element.array().length(length) })
      .parse({
        name: `${scarp ? "EX1811" : "EX1806"}_VID_${date.replaceAll("-", "")}T${clock.replaceAll(":", "")}Z_ROVHD_Low.mp4`,
        file,
        preview,
        start: new Date(start).toISOString().replace(".000", ""),
        offset,
        samples: profile.samples.slice(i, i + length),
      });
    return { ...item, references };
  });
}
export async function fetchArchive(synthetic: boolean, signal: AbortSignal) {
  const revision = synthetic ? practice : voyage;
  const params = new URLSearchParams(location.search);
  const requested = params.get("film");
  if (
    !synthetic &&
    (requested === stetson || requested === firstStetson || requested === vega)
  ) {
    const legacy = requested === firstStetson;
    const profile =
      requested === vega
        ? await vegaProfile(signal)
        : (await profiles(false, signal, legacy))[1];
    return {
      synthetic: false,
      license: "CC0-1.0" as const,
      items: atlanticClips(profile, requested),
      revision: requested,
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
export type Archive = Omit<
  Awaited<ReturnType<typeof fetchArchive>>,
  "items"
> & { items: Cut[] };
