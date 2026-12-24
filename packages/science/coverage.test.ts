import { expect, it } from "vitest";
import { cellIndex, cellCentre, method, nearby, occurrences } from "./coverage";
import { sample } from "./world";
it("uses the OBIS southwest corner and wraps the dateline without duplicating a polar row", () => {
  expect(cellIndex({ lon: 180, lat: -90 })).toBe(0);
  expect(cellIndex({ lon: 179.99, lat: 90 })).toBe(32767);
  expect(cellIndex({ lon: 0, lat: 0 })).toBe(64 * 256 + 128);
  for (const i of [0, 255, 16256, 32767])
    expect(cellIndex(cellCentre(i))).toBe(i);
});
it("keeps a mixed-input estimate distinct from direct measurements", () => {
  expect([0, 10, 17, 40, 44, 48, 70, 71, 72].map(method)).toEqual([
    0, 1, 1, 2, 2, 2, 3, 3, 3,
  ]);
});
it("crosses the dateline to find a record and skips land when finding an empty cell", () => {
  const { counts, marks } = occurrences([
    [255, 64, 7],
    [20, 64, 100],
  ]);
  const p = cellCentre(64 * 256);
  expect(nearby(p, counts, undefined, false)).toEqual(
    cellCentre(64 * 256 + 255),
  );
  expect(nearby(p, counts, undefined, true)).toBeUndefined();
  expect(marks[cellIndex(p)]).toBe(0);
  const grid = {
    tid: new Uint8Array(1440 * 720),
    z: new Int16Array(1440 * 720).fill(-10),
  };
  const c = cellCentre(64 * 256 + 2);
  const row = Math.round((c.lat + 90 - 30.5 / 240) * 4),
    col = Math.round((c.lon + 180 - 30.5 / 240) * 4);
  grid.tid[row * 1440 + col] = 11;
  expect(nearby(p, counts, grid, true)).toEqual(c);
  expect(sample(grid, c).tid).toBe(11);
  expect(counts[cellIndex(c)]).toBe(0);
});
