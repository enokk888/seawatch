import { it, expect } from "vitest";
import { Swim, sites, type Site } from "./swim";

it("discovers by both distance and heading, with the same travel at different frame rates", () => {
  for (const frames of [10, 60, 120]) {
    const s = new Swim("coral");
    expect(s.bearing("coral").near).toBe(false);
    s.held.add("w");
    for (let i = 0; i < frames; i++) s.step(1 / frames);
    expect(s.z).toBeCloseTo(9 - 4.2 * Math.cos(0.08));
    expect(s.bearing("coral").near).toBe(true);
    s.turn(Math.PI, 0);
    expect(s.bearing("coral").near).toBe(false);
    s.stop();
    const z = s.z;
    s.step(1);
    expect(s.z).toBe(z);
  }
});
it("reaches each viewing position, supports instant guidance and manual interruption", () => {
  const s = new Swim("squid");
  for (const key of Object.keys(sites) as Site[]) {
    s.guide = key;
    for (let i = 0; i < 360; i++) s.step(1 / 60);
    expect(s.guide).toBeNull();
    expect(s.bearing(key).near).toBe(true);
  }
  s.guide = "coral";
  s.turn(0.2, 0);
  expect(s.guide).toBeNull();
  s.guide = "hake";
  s.step(0, true);
  expect(s.bearing("hake").near).toBe(true);
});
it("keeps the swimmer inside the illustrated volume", () => {
  const s = new Swim("coral");
  s.held.add("q");
  s.held.add("a");
  s.held.add("w");
  s.step(90);
  expect([s.x, s.z]).toEqual([-5, -5]);
  expect(s.y).toBeCloseTo(3.6);
  s.stop();
  s.held.add("e");
  s.step(90);
  expect(s.y).toBe(19);
});

it("finds the intended meadow target and keeps its vertical bounds separate", () => {
  const keys = ["salema", "wrasse", "grass"] as const;
  const stops = keys.map((kind) => ({ kind }));
  const s = new Swim("salema");
  for (const k of keys) {
    s.guide = k;
    s.step(0, true);
    expect(s.encounter(stops)).toBe(k);
    expect(s.encounter([])).toBeNull();
  }
  s.held.add("e");
  s.step(30);
  expect(s.y).toBe(7);
  s.stop();
  s.held.add("q");
  s.step(30);
  expect(s.y).toBe(0.72);
});
