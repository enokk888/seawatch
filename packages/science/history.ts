import type { Occurrence } from "../contracts/life";
import { eventKey } from "./life";

// Keep a fixed regional time axis even when a taxon has no dated records.
export function calendar(rows: Occurrence[]) {
  const events = new Map<string, number>();
  const ambiguous = new Set<string>();
  let first = Infinity,
    last = -Infinity;
  for (const row of rows) {
    if (row.year === null) continue;
    if (row.year < 1000 || row.year > 9999)
      throw Error("Invalid observation year");
    first = Math.min(first, row.year);
    last = Math.max(last, row.year);
    const key = eventKey(row);
    if (!key) continue;
    if (events.has(key) && events.get(key) !== row.year) ambiguous.add(key);
    events.set(key, row.year);
  }
  return { first, last, ambiguous };
}
export function historySeries(
  axis: ReturnType<typeof calendar>,
  rows: Occurrence[],
) {
  const bins = Array.from(
    { length: Math.max(0, axis.last - axis.first + 1) },
    (_, i) => ({
      year: axis.first + i,
      records: 0,
      visits: 0,
      missing: 0,
      ambiguous: 0,
      totalRecords: 0,
      totalVisits: 0,
      unlinked: 0,
    }),
  );
  const seen = new Set<string>();
  let undated = 0;
  for (const row of rows) {
    if (row.year === null) {
      undated++;
      continue;
    }
    const b = bins[row.year - axis.first];
    b.records++;
    const key = eventKey(row);
    if (!key) b.missing++;
    else if (axis.ambiguous.has(key)) b.ambiguous++;
    else if (!seen.has(key)) {
      seen.add(key);
      b.visits++;
    }
  }
  let records = 0,
    visits = 0,
    unlinked = 0;
  for (const b of bins) {
    b.totalRecords = records += b.records;
    b.totalVisits = visits += b.visits;
    b.unlinked = unlinked += b.missing + b.ambiguous;
  }
  return { bins, undated };
}
export function through(row: Occurrence, year: number | null) {
  return year === null || (row.year !== null && row.year <= year);
}
