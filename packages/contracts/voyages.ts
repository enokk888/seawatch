import { z } from "zod";
import { download, verifiedBytes } from "./download";

const profile = z.strictObject({
  clips: z
    .array(
      z.strictObject({
        i: z.int().nonnegative(),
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
export async function profiles(synthetic: boolean, signal: AbortSignal) {
  const revision = synthetic
    ? "e5fdb3a0e6fcc216c1c35df3a81dd6093a7dd9250d893a464a46b8d8bce56f95"
    : "0c728ea37a78948fb4804ff8c6ef46bec393061531365eddea598e1d7cf44b39";
  const file = await (
    await download("/voyages/latest.json", { pointer: true, signal })
  ).json();
  if (file !== `${revision}.json`) throw Error("Unreviewed profiles");
  const bytes = await verifiedBytes(`/voyages/${file}`, signal);
  const data = schema.parse(JSON.parse(new TextDecoder().decode(bytes)));
  if (data.synthetic !== synthetic) throw Error("Mode mismatch");
  return data.dives;
}
