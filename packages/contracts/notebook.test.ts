import { expect, it } from "vitest";
import { parseBook, restoreQuery, shareCopy } from "./notebook";
import { validView, visibleArea } from "../science";
import type { Row } from "./index";
const date = "2021-07-15T00:00:00.000Z";
const legacy = {
  schemaVersion: 1,
  id: "487ec3d4-e514-4f4f-b1d8-25d5d9f03ab0",
  title: "Investigate",
  createdAt: date,
  modifiedAt: date,
  notes: "Keep private",
  view: {
    label: "Western wall",
    releaseId: "a".repeat(64),
    synthetic: true,
    savedAt: date,
    query: {
      x: 3.4,
      y: 42.5,
      z: 2,
      layer: "Coverage",
      show: ["review"],
      grid: 500,
      cells: ["1023,9344", "1024,9344"],
      year: "",
      depth: "all",
      cruise: "",
      dive: "",
    },
    record: null,
    citations: [{ source: "Survey", version: "1", citation: "Demo" }],
    summary: {
      records: 2,
      absence: 0,
      positive: 0,
      review: 2,
      events: 0,
      missing: 1,
    },
  },
};
it("migrates single-view notes and preserves ordered cells without leaking writing", () => {
  const book = parseBook(legacy);
  expect(book.schemaVersion).toBe(2);
  expect(book.notes).toBe(legacy.notes);
  const e = book.entries[0];
  expect(e.area).toBeNull();
  e.annotation = "Keep private";
  book.hypothesis = "Keep private";
  expect(restoreQuery(e).getAll("cell")).toEqual(legacy.view.query.cells);
  expect(restoreQuery(e).toString()).not.toContain("private");
  expect(JSON.stringify(shareCopy(book, false))).not.toContain("private");
  expect(parseBook(shareCopy(book, true))).toEqual(book);
});
it("rejects unknown schemas, imports with navigation overrides and contradictory counts", () => {
  expect(() => parseBook({ ...legacy, schemaVersion: 9 })).toThrow();
  for (const change of [
    { query: { ...legacy.view.query, view: "dive" } },
    { releaseId: "../x" },
    { summary: { ...legacy.view.summary, missing: 9 } },
  ]) {
    expect(() =>
      parseBook({ ...legacy, view: { ...legacy.view, ...change } }),
    ).toThrow();
  }
});
it("counts points within captured limits and clips to the pilot grid", () => {
  const rows = [
    { lat: 42.2, lon: 3 },
    { lat: 42.5, lon: 3.8 },
  ] as Row[];
  expect(
    visibleArea({ lat: 42.2, lon: 3, zoom: 1 }, 390, 750, rows),
  ).toMatchObject({ south: 42.2, west: 3, records: 1 });
  expect(visibleArea({ lat: 42.2, lon: 3, zoom: 1 }, 0, 0, rows)).toBeNull();
});

it("restores a map with all status layers switched off", () => {
  const view = parseBook(legacy).entries[0];
  const query = restoreQuery({
    ...view,
    query: { ...view.query, show: [], cells: [] },
  });
  expect(query.get("show")).toBe("");
  expect(validView(query, { rows: [], tid: [], elevation: [] })).toBe(true);
});
