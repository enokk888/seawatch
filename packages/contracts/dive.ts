import { z } from "zod";
const hash = z.string().regex(/^[a-f0-9]{64}$/);
const axis = (min: number, max: number) =>
  z
    .array(z.number().min(min).max(max))
    .min(2)
    .refine((a) => a.every((v, i) => !i || a[i - 1] < v));
const temp = z.number().min(-3).max(45).nullable();
const depth = z.number().nonnegative().max(12000).nullable();
// Depth m, adjusted pressure dbar, in situ °C, practical salinity, theta0 °C
const level = z.tuple([
  depth,
  depth,
  temp,
  z.number().min(0).max(50).nullable(),
  temp,
]);
export const water = z
  .object({
    version: z.literal(1),
    synthetic: z.boolean(),
    sources: z.record(
      z.string(),
      z.object({ url: z.url({ protocol: /^https$/ }), sha: hash }),
    ),
    casts: z.array(
      z.object({
        key: z.string().regex(/^\d{7}_\d+$/),
        time: z.iso.datetime(),
        lat: z.number().min(42.2).max(42.8),
        lon: z.number().min(3).max(4),
        levels: z.array(level).nonempty(),
      }),
    ),
    x: axis(2.9, 4.1),
    y: axis(42, 43),
    depths: axis(0, 12000),
    days: z
      .array(z.object({ day: z.iso.date(), slices: z.array(z.array(temp)) }))
      .nonempty(),
  })
  .refine(
    (w) =>
      w.days.every(
        (d) =>
          d.slices.length === w.depths.length &&
          d.slices.every((s) => s.length === w.x.length * w.y.length),
      ) &&
      (w.synthetic ||
        w.casts.every(
          (c) =>
            w.sources[`D${c.key}.nc`] &&
            w.days.some((d) => d.day === c.time.slice(0, 10)),
        )),
  );
export type Water = z.infer<typeof water>;
export async function readWater(synthetic: boolean) {
  const id = hash.parse(
    await (await fetch("/dive/latest.json", { cache: "no-store" })).json(),
  );
  const bytes = await (await fetch(`/dive/${id}.json`)).arrayBuffer();
  const digest = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
  if (id !== digest) throw Error("Corrupt water snapshot");
  const data = water.parse(JSON.parse(new TextDecoder().decode(bytes)));
  if (data.synthetic !== synthetic) throw Error("Incompatible releases");
  return { ...data, id };
}
