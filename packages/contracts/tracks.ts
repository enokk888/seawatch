import { z } from "zod";
import { download, verifiedBytes } from "./download";
import { checkWave, soundRelease } from "./sound";

const fix = z.object({
  date: z.iso
    .datetime({ local: true, precision: -1 })
    .refine((v) => !v.endsWith("Z")),
  lat: z.number().min(-64).max(-45),
  lon: z.number().min(-86).max(-50),
  quality: z.int().min(1).max(3),
});
export type Fix = z.infer<typeof fix>;
const series = z.object({
  tag: z.string(),
  points: z
    .array(fix)
    .min(2)
    .refine((a) => a.every((p, i) => !i || p.date > a[i - 1].date)),
});
export type Series = z.infer<typeof series>;
const pack = z.object({
  synthetic: z.boolean(),
  tracks: z.array(series).min(1),
});
export const trackRevision =
  "f73fff757f1d672b2f72ee25e2fedee9d6e344fc7971bf85bc05a8e3ca4e0627";
const exercise =
  "5617cb394099000d4d0f92e9a074440bf22a4b6df894ba6f0393688d0f9b1c8f";
export const acousticRevision =
  "3a766342202a87ba66f975d870e79561dbd03991466256f87dc47f2d569abf6d";
async function reviewed(path: string, pin: string, signal: AbortSignal) {
  const pointer = await (
    await download(`/${path}/latest.json`, { signal, pointer: true })
  ).json();
  const file = path === "sound" ? pointer.file : pointer;
  if (file !== `${pin}.json`) throw Error("Release unavailable or changed");
  return JSON.parse(
    new TextDecoder().decode(await verifiedBytes(`/${path}/${file}`, signal)),
  );
}
export async function fetchTracks(synthetic: boolean, signal: AbortSignal) {
  const data = pack.parse(
    await reviewed("tracks", synthetic ? exercise : trackRevision, signal),
  );
  if (data.synthetic !== synthetic) throw Error("Wrong release mode");
  return data.tracks;
}
export function archiveClip(data: unknown) {
  const release = soundRelease.parse(data);
  const station = release.stations.find((s) => s.id === "folger");
  const c = station?.clip;
  if (
    release.synthetic ||
    !station ||
    !c ||
    station.doi !== "10.34943/8aa1dc24-2e86-45ad-a46b-6ed1c9a3e0df" ||
    c.start !== "2020-03-09T18:15:13.239Z" ||
    c.original !== "ICLISTENHF1266_20200309T181500.239Z.flac" ||
    c.offset !== 13 ||
    c.wav !==
      "0eb956d277e116f451dfc81ef009defcd80e0e5298ba6cc7e49fe6b6f3e9cb35.wav"
  )
    throw Error("Clip not reviewed");
  return { ...station, clip: c };
}
export async function fetchListening(signal: AbortSignal) {
  const station = archiveClip(
    await reviewed("sound", acousticRevision, signal),
  );
  const bytes = await verifiedBytes(`/sound/${station.clip.wav}`, signal);
  checkWave(bytes, station.clip);
  return { station, bytes };
}
