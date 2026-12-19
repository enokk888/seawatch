import { it, expect } from "vitest";
import { Tide, remember, residents } from "./tide";
import { wrecks } from "./trench";
import type { Chapter } from "./diary";

const previous: Chapter = {
  id: "old",
  started: 1,
  title: "",
  notes: "",
  synthetic: true,
  revision: "fixture",
  entries: [
    {
      kind: "discovery",
      label: wrecks[0].label,
      region: "Illustrated passage",
    },
    { kind: "moment", label: residents[0], region: "Illustrated passage" },
  ],
};
it("counts each earlier chapter once and isolates demo memories and wrecks", () => {
  const active = { ...previous, id: "new" };
  const real = { ...previous, id: "real", synthetic: false };
  expect(remember([active, previous, real], active.id, true)).toEqual([
    { seen: true, visits: 1, quiet: 1 },
    { seen: false, visits: 0, quiet: 0 },
  ]);
  expect(remember([active], active.id, true)[0]).toEqual({
    seen: true,
    visits: 0,
    quiet: 0,
  });
  expect(remember([real], active.id, true)[0].seen).toBe(false);
});
it("cycles through dusk, night, dawn and daylight without advancing at rest on pause", () => {
  const t = new Tide();
  for (const [seconds, phase] of [
    [60, "Dusk"],
    [40, "Night"],
    [80, "Dawn"],
    [60, "Day"],
  ] as const) {
    t.advance(seconds, -1, true, 0, false);
    expect(t.phase).toBe(phase);
    const now = t.time;
    t.advance(0, -1, false, 0, true);
    expect(t.time).toBe(now);
  }
  expect(t.darkness).toBe(0);
});
it("responds sooner to familiar visitors, retreats from light and resets between wrecks", () => {
  const first = new Tide(0.5),
    again = new Tide(0.5, remember([previous], "now", true));
  for (const tide of [first, again]) {
    tide.change(true);
    tide.advance(5, 0, false, 0, false);
  }
  expect(again.calm).toBe(1);
  expect(first.calm).toBeLessThan(1);
  again.advance(1, 0, true, 0, false);
  expect(again.calm).toBe(0);
  again.advance(7, 0, false, 0, false);
  again.advance(1, 0, false, 0.9, false);
  expect(again.calm).toBe(0);
  again.advance(7, 0, false, 0, false);
  again.advance(0, 1, false, 0, false);
  expect(again.calm).toBe(0);
  again.advance(0, 1, false, 0, true);
  expect(again.calm).toBe(1);
  again.change(false);
  expect(again.calm).toBe(0);
});
