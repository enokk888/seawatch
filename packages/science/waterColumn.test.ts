import { expect, it } from "vitest";
import {
  columnLight,
  columnUniforms,
  surfaceSlopes,
} from "../../apps/web/src/journey/waterColumn";
import { illustratedDepth, floorAt } from "./trench";

const dive = (distance: number) =>
  columnLight("lagoon", distance, 2.3 + floorAt(distance), 0, 0);

it("dims continuously through the canyon and retains faint ambient light at the ridge", () => {
  let prev = dive(0);
  for (let d = 1; d <= 115; d++) {
    const next = dive(d);
    expect(next.daylight).toBeLessThanOrEqual(prev.daylight);
    expect(prev.daylight - next.daylight).toBeLessThan(0.09);
    expect(next.ambient).toBeLessThanOrEqual(prev.ambient);
    expect(Math.abs(next.density - prev.density)).toBeLessThan(0.004);
    prev = next;
  }
  expect(dive(36).daylight).toBeGreaterThan(0);
  expect(dive(52).daylight).toBe(0);
  expect(prev.ambient).toBeGreaterThan(0);
  expect(prev.ambient).toBeLessThan(0.08);
  expect(dive(20).density).toBeGreaterThan(dive(0).density);
});
it("shuts off the sun at night, in shelter and at both deep starts", () => {
  for (const id of ["vents", "abyss"] as const) {
    expect(columnLight(id, 0, 5, 0, 0).daylight).toBe(0);
  }
  expect(columnLight("lagoon", 0, 5, 1, 0).daylight).toBe(0);
  expect(columnLight("lagoon", 0, 5, 0, 1).daylight).toBe(0);
  expect(columnLight("lagoon", 0, 5, 0, 0).daylight).toBeGreaterThan(
    dive(0).daylight,
  );
  expect(columnLight("arctic", 0, 2.3, 0, 0).daylight).toBeLessThan(
    dive(0).daylight,
  );
  expect(columnLight("kelp", 0, 2.3, 0, 0).density).toBeGreaterThan(
    dive(0).density,
  );
});
it("tracks the sloping route both ways without applying it to independent scenes", () => {
  const pose = { y: 2.3, z: -105 };
  expect(
    [0, 42, 51, 105, 42, 0].map((d) =>
      illustratedDepth("lagoon", { ...pose, z: -d }),
    ),
  ).toEqual([8, 12, 16, 20, 12, 8]);
  expect(illustratedDepth("kelp", { ...pose, frontier: true })).toBe(13);
  expect(illustratedDepth("arctic", { ...pose, migration: 0 })).toBe(6);
  expect(illustratedDepth("abyss")).toBe(4350);
  expect(illustratedDepth("lagoon", { y: 15, z: 0 })).toBe(0);
});
it("shares deterministic slope data while keeping dive textures independently disposable", () => {
  const make = (deep = false) =>
    columnUniforms("#123456", "#abcdef", deep).swSurface.value;
  expect(make(true)).toBeNull();
  const a = make(),
    b = make();
  if (!a || !b) throw Error("Missing surface");
  expect(a).not.toBe(b);
  expect(a.image.data).toBe(b.image.data);
  const data = surfaceSlopes(256);
  expect(data.every((v, i) => v === a.image.data[i])).toBe(true);
  for (let c = 0; c < 4; c++) {
    const values = data.filter((_, i) => i % 4 === c);
    expect(new Set(values).size).toBeGreaterThan(50);
    expect(values.reduce((sum, v) => sum + v, 0) / values.length).toBeCloseTo(
      128,
      1,
    );
  }
  a.dispose();
  b.dispose();
});
