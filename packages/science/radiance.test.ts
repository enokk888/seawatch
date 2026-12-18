import { expect, it } from "vitest";
import { adapt, approach, currents } from "../../apps/web/src/journey/radiance";

it("adapts smoothly regardless of frame rate and settles immediately on pause", () => {
  let fast = 0,
    slow = 0;
  for (let i = 0; i < 60; i++) fast = adapt(fast, false, 1 / 60, false);
  for (let i = 0; i < 20; i++) slow = adapt(slow, false, 1 / 20, false);
  expect(fast).toBeCloseTo(slow, 8);
  expect(fast).toBeGreaterThan(0.8);
  expect(fast).toBeLessThan(1);
  expect(adapt(fast, true, 0.1, false)).toBeLessThan(fast);
  expect(adapt(fast, false, 0, true)).toBe(1);
  expect(adapt(fast, true, 0, true)).toBe(0);
});

it("swimmers ease in from the distance without overshooting the inspection point", () => {
  expect(approach(0)).toBe(1);
  expect(approach(0.9)).toBeGreaterThan(0.75);
  expect(approach(1.8)).toBeCloseTo(0.5);
  expect(approach(3.6)).toBe(0);
  expect(approach(120)).toBe(0);
});

it("renders reproducible light fields that respect foreground geometry", () => {
  const a = currents(20),
    b = currents(20);
  expect(a.cloud.geometry.attributes.position.array).toEqual(
    b.cloud.geometry.attributes.position.array,
  );
  expect(a.cloud.material.depthTest).toBe(true);
  expect(a.cloud.material.depthWrite).toBe(false);
  expect(a.power.value).toBe(0);
});
