import geo from "geographiclib-geodesic";
import { type Point, utm } from "./index";
import type { Row } from "../contracts";
import type { Water } from "../contracts/dive";
const earth = geo.Geodesic.WGS84;
function coordinate(n: number | undefined) {
  if (n === undefined || !Number.isFinite(n)) throw Error("Invalid geodesic");
  return n;
}
const inverse = (a: Point, b: Point) =>
  earth.Inverse(a.lat, a.lon, b.lat, b.lon);
export const distance = (a: Point, b: Point) => coordinate(inverse(a, b).s12);
export function section(
  a: Point,
  b: Point,
  bottom: (p: Point) => number | null,
) {
  const path = inverse(a, b);
  const length = coordinate(path.s12);
  if (length < 1) throw Error("Choose endpoints at least one metre apart");
  const count = Math.min(2047, Math.ceil(length / 350));
  return Array.from({ length: count + 1 }, (_, i) => {
    const metres = (length * i) / count;
    const xy = earth.Direct(a.lat, a.lon, coordinate(path.azi1), metres);
    const point =
      i === 0
        ? a
        : i === count
          ? b
          : { lon: coordinate(xy.lon2), lat: coordinate(xy.lat2) };
    return { ...point, metres, bottom: bottom(point) };
  });
}
// Regional survey only. Project onto each short WGS84 segment in UTM 31N.
export function corridor(
  line: ReturnType<typeof section>,
  rows: Row[],
  width: number,
) {
  const xy = (p: Point) => utm.forward([p.lon, p.lat]);
  const points = line.map(xy);
  const segments = points.slice(1).map(([x, y], i) => {
    const [u, v] = points[i],
      dx = x - u,
      dy = y - v;
    return { u, v, dx, dy, len: dx * dx + dy * dy, i };
  });
  return rows.flatMap((row) => {
    const [x, y] = xy(row);
    let offset = Infinity,
      metres = 0;
    for (const { u, v, dx, dy, len, i } of segments) {
      const t = Math.max(0, Math.min(1, ((x - u) * dx + (y - v) * dy) / len));
      const delta = (x - u - t * dx) ** 2 + (y - v - t * dy) ** 2;
      if (delta < offset) {
        offset = delta;
        metres = line[i].metres + t * (line[i + 1].metres - line[i].metres);
      }
    }
    return offset <= (width / 2) ** 2
      ? [{ row, metres, offset: Math.sqrt(offset) }]
      : [];
  });
}
export function column(w: Water, day: number, p: Point) {
  const nearest = (a: number[], v: number) =>
    a.reduce((k, n, i) => (Math.abs(n - v) < Math.abs(a[k] - v) ? i : k), 0);
  const i = nearest(w.x, p.lon),
    j = nearest(w.y, p.lat);
  const center = { lon: w.x[i], lat: w.y[j] };
  const inside =
    Math.abs(p.lon - center.lon) <= (w.x[1] - w.x[0]) / 2 + 1e-5 &&
    Math.abs(p.lat - center.lat) <= (w.y[1] - w.y[0]) / 2 + 1e-5;
  return {
    ...center,
    offset: distance(center, p),
    values: w.days[day].slices.map((s) =>
      inside ? s[j * w.x.length + i] : null,
    ),
  };
}
