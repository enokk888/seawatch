import { vega } from "../contracts/voyages";
import { stetson, firstStetson } from "../contracts/voyages";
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
export const sequence = [
  {
    title: "The mound",
    observe:
      "Look across the broken branches on the slope. As the camera closes in, tiny star-shaped structures come into view along the upright branches.",
    context:
      "The dive team crossed three mounds. They described dead coral rubble on the crests providing a surface for living corals and sponges.",
  },
  {
    title: "Golden branches",
    observe:
      "Follow the yellow branches as the camera draws back. Watch the dark gaps open between their tips.",
    context:
      "The team observed several kinds of coral on this dive. Colour and shape alone cannot identify this colony.",
  },
  atlantic,
];
export const scarp = {
  credit:
    "NOAA Office of Ocean Exploration and Research (2018). Okeanos Explorer EX1811 · Puerto Rico and U.S. Virgin Islands · Dive 11. ROVHD footage, stills and track. NOAA NCEI · CC0 1.0.",
  limits:
    "Camera times are approximate. Vehicle readings fall 0.292 s into each displayed UTC second. They do not measure the animal’s depth.",
  art: "These images were recorded north of Puerto Rico. Each chapter shows a separate moment along the scarp.",
  cruise: "https://www.ncei.noaa.gov/waf/okeanos-rov-cruises/ex1811/",
  report:
    "https://oer.hpc.msstate.edu/okeanos/ex1811/EX1811_DIVE11_20181111_ROVDiveSummary_Final.pdf",
  policy: policy.replace("EX1605L1", "EX1811"),
};
export const scarpChapters = [
  {
    title: "A pale fin",
    observe:
      "Two white shapes stand out against a translucent fin. As the view widens, follow the outline of the fish against the sediment.",
    context:
      "The team observed white amphipods on fish fins. These images alone cannot identify the white shapes or establish whether they are parasites.",
  },
  {
    title: "Under the ledge",
    observe:
      "Look for the thin arms fanning out from a small centre. The camera pulls back to reveal the dark recess below a ledge.",
    context:
      "The team described steep rock steps partly covered in sediment. They reported several kinds of echinoderms during the dive. The species here is uncertain.",
  },
  {
    title: "A star on stone",
    observe:
      "Keep your eyes on the pale five-armed sea star as the camera draws back. Notice how small it becomes against the wall.",
    context:
      "The dive report describes several sea stars, including a six-armed specimen. The five-armed animal shown here cannot be equated with that specimen.",
  },
];
const scarpDescriptions: [number, string][][] = [
  [
    [0, "Two small white shapes rest on a pale fin."],
    [8, "The camera draws back over the head and fin."],
    [17, "A long pale fish lies over fine sediment."],
  ],
  [
    [0, "Slender, feathered arms extend from a small centre in the dark."],
    [12, "The view widens to show a rough ledge."],
    [23, "The animal recedes beneath the overhang."],
  ],
  [
    [0, "A pale sea star stands out against a dark surface."],
    [12, "A wider view reveals the surrounding rock."],
    [22, "The sea star is a tiny point below a pale ledge."],
  ],
];
export function isAtlantic(revision: string | null) {
  return revision === stetson || revision === firstStetson || revision === vega;
}
export function filmChapter(revision: string, index: number) {
  if (revision === vega) return scarpChapters[index];
  if (revision === firstStetson) return atlantic;
  return revision === stetson ? sequence[index] : chapters[index];
}
const descriptions: [number, string][][] = [
  [
    [0, "A pale colony stands above a slope of broken branches."],
    [14, "The vehicle lights pick out patches of white between the fragments."],
    [
      29,
      "The crest fills the lower half of the frame. The branches stand out against dark water.",
    ],
    [44, "The camera closes in on the pale colony."],
    [50, "Rows of tiny star-shaped structures cover the branches."],
  ],
  [
    [0, "Golden tips enter the frame against a blurred seabed."],
    [7, "The branching colony fills the view."],
    [17, "Light catches the right side of the colony."],
    [24, "The camera pulls back, revealing the base among the rubble."],
  ],
  [
    [0, "An elongated fish moves past a rounded urchin on the seabed."],
    [7, "The camera moves closer. Fine spines radiate from the urchin."],
    [15, "Rows of pale dots appear between the spines."],
  ],
];
export function filmCaptions(
  revision: string,
  index: number,
  duration: number,
) {
  const cues =
    revision === vega
      ? scarpDescriptions[index]
      : isAtlantic(revision)
        ? descriptions[revision === firstStetson ? 2 : index]
        : [[0, filmChapter(revision, index).observe] as [number, string]];
  const time = (s: number) => new Date(s * 1000).toISOString().slice(11, 23);
  return (
    "WEBVTT\n\n" +
    cues
      .map(
        ([start, text], i) =>
          `${time(start)} --> ${time(cues[i + 1]?.[0] ?? duration)}\n${text}`,
      )
      .join("\n\n")
  );
}
export function skippedSeconds(previous: Cut, next: Cut) {
  return (
    (Date.parse(next.start) - Date.parse(previous.start)) / 1000 -
    previous.samples.length
  );
}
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
  const mesa = isAtlantic(data.revision);
  const chapter = filmChapter(data.revision, index);
  const baja = data.revision === vega,
    source = baja ? scarp : atlantic;
  return {
    origin: practice ? "Practice" : "ROV footage",
    title: practice ? c.name : chapter.title,
    fact: practice
      ? "Synthetic vehicle telemetry. No archive footage."
      : mesa
        ? baja
          ? `Deep Discoverer · Vega Baja · Dive 11. ${chapter.observe}`
          : `Deep Discoverer · Stetson Mesa South · Dive 05. ${chapter.observe}`
        : `Deep Discoverer · Mariana back-arc · Dive 11. ${chapters[index].observe}`,
    date: `${timestamp(c, i)} UTC`,
    depth: `${depth.toFixed(1)} m`,
    method: `Vehicle altitude · ${alt === null ? "unknown" : `${alt.toFixed(1)} m`}`,
    limit: mesa ? source.limits : limits,
    art: mesa
      ? source.art
      : "The East Pacific Rise illustration depicts a different site.",
    source: practice ? "Practice record" : "NOAA expedition archive",
    record: `${c.name} · source +${c.offset + i} s`,
    revision: data.revision,
    ...(!practice && {
      credit: mesa ? source.credit : credit,
      url: mesa ? source.cruise : cruise,
    }),
    route: `?release=${release}&view=journey&study=rov&film=${data.revision}&cut=${index}&second=${i}#${baja ? "cinema" : mesa ? "deep" : "vents"}`,
  };
}
