import proj4 from "proj4";
import type { Pack, Row } from "../contracts";
export type Point = { lon: number; lat: number };
export const utm = proj4(
  "EPSG:4326",
  "+proj=utm +zone=31 +datum=WGS84 +units=m +no_defs",
);
export function cell(p: Point, size: number) {
  const [x, y] = utm.forward([p.lon, p.lat]);
  return [Math.floor(x / size), Math.floor(y / size)].join(",");
}
export function lookup(pack: Pack, p: Point) {
  const x = Math.floor((p.lon - 3) * 240),
    y = 143 - Math.floor((p.lat - 42.2) * 240);
  if (x < 0 || x >= 240 || y < 0 || y >= 144) return null;
  return { elevation: pack.elevation[y * 240 + x], tid: pack.tid[y * 240 + x] };
}
export function summarize(rows: Row[]) {
  const events = new Set<string>(),
    positive = new Set<string>();
  let raw = 0,
    review = 0,
    missing = 0;
  for (const r of rows) {
    raw += r.members.length;
    if (r.depth === null) missing++;
    if (r.status === "review") {
      review++;
      continue;
    }
    const event = `${r.cruise}/${r.dive}`;
    events.add(event);
    if (r.status === "positive") positive.add(event);
  }
  return {
    raw,
    records: rows.length,
    events: events.size,
    detected: positive.size,
    withoutDetection: events.size - positive.size,
    review,
    missing,
  };
}
export const descriptions: Record<number, string> = {
  0: "Land",
  16: "Optical measurement",
  17: "Combined direct methods",
  40: "Gravity-guided estimate",
  44: "Sounding-constrained grid",
};
export function safeCsv(value: unknown) {
  const s = String(value ?? "");
  return (
    '"' +
    (/^[\s]*[=+@-]/.test(s) && typeof value === "string" ? "'" : "") +
    s.replaceAll('"', '""') +
    '"'
  );
}
