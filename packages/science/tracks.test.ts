import { describe, it, expect } from "vitest";
import { archiveClip } from "../contracts/tracks";
import { elapsed, gapAfter, trackNote } from "./tracks";
import { evidenceSchema } from "./evidence";

describe("satellite chronology", () => {
  it("preserves source clock and pauses only beyond 18 hours", () => {
    const points = ["03T06:00", "04T00:00", "04T18:01"].map((t) => ({
      date: `2021-04-${t}`,
      lat: -60.1,
      lon: -57.3,
      quality: 2,
    }));
    expect(elapsed(points[0], points[1])).toBe(1080);
    expect(gapAfter(points, 0)).toBe(false);
    expect(gapAfter(points, 1)).toBe(true);
    expect(gapAfter(points, 2)).toBe(false);
    const note = evidenceSchema.parse(trackNote("demo", points[0], true));
    expect(note.date).toBe("2021-04-03 06:00");
    expect(note.url).toBeUndefined();
    expect(note.origin).toBe("Practice");
  });
});
describe("archive guard", () => {
  const revision = "a".repeat(40);
  const original = "ICLISTENHF1266_20200309T181500.239Z.flac";
  const clip = {
    original,
    start: "2020-03-09T18:15:13.239Z",
    rate: 24000,
    sourceRate: 128000,
    offset: 13,
    seconds: 15,
    gainDb: 58.27,
    license: "CC BY 4.0",
    sha256: "b".repeat(64),
    description: "fixture",
    spectrum: `${"a".repeat(64)}.png`,
    wav: "0eb956d277e116f451dfc81ef009defcd80e0e5298ba6cc7e49fe6b6f3e9cb35.wav",
    source: `https://huggingface.co/datasets/DORI-SRKW/DORI-ONC/resolve/${revision}/train_2020/${original}`,
  };
  const station = {
    name: "Folger Deep",
    id: "folger",
    lat: 48.81,
    lon: -125.27,
    instrument: "icListen HF Hydrophone 1266",
    depth: 95,
    deployed: "2020-03-08",
    doi: "10.34943/8aa1dc24-2e86-45ad-a46b-6ed1c9a3e0df",
    clip,
  };
  const release = {
    version: 1,
    synthetic: false,
    revision,
    coast: `${"c".repeat(64)}.jpg`,
    stations: [station],
  };
  it("blocks missing rights, withdrawal, time and deployment mismatches", () => {
    expect(archiveClip(release).clip.start).toBe(clip.start);
    for (const changed of [
      { clip: null },
      { deployed: "2021-03-01" },
      { clip: { ...clip, license: undefined } },
      { clip: { ...clip, offset: 15 } },
      { clip: { ...clip, start: "2020-03-10T18:15:13.239Z" } },
    ]) {
      expect(() =>
        archiveClip({ ...release, stations: [{ ...station, ...changed }] }),
      ).toThrow();
    }
  });
});
