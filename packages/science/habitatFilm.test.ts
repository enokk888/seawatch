import { it, expect } from "vitest";
import { glide, cameraDistance } from "./habitatFilm";
import { footprints, seascape } from "../../apps/web/src/journey/optics";

it("holds an interrupted camera glide and jumps only on an explicit paused selection", () => {
  const halfway = glide(0, 2.01, 1, true, false, true);
  expect(halfway).toBeCloseTo(0.5);
  expect(glide(halfway, 1, 1, true, true, false)).toBe(halfway);
  expect(glide(halfway, 0.02, 1, true, true, true)).toBe(1);
  expect(glide(halfway, 2.2, 1, true, false, false)).toBe(1);
  expect(glide(0, 2, 1, false, false, true)).toBe(1);
});
it("fits the manta's span in the narrow portrait lens through a slow push", () => {
  const aspect = 390 / 844;
  for (let t = 0; t < 32; t++) {
    const distance = cameraDistance(aspect, true, 1, 1, t);
    const span = 2 * distance * Math.tan((26 * Math.PI) / 180) * aspect;
    expect(span).toBeGreaterThan(4.6);
  }
});
it("keeps procedural grain deterministic and shadows attached to the floor coordinates", () => {
  const map = seascape(32);
  expect(map).toEqual(seascape(32));
  for (let channel = 0; channel < 4; channel++) {
    const levels = new Set(map.filter((_, i) => i % 4 === channel));
    expect(levels.size).toBeGreaterThan(40);
  }
  const shade = footprints([{ x: 10, z: -6, r: 2, top: 2 }], 64);
  expect(shade[4 * (32 * 64 + 32)]).toBeLessThan(80);
  expect(shade[4 * (32 * 64 + 40)]).toBe(255);
});
