import { stetson } from "../contracts/voyages";
import { it, expect } from "vitest";
import { footageSchema } from "../contracts/footage";
import { filmNote } from "./footage";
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
  const data = { ...footageSchema.parse(pack), revision: stetson };
  data.items[0].start = "2018-06-19T15:38:56Z";
  const note = evidenceSchema.parse(filmNote(data, 0, 29, "d".repeat(64)));
  expect(note.date).toBe("2018-06-19 15:39:25 UTC");
  expect(note.fact).toContain("Stetson Mesa South");
  expect(note.url).toContain("ex1806");
  expect(note.limit).toContain("0.738");
  expect(note.route).toContain("cut=0&second=29#deep");
});
