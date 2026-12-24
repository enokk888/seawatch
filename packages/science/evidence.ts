import { z } from "zod";
import { credits, type Row } from "../contracts";
import type { Station } from "./deep";
import type { encounters } from "./encounters";
import type { Biome } from "./biomes";
import type { Roam } from "./roam";

// Preserve source precision as supplied. The camera clock belongs to the photo.
export const evidenceSchema = z.object({
  origin: z.enum([
    "Satellite estimate",
    "ROV footage",
    "Grid estimate",
    "Map classification",
    "Survey coverage",
    "Observed",
    "Needs review",
    "Reported absence",
    "Coverage gap",
    "Illustrated",
    "Fiction",
    "Modelled",
    "Unknown",
    "Practice",
  ]),
  title: z.string(),
  fact: z.string(),
  art: z.string(),
  limit: z.string(),
  date: z.string().optional(),
  depth: z.string().optional(),
  source: z.string().optional(),
  url: z.url({ protocol: /^https$/ }).optional(),
  record: z.string().optional(),
  revision: z.string().optional(),
  route: z
    .string()
    .regex(/^\?(release|explore)=/)
    .optional(),
  credit: z.string().optional(),
  method: z.string().optional(),
});
export type EvidenceNote = z.infer<typeof evidenceSchema>;
type ReleaseInfo = { revision: string; synthetic: boolean };
export function surveyNote(
  row: Row,
  pack: ReleaseInfo,
  title: string,
): EvidenceNote {
  const review = row.status === "review";
  return {
    title,
    origin: pack.synthetic
      ? "Practice"
      : review
        ? "Needs review"
        : row.status === "positive"
          ? "Observed"
          : "Reported absence",
    date: row.date,
    depth: row.depth === null ? undefined : `${row.depth} m`,
    fact: pack.synthetic
      ? "This exercise uses synthetic survey rows."
      : review
        ? "The survey description needs review. This stop cannot establish a live coral detection."
        : row.status === "positive"
          ? `The team recorded ${row.flags === "11" ? "both target corals" : row.flags[0] === "1" ? "Madrepora oculata" : "Lophelia pertusa"} in Lacaze-Duthiers Canyon.`
          : "The survey reported a non-detection at this sampled point.",
    art: "The shapes, colours, light and camera position are illustrated. The soundtrack is synthesized.",
    limit: pack.synthetic
      ? "This is not a field observation."
      : "The survey cannot tell us what lives here today.",
    source: pack.synthetic ? "Synthetic survey" : "SEANOE · Canyon survey",
    method: [row.cruise, row.dive, row.method].filter(Boolean).join(" · "),
    record: `Row #${row.id}`,
    revision: pack.revision,
    route: `?release=${pack.revision}&id=${row.id}&x=${row.lon}&y=${row.lat}&z=4`,
    ...(!pack.synthetic && {
      credit: credits.survey,
      url: "https://doi.org/10.17882/105454",
    }),
  };
}
export function illustration(title: string, art: string): EvidenceNote {
  return {
    title,
    origin: "Illustrated",
    fact: "This is a guided interpretation.",
    art,
    limit: "No individual observation is attached to this view.",
  };
}
export function deepNote(
  stop: Station,
  pack: ReleaseInfo,
  lit: boolean,
): EvidenceNote {
  if (stop.kind === "gap")
    return {
      title: stop.title,
      origin: pack.synthetic ? "Practice" : "Coverage gap",
      depth: `${stop.depth} m`,
      fact: stop.note,
      art: "The number is a grid estimate at the cell centre. The journey here is animated.",
      limit: "An empty survey cell cannot establish that the seabed is barren.",
      record: "500 m survey cell",
      route: stop.href,
      revision: pack.revision,
      source: pack.synthetic ? "Synthetic grid" : "GEBCO · SEANOE",
      ...(!pack.synthetic && {
        credit: [credits.terrain, credits.survey].join(" · "),
        url: "https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa",
      }),
    };
  if (!lit || !stop.row)
    return illustration(
      "Unlit stop",
      "Centre the dive light to reveal the survey record. The beam and scenery are simulated.",
    );
  return {
    ...surveyNote(stop.row, pack, stop.title),
    fact: pack.synthetic ? "This is a synthetic practice record." : stop.note,
  };
}
export function speciesNote(
  e: ReturnType<typeof encounters>[number],
  synthetic: boolean,
): EvidenceNote {
  const { row, source } = e;
  return {
    title: e.name,
    origin: synthetic ? "Practice" : "Observed",
    date: e.date,
    depth: `${e.depth} m`,
    fact: synthetic
      ? "This practice record uses synthetic data."
      : "One Gulf of Lion occurrence anchors this illustration. The depth belongs to the source record.",
    art: "Movement, scale and reactions to your light are animated. Neighbouring creatures may come from different surveys.",
    limit:
      "One sighting cannot establish abundance or the full depth range of this species.",
    source: synthetic ? "Synthetic guide" : "OBIS · Gulf of Lion",
    record: row.id,
    revision: e.revision,
    route: e.href,
    method: [
      row.method,
      row.event,
      row.accuracy
        ? `Position uncertainty ${row.accuracy}`
        : "Position uncertainty unknown",
    ]
      .filter(Boolean)
      .join(" · "),
    ...(!synthetic &&
      source && {
        credit: [source.title, source.credit, source.license].join(" · "),
        url: source.url,
      }),
  };
}
export function storyNote(
  title: string,
  kind: "lost" | "passage" | "abyss" | "shadow" | "moment",
): EvidenceNote {
  const art = {
    lost: "The crew, sites and messages were written for SeaWatch. The recordings are synthesized, including the reply.",
    passage:
      "The current, caves, wrecks and returning visitors belong to an invented route. Night follows an accelerated clock.",
    abyss:
      "The vents, skeleton, cable and lander share an invented location. The transmission is synthesized.",
    shadow:
      "This silhouette is an invented creature. Its identity stays a mystery within the story.",
    moment:
      "This passing event was choreographed. Its timing and light effects are generated by SeaWatch.",
  }[kind];
  const reading =
    kind === "lost" || kind === "passage"
      ? {
          source: "Compare a real wreck · NOAA",
          url: "https://monitor.noaa.gov/shipwrecks/uss_monitor.html",
        }
      : kind === "abyss"
        ? {
            source: "Whale falls · MBARI",
            url: "https://www.mbari.org/news/whale-falls-islands-of-abundance-and-diversity-in-the-deep-sea/",
          }
        : {};
  return {
    ...reading,
    title,
    origin: "Fiction",
    fact: "An original SeaWatch story.",
    art,
    limit:
      "This encounter provides no evidence of a real sighting, location or expedition.",
  };
}
const midnightReading = new Map([
  [
    "Anglerfish",
    {
      fact: "In a black seadevil filmed by MBARI, the bright tip of the stalk above its mouth is a lure. Look for the stalk as the model turns.",
      source: "MBARI · Black seadevil",
      url: "https://www.mbari.org/news/amazing-black-sea-devil-anglerfish-observed-in-monterey-bay/",
    },
  ],
  [
    "Comb jelly",
    {
      fact: "Light passing across a comb jelly’s rows of beating cilia can split into rainbow colours by diffraction. The rainbow alone tells us nothing about whether the animal produces light.",
      source: "MBARI · Comb rows and light",
      url: "https://www.mbari.org/news/biodiversity-and-biooptics-2020-expedition-log-1/",
    },
  ],
  [
    "Vampire squid",
    {
      fact: "Vampire squid gather sinking particles called marine snow with two sticky filaments. These feeding threads are separate from the web between the arms.",
      source: "MBARI · Vampire squid",
      url: "https://www.mbari.org/animal/vampire-squid/",
    },
  ],
  [
    "Giant siphonophore",
    {
      fact: "A siphonophore is a colony. In many species, swimming bells propel it while other parts feed, defend the colony or reproduce.",
      source: "MBARI · Siphonophore colonies",
      url: "https://www.mbari.org/animal/red-siphonophore/",
    },
  ],
]);
const background = {
  lagoon:
    "Researchers in the Maldives match photographs of belly spots to identify individual reef mantas. Each manta keeps its pattern for life.",
  kelp: "Giant kelp holds onto rock with a structure called a holdfast. Gas-filled bladders buoy the fronds towards the light.",
  arctic:
    "A beluga’s low ridge helps it slip under ice. Flexible neck bones let it turn its head as it swims.",
  vents:
    "The dark plume of a black smoker is full of mineral particles. Hot vent fluid meeting cold seawater creates the particles that build the chimney.",
  abyss:
    "Across much of the abyss, sediment blankets wide, relatively level plains. Hills and seamounts can interrupt that expanse.",
};
export function habitatNote(
  site: Biome,
  title: string,
  pose?: Pick<
    Roam,
    "lost" | "frontier" | "midnight" | "migration" | "zone" | "wreck"
  >,
): EvidenceNote {
  if (pose?.lost) return storyNote(title, "lost");
  if (pose?.frontier) return storyNote(title, "abyss");
  if (pose?.midnight) {
    if (title === "Unidentified silhouette" || title === "Something stirs")
      return storyNote(title, "shadow");
    const note = illustration(
      title,
      "These deep-sea animals are models. Their order, the light cues and the sound are scripted. The final shadow is fiction.",
    );
    const context = midnightReading.get(title);
    return context
      ? {
          ...note,
          ...context,
          limit:
            "This is a biological comparison. The animation cannot establish a sighting, depth or location.",
        }
      : note;
  }
  if (pose?.migration !== undefined) {
    const note = illustration(
      title,
      "The animals, their group sizes and the calls are staged. No satellite track or field recording drives this crossing.",
    );
    if (title === "Dolphin pod" || title === "Barrel roll")
      return {
        ...note,
        fact: "Common bottlenose dolphins can listen for prey or use echoes from their own clicks. The pod in this scene has no confirmed species.",
        source: "NOAA Fisheries · Bottlenose dolphins",
        url: "https://www.fisheries.noaa.gov/species/common-bottlenose-dolphin/science",
      };
    if (title === "Silver vortex")
      return {
        ...note,
        fact: "Pacific sardines swim together in schools, which can help protect them from predators. The fish in this animation are unidentified.",
        source: "Monterey Bay Aquarium · Pacific sardine",
        url: "https://www.montereybayaquarium.org/animals-the-ocean/animals-a-to-z/pacific-sardine",
      };
    return {
      ...note,
      fact: "Researchers track individual whales using satellite tags. The linked South Pacific study is background reading only.",
      source: "Humpback tracking study",
      url: "https://doi.org/10.1098/rsos.150489",
    };
  }
  if (pose?.zone || pose?.wreck) return storyNote(title, "passage");
  const note: EvidenceNote = {
    title,
    origin: "Illustrated",
    fact: background[site.id],
    art: `SeaWatch chose the waypoint in ${site.region}. The animals, seafloor, sounds and day cycle are simulated.`,
    limit:
      "No survey places these animals at your camera position. Their number and behaviour are artistic choices.",
    source: `${site.source} · Regional reading`,
    url: site.url,
  };
  if (site.id === "kelp" && title === "Forest passage")
    return {
      ...note,
      fact: "California sea lions have a small flap over each ear. Look for those flaps when comparing a sea lion with a true seal.",
      source: "Monterey Bay Aquarium · California sea lion",
      url: "https://www.montereybayaquarium.org/animals-the-ocean/animals-a-to-z/california-sea-lion",
    };
  if (site.id === "vents" && title === "Crimson garden")
    return {
      ...note,
      fact: "Giant tubeworms rely on bacteria inside their bodies for food. The bacteria draw energy from sulfur compounds in vent fluid.",
      source: "MBARI · Giant tubeworm",
      url: "https://www.mbari.org/animal/giant-tubeworm/",
    };
  return note;
}
export function temperatureNote(
  day: string,
  level: number | undefined,
  value: number | null | undefined,
  synthetic: boolean,
): EvidenceNote {
  return {
    title: "Water temperature",
    origin: synthetic ? "Practice" : value == null ? "Unknown" : "Modelled",
    date: day,
    depth: level == null ? undefined : `${level} m`,
    fact:
      level == null
        ? "This depth falls outside the sampled model bands."
        : value == null
          ? "The nearest model cell is masked or unavailable at this level."
          : `Daily mean potential temperature at the model level is ${value.toFixed(3)} °C.`,
    art: "The scene uses illustrated light and particles. Water colour does not measure temperature.",
    limit:
      "The survey and water model have separate dates. No missing value is filled from a nearby animal record.",
    ...(!synthetic && {
      source: "Copernicus Marine · Mediterranean physics",
      url: "https://data.marine.copernicus.eu/product/MEDSEA_MULTIYEAR_PHY_006_004/description",
    }),
  };
}

export function coverageNote(
  pack: ReleaseInfo,
  cell: string,
  route: string,
  stats?: { records: number; events: number; review: number; detected: number },
): EvidenceNote {
  return {
    title: "Survey coverage",
    origin: pack.synthetic
      ? "Practice"
      : stats
        ? "Survey coverage"
        : "Coverage gap",
    fact: stats
      ? `${stats.records} records in this square. Dives with accepted evidence · ${stats.events}. Dives with detections · ${stats.detected}. Records needing review · ${stats.review}.`
      : "No survey records in this square in this release.",
    art: "SeaWatch groups the survey points into 500 m squares. Each square can contain multiple dives.",
    limit:
      "Gaps describe this dataset. They cannot establish that coral is absent.",
    source: pack.synthetic ? "Synthetic survey" : "SEANOE · Canyon survey",
    route,
    record: `500 m cell ${cell}`,
    revision: pack.revision,
    ...(!pack.synthetic && {
      credit: credits.survey,
      url: "https://doi.org/10.17882/105454",
    }),
  };
}
