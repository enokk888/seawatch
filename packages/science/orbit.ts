import { globePixel, projectGlobe } from "./life";
import { type Position, wrap } from "./world";

export type Camera = Position & { zoom: number };
export const orbit: Camera = { lon: -9, lat: 30, zoom: 0 };
export const maxZoom = 10;
export const clampZoom = (z: number) => Math.min(maxZoom, Math.max(0, z));
export function ease(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}
// Pull away before crossing hemispheres. Resolve longitude over the short arc,
// then keep the destination fixed through the exponential approach.
export function flight(start: Camera, target: Position, t: number): Camera {
  const delta = wrap(target.lon - start.lon);
  const distance = Math.hypot(delta, target.lat - start.lat);
  const far = distance * 2 ** start.zoom > 70;
  const pan = ease((t - (far ? 0.13 : 0)) / (far ? 0.32 : 0.27));
  const base = far ? start.zoom * (1 - ease(t / 0.18)) : start.zoom;
  return {
    lon: wrap(start.lon + delta * pan),
    lat: start.lat + (target.lat - start.lat) * pan,
    zoom:
      base +
      (maxZoom - base) * ease((t - (far ? 0.35 : 0.14)) / (far ? 0.65 : 0.86)),
  };
}
export function frame(width: number, height: number, zoom: number) {
  const phone = width <= 690 && height > 500;
  const settle = ease(zoom / 3);
  return {
    x: width * (phone ? 0.5 : 0.668 - 0.105 * settle),
    y: height * (phone ? 0.334 + 0.032 * settle : 0.47),
    radius:
      Math.min(
        width * (phone ? 0.43 : 0.369),
        height * (phone ? 0.228 : 0.48),
      ) *
      2 ** zoom,
  };
}
export function pin(f: ReturnType<typeof frame>, camera: Camera, p: Position) {
  const v = projectGlobe(p.lon, p.lat, camera.lon, camera.lat);
  return v ? { left: f.x + v[0] * f.radius, top: f.y - v[1] * f.radius } : null;
}
export function atPixel(
  f: ReturnType<typeof frame>,
  camera: Camera,
  x: number,
  y: number,
) {
  const v = globePixel(
    (x - f.x) / f.radius,
    (f.y - y) / f.radius,
    camera.lon,
    camera.lat,
  );
  return v ? { lon: v[0], lat: v[1] } : null;
}

// Taper manual zoom at the feathered edges of each verified relief image.
// Guided flights have a fixed destination inside the most detailed window.
export function zoomLimit(p: Position) {
  const weight = (x: number, y: number, w: number, h: number) =>
    ease(
      10 *
        Math.min(
          (p.lon - x) / w,
          (x + w - p.lon) / w,
          (p.lat - y) / h,
          (y + h - p.lat) / h,
        ),
    );
  return (
    3 +
    3 * weight(-10, 34, 28, 16) +
    2 * weight(1.5, 41.3, 4, 2.4) +
    2 * weight(3, 42.2, 1, 0.6)
  );
}
export function boundedCamera(p: Camera): Camera {
  return { ...p, zoom: Math.min(zoomLimit(p), clampZoom(p.zoom)) };
}
