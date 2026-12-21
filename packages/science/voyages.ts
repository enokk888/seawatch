import type { Profile } from "../contracts/voyages";
import { chapters, cruise, report, policy } from "./footage";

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
    cruise: "https://www.ncei.noaa.gov/waf/okeanos-rov-cruises/ex1806/",
    report:
      "https://oer.hpc.msstate.edu/okeanos/ex1806/EX1806_DIVE05_20180619_ROVDiveSummary_Final.pdf",
    policy: policy.replace("EX1605L1", "EX1806"),
    story:
      "On the Blake Plateau, the team found mounds of dead coral rubble supporting living corals and sponges. No footage is linked here.",
    bottom: "2018-06-19T13:29:37.267Z",
    ascent: "2018-06-19T20:05:13.201Z",
  },
] as const;
export type Stop = { i: number; label: string; cut?: number };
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
        ...(site === 0
          ? p.clips
              .map(({ i }, cut) => ({
                i,
                cut,
                label: chapters[cut].title,
              }))
              .sort((a, b) => a.i - b.i)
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
