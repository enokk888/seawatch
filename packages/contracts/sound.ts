import { z } from "zod";
const hash = "[a-f0-9]{64}";
const file = (extension: string) =>
  z.string().regex(new RegExp(`^${hash}\\.${extension}$`));
export const soundFile = file("json");
const clip = z.strictObject({
  start: z.iso.datetime(),
  offset: z.int().min(0).max(285),
  seconds: z.literal(15),
  rate: z.literal(24000),
  sourceRate: z.int().min(24000),
  gainDb: z.number().finite(),
  license: z.literal("CC BY 4.0"),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  original: z.string().regex(/^[a-zA-Z0-9_.-]+\.flac$/),
  source: z.url({ protocol: /^https$/, hostname: /^huggingface\.co$/ }),
  description: z.string().min(1),
  wav: file("wav"),
  spectrum: file("png"),
});
const station = z.strictObject({
  name: z.string().min(1),
  id: z.string().regex(/^[a-z0-9-]+$/),
  instrument: z.string().min(1),
  deployed: z.iso.date(),
  doi: z.string().regex(/^10\.34943\/[a-f0-9-]{36}$/),
  lat: z.number().min(47.65).max(50),
  lon: z.number().min(-128).max(-122.4),
  depth: z.number().nonnegative().nullable(),
  clip: clip.nullable(),
});
export const soundRelease = z
  .strictObject({
    version: z.literal(1),
    synthetic: z.boolean(),
    revision: z.string().regex(/^[0-9a-f]{40}$/),
    coast: file("jpg"),
    stations: z.array(station).min(1),
  })
  .refine(
    ({ stations, revision }) =>
      new Set(stations.map((s) => s.id)).size === stations.length &&
      stations.every(
        (s) =>
          !s.clip ||
          (s.deployed <= s.clip.start &&
            s.clip.source ===
              `https://huggingface.co/datasets/DORI-SRKW/DORI-ONC/resolve/${revision}/train_${s.clip.start.slice(0, 4)}/${s.clip.original}`),
      ),
    "Check station identities, source revision and deployment dates",
  );
export type Station = z.infer<typeof station>;
export type Clip = z.infer<typeof clip>;
export type SoundRelease = z.infer<typeof soundRelease>;

// The importer emits canonical mono PCM, without optional WAV chunks.
export function checkWave(
  bytes: ArrayBuffer,
  info: Pick<Clip, "rate" | "seconds">,
) {
  const v = new DataView(bytes);
  const label = (i: number) =>
    String.fromCharCode(...new Uint8Array(bytes, i, 4));
  if (
    bytes.byteLength !== 44 + info.rate * info.seconds * 2 ||
    label(0) !== "RIFF" ||
    label(8) !== "WAVE" ||
    label(12) !== "fmt " ||
    label(36) !== "data" ||
    v.getUint32(4, true) !== bytes.byteLength - 8 ||
    v.getUint32(16, true) !== 16 ||
    v.getUint16(20, true) !== 1 ||
    v.getUint16(22, true) !== 1 ||
    v.getUint32(24, true) !== info.rate ||
    v.getUint32(28, true) !== info.rate * 2 ||
    v.getUint16(32, true) !== 2 ||
    v.getUint16(34, true) !== 16 ||
    v.getUint32(40, true) !== bytes.byteLength - 44
  )
    throw Error("Invalid preview audio");
}
