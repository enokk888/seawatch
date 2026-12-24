import { z } from "zod";
import { download, verifiedBytes } from "./download";

export const stetson =
  "fe0ef40860900a46dfd8ad9138a9eac213602fd0dd0c30bc8ffec2e5051a9d24";
export const firstStetson =
  "18d01eebe971e2e2824f390a2004a3c81181f6d001a9b20d6110a8512deb69ea";
const profile = z.strictObject({
  clips: z
    .array(
      z.strictObject({
        i: z.int().nonnegative(),
        file: z
          .string()
          .regex(/^[a-f0-9]{64}\.webm$/)
          .optional(),
        references: z
          .array(
            z.strictObject({
              image: z.string().regex(/^[a-f0-9]{64}\.jpg$/),
              second: z.int().min(0).max(59),
            }),
          )
          .length(2)
          .optional(),
        preview: z.string().regex(/^[a-f0-9]{64}\.jpg$/),
      }),
    )
    .max(3),
  start: z.iso.datetime({ precision: 3 }),
  samples: z
    .array(
      z.tuple([
        z.number().positive().max(11000),
        z.number().min(0).max(100).nullable(),
      ]),
    )
    .min(2),
});
const schema = z.strictObject({
  synthetic: z.boolean(),
  dives: z.tuple([profile, profile]),
});
export type Profile = z.infer<typeof profile>;
export async function profiles(
  synthetic: boolean,
  signal: AbortSignal,
  legacy = false,
) {
  const revision = synthetic
    ? "e5fdb3a0e6fcc216c1c35df3a81dd6093a7dd9250d893a464a46b8d8bce56f95"
    : legacy
      ? firstStetson
      : stetson;
  const file =
    legacy && !synthetic
      ? `${revision}.json`
      : await (
          await download("/voyages/latest.json", { pointer: true, signal })
        ).json();
  if (file !== `${revision}.json`) throw Error("Unreviewed profiles");
  const bytes = await verifiedBytes(`/voyages/${file}`, signal);
  const data = schema.parse(JSON.parse(new TextDecoder().decode(bytes)));
  if (data.synthetic !== synthetic) throw Error("Mode mismatch");
  return data.dives;
}

export const vega =
  "1d30935c9395346e88ddad0501cd1906eeba8e834d92cbd4d8e6f8b24c97e147";
export async function vegaProfile(signal: AbortSignal) {
  const bytes = await verifiedBytes(`/voyages/${vega}.json`, signal);
  return profile.parse(JSON.parse(new TextDecoder().decode(bytes)));
}
