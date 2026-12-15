import { it, expect } from "vitest";
import { summarize, cell, safeCsv, lookup } from "./index";
import { observation, manifest, type Pack } from "../contracts";
const r = observation.parse({
  id: 1,
  members: [1, 2],
  lon: 3.4,
  lat: 42.5,
  depth: null,
  date: "2009-01-02",
  dive: "D",
  cruise: "A",
  status: "positive",
  method: "video",
  description: "demo",
  flags: "10",
});
it("distinguishes known visits, detections and row multiplicity", () => {
  const a = {
    ...r,
    members: [3],
    status: "absence" as const,
    flags: "00" as const,
  };
  expect(summarize([r, a, { ...a, dive: "E" }])).toMatchObject({
    raw: 4,
    records: 3,
    events: 2,
    detected: 1,
    withoutDetection: 1,
  });
  expect(summarize([{ ...r, status: "review" }]).events).toBe(0);
});
it("rejects invalid coordinates and versions", () => {
  expect(observation.safeParse({ ...r, lon: 42.44 }).success).toBe(false);
  expect(
    manifest.safeParse({
      revision: "0".repeat(64),
      version: 2,
      synthetic: false,
    }).success,
  ).toBe(false);
});
it("uses nested UTM cells and north-first pixel lookup", () => {
  const a = cell(r, 500).split(",").map(Number);
  expect(cell(r, 1000)).toEqual(a.map((v) => Math.floor(v / 2)).join(","));
  const pack = { elevation: [-240], tid: [17], rows: [] } as Pack;
  expect(lookup(pack, { lon: 3.001, lat: 42.799 })?.elevation).toBe(-240);
  expect(lookup(pack, { lon: 2.99, lat: 42.79 })).toBeNull();
});
it("escapes spreadsheet formulas", () =>
  expect(safeCsv(" =1")).toBe('"\' =1"'));
