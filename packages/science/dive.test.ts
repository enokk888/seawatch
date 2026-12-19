import { it, expect } from "vitest";
import { section, corridor, column } from "./dive";
import type { Row } from "../contracts";
import type { Water } from "../contracts/dive";
const a = { lon: 3.3, lat: 42.5 },
  b = { lon: 3.6, lat: 42.5 };
it("samples flat terrain with both ends and bounded spacing", () => {
  const s = section(a, b, () => 210);
  expect(s.every((p) => p.bottom === 210)).toBe(true);
  expect(s[0]).toMatchObject(a);
  expect(s.at(-1)).toMatchObject(b);
  expect(s[1].metres).toBeLessThanOrEqual(350);
  expect(() => section(a, a, () => null)).toThrow();
});
it("retains a ridge and a gap", () => {
  const s = section(a, b, (p) =>
    p.lon < 3.4 ? 500 : p.lon < 3.5 ? 120 : null,
  );
  expect([...new Set(s.map((p) => p.bottom))]).toEqual([500, 120, null]);
});
it("crosses the dateline by the short path and caps long routes", () => {
  const s = section({ lon: 179.9, lat: 0 }, { lon: -179.9, lat: 0 }, () => 5);
  expect(s.at(-1)?.metres).toBeCloseTo(22263.9, 0);
  expect(s.every((p) => Math.abs(p.lon) > 179)).toBe(true);
  expect(section(a, { lat: 0, lon: 140 }, () => null)).toHaveLength(2048);
});
it("uses full width and retains unknown depth independently", () => {
  const row = { ...a, lat: 42.501, depth: null } as Row;
  const s = section(a, b, () => 100);
  expect(corridor(s, [row], 200)).toHaveLength(0);
  const [p] = corridor(s, [row], 250);
  expect(p.row.depth).toBeNull();
  expect(p.offset).toBeCloseTo(111, 0);
});
it("never substitutes an adjacent wet cell for land or extrapolates", () => {
  const w = {
    x: [3.3, 3.6],
    y: [42.5, 42.6],
    days: [{ slices: [[null, 12, 16, 14]] }],
  } as Water;
  expect(column(w, 0, a).values).toEqual([null]);
  expect(column(w, 0, b).values).toEqual([12]);
  expect(column(w, 0, { ...b, lon: 4 }).values).toEqual([null]);
});
