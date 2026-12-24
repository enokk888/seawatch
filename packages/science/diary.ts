import type { EvidenceNote } from "./evidence";
export type Entry = {
  kind:
    | "place"
    | "footage"
    | "regional"
    | "map"
    | "sample"
    | "discovery"
    | "moment"
    | "preview"
    | "swim";
  label: string;
  evidence?: EvidenceNote;
  depth?: number;
  region?: string;
};
export type Chapter = {
  id: string;
  revision: string;
  synthetic: boolean;
  started: number;
  title: string;
  notes: string;
  entries: Entry[];
};
export function append(entries: Entry[], e: Entry) {
  if (e.kind === "place" && e.depth !== undefined) {
    const same = entries.find((old) => old.depth === e.depth);
    if (same) {
      if (same.label === "Unlit stop" && e.label !== same.label)
        return entries.map((old) => (old === same ? e : old));
      return entries;
    }
  }
  // First visits, not every pass through a location or replay.
  return entries.some(
    (old) =>
      old.kind === e.kind && old.label === e.label && old.depth === e.depth,
  )
    ? entries
    : [...entries, e];
}
