import { expect, test } from "vitest";
import {
  Ocean,
  surface,
  type WaterMix,
} from "../../apps/web/src/journey/ocean";

function sample(options: Partial<WaterMix>, rate = 48000) {
  const mix = { ...surface, ...options };
  const ocean = new Ocean(rate, mix);
  const l = new Float32Array(128),
    r = new Float32Array(128);
  function measure(seconds: number) {
    let left = 0,
      right = 0,
      brightness = 0,
      stereo = 0,
      peak = 0,
      prev = 0;
    const blocks = Math.ceil((rate * seconds) / l.length);
    for (let b = 0; b < blocks; b++) {
      ocean.render(l, r, mix);
      for (let i = 0; i < l.length; i++) {
        left += l[i] ** 2;
        right += r[i] ** 2;
        brightness += (prev - l[i]) ** 2;
        stereo += (l[i] - r[i]) ** 2;
        peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
        prev = l[i];
      }
    }
    return {
      left,
      right,
      peak,
      brightness,
      stereo,
      rms: Math.sqrt((left + right) / (blocks * 256)),
    };
  }
  measure(2);
  return { measure, ocean, mix };
}

test("water loses brightness with depth and recedes at the survey gap", () => {
  const top = sample({}).measure(4);
  const deep = sample({ depth: 636 }).measure(4);
  const gap = sample({ depth: 705, gap: true }).measure(4);
  expect(top.brightness).toBeGreaterThan(10 * deep.brightness);
  expect(deep.rms).toBeGreaterThan(0.01);
  expect(gap.rms).toBeLessThan(deep.rms * 0.1);
  expect(top.stereo).toBeGreaterThan(1);
});

test("discovery cue follows the spotlight and leaves a reflection", () => {
  const a = sample({ depth: 355, pan: 1 }),
    b = sample({ depth: 355, pan: -1 });
  for (const s of [a, b]) s.ocean.cue("find");
  const right = a.measure(0.18),
    left = b.measure(0.18);
  expect(right.right).toBeGreaterThan(right.left * 2);
  expect(left.left).toBeGreaterThan(left.right * 2);
  const dry = sample({ depth: 355, pan: 1 });
  dry.measure(0.18);
  expect(a.measure(0.4).left).toBeGreaterThan(dry.measure(0.4).left);
});

test.each([44100, 48000, 96000])(
  "stereo stays bounded across abrupt controls at %i Hz",
  (rate) => {
    const s = sample({ meadow: true, motion: 1 }, rate);
    s.mix.depth = 700;
    s.ocean.cue("lamp");
    s.ocean.cue("find");
    const m = s.measure(2);
    expect(m.peak).toBeLessThan(0.76);
    expect(m.rms).toBeGreaterThan(0.01);
  },
);

test("the five habitat mixes stay distinct and bounded", () => {
  const levels = ["lagoon", "kelp", "arctic", "vents", "abyss"].map(
    (habitat) => {
      const result = sample({
        habitat,
        depth: 25,
        meadow: habitat === "lagoon",
      }).measure(1);
      expect(result.peak).toBeLessThan(0.76);
      expect(result.rms).toBeGreaterThan(0.001);
      return result.brightness;
    },
  );
  expect(new Set(levels).size).toBe(5);
});
