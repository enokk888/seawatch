import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { releaseV2 } from "./index";
const sources = ["survey", "terrain"].map((kind) => ({
  kind,
  id: kind,
  version: "1",
  citation: "demo",
  url: null,
  terms: null,
  hashes: [],
  transforms: ["demo"],
}));
const demo = {
  version: 2,
  synthetic: true,
  sources,
  surveySource: "survey",
  terrainSource: "terrain",
  rows: [
    {
      id: 1,
      members: [1, 2],
      lon: 3.41,
      lat: 42.55,
      cruise: "A",
      dive: "B",
      method: "video",
      date: "2009-01-01",
      status: "positive",
      depth: null,
      flags: "01",
      description: "demo",
    },
  ],
  elevation: Array(34560).fill(-20),
  tid: Array(34560).fill(17),
  qc: {
    raw: 2,
    representatives: 1,
    repeats: 1,
    missingDepth: 1,
    positive: 1,
    absence: 0,
    review: 0,
  },
};
it("matches the checked-in JSON Schema", () => {
  expect(z.toJSONSchema(releaseV2, { target: "draft-2020-12" })).toEqual(
    JSON.parse(
      readFileSync(
        new URL("./release-v2.schema.json", import.meta.url),
        "utf8",
      ),
    ),
  );
});
it("rejects broken references, duplicate IDs, mislabelled sources and incorrect QC", () => {
  expect(releaseV2.safeParse(demo).success).toBe(true);
  for (const delta of [
    { version: 3 },
    { surveySource: "missing" },
    { synthetic: false },
    { rows: [{ ...demo.rows[0], members: [1, 1] }] },
    { qc: { ...demo.qc, review: 1 } },
  ]) {
    expect(releaseV2.safeParse({ ...demo, ...delta }).success).toBe(false);
  }
});
