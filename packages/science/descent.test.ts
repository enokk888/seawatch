import { it, expect } from "vitest";
import { descent, encounters } from "./descent";
import type { Row } from "../contracts";
it("stops at the grid bed, preserves missing terrain and limits model support", () => {
  const levels = [5, 100, 200];
  expect(descent(500, 120, levels)).toEqual({ z: 120, clearance: 0, index: 1 });
  expect(descent(-1, 120, levels)?.z).toBe(0);
  expect(descent(80, 90, levels)?.index).toBe(-1);
  expect(descent(230, 300, levels)?.index).toBe(-1);
  expect(descent(2, null, levels)).toBeNull();
});
it("separates unknown and deeper survey depths without snapping or extending the window", () => {
  const rows = [null, 310, 0, 290, 15].map((depth, id) => ({
    row: { id, depth } as Row,
    metres: id === 4 ? 501 : 500,
    offset: 50,
  }));
  const e = encounters(rows, 0, 300);
  expect(e.located.map((v) => v.depth)).toEqual([0, 290]);
  expect([e.missing, e.below]).toEqual([1, 1]);
});
