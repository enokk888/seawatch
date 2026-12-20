import { it, expect } from "vitest";
import { expand, reefGrid } from "../contracts/reef";
import { habitat, mapNote, sunAt, centre } from "./reef";
import { Tide } from "./tide";
import { evidenceSchema } from "./evidence";

const raw = {
  synthetic: false,
  bounds: [73, 5, 74, 6],
  size: 3,
  sources: [],
  benthic: { labels: ["Coral/Algae"], runs: [2, 1, 7, 0] },
  geomorphic: { labels: ["Reef Crest"], runs: [3, 1, 6, 0] },
  land: [1, 80, 1, 10, 1, 80, 1, 60, 1, 90, 4, 80],
};
const g = reefGrid(raw, "review", false);
it("withholds conflicting classifications and distinguishes dry land, wetland, unmapped water and a zone-only cell", () => {
  expect(habitat(g, 0, "benthic")).toBe("Coral/Algae");
  expect(habitat(g, 1, "benthic")).toBe("Shoreline conflict");
  expect(habitat(g, 2, "benthic")).toBe("Unclassified");
  expect(habitat(g, 2, "geomorphic")).toBe("Reef Crest");
  expect(habitat(g, 3, "geomorphic")).toBe("Mapped land");
  expect(habitat(g, 4, "geomorphic")).toBe("Uncertain shoreline");
  expect(mapNote(g, 5).origin).toBe("Unknown");
  expect(centre(g, 4)).toEqual({ lat: 5.5, lon: 73.5 });
});
it("classification cannot supply a missing animal depth, sighting or observation day", () => {
  const note = evidenceSchema.parse(mapNote(g, 0));
  expect(note.origin).toBe("Map classification");
  expect(note.date).toBeUndefined();
  expect(note.depth).toBeUndefined();
  expect(note.limit).toContain("individual animal");
  expect(note.fact).toContain("Live coral cover is unknown");
  expect(mapNote(g, 1).origin).toBe("Unknown");
});
it("rejects cross-mode or truncated releases", () => {
  expect(() => reefGrid(raw, "test", true)).toThrow();
  for (const a of [[2], [1, 1], [9, 1, 1, 0], [9, 2], [0, 1, 9, 1]])
    expect(() => expand(a, 9, 1)).toThrow();
});
it("uses Maldives solar time, holds the chosen light and lets manual night return to the accelerated clock", () => {
  const noon = sunAt("2024-03-20", 720),
    night = sunAt("2024-03-20", 0);
  expect(noon?.elevation).toBeGreaterThan(80);
  expect(night?.elevation).toBeLessThan(-80);
  expect(sunAt("2024-03-20", 370)?.elevation).toBeLessThan(3);
  expect(sunAt("2025-02-29", 0)).toBeUndefined();
  expect(sunAt("2024-02-29", 1440)).toBeUndefined();
  const t = new Tide();
  t.setLight(night);
  t.advance(100, -1, false, 0, false);
  expect(t.phase).toBe("Night");
  t.change(false);
  expect(t.fixedLight).toBeUndefined();
  t.advance(90, -1, false, 0, false);
  expect(t.phase).toBe("Night");
});
