import type { ObservationGrids } from "../contracts/life";
import { type Grid, type Position, sample, wrap, clampLat } from "./world";

export const step = 360 / 256;
export function cellIndex(p: Position) {
  const x = Math.floor((wrap(p.lon) + 180) / step) % 256;
  const y = Math.min(127, Math.floor((clampLat(p.lat) + 90) / step));
  return y * 256 + x;
}
export function cellCentre(i: number) {
  return {
    lon: ((i % 256) + 0.5) * step - 180,
    lat: (Math.floor(i / 256) + 0.5) * step - 90,
  };
}
export function occurrences(rows: ObservationGrids[string]["cells"]) {
  const counts = new Float64Array(256 * 128);
  const marks = new Uint8Array(counts.length);
  for (const [x, y, n] of rows) {
    counts[y * 256 + x] = n;
    marks[y * 256 + x] = 255;
  }
  return { counts, marks };
}
export const methods = [
  "Land",
  "Direct",
  "Indirect",
  "Mixed or unknown",
] as const;
export function method(tid: number) {
  if (tid === 0) return 0;
  if (tid >= 10 && tid <= 17) return 1;
  if (tid >= 40 && tid <= 48) return 2;
  return 3;
}
// Search cell centres by spherical distance. A gap is an unlisted cell
// with a below-zero, non-land GEBCO sample at its centre.
export function nearby(
  p: Position,
  counts: Float64Array,
  grid: Grid | undefined,
  gap: boolean,
) {
  const here = cellIndex(p);
  const rad = Math.PI / 180,
    sin = Math.sin(p.lat * rad),
    cos = Math.cos(p.lat * rad);
  let best = -Infinity,
    target: Position | undefined;
  for (let i = 0; i < counts.length; i++) {
    if (i === here || (counts[i] === 0) !== gap) continue;
    const c = cellCentre(i);
    const score =
      sin * Math.sin(c.lat * rad) +
      cos * Math.cos(c.lat * rad) * Math.cos((p.lon - c.lon) * rad);
    if (score <= best) continue;
    if (gap) {
      if (!grid) return;
      const bed = sample(grid, c);
      if (!bed.tid || bed.elevation >= 0) continue;
    }
    best = score;
    target = c;
  }
  return target;
}
