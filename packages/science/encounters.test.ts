import { it, expect } from "vitest";
import type { Region, Occurrence } from "../contracts/life";
import { encounters } from "./encounters";

function region(rows: Partial<Occurrence>[]) {
  return {
    taxa: [
      { id: 126484, name: "Demo hake" },
      { id: 140271, name: "Demo squid" },
    ],
    rows: rows.map((r) => ({
      taxon: 126484,
      lo: 160,
      hi: 200,
      flags: [],
      ...r,
    })),
  } as Region;
}
it("keeps measured intervals and links to the exact snapshot and occurrence, independent of file order", () => {
  const data = region([
    { id: "z" },
    { id: "a & b" },
    { id: "other", lo: 200, hi: 300 },
    { id: "s", taxon: 140271, lo: 86, hi: 86, date: "1997" },
  ]);
  const selected = encounters(data, "rev");
  expect(selected).toMatchObject([
    {
      kind: "hake",
      depth: "160–200",
      count: 3,
      date: "Undated",
      href: "?explore=lion&snapshot=rev&taxon=126484&record=a+%26+b",
    },
    { kind: "squid", depth: "86", count: 1, date: "1997" },
  ]);
  data.rows.reverse();
  expect(encounters(data, "rev")).toEqual(selected);
});
it("omits a scene if only flagged or incomplete depths exist", () => {
  expect(
    encounters(
      region([
        { id: "a", lo: null },
        { id: "b", hi: null },
        { id: "c", flags: ["review"] },
      ]),
      "rev",
    ),
  ).toEqual([]);
});

it("keeps the meadow and hidden sparkle encounter independently tied to eligible rows", () => {
  const data = region([
    { taxon: 127064, id: "school", lo: 5, hi: 10 },
    { taxon: 126963, id: "review", flags: ["review"] },
    { taxon: 109921, id: "light", lo: 27, hi: 27 },
    { taxon: 145794, id: "grass", lo: null },
  ]);
  for (const id of [127064, 126963, 109921, 145794])
    data.taxa.push({ ...data.taxa[0], id });
  expect(encounters(data, "pack")).toMatchObject([
    {
      kind: "salema",
      depth: "5–10",
      href: "?explore=lion&snapshot=pack&taxon=127064&record=school",
    },
    {
      kind: "sparkle",
      depth: "27",
      href: "?explore=lion&snapshot=pack&taxon=109921&record=light",
    },
  ]);
});
