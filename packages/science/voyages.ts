import { takes, vegaTakes } from "../contracts/footage";
import type { Profile } from "../contracts/voyages";
import {
  sequence,
  scarp,
  scarpChapters,
  atlantic,
  chapters,
  cruise,
  report,
  policy,
} from "./footage";

export const missions = [
  {
    name: "Mariana vents",
    lat: 17,
    lon: 144.9,
    code: "EX1605L1 · Dive 11",
    cruise,
    report,
    policy,
    story:
      "The team found active chimneys with different communities at different heights. The track starts and ends below the surface.",
    bottom: "2016-05-01T22:16:55.880Z",
    ascent: "2016-05-02T04:42:15.577Z",
  },
  {
    name: "Stetson Mesa South",
    lat: 29.4,
    lon: -79.7,
    code: "EX1806 · Dive 05",
    cruise: atlantic.cruise,
    report: atlantic.report,
    policy: atlantic.policy,
    story:
      "On the Blake Plateau, the team found mounds of dead coral rubble supporting living corals and sponges.",
    bottom: "2018-06-19T13:29:37.267Z",
    ascent: "2018-06-19T20:05:13.201Z",
  },
  {
    name: "Vega Baja",
    lat: 18.8,
    lon: -66.4,
    code: "EX1811 · Dive 11",
    cruise: scarp.cruise,
    policy: scarp.policy,
    report: scarp.report,
    story:
      "North of Puerto Rico the team found steep rock steps and glass sponges. The track ends at 23.6 m, about 73 seconds before recovery.",
    bottom: "2018-11-11T14:16:50.111Z",
    ascent: "2018-11-11T18:52:41.298Z",
  },
] as const;
// EX1605L1 Dive 11 report pp. 3–4. Field IDs and reported depths are
// independent of the vehicle track and of the earlier ROVHD excerpts.
const collections = [
  {
    id: "D2_DIVE11_SPEC01GEO",
    label: "Hydrothermal sulfide",
    utc: "2016-05-02T03:20:43.000Z",
    depth: 3286.9,
  },
  {
    id: "D2_DIVE11_SPEC02BIO",
    label: "Isididae sp.",
    utc: "2016-05-02T04:14:01.000Z",
    depth: 3292.6,
  },
] as const;

export const pairs = [
  { name: "Stetson Mesa + Vega Baja", sites: [1, 2] },
  { name: "Mariana vents + Vega Baja", sites: [0, 2] },
  { name: "Mariana vents + Stetson Mesa", sites: [0, 1] },
] as const;

export function compareDepths(a: number, b: number) {
  const difference = Math.round(a * 10) - Math.round(b * 10);
  return {
    deeper: difference === 0 ? null : difference > 0 ? 0 : 1,
    metres: Math.abs(difference) / 10,
  } as const;
}

export type Stop = {
  collection?: (typeof collections)[number];
  i: number;
  label: string;
  cut?: number;
  length?: number;
};
export function timeline(p: Profile, site: number, synthetic: boolean) {
  const m = missions[site];
  const index = (utc: string) =>
    Math.ceil((Date.parse(utc) - Date.parse(p.start)) / 1000);
  const stops: Stop[] = synthetic
    ? [
        { i: 500, label: "Practice stop" },
        { i: 700, label: "Ascent" },
      ]
    : [
        { i: index(m.bottom), label: "On bottom" },
        ...p.clips
          .map(({ i }, cut) => ({
            i,
            cut,
            label:
              site === 2
                ? scarpChapters[cut].title
                : site === 1
                  ? sequence[cut].title
                  : chapters[cut].title,
            length:
              site === 2
                ? vegaTakes[cut].length
                : site === 1
                  ? takes[cut].length
                  : 30,
          }))
          .sort((a, b) => a.i - b.i),
        ...(site === 0
          ? collections.map((collection) => ({
              i: index(collection.utc),
              label: collection.label,
              collection,
            }))
          : []),
        { i: index(m.ascent), label: "Ascent" },
      ];
  const end = p.samples.length - 1;
  const max = p.samples.reduce((a, [d]) => Math.max(a, d), 0);
  const x = (i: number) => (400 * i) / end,
    y = (i: number) => 6 + (88 * p.samples[i][0]) / max;
  const path = Array.from(
    { length: 401 },
    (_, k) => `${k},${y(Math.round((k * end) / 400)).toFixed(2)}`,
  ).join(" ");
  return {
    stops,
    end,
    x,
    y,
    path,
    advance: (i: number, seconds: number) =>
      Math.min(i + seconds, stops.find((s) => s.i > i)?.i ?? end),
  };
}
