import { stetson } from "../contracts/voyages";
import type { Archive, Cut } from "../contracts/footage";
import type { EvidenceNote } from "./evidence";

export const cruise =
  "https://www.ncei.noaa.gov/waf/okeanos-rov-cruises/ex1605l1/";
export const report =
  "https://oer.hpc.msstate.edu/okeanos/ex1605l1/EX1605l1_Dive11_Summary_20160501_FINAL.pdf";
export const policy =
  "https://data.noaa.gov/waf/NOAA/NESDIS/ncei/oer/iso/xml/EX1605L1_COLLECTION.xml";
export const credit =
  "NOAA Office of Ocean Exploration and Research (2016). Okeanos Explorer (EX1605L1) · CAPSTONE CNMI & Mariana Trench MNM (ROV & Mapping). Dive 11, ROVHD excerpts and ROV track. NOAA National Centers for Environmental Information. Accessed 21 December 2026 · CC0 1.0.";
export const atlantic = {
  title: "A forest of spines",
  observe:
    "Follow the thin spines as the camera moves closer. Near the end, look for the rows of pale dots between them.",
  context:
    "The team reported pancake urchins and coral rubble at Stetson Mesa South. The film alone cannot establish the species.",
  credit:
    "NOAA Office of Ocean Exploration and Research (2018). Okeanos Explorer EX1806 · Mid and Southeast US · Dive 05. ROVHD video, stills and track. NOAA NCEI · CC0 1.0.",
  limits:
    "Camera times are approximate. Each vehicle sample falls 0.738 s into the displayed UTC second. A zero altitude reading cannot establish seabed contact.",
  art: "The illustrated Mediterranean canyon and this Atlantic site are separate places.",
  cruise: "https://www.ncei.noaa.gov/waf/okeanos-rov-cruises/ex1806/",
  report:
    "https://oer.hpc.msstate.edu/okeanos/ex1806/EX1806_DIVE05_20180619_ROVDiveSummary_Final.pdf",
  policy: policy.replace("EX1605L1", "EX1806"),
};
export const chapters = [
  {
    title: "Black plume",
    observe:
      "Look above the bright rim. A dark plume curls into the water as the vehicle approaches the chimney.",
    context:
      "The dive team reported several active chimney openings. The temperature measurements in the report came from a probe, not the colour of the plume.",
  },
  {
    title: "Chimney wall",
    observe:
      "Follow the ridges from the shadow on the left to the pale patches and amber spires near the top.",
    context:
      "The team described different communities at different heights on the chimneys. This footage alone cannot confirm a species identification.",
  },
  {
    title: "Slender spires",
    observe:
      "Watch the camera move closer to a cluster of narrow spires. Pale streaks cross the darker seabed between them.",
    context:
      "The dive team also documented thin chimneys and diffuse flow. A bright patch in the image does not establish its composition.",
  },
];
export function timestamp(c: Cut, i: number) {
  return new Date(Date.parse(c.start) + i * 1000)
    .toISOString()
    .slice(0, 19)
    .replace("T", " ");
}
export const limits =
  "The track and camera are matched to the second. Depth is the vehicle reading. The positions of objects in the image are unknown.";
export function filmNote(
  data: Archive,
  index: number,
  i: number,
  release: string,
): EvidenceNote {
  const c = data.items[index];
  const [depth, alt] = c.samples[i];
  const practice = data.synthetic;
  const mesa = data.revision === stetson;
  return {
    origin: practice ? "Practice" : "ROV footage",
    title: practice ? c.name : mesa ? atlantic.title : chapters[index].title,
    fact: practice
      ? "Synthetic vehicle telemetry. No archive footage."
      : mesa
        ? `Deep Discoverer · Stetson Mesa South · Dive 05. ${atlantic.observe}`
        : `Deep Discoverer · Mariana back-arc · Dive 11. ${chapters[index].observe}`,
    date: `${timestamp(c, i)} UTC`,
    depth: `${depth.toFixed(1)} m`,
    method: `Vehicle altitude · ${alt === null ? "unknown" : `${alt.toFixed(1)} m`}`,
    limit: mesa ? atlantic.limits : limits,
    art: mesa
      ? atlantic.art
      : "The East Pacific Rise illustration depicts a different site.",
    source: practice ? "Practice record" : "NOAA expedition archive",
    record: `${c.name} · source +${c.offset + i} s`,
    revision: data.revision,
    ...(!practice && {
      credit: mesa ? atlantic.credit : credit,
      url: mesa ? atlantic.cruise : cruise,
    }),
    route: `?release=${release}&view=journey&study=rov&film=${data.revision}&cut=${index}&second=${i}#${mesa ? "deep" : "vents"}`,
  };
}
