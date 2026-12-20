import type { ReefGrid } from "../contracts/reef";
import type { EvidenceNote } from "./evidence";

export type Layer = "benthic" | "geomorphic";
export function screen(g: ReefGrid, i: number) {
  if (g.land[i] === 80) return "";
  if (g.benthic.ids[i] || g.geomorphic.ids[i]) return "Shoreline conflict";
  return [10, 30, 50, 60].includes(g.land[i])
    ? "Mapped land"
    : "Uncertain shoreline";
}
export function habitat(g: ReefGrid, i: number, key: Layer) {
  return screen(g, i) || g[key].labels[g[key].ids[i] - 1] || "Unclassified";
}
export function centre(g: ReefGrid, i: number) {
  const [west, south, east, north] = g.bounds;
  return {
    lat: north - ((north - south) * (Math.floor(i / g.size) + 0.5)) / g.size,
    lon: west + ((east - west) * ((i % g.size) + 0.5)) / g.size,
  };
}
export const atlasCredit =
  "Allen Coral Atlas maps, bathymetry and map statistics © 2018–2023 Allen Coral Atlas Partnership and Arizona State University. ESA WorldCover 2021 v200 · Zanaga et al. Both CC BY 4.0. Cropped, rasterized and recoloured by SeaWatch.";
export function mapNote(g: ReefGrid, i: number): EvidenceNote {
  const bed = habitat(g, i, "benthic"),
    zone = habitat(g, i, "geomorphic"),
    blocked = screen(g, i);
  const { lat, lon } = centre(g, i);
  const missing =
    blocked || (bed === "Unclassified" && zone === "Unclassified");
  return {
    origin: g.synthetic
      ? "Practice"
      : missing
        ? "Unknown"
        : "Map classification",
    title: blocked || (bed === "Unclassified" ? zone : bed),
    fact: blocked
      ? "WorldCover does not confirm open water here. SeaWatch withholds marine classes."
      : `Seabed · ${bed}. Reef shape · ${zone}. ${bed === "Coral/Algae" ? "This class combines coral and algae. Live coral cover is unknown." : ""}`,
    art: "The map selection is independent of the illustrated dive, animals and light.",
    limit:
      "No local confidence, depth, observation date or individual animal can be inferred from this selection.",
    method: g.synthetic
      ? "Synthetic exercise"
      : "Atlas 2022 map update · Local classification year unspecified · WorldCover 2021 land screen",
    record: `Map cell ${i} · ${lat.toFixed(5)}° N, ${lon.toFixed(5)}° E · Bottom #${g.benthic.ids[i] || "—"} · Zone #${g.geomorphic.ids[i] || "—"}`,
    revision: g.revision,
    source: g.synthetic ? "Practice reef" : "Allen Coral Atlas",
    ...(!g.synthetic && {
      url: "https://doi.org/10.5281/zenodo.3833242",
      credit: `${atlasCredit} https://doi.org/10.5281/zenodo.7254221`,
    }),
  };
}
// NOAA fractional-year approximation. The input is a fixed Maldives civil time (UTC+5).
export function sunAt(day: string, minutes: number) {
  const start = Date.parse(`${day}T00:00:00Z`);
  if (
    !Number.isFinite(start) ||
    new Date(start).toISOString().slice(0, 10) !== day ||
    !Number.isInteger(minutes) ||
    minutes < 0 ||
    minutes >= 1440
  )
    return;
  const year = new Date(start).getUTCFullYear(),
    jan = Date.UTC(year, 0, 1);
  const g =
    (2 * Math.PI * ((start - jan) / 86400000 + minutes / 1440 - 0.5)) /
    ((Date.UTC(year + 1, 0, 1) - jan) / 86400000);
  const { sin, cos, PI } = Math;
  const eq =
    229.18 *
    (0.000075 +
      0.001868 * cos(g) -
      0.032077 * sin(g) -
      0.014615 * cos(2 * g) -
      0.040849 * sin(2 * g));
  const decl =
    0.006918 -
    0.399912 * cos(g) +
    0.070257 * sin(g) -
    0.006758 * cos(2 * g) +
    0.000907 * sin(2 * g) -
    0.002697 * cos(3 * g) +
    0.00148 * sin(3 * g);
  const lat = (5.185 * PI) / 180,
    solar = minutes + eq + 4 * 73.135 - 300;
  const elevation =
    (Math.asin(
      sin(lat) * sin(decl) +
        cos(lat) * cos(decl) * cos(((solar / 4 - 180) * PI) / 180),
    ) *
      180) /
    PI;
  // Map twilight to the artistic renderer. This is not a measurement of underwater irradiance.
  const t = Math.max(0, Math.min(1, (6 - elevation) / 12));
  const time =
    t === 0 ? 0 : t === 1 ? 100 : solar < 720 ? 222 - 60 * t : 42 + 36 * t;
  const label = `${day} ${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")} UTC+5`;
  return { time, label, elevation };
}
