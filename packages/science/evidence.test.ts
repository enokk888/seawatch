import { expect, it } from "vitest";
import type { Row } from "../contracts";
import type { Region } from "../contracts/life";
import { Roam } from "./roam";
import { biomes } from "./biomes";
import { encounters } from "./encounters";
import {
  deepNote,
  coverageNote,
  surveyNote,
  temperatureNote,
  evidenceSchema,
  habitatNote,
  storyNote,
  speciesNote,
} from "./evidence";

const release = { revision: "pinned", synthetic: false };
const row = {
  id: 4,
  depth: 258,
  flags: "10",
  date: "2007-02-01",
  status: "positive",
  lon: 3,
  lat: 42,
} as Row;
it("pins the observed row without inventing a missing depth, or upgrading a review or a practice", () => {
  const note = surveyNote(row, release, "Coral");
  expect(note).toMatchObject({
    origin: "Observed",
    date: row.date,
    depth: "258 m",
    route: "?release=pinned&id=4&x=3&y=42&z=4",
  });
  expect(
    surveyNote({ ...row, status: "absence", depth: null }, release, "Point"),
  ).toMatchObject({ depth: undefined, origin: "Reported absence" });
  const stop = {
    kind: "cups" as const,
    depth: 421,
    title: "Cups",
    href: "",
    note: "Target unclear",
    row: { ...row, status: "review" as const, depth: 421 },
  };
  expect(deepNote(stop, release, false).record).toBeUndefined();
  expect(deepNote(stop, release, true)).toMatchObject({
    origin: "Needs review",
    fact: stop.note,
    depth: "421 m",
  });
  expect(deepNote(stop, { ...release, synthetic: true }, true).origin).toBe(
    "Practice",
  );
});
it("keeps a terrain gap and an unsupported depth separate from observed absences and zero values", () => {
  const gap = deepNote(
    {
      kind: "gap",
      title: "Gap",
      depth: 765,
      href: "?release=pinned",
      note: "No data",
    },
    release,
    true,
  );
  expect(gap.origin).toBe("Coverage gap");
  expect(gap.date).toBeUndefined();
  expect(
    coverageNote(release, "1,2", "?release=pinned", {
      events: 0,
      review: 1,
      records: 1,
      detected: 0,
    }).origin,
  ).toBe("Survey coverage");
  expect(temperatureNote("2000-01-01", undefined, null, false)).toMatchObject({
    origin: "Unknown",
    depth: undefined,
  });
  expect(temperatureNote("2000-01-01", 50, null, false).origin).toBe("Unknown");
  expect(temperatureNote("2000-01-01", 50, 0, false).fact).toContain(
    "0.000 °C",
  );
  expect(temperatureNote("2000-01-01", 50, 0, true).origin).toBe("Practice");
});
it("retains the occurrence date precision, original uncertainty, interval and snapshot independently", () => {
  const region = {
    taxa: [{ id: 126484, name: "Demo" }],
    rows: [
      {
        taxon: 126484,
        lo: 160,
        hi: 200,
        id: "a&b",
        flags: [],
        date: "1997",
        accuracy: "24 m",
      },
    ],
  } as unknown as Region;
  const n = speciesNote(encounters(region, "old")[0], false);
  expect(n).toMatchObject({
    date: "1997",
    depth: "160–200 m",
    record: "a&b",
    revision: "old",
  });
  expect(n.method).toContain("24 m");
  expect(n.route).toContain("snapshot=old&taxon=126484&record=a%26b");
});
it("restores dated and undated notes without converting reading links to observations or accepting executable links", () => {
  const notes = [
    surveyNote(row, release, "Survey"),
    ...biomes.map((site) => habitatNote(site, site.name)),
    storyNote("Tape", "lost"),
  ];
  for (const n of notes) {
    expect(evidenceSchema.parse(JSON.parse(JSON.stringify(n)))).toEqual(n);
    if (n !== notes[0]) {
      expect(n.date).toBeUndefined();
      expect(n.record).toBeUndefined();
    }
  }
  expect(notes[1].origin).toBe("Illustrated");
  expect(notes.at(-1)?.origin).toBe("Fiction");
  for (const bad of [
    { url: "javascript:alert(1)" },
    { route: "//external.invalid" },
  ])
    expect(evidenceSchema.safeParse({ ...notes[0], ...bad }).success).toBe(
      false,
    );
});

it("keeps background biology separate from sighting evidence and fictional shadows", () => {
  const pose = new Roam("lagoon", 0);
  pose.migration = 10;
  pose.midnight = true;
  const note = (title: string) => habitatNote(biomes[0], title, pose);
  const animals = [
    "Anglerfish",
    "Comb jelly",
    "Vampire squid",
    "Giant siphonophore",
  ].map(note);
  expect(new Set(animals.map((n) => n.url)).size).toBe(4);
  expect(animals[1].fact).toContain("diffraction");
  expect(note("Unidentified silhouette").origin).toBe("Fiction");
  expect(note("Something stirs").url).toBeUndefined();
  pose.midnight = false;
  const pod = note("Dolphin pod");
  expect(pod.url).toEqual(note("Barrel roll").url);
  expect(pod.url).not.toEqual(note("Whale family").url);
  for (const entry of [
    ...animals,
    pod,
    note("Silver vortex"),
    habitatNote(biomes[1], "Forest passage"),
    habitatNote(biomes[3], "Crimson garden"),
  ]) {
    expect(evidenceSchema.parse(entry).origin).toBe("Illustrated");
    expect(entry.url).toMatch(/^https:/);
    expect(entry.record).toBeUndefined();
    expect(entry.depth).toBeUndefined();
    expect(entry.date).toBeUndefined();
  }
});
