import { expect, it } from "vitest";
import { timeline } from "./voyages";
it("stops at the next event across midnight even on a delayed frame", () => {
  const p = {
    start: "2016-05-01T20:24:54.000Z",
    samples: Array<[number, null]>(36262).fill([10, null]),
    clips: [19000, 14000, 17000].map((i) => ({ i, preview: "" })),
  };
  const { stops, advance, end } = timeline(p, 0, false);
  expect(stops.map((s) => s.cut)).toEqual([undefined, 1, 2, 0, undefined]);
  expect(advance(0, 20000)).toBe(6722);
  expect(advance(6722, 20000)).toBe(14000);
  expect(advance(end - 1, 12)).toBe(end);
});
