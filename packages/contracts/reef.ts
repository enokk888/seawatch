import { z } from "zod";
import { download, verifiedBytes } from "./download";

const runs = z.array(z.int().nonnegative());
const layer = z.object({
  labels: z.array(z.string().min(1)).min(1).max(255),
  runs,
});
const schema = z.object({
  synthetic: z.boolean(),
  size: z.int().min(1).max(720),
  bounds: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  sources: z.array(z.url({ protocol: /^https$/ })),
  land: runs,
  benthic: layer,
  geomorphic: layer,
});
export function expand(values: number[], length: number, max: number) {
  const result = new Uint8Array(length);
  let pos = 0;
  for (let i = 0; i < values.length; i += 2) {
    const n = values[i],
      v = values[i + 1];
    if (!n || v === undefined || v > max || pos + n > length)
      throw Error("Invalid reef coverage");
    result.fill(v, pos, pos + n);
    pos += n;
  }
  if (pos !== length) throw Error("Incomplete reef coverage");
  return result;
}
export function reefGrid(raw: unknown, revision: string, synthetic: boolean) {
  const {
    size,
    bounds,
    land,
    benthic,
    geomorphic,
    sources,
    synthetic: practice,
  } = schema.parse(raw);
  if (synthetic !== practice) throw Error("Wrong map release");
  const decode = (l: z.infer<typeof layer>) => ({
    labels: l.labels,
    ids: expand(l.runs, size * size, l.labels.length),
  });
  return {
    size,
    bounds,
    synthetic,
    revision,
    sources,
    land: expand(land, size * size, 90),
    benthic: decode(benthic),
    geomorphic: decode(geomorphic),
  };
}
export type ReefGrid = ReturnType<typeof reefGrid>;
export async function openReef(synthetic: boolean, signal: AbortSignal) {
  const name = await (
    await download("/reef/latest.json", { pointer: true, signal })
  ).json();
  const pin = synthetic
    ? "7c418179a0c675414b33c3882c31fbcfe017ac4e37561929a93896fcfbc4f239"
    : "ee019c0ba3c4d9855b7e6f25daf082664ad1fd0a04601ab09e4d9de1794f9e72";
  if (name !== `${pin}.json`) throw Error("Unreviewed reef release");
  const bytes = await verifiedBytes(`/reef/${name}`, signal);
  return reefGrid(JSON.parse(new TextDecoder().decode(bytes)), pin, synthetic);
}
