import { it, expect } from "vitest";
import { shoal } from "./shoal";
it("keeps the illustrated shoal moving on a bounded path with staggered turns", () => {
  for (let i = 0; i < 42; i++) {
    for (const t of [0, 1, 6, 19, 44, 1000]) {
      const p = shoal(t, i);
      expect(p).toEqual(shoal(t, i));
      expect(Math.abs(p.x)).toBeLessThan(9);
      expect(p.y).toBeGreaterThan(2);
      expect(p.y).toBeLessThan(7);
      expect(p.z).toBeLessThan(-2);
      expect(p.z).toBeGreaterThan(-14);
      expect(p).not.toEqual(shoal(t + 0.1, i));
    }
  }
  expect(
    Math.cos(shoal(7, 0).heading) * Math.cos(shoal(7, 36).heading),
  ).toBeLessThan(0);
});
