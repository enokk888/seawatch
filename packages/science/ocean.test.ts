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

test("the first migration call is audible on the left and fades on pause", () => {
  const call = sample({ depth: 240, migration: 2.5 }),
    silent = sample({ depth: 240, migration: 2.5, still: true });
  const peak = call.measure(0.6);
  expect(peak.left).toBeGreaterThan(2 * peak.right);
  expect(peak.rms).toBeGreaterThan(1.5 * silent.measure(0.6).rms);
  call.mix.still = true;
  call.measure(0.55);
  expect(call.measure(0.6).rms).toBeLessThan(peak.rms * 0.7);
});

test("the midnight rumble tracks the shadow from right to left and quiets on pause", () => {
  const settings = { midnight: true, depth: 1200 };
  const arrival = sample({ ...settings, migration: 49 }).measure(0.45);
  const departure = sample({ ...settings, migration: 53 }).measure(0.45);
  const quiet = sample({ ...settings, migration: 49, still: true }).measure(
    0.45,
  );
  expect(arrival.right).toBeGreaterThan(arrival.left);
  expect(departure.left).toBeGreaterThan(departure.right);
  expect(quiet.rms).toBeLessThan(arrival.rms * 0.8);
});

test("the lander replays a synthesized phrase only in darkness", () => {
  const base = { depth: 3200, habitat: "abyss", dark: true };
  const active = sample({ ...base, transmission: true });
  const quiet = sample({ ...base, transmission: false });
  expect(active.measure(0.4).rms).toBeGreaterThan(quiet.measure(0.4).rms * 1.3);
  active.mix.still = true;
  const time = active.ocean.replayTime;
  active.measure(0.25);
  expect(active.ocean.replayTime).toBe(time);
});
