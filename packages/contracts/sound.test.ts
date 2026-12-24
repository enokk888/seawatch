import { it, expect } from "vitest";
import { soundRelease, checkWave } from "./sound";
const revision = "1".repeat(40),
  hash = "a".repeat(64);
const clip = {
  start: "2020-03-08T16:11:19.000Z",
  offset: 74,
  seconds: 15,
  rate: 24000,
  sourceRate: 32000,
  gainDb: 32,
  license: "CC BY 4.0",
  sha256: hash,
  original: "demo.flac",
  description: "Synthetic test",
  source: `https://huggingface.co/datasets/DORI-SRKW/DORI-ONC/resolve/${revision}/train_2020/demo.flac`,
  wav: `${hash}.wav`,
  spectrum: `${hash}.png`,
};
const station = {
  id: "test",
  name: "Test",
  depth: null,
  lat: 49,
  lon: -126,
  deployed: "2019-04-04",
  doi: "10.34943/11111111-2222-3333-4444-555555555555",
  instrument: "Hydrophone",
  clip,
};
const release = {
  version: 1,
  synthetic: true,
  revision,
  coast: `${hash}.jpg`,
  stations: [station],
};
it("keeps stations readable without granting unverified playback", () => {
  expect(soundRelease.safeParse(release).success).toBe(true);
  expect(
    soundRelease.safeParse({
      ...release,
      stations: [{ ...station, clip: null }],
    }).success,
  ).toBe(true);
  for (const edit of [
    { license: "pending" },
    { offset: 287 },
    { source: "https://example.com" },
    { start: "2001-01-01T00:00:00Z" },
    { wav: "../file.wav" },
    { rate: 16000 },
  ]) {
    expect(
      soundRelease.safeParse({
        ...release,
        stations: [{ ...station, clip: { ...clip, ...edit } }],
      }).success,
    ).toBe(false);
  }
});
it("rejects malformed, mislabeled and truncated waveform bytes", () => {
  const meta = { rate: 24000, seconds: 15 } as const;
  expect(() => checkWave(new ArrayBuffer(16), meta)).toThrow();
  expect(() => checkWave(new ArrayBuffer(720044), meta)).toThrow();
});
