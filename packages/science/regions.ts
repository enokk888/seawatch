import type { Regions, Destination } from "../contracts/regions";
import { credits } from "../contracts";
import type { EvidenceNote } from "./evidence";

export const gap = "No matching evidence in this release";
export const labels = {
  kelp: "Kelp surveys",
  arctic: "Sea ice",
  abyss: "Seafloor map",
};
export const qa = [
  "Monthly mean exceeds 15%",
  "Monthly mean exceeds 30%",
  "At least half the days above 15%",
  "At least half the days above 30%",
  "Invalid ice mask",
  "Spatial interpolation",
  "Temporal interpolation",
  "Melt detected",
];
export function quality(flags: number) {
  return qa.filter((_, i) => flags & (1 << i));
}
export function counts(bins: number[][]) {
  return bins.reduce(
    ({ plants, stipes }, [size, n]) => ({
      plants: plants + n,
      stipes: stipes + n * size,
    }),
    { plants: 0, stipes: 0 },
  );
}
export function locationAt(n: number, i: number) {
  return `${(12.9 + ((Math.floor(i / n) + 0.5) * 0.2) / n).toFixed(5)}° N · ${(141.1 - (((i % n) + 0.5) * 0.2) / n).toFixed(5)}° W`;
}
export function regionNote(
  p: Regions,
  site: Destination,
  i: number,
): EvidenceNote {
  const common = {
    revision: p.revision,
    art: "The dive scenery, lighting and animals are illustrations. The camera has no measured location.",
  };
  const citation = (source: string, url: string, credit: string) =>
    p.synthetic ? { source: "Synthetic exercise" } : { source, url, credit };
  if (site === "kelp") {
    const s = p.kelp[i],
      { plants, stipes } = counts(s.bins);
    return {
      ...common,
      title: `Giant kelp · ${s.site}`,
      origin: p.synthetic ? "Practice" : "Observed",
      date: s.field,
      depth: s.depth === null ? undefined : `${s.depth} m`,
      fact: `Divers counted ${plants} giant kelp individuals on a 60 m² transect. The size classes give ${stipes} stipes in total. The original survey date is ${s.field}. OBIS lists ${s.indexed} for this event.`,
      method: `${s.method} · ${s.zone} · Transect ${s.transect} · Position uncertainty ${s.error === null ? "unknown" : `${s.error} m`}`,
      limit:
        "These are selected transects across different sites and zones. The date discrepancy remains under review. These counts cannot establish a regional trend.",
      record: `${s.event} · ${s.occurrence} · ${s.obis}`,
      ...citation(
        "California kelp forest monitoring",
        "https://doi.org/10.25494/P6/MLPA_kelpforest.9",
        "Carr et al. · MLPA kelp forest v9 · PISCO swaths v7 · CC BY 4.0 · SeaWatch aggregates size classes.",
      ),
    };
  }
  if (site === "arctic") {
    const m = p.arctic[i];
    return {
      ...common,
      title: "Baffin Bay ice",
      origin: p.synthetic
        ? "Practice"
        : m.percent === null
          ? "Unknown"
          : "Satellite estimate",
      date: m.date,
      fact:
        m.percent === null
          ? gap
          : `Monthly mean ice concentration was ${m.percent}% for this 25 km grid cell. Source standard deviation · ${m.sd === null ? "unavailable" : `${m.sd} percentage points`}.`,
      method:
        "Passive microwave · QA " +
        m.flags +
        " · " +
        (quality(m.flags).join(" · ") || "No flags set"),
      record: p.synthetic
        ? "Practice grid"
        : `G02202 v6 · north · x 128, y 303 · sic_psn25_${m.date.replace("-", "")}_am2_v06r00.nc`,
      limit:
        "The monthly value cannot identify breathing holes, thickness, local safety or beluga locations.",
      ...citation(
        "NOAA / NSIDC",
        "https://doi.org/10.7265/b18j-z797",
        "Meier, Fetterer, Windnagel, Stewart & Stafford (2026) · NOAA/NSIDC Climate Data Record of Passive Microwave Sea Ice Concentration, Version 6 · 73° N, 65° W · 2025 monthly subset, accessed " +
          p.checked,
      ),
    };
  }
  const { tid, elevation, n } = p.abyss;
  return {
    ...common,
    title: "North Pacific seafloor",
    origin: p.synthetic ? "Practice" : "Grid estimate",
    depth: `${-elevation[i]} m`,
    fact: `GEBCO places the seabed at ${-elevation[i]} m below sea level here. ${tid[i] === 44 ? "This grid combines measured and derived depths. Satellite gravity guides interpolation between soundings." : "Satellite gravity guides this interpolated grid value."}`,
    method: `GEBCO 2026 · 15 arc seconds · TID ${tid[i]}`,
    record: p.synthetic ? `Practice cell ${i}` : locationAt(n, i),
    limit:
      "A terrain cell cannot establish that an animal was observed, or identify a research expedition.",
    ...citation(
      "GEBCO 2026",
      "https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa",
      credits.terrain,
    ),
  };
}
