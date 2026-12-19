import { expect, it } from "vitest";
import {
  contour,
  coordinate,
  decodeGrid,
  destination,
  sample,
  wrap,
} from "./world";
import { globePixel, projectGlobe } from "./life";
it("reads signed elevations with the matching TID and wraps the sampled dateline", () => {
  const n = 1440 * 720,
    b = new ArrayBuffer(n * 3);
  new DataView(b).setInt16(2878, -6234, true);
  new Uint8Array(b)[2 * n + 1439] = 11;
  const grid = decodeGrid(b);
  const south = sample(grid, { lon: 180, lat: -90 });
  expect(south).toMatchObject({ elevation: -6234, tid: 11 });
  expect(sample(grid, { lon: -180, lat: -90 })).toEqual(south);
  expect(sample(grid, { lon: 0, lat: 90 }).lat).toBeCloseTo(89.877083);
  expect(() => decodeGrid(b.slice(0, 10))).toThrow();
  new Uint8Array(b)[2 * n] = 127;
  expect(() => decodeGrid(b)).toThrow();
});
it("rotates through both poles and keeps a local patch continuous across the seam", () => {
  expect(destination({ lat: 0, lon: 179 }, 2, 0).lon).toBeCloseTo(-179);
  for (const sign of [-1, 1]) {
    const p = destination({ lat: sign * 89, lon: 25 }, 0, sign * 2);
    expect(p.lat).toBeCloseTo(sign * 89);
    expect(p.lon).toBeCloseTo(-155);
    const [x, y] = projectGlobe(p.lon, p.lat, 25, 90 * sign) ?? [];
    const [lon, lat] = globePixel(x, y, 25, 90 * sign) ?? [];
    expect(wrap(lon - p.lon)).toBeCloseTo(0);
    expect(lat).toBeCloseTo(p.lat);
  }
  expect(coordinate("90,180")).toEqual({ lat: 90, lon: -180 });
  expect(coordinate("-91,0")).toBeNull();
});
it("contours cross the same signed triangle at interpolated elevations", () => {
  const tri = [
    { x: 0, y: 0, h: -4000 },
    { x: 2, y: 0, h: 0 },
    { x: 0, y: 4, h: 0 },
  ];
  expect(contour(tri, -2000)).toEqual([
    { x: 1, y: 0 },
    { x: 0, y: 2 },
  ]);
  expect(contour(tri, -5000)).toEqual([]);
});
