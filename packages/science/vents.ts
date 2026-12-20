import type { VentSample, Specimen, VentPack } from "../contracts/vents";
import type { EvidenceNote } from "./evidence";

export const zones = { H: "Hot", W: "Warm", C: "Cool" };
export const degrees = (e: VentSample) =>
  e.temperature === null ? "Unreported" : `${e.temperature} °C`;
export const depthRange = (e: VentSample) =>
  `${e.depth.map((n) => n.toLocaleString("en-US")).join("–")} m`;
export const category = (e: VentSample, r: Specimen) =>
  e.rows.some((other) => other.name === r.name && other.id !== r.id)
    ? `${r.name} · ${r.code}`
    : r.name;

export function sampleNote(
  data: VentPack,
  e: VentSample,
  r: Specimen,
): EvidenceNote {
  return {
    title: category(e, r),
    origin: data.synthetic
      ? "Practice"
      : r.count
        ? "Observed"
        : "Reported absence",
    date: e.recovered,
    depth: depthRange(e),
    fact: `${e.site} · ${e.method} sampler ${e.sampler}, deployed ${e.deployed} in the ${zones[e.zone].toLowerCase()} zone. Recovered ${e.recovered}. ${r.count ? `${r.count} preserved specimen${r.count === 1 ? "" : "s"} recorded.` : "None recorded on this sampler."} Recovery temperature · ${degrees(e)}.`,
    art: "The animated chimneys and animals are illustrations. This is a sample from the regional study.",
    limit:
      "This count cannot establish local density, absence across the vent field or the age of an animal. Recovery temperature does not measure the plume.",
    method: `Colonization surface · ${data.basis} · Position uncertainty ${e.uncertainty} m`,
    record: [data.dataset, e.id, r.id, r.taxon].join(" · "),
    revision: data.revision,
    credit: data.credit,
    source: data.synthetic
      ? "Synthetic exercise"
      : "East Pacific Rise · USGS v1.1",
    ...(!data.synthetic && { url: "https://doi.org/10.15468/g5bwb9" }),
  };
}
