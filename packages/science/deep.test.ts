import { it, expect } from "vitest";
import { deepRoute } from "./deep";
import { cell, utm } from "./index";
import type { Row, Pack } from "../contracts";
const anchor = {
  id: 1,
  depth: 258,
  lon: 3.43,
  lat: 42.54,
  flags: "10",
  status: "positive",
  description: "coral",
} as Row;
const pack = (rows: Row[], tid = 17): Pack => ({
  rows,
  elevation: Array(34560).fill(-750),
  tid: Array(34560).fill(tid),
});
it("orders supported records without converting review into detection or guessing missing depths", () => {
  const cup = {
    ...anchor,
    id: 2,
    flags: "00" as const,
    status: "review" as const,
    depth: 421,
    description: "Solitary caryophyllids",
  };
  const route = deepRoute(
    pack(
      [
        cup,
        anchor,
        {
          ...cup,
          id: 3,
          depth: null,
          description: "Dead Neopycnodonte zibrowi",
        },
      ],
      0,
    ),
    anchor,
    "rev",
    false,
  );
  expect(route.map((s) => [s.kind, s.row?.status])).toEqual([
    ["branch", "positive"],
    ["cups", "review"],
  ]);
  expect(route[1].href).toContain("release=rev&id=2&");
});
it("skips occupied cells even with unresolved status and no depth, and never invents survey data in gaps", () => {
  const [x, y] = cell(anchor, 500).split(",").map(Number);
  const [lon, lat] = utm.inverse([(x - 0.5) * 500, (y + 0.5) * 500]);
  const row = {
    ...anchor,
    id: 2,
    lon,
    lat,
    depth: null,
    status: "review" as const,
  };
  const route = deepRoute(pack([anchor, row]), anchor, "rev", true);
  const gap = route[1];
  expect(gap.kind).toBe("gap");
  expect(gap.row).toBeUndefined();
  expect(gap.depth).toBe(750);
  expect(gap.href).not.toContain(`cell=${cell(row, 500)}`);
  expect(deepRoute(pack([anchor], 0), anchor, "rev", true)).toHaveLength(1);
});
