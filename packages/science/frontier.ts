import type { Pack } from "../contracts";
import { type Bins, studyCell } from "./index";

export const metrics = {
  oldest: "Oldest last visit",
  visits: "Fewest distinct dives",
  records: "Fewest accepted records",
};
export type Metric = keyof typeof metrics;

export function rankCells(
  pack: Pack,
  bins: Bins | null | undefined,
  grid: number,
  metric: Metric,
  picked?: string[],
) {
  if (!bins) return bins;
  const excluded = { masked: 0, empty: 0, review: 0 };
  const items = [];
  for (const key of picked ?? bins.keys()) {
    if (!studyCell(pack, key, grid)) {
      excluded.masked++;
      continue;
    }
    const bin = bins.get(key);
    if (!bin) {
      excluded.empty++;
      continue;
    }
    if (!bin.events || !bin.latest || bin.anchor === null) {
      excluded.review++;
      continue;
    }
    const accepted = bin.records - bin.review;
    const score =
      metric === "oldest"
        ? Date.parse(bin.latest)
        : metric === "visits"
          ? bin.events
          : accepted;
    items.push({
      key,
      score,
      accepted,
      events: bin.events,
      latest: bin.latest,
      anchor: bin.anchor,
      rank: 0,
    });
  }
  items.sort(
    (a, b) => a.score - b.score || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0),
  );
  for (const [i, item] of items.entries()) {
    item.rank =
      i && item.score === items[i - 1].score ? items[i - 1].rank : i + 1;
  }
  return { items, excluded };
}
