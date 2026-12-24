import { expect, it } from "vitest";
import { approach, frameAt, shots, duration, span } from "./documentary";
it("holds the last scene at the end and fades across geographically separate cuts", () => {
  expect(frameAt(-2).local).toBe(0);
  for (const [i, s] of shots.entries()) {
    const start = i * span;
    expect(frameAt(start).shot).toBe(s);
    expect(frameAt(start).fade).toBe(i === 0 ? 1 : 0);
    expect(frameAt(start + span / 2).fade).toBe(1);
    if (i) expect(frameAt(start - 0.01).fade).toBeLessThan(0.001);
  }
  expect(frameAt(duration + 1)).toMatchObject({
    index: 5,
    progress: 1,
    fade: 1,
  });
});
it("approaches the displayed reef region on the short arc", () => {
  const target = { lat: 5.17, lon: 73.14 };
  expect(approach(0, target)).toEqual({ lat: 28, lon: -32, zoom: 0 });
  expect(approach(1, target).lon).toBeCloseTo(target.lon);
  expect(approach(1, target).lat).toBeCloseTo(target.lat);
});
