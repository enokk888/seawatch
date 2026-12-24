import { it, expect } from "vitest";
import type { Occurrence } from "../contracts/life";
import { calendar, historySeries, through } from "./history";
const row = (year: number | null, event: string, source = "one") =>
  ({ year, event, source }) as Occurrence;
it("counts visits once within a dataset and preserves empty years and unknowns", () => {
  const rows = [
    row(2002, "x"),
    row(2000, "a"),
    row(2000, "a"),
    row(2000, "a", "other"),
    row(null, "z"),
    row(2002, "NA"),
  ];
  const { bins, undated } = historySeries(calendar(rows), rows);
  expect(undated).toBe(1);
  expect(
    bins.map((b) => [
      b.records,
      b.visits,
      b.totalRecords,
      b.totalVisits,
      b.unlinked,
    ]),
  ).toEqual([
    [3, 2, 3, 2, 0],
    [0, 0, 3, 2, 0],
    [2, 1, 5, 3, 1],
  ]);
  for (const b of bins)
    expect(rows.filter((r) => through(r, b.year))).toHaveLength(b.totalRecords);
  expect(rows.filter((r) => through(r, null))).toHaveLength(6);
});
it("keeps conflicting event IDs excluded when a filter hides one year", () => {
  const rows = [row(1995, "a"), row(1996, "a")];
  expect(historySeries(calendar(rows), rows.slice(0, 1)).bins[0]).toMatchObject(
    { records: 1, visits: 0, ambiguous: 1 },
  );
});
it("does not substitute publication or retrieval years for missing observations", () => {
  const rows = [row(null, "a")];
  expect(historySeries(calendar(rows), rows)).toEqual({ bins: [], undated: 1 });
});
