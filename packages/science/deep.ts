import type { Pack, Row } from "../contracts";
import { cell, lookup, studyCell, utm } from "./index";

export type Station = {
  kind: "branch" | "wall" | "cups" | "shell" | "gap";
  depth: number;
  title: string;
  note: string;
  href: string;
  row?: Row;
};

// Only use a scene when its survey description and status support it.
// Never infer species from a review row's zero flags.
export function deepRoute(
  pack: Pack,
  anchor: Row,
  revision: string,
  synthetic: boolean,
) {
  const stops: Station[] = [];
  function add(r: Row, kind: Station["kind"], title: string, note: string) {
    if (r.depth === null || r.depth <= (stops.at(-1)?.depth ?? 0)) return;
    stops.push({
      kind,
      title,
      note,
      depth: r.depth,
      row: r,
      href: `?release=${revision}&id=${r.id}&x=${r.lon}&y=${r.lat}&z=4`,
    });
  }
  add(
    anchor,
    "branch",
    synthetic ? "Practice coral" : "White branches",
    synthetic
      ? "An illustrated practice observation."
      : "The survey team recorded Madrepora oculata here.",
  );
  if (!synthetic) {
    const sorted = pack.rows
      .filter((r) => r.depth !== null && r.depth > (anchor.depth ?? 0))
      .sort((a, b) => (a.depth ?? 0) - (b.depth ?? 0) || a.id - b.id);
    const wall = [...sorted]
      .reverse()
      .find(
        (r) =>
          r.status === "positive" &&
          r.flags === "01" &&
          r.description.includes(
            "Dense Lophelia pertusa Framework on vertical wall",
          ),
      );
    if (wall)
      add(
        wall,
        "wall",
        "Living wall",
        "The team described dense Lophelia pertusa framework on a vertical wall.",
      );
    const cups = sorted.find(
      (r) =>
        r.status === "review" &&
        r.description.includes("Solitary caryophyllids") &&
        (r.depth ?? 0) > (stops.at(-1)?.depth ?? 0),
    );
    if (cups)
      add(
        cups,
        "cups",
        "Solitary cups",
        "The notes describe solitary cup corals on mixed substrate. Neither target coral was confirmed.",
      );
    const shell = sorted.find(
      (r) =>
        r.status === "review" &&
        r.description.includes("Dead Neopycnodonte zibrowi"),
    );
    if (shell)
      add(
        shell,
        "shell",
        "An empty shell",
        "The team recorded a dead Neopycnodonte zibrowi. This record cannot establish a living population.",
      );
    const last = [...sorted]
      .reverse()
      .find(
        (r) =>
          r.status === "positive" &&
          r.flags[0] === "1" &&
          r.description.includes("vertical wall"),
      );
    if (last)
      add(
        last,
        "branch",
        "One last colony",
        "The survey recorded Madrepora oculata on a vertical wall. How much farther does it grow?",
      );
  }
  const end = stops.at(-1);
  if (!end?.row) return stops;
  const [x, y] = cell(end.row, 500).split(",").map(Number);
  const occupied = new Set(pack.rows.map((r) => cell(r, 500)));
  // Select the nearest deeper empty cell centre within four grid steps.
  const candidates = [];
  for (let dx = -4; dx <= 4; dx++)
    for (let dy = -4; dy <= 4; dy++) {
      const key = [x + dx, y + dy].join(",");
      if (occupied.has(key) || !studyCell(pack, key, 500)) continue;
      const [lon, lat] = utm.inverse([
        (x + dx + 0.5) * 500,
        (y + dy + 0.5) * 500,
      ]);
      const sample = lookup(pack, { lon, lat });
      if (!sample?.tid || -sample.elevation <= end.depth) continue;
      candidates.push({
        key,
        lon,
        lat,
        depth: -sample.elevation,
        distance: dx * dx + dy * dy,
      });
    }
  const next = candidates.sort(
    (a, b) => a.distance - b.distance || a.depth - b.depth,
  )[0];
  if (next)
    stops.push({
      kind: "gap",
      depth: next.depth,
      title: "Beyond the survey",
      note: "No records in this 500 m square in this release. Other surveys may exist. Coral could still live here.",
      href: `?release=${revision}&layer=Coverage&grid=500&cell=${next.key}&x=${next.lon}&y=${next.lat}&z=4`,
    });
  return stops;
}
