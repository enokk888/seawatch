import { expect, it } from "vitest";
import { compareDepths, timeline } from "./voyages";
it("stops at the next event across midnight even on a delayed frame", () => {
  const p = {
    start: "2016-05-01T20:24:54.000Z",
    samples: Array<[number, null]>(36262).fill([10, null]),
    clips: [19000, 14000, 17000].map((i) => ({ i, preview: "" })),
  };
  const { stops, advance, end } = timeline(p, 0, false);
  expect(stops.filter((s) => s.cut !== undefined).map((s) => s.cut)).toEqual([
    1, 2, 0,
  ]);
  expect(
    stops
      .filter((s) => s.collection)
      .map((s) => [s.i, s.collection?.depth, s.cut]),
  ).toEqual([
    [24949, 3286.9, undefined],
    [28147, 3292.6, undefined],
  ]);
  expect(advance(19000, 20000)).toBe(24949);
  expect(advance(24949, 20000)).toBe(28147);
  expect(timeline(p, 0, true).stops.some((s) => s.collection)).toBe(false);
  expect(advance(0, 20000)).toBe(6722);
  expect(advance(6722, 20000)).toBe(14000);
  expect(advance(end - 1, 12)).toBe(end);
});

it("compares vehicle depths at displayed precision in either direction", () => {
  expect(compareDepths(3284.4, 3318.4)).toEqual({ deeper: 1, metres: 34 });
  expect(compareDepths(3293.6, 3093.9)).toEqual({ deeper: 0, metres: 199.7 });
  expect(compareDepths(3333, 3333)).toEqual({ deeper: null, metres: 0 });
});
