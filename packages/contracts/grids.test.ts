import { expect, it } from "vitest";
import { observationGrids } from "./life";

it("rejects duplicated cells, out-of-world coordinates and invalid counts", () => {
  const valid = (cells: number[][]) =>
    observationGrids.safeParse({ 140271: { raw: "a".repeat(64), cells } })
      .success;
  expect(
    valid([
      [255, 127, 1],
      [0, 0, 9],
    ]),
  ).toBe(true);
  for (const invalid of [
    [
      [0, 0, 4],
      [0, 0, 2],
    ],
    [[256, 3, 1]],
    [[2, 128, 1]],
    [[2, 3, 0]],
    [[1, 2, 1.2]],
    [],
  ])
    expect(valid(invalid)).toBe(false);
});
