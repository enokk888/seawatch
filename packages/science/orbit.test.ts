import { expect, it } from "vitest";
import {
  boundedCamera,
  flight,
  frame,
  pin,
  atPixel,
  orbit,
  maxZoom,
} from "./orbit";
it("flies across the seam on the short side and pulls back before turning", () => {
  const a = { lon: 177, lat: -40, zoom: 7 },
    b = { lon: -178, lat: 45 };
  expect(flight(a, b, 0)).toEqual(a);
  const mid = flight(a, b, 0.3);
  expect(Math.abs(mid.lon)).toBeGreaterThan(176);
  expect(mid.zoom).toBe(0);
  expect(flight(a, b, 1)).toEqual({ ...b, zoom: maxZoom });
});
it("tracks the selected survey position from orbit to regional scale on both layouts", () => {
  const target = { lon: 3.401632, lat: 42.554978 };
  for (const [w, h] of [
    [320, 640],
    [1440, 900],
  ]) {
    for (let i = 0; i <= 100; i++) {
      const c = flight(orbit, target, i / 100),
        f = frame(w, h, c.zoom);
      const point = pin(f, c, target);
      if (!point) throw Error("Hidden target");
      const back = atPixel(f, c, point.left, point.top);
      if (!back) throw Error("Missing coordinate");
      expect(back.lon).toBeCloseTo(target.lon, 7);
      expect(back.lat).toBeCloseTo(target.lat, 7);
      if (i >= 30) expect(point.left).toBeCloseTo(f.x, 5);
    }
  }
});
it("never labels the far hemisphere or treats space as a terrain point", () => {
  const f = frame(800, 600, 0);
  expect(pin(f, orbit, { lon: 171, lat: -30 })).toBeNull();
  expect(atPixel(f, orbit, 0, 0)).toBeNull();
});

it("limits zoom to available imagery and tapers detail at map edges", () => {
  const z = (lon: number, lat: number) =>
    boundedCamera({ lon, lat, zoom: 20 }).zoom;
  expect(z(-150, 0)).toBe(3);
  expect(z(5, 40)).toBe(6);
  expect(z(2.5, 42)).toBe(8);
  expect(z(3.4, 42.55)).toBe(10);
  expect(z(3.05, 42.55)).toBeCloseTo(9);
});
