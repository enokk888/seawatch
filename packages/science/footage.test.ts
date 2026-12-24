import { firstStetson, stetson, vega } from "../contracts/voyages";
import { it, expect } from "vitest";
import { atlanticClips, footageSchema } from "../contracts/footage";
import { filmCaptions, skippedSeconds, filmNote } from "./footage";
import { evidenceSchema } from "./evidence";

const cut = {
  start: "2016-05-02T00:12:00Z",
  offset: 130,
  name: "EX1605L1_VID_20160502T000950Z_ROVHD_DEMO_Low.mov",
  file: `${"b".repeat(64)}.webm`,
  preview: `${"c".repeat(64)}.jpg`,
  samples: Array.from({ length: 30 }, (_, i) => [3200 + i, null]),
};
const pack = { synthetic: false, license: "CC0-1.0", items: [cut, cut, cut] };
it("rejects a time mismatch, missing permission, wrong camera and missing vehicle samples", () => {
  for (const item of [
    { offset: 131 },
    { start: "2016-05-01T00:12:00Z" },
    { name: cut.name.replace("ROVHD", "CPHD") },
    { samples: cut.samples.slice(1) },
    { file: null },
  ]) {
    expect(
      footageSchema.safeParse({
        ...pack,
        items: [cut, { ...cut, ...item }, cut],
      }).success,
    ).toBe(false);
  }
  expect(footageSchema.safeParse({ ...pack, license: null }).success).toBe(
    false,
  );
});
it("pins the selected second and reports vehicle depth separately from unknown altitude", () => {
  const data = { ...footageSchema.parse(pack), revision: "a".repeat(64) };
  const note = evidenceSchema.parse(filmNote(data, 1, 17, "d".repeat(64)));
  expect(note.date).toBe("2016-05-02 00:12:17 UTC");
  expect(note.record).toContain("+147 s");
  expect(note.depth).toBe("3217.0 m");
  expect(note.method).toContain("unknown");
  expect(note.route).toContain("cut=1&second=17#vents");
});
it("keeps the Atlantic camera clock and evidence separate from vent footage", () => {
  const data = { ...footageSchema.parse(pack), revision: firstStetson };
  data.items[0].start = "2018-06-19T15:38:56Z";
  const note = evidenceSchema.parse(filmNote(data, 0, 29, "d".repeat(64)));
  expect(note.date).toBe("2018-06-19 15:39:25 UTC");
  expect(note.fact).toContain("Stetson Mesa South");
  expect(note.url).toContain("ex1806");
  expect(note.limit).toContain("0.738");
  expect(note.route).toContain("cut=0&second=29#deep");
});
it("preserves source clocks and omitted time across three Atlantic chapters", () => {
  const profile = {
    start: "2018-06-19T15:17:06.738Z",
    samples: Array<[number, number | null]>(1340).fill([710, null]),
    clips: [
      [0, 6, 55],
      [879, 2, 22],
      [1310, 5, 24],
    ].map(([i, a, b]) => ({
      i,
      file: cut.file,
      preview: cut.preview,
      references: [a, b].map((second) => ({ second, image: cut.preview })),
    })),
  };
  const items = atlanticClips(profile);
  expect(items.map((c) => c.samples.length)).toEqual([60, 30, 30]);
  expect(skippedSeconds(items[0], items[1])).toBe(819);
  expect(skippedSeconds(items[1], items[2])).toBe(401);
  const note = filmNote(
    { items, synthetic: false, license: "CC0-1.0", revision: stetson },
    0,
    59,
    "a".repeat(64),
  );
  expect(note.date).toBe("2018-06-19 15:18:05 UTC");
  expect(note.title).toBe("The mound");
  expect(note.record).toContain("+185 s");
  expect(() =>
    atlanticClips({ ...profile, samples: profile.samples.slice(1) }),
  ).toThrow();
  expect(() =>
    atlanticClips({ ...profile, clips: profile.clips.slice().reverse() }),
  ).toThrow();
  profile.clips[0].references[1].second = 1;
  expect(() => atlanticClips(profile)).toThrow();
});

it("times the final caption to the end of each recording", () => {
  expect(filmCaptions(stetson, 0, 60)).toContain(
    "00:00:50.000 --> 00:01:00.000",
  );
  expect(filmCaptions(firstStetson, 0, 30)).toBe(filmCaptions(stetson, 2, 30));
});
it("ties Vega Baja to its November clock, photo seconds and vehicle phase", () => {
  const profile = {
    start: "2018-11-11T14:43:40.292Z",
    samples: Array<[number, number | null]>(11850).fill([3100, null]),
    clips: [
      [0, 3, 27],
      [7430, 4, 28],
      [11820, 4, 29],
    ].map(([i, a, b]) => ({
      i,
      file: cut.file,
      preview: cut.preview,
      references: [a, b].map((second) => ({ second, image: cut.preview })),
    })),
  };
  const items = atlanticClips(profile, vega);
  expect(skippedSeconds(items[0], items[1])).toBe(7400);
  expect(skippedSeconds(items[1], items[2])).toBe(4360);
  const note = filmNote(
    { items, synthetic: false, license: "CC0-1.0", revision: vega },
    2,
    29,
    "d".repeat(64),
  );
  expect(note.date).toBe("2018-11-11 18:01:09 UTC");
  expect(note.record).toContain(
    "EX1811_VID_20181111T180000Z_ROVHD_Low.mp4 · source +69 s",
  );
  expect(note.url).toContain("ex1811");
  expect(note.limit).toContain("0.292");
  expect(note.route).toContain("cut=2&second=29#cinema");
  expect(() => atlanticClips(profile, stetson)).toThrow();
  expect(() =>
    atlanticClips(
      { ...profile, start: profile.start.replace(".292", ".738") },
      vega,
    ),
  ).toThrow();
});
