import { type Fix, trackRevision } from "../contracts/tracks";
import type { EvidenceNote } from "./evidence";

export const paper = "https://pmc.ncbi.nlm.nih.gov/articles/PMC9490345/";
export const dataLink = "https://doi.org/10.5061/dryad.4qrfj6qcg";
export const trackCredit =
  "Herr, Hickmott, Viquerat & Panigada (2022) · Fin whale tracks Elephant Island · CC0";
export const errors = ["", "500–1,500 m", "250–500 m", "under 250 m"];
// Calendar arithmetic only. The source does not specify a time zone.
export function elapsed(a: Fix, b: Fix) {
  return (Date.parse(`${b.date}Z`) - Date.parse(`${a.date}Z`)) / 60000;
}
export function gapAfter(points: Fix[], i: number) {
  return (
    i >= 0 && i + 1 < points.length && elapsed(points[i], points[i + 1]) > 1080
  );
}
export function position(p: Fix) {
  return `${(-p.lat).toFixed(1)}° S · ${(-p.lon).toFixed(1)}° W`;
}
export function trackNote(
  tag: string,
  p: Fix,
  practice: boolean,
): EvidenceNote {
  return {
    title: `Fin whale · ${tag}`,
    origin: practice ? "Practice" : "Satellite estimate",
    date: p.date.replace("T", " "),
    fact: `Selected Argos position near ${position(p)}. Class ${p.quality} · estimated error ${errors[p.quality]} before rounding.`,
    art: "The animated pod is illustrated. The hydrophone excerpt is independent.",
    limit:
      "Time zone unspecified. Selected fixes rounded to 0.1°. Travel between estimates and the final destination are unknown.",
    method: "Best class 1–3 fix per six-hour window, earliest on ties.",
    record: tag,
    ...(practice
      ? { source: "Synthetic exercise" }
      : {
          source: "Fin whale tracks Elephant Island",
          url: dataLink,
          credit: trackCredit,
          revision: trackRevision,
        }),
  };
}
