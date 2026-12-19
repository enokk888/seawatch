import { credits, type load, type Row } from "../../../../packages/contracts";
import { entry, type Entry } from "../../../../packages/contracts/notebook";
import { summarize } from "../../../../packages/science";

export type Release = Awaited<ReturnType<typeof load>>;
export function capture(
  pack: Release,
  query: Entry["query"],
  rows: Row[],
  label: string,
  r?: Row,
  area: Entry["area"] = null,
): Entry {
  const { records, events, missing, review } = summarize(rows);
  const positive = rows.filter((v) => v.status === "positive").length;
  const citations = pack.sources.length
    ? pack.sources.map((s) => ({
        source: s.id,
        version: s.version,
        citation: [s.citation, s.url, s.terms].filter(Boolean).join(" · "),
      }))
    : pack.synthetic
      ? [{ source: "fixture", version: "1", citation: "Synthetic demo" }]
      : Object.entries(credits).map(([source, citation]) => ({
          source,
          version:
            source === "terrain" ? "2026" : "Unspecified in original release",
          citation,
        }));
  return entry.parse({
    query,
    label,
    area,
    annotation: "",
    releaseId: pack.revision,
    synthetic: pack.synthetic,
    citations,
    record: r
      ? {
          id: r.id,
          members: r.members,
          lat: r.lat,
          lon: r.lon,
          depth: r.depth,
          date: r.date,
          dive: r.dive,
          cruise: r.cruise,
          status: r.status,
        }
      : null,
    savedAt: new Date().toISOString(),
    summary: {
      records,
      positive,
      absence: records - positive - review,
      events,
      missing,
      review,
    },
  });
}
