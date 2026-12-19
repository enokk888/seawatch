import { it, expect } from "vitest";
import type { Row } from "../contracts";
import { events } from "./expedition";
import { caladu } from "../contracts/expedition";
it("matches report pages only on the exact cruise, day and dive", () => {
  const row = {
    cruise: caladu.cruise,
    date: caladu.date,
    dive: caladu.dive,
    lat: 42.55,
    lon: 3.4,
    method: "Demo",
    status: "positive",
    depth: 510,
    members: [1],
  } as Row;
  const result = events([
    { ...row, cruise: "Other" },
    { ...row, dive: "PL190-050" },
    row,
    { ...row, depth: null, date: "2021-07-13" },
    { ...row, depth: null, status: "review", members: [2, 3] },
  ]);
  expect(result.map((r) => r.sequences.length)).toEqual([0, 2, 0]);
  expect(result[0].range).toBeNull();
  expect(result[1].summary).toMatchObject({
    raw: 3,
    records: 2,
    review: 1,
    missing: 1,
  });
  expect(result[1].range).toEqual([510, 510]);
  expect(result[1].sequences.map((s) => s.page)).toEqual([13, 12]);
});
