import { it, expect } from "vitest";
import type { Pack, Row } from "../contracts";
import { aggregate, cell } from "./index";
import { rankCells } from "./frontier";
const pack = {
  tid: Array(34560).fill(17),
  elevation: Array(34560).fill(-400),
  rows: [],
} as Pack;
function row(
  id: number,
  lon: number,
  date = "2011-01-01",
  status: Row["status"] = "positive",
  dive = "a",
): Row {
  return {
    id,
    lon,
    lat: 42.5,
    date,
    status,
    cruise: "A",
    dive,
    members: [id],
    depth: null,
    method: "video",
    flags: "10",
    description: "fixture",
  };
}
const a = row(1, 3.4),
  b = row(2, 3.5, "2010-01-01", "absence"),
  review = row(3, 3.6, "2016-01-01", "review");
const bins = aggregate(
  [
    a,
    b,
    review,
    row(4, 3.4),
    row(5, 3.4, undefined, "absence", "b"),
    row(6, 3.2, "2000-01-01"),
  ],
  500,
);
it("never promotes unavailable coverage, land, outside or review-only cells", () => {
  expect(rankCells(pack, null, 500, "oldest")).toBeNull();
  expect(rankCells(pack, undefined, 500, "oldest")).toBeUndefined();
  for (const tid of [[], Array(34560).fill(0)])
    expect(rankCells({ ...pack, tid }, bins, 500, "oldest")?.items).toEqual([]);
  const result = rankCells(pack, bins, 500, "oldest");
  expect(result?.excluded).toEqual({ masked: 1, review: 1, empty: 0 });
  expect(result?.items.map((v) => v.anchor)).toEqual([2, 1]);
  expect(
    rankCells(pack, bins, 500, "visits", [
      cell(review, 500),
      cell(row(9, 3.45), 500),
    ]),
  ).toMatchObject({ items: [], excluded: { review: 1, empty: 1 } });
});
it("counts dives separately from accepted records and resolves ties independently of file order", () => {
  expect(
    rankCells(pack, bins, 500, "visits")?.items.map((v) => v.score),
  ).toEqual([1, 2]);
  expect(
    rankCells(pack, bins, 500, "records")?.items.map((v) => v.score),
  ).toEqual([1, 3]);
  const tied = aggregate(
    [row(8, 3.55), a, b, row(4, 3.4, undefined, "absence", "b")],
    500,
  );
  const first = rankCells(pack, tied, 500, "visits")?.items;
  expect(first?.map((v) => v.rank)).toEqual([1, 1, 3]);
  expect(
    rankCells(pack, new Map([...tied].reverse()), 500, "visits")?.items,
  ).toEqual(first);
});
