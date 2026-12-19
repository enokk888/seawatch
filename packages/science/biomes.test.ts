import { expect, it } from "vitest";
import { biomes, crossing } from "./biomes";
import { frame, pin } from "./orbit";
it("reaches each visible regional waypoint and takes the short way across the date line", () => {
  const start = { lon: 177, lat: -10, zoom: 8 };
  expect(new Set(biomes.map((b) => b.id)).size).toBe(5);
  for (const site of biomes) {
    const camera = crossing(start, site, 1);
    const f = frame(390, 844, camera.zoom);
    const p = pin(f, camera, site);
    expect(p?.left).toBeCloseTo(f.x);
    expect(p?.top).toBeCloseTo(f.y);
    expect(site.stops).toHaveLength(3);
  }
  expect(crossing(start, biomes[4], 0.5).lon).toBeCloseTo(-162);
});
