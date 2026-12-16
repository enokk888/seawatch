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
import { aggregate, depthBands, matchesDepth, validView } from "./index";
it("keeps null depths separate and uses half-open ranges", () => {
  for (const [d, idx] of [
    [0, 2],
    [299.99, 2],
    [300, 3],
    [400, 4],
    [500, 5],
    [null, 6],
  ] as const) {
    expect(depthBands.slice(2).filter((b) => matchesDepth(d, b))).toEqual([
      depthBands[idx],
    ]);
  }
  expect(matchesDepth(null, depthBands[1])).toBe(false);
});
it("distinguishes review-only cells, deduplicates visits and preserves totals", () => {
  const items = [
    r,
    { ...r, lon: 3.47, status: "review" as const },
    { ...r, lat: 42.53 },
  ];
  for (const size of [500, 1000]) {
    const bins = aggregate(items, size);
    expect(bins.get(cell(items[1], size))).toMatchObject({
      review: 1,
      events: 0,
      latest: null,
    });
    expect(
      Array.from(bins.values()).reduce((n, b) => n + b.records, 0),
    ).toEqual(items.length);
    expect(summarize(items).events).toEqual(1);
  }
});
it("rejects malformed or out-of-coverage links", () => {
  const pack = { rows: [r], tid: [], elevation: [] };
  for (const q of [
    "year=1999",
    "cell=0,0",
    "z=NaN",
    "id=4",
    "depth=bogus",
    "show=missing",
  ]) {
    expect(validView(new URLSearchParams(q), pack)).toBe(false);
  }
  expect(
    validView(new URLSearchParams("year=2009&id=1&depth=unknown"), pack),
  ).toBe(true);
});
it("excludes masked terrain and the northern edge", () => {
  const pack = { rows: [], tid: [17], elevation: [] };
  expect(lookup(pack, { lon: 3, lat: 42.799 })).toBeNull();
  expect(
    lookup({ ...pack, elevation: [-123] }, { lon: 3, lat: 42.8 }),
  ).toBeNull();
});
import { markers, nearby } from "./index";
it("retains each nearby record while keeping evidence classes separate", () => {
  const items = [
    r,
    { ...r, id: 3 },
    { ...r, id: 4, status: "review" as const },
    { ...r, id: 5, lon: 99 },
  ];
  const identity = (x: number) => x;
  const symbols = markers(items, identity, identity, 50, 50);
  expect(symbols.length).toBe(2);
  expect(nearby(symbols, r.lon, r.lat).map((p) => p.id)).toEqual([1, 3, 4]);
  expect(nearby(symbols, 40, 40)).toEqual([]);
});

it("rejects links whose selected evidence would silently disappear or change", () => {
  const pack = {
    rows: [r],
    tid: Array(34560).fill(17),
    elevation: Array(34560).fill(-400),
  };
  const key = cell(r, 500);
  const link = `layer=Coverage&frontier=visits&candidate=${key}`;
  for (const q of [
    "id=1&depth=mid",
    "show=absence&id=1",
    "id=1&dive=missing",
    `${link}&show=review`,
    `${link}&scope=picked`,
  ]) {
    expect(validView(new URLSearchParams(q), pack)).toBe(false);
  }
  expect(
    validView(new URLSearchParams(`${link}&scope=picked&cell=${key}`), pack),
  ).toBe(true);
});
