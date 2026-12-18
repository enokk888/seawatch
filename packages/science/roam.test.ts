import { expect, it } from "vitest";
import { Roam, passages } from "./roam";
import { biomes } from "./biomes";
it("reaches fifteen distinct chambers and hands control back", () => {
  const found = new Set<string>();
  for (const { id } of biomes)
    for (let i = 0; i < 3; i++) {
      const r = new Roam(id, i);
      r.following = true;
      r.step(14, []);
      expect(r.following).toBe(false);
      expect(r.near).toBe(passages[id][i]);
      found.add(r.near);
      r.start("d");
      r.step(3, []);
      expect(r.x - r.origin).toBeLessThanOrEqual(2.1);
      r.stop();
      r.start("s");
      r.step(4, []);
      expect(r.near).toBe("");
    }
  expect(found.size).toBe(15);
});
it("respects obstacles, ice, looking direction and interrupted movement", () => {
  const r = new Roam("arctic", 0);
  r.start("w");
  r.step(3, [{ x: 3, z: 2, r: 0.8, top: 4 }]);
  expect(r.z).toBeCloseTo(3, 1);
  r.stop();
  r.turn(Math.PI / 2, 0);
  r.start("w");
  r.start("e");
  r.step(2, []);
  expect(r.x).toBeGreaterThan(7);
  expect(r.y).toBe(3.86);
  r.reset();
  r.following = true;
  r.step(2, []);
  r.turn(1, 0);
  const before = r.z;
  r.step(3, []);
  expect(r.z).toBe(before);
});
