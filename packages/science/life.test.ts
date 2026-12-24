import { it, expect } from "vitest";
import type { Occurrence, Species } from "../contracts/life";
import { cooccurring, globePixel, match, projectGlobe, range } from "./life";
it("limits shared events to a single provider dataset and ignores blanks", () => {
  const r = (taxon: number, event: string, source = "one") =>
    ({ taxon, event, source }) as Occurrence;
  expect(
    cooccurring(
      [
        r(1, "a"),
        r(2, "a"),
        r(2, "a"),
        r(3, "a", "other"),
        r(1, ""),
        r(4, ""),
        r(5, "NA"),
        r(1, "NA"),
      ],
      1,
    ),
  ).toEqual([{ id: 2, count: 1 }]);
});
it("matches aliases and preserves unknown depths", () => {
  const t = {
    name: "Accepted",
    label: "Coral",
    family: "",
    clade: "",
    aliases: ["Old name"],
  } as Species;
  expect(match(t, " OLD Name ")).toBe(true);
  expect(range([null, null])).toBe("Unknown");
  expect(range([2, 0, null], " m")).toBe("0–2 m");
});
it("projects sites consistently at the dateline and poles", () => {
  for (const lat of [-90, -33, 0, 45, 90]) {
    const p = projectGlobe(-175, lat, 177, lat);
    if (!p) throw Error("Missing point");
    const result = globePixel(p[0], p[1], 177, lat);
    expect(result?.[1]).toBeCloseTo(lat, 4);
    if (Math.abs(lat) < 90) expect(result?.[0]).toBeCloseTo(-175);
  }
  expect(projectGlobe(180, 0, 0, 0)).toBeNull();
  expect(globePixel(1, 1, 0, 0)).toBeNull();
});
