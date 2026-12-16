import type { corridor } from "./dive";

export function descent(
  depth: number,
  bottom: number | null,
  levels: number[],
) {
  if (bottom === null || bottom <= 0) return null;
  const z = Math.max(0, Math.min(bottom, Math.round(depth)));
  // A level represents the band halfway to each neighbour. No deep extrapolation.
  const index = levels.findIndex(
    (v, i) => v <= bottom && z <= (v + (levels[i + 1] ?? v)) / 2,
  );
  return { z, clearance: bottom - z, index };
}
export function encounters(
  records: ReturnType<typeof corridor>,
  along: number,
  bottom: number,
) {
  let missing = 0,
    below = 0;
  const located = [];
  for (const r of records) {
    if (Math.abs(r.metres - along) > 500) continue;
    if (r.row.depth === null) missing++;
    else if (r.row.depth > bottom) below++;
    else located.push({ ...r, depth: r.row.depth });
  }
  located.sort(
    (a, b) => a.depth - b.depth || a.offset - b.offset || a.row.id - b.row.id,
  );
  return { located, missing, below };
}
