import { caladu } from "../contracts/expedition";
import type { Row } from "../contracts";
import { summarize } from "./index";

export function events(rows: Row[]) {
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    if (row.cruise !== caladu.cruise) continue;
    const id = `${row.date}/${row.dive}`;
    const group = groups.get(id);
    if (group) group.push(row);
    else groups.set(id, [row]);
  }
  return Array.from(groups, ([id, group]) => {
    const { date, dive } = group[0];
    const depths = group.flatMap((r) => (r.depth === null ? [] : [r.depth]));
    const positive = group.filter((r) => r.status === "positive").length;
    const summary = summarize(group);
    const centre = {
      lat: group.reduce((sum, r) => sum + r.lat, 0) / group.length,
      lon: group.reduce((sum, r) => sum + r.lon, 0) / group.length,
    };
    return {
      id,
      date,
      dive,
      centre,
      group,
      summary,
      positive,
      absence: group.length - positive - summary.review,
      range: depths.length ? [Math.min(...depths), Math.max(...depths)] : null,
      vehicles: [...new Set(group.map((r) => r.method))].join(", "),
      sequences:
        dive === caladu.dive && date === caladu.date ? caladu.sequences : [],
    };
  }).sort((a, b) => a.id.localeCompare(b.id));
}
export type ExpeditionEvent = ReturnType<typeof events>[number];
