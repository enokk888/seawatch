import proj4 from "proj4";
import type { Pack, Row } from "../contracts";
export type Point = { lon: number; lat: number };
export const utm = proj4(
  "EPSG:4326",
  "+proj=utm +zone=31 +datum=WGS84 +units=m +no_defs",
);
export function mapProjection(width: number, height: number, zoom: number) {
  return {
    scale: Math.min(width / 0.133, height / 0.207) * zoom,
    ratio: 0.737,
  };
}
export function visibleArea(
  camera: Point & { zoom: number },
  width: number,
  height: number,
  rows: Row[],
) {
  if (!width || !height) return null;
  const { scale, ratio } = mapProjection(width, height, camera.zoom);
  const dx = width / (2 * scale * ratio),
    dy = height / (2 * scale);
  const west = Math.max(3, camera.lon - dx),
    east = Math.min(4, camera.lon + dx),
    south = Math.max(42.2, camera.lat - dy),
    north = Math.min(42.8, camera.lat + dy);
  const records = rows.filter(
    (r) => r.lon >= west && r.lon <= east && r.lat >= south && r.lat <= north,
  ).length;
  return { west, east, south, north, records };
}
export function cell(p: Point, size: number) {
  const [x, y] = utm.forward([p.lon, p.lat]);
  return [Math.floor(x / size), Math.floor(y / size)].join(",");
}
export function lookup(pack: Pack, p: Point) {
  if (p.lon < 3 || p.lon >= 4 || p.lat < 42.2 || p.lat >= 42.8) return null;
  const x = Math.floor((p.lon - 3) * 240 + 1e-10),
    y = 143 - Math.floor((p.lat - 42.2) * 240 + 1e-10);
  if (x < 0 || x >= 240 || y < 0 || y >= 144) return null;
  if (
    pack.tid[y * 240 + x] === undefined ||
    pack.elevation[y * 240 + x] === undefined
  )
    return null;
  return { elevation: pack.elevation[y * 240 + x], tid: pack.tid[y * 240 + x] };
}
export function summarize(rows: Row[]) {
  const events = new Set<string>(),
    positive = new Set<string>();
  let latest: string | null = null;
  let raw = 0,
    review = 0,
    missing = 0;
  for (const r of rows) {
    raw += r.members.length;
    if (r.depth === null) missing++;
    if (r.status === "review") {
      review++;
      continue;
    }
    if (!latest || r.date > latest) latest = r.date;
    const event = `${r.cruise}/${r.dive}`;
    events.add(event);
    if (r.status === "positive") positive.add(event);
  }
  return {
    raw,
    latest,
    records: rows.length,
    events: events.size,
    detected: positive.size,
    withoutDetection: events.size - positive.size,
    review,
    missing,
  };
}
export const descriptions: Record<number, string> = {
  0: "Land",
  16: "Optical measurement",
  17: "Combined direct methods",
  40: "Gravity-guided estimate",
  44: "Measured and derived grid",
};
export function safeCsv(value: unknown) {
  const s = String(value ?? "");
  return (
    '"' +
    (/^[\s]*[=+@-]/.test(s) && typeof value === "string" ? "'" : "") +
    s.replaceAll('"', '""') +
    '"'
  );
}

export const depthBands = [
  { id: "all", name: "All depths" },
  { id: "known", name: "Recorded depths" },
  { id: "shallow", name: "0 to <300 m", min: 0, max: 300 },
  { id: "mid", name: "300 to <400 m", min: 300, max: 400 },
  { id: "deep", name: "400 to <500 m", min: 400, max: 500 },
  { id: "floor", name: "500 m or deeper", min: 500, max: Infinity },
  { id: "unknown", name: "Unrecorded only" },
] as const;
export type Band = (typeof depthBands)[number];
export function matchesDepth(d: number | null, b: Band) {
  if (b.id === "all") return true;
  if (d === null) return b.id === "unknown";
  if (b.id === "unknown") return false;
  return b.id === "known" || (d >= b.min && d < b.max);
}

export function aggregate(rows: Row[], size: number) {
  const groups = new Map<string, Row[]>();
  for (const r of rows) {
    const key = cell(r, size);
    const group = groups.get(key);
    if (group) group.push(r);
    else groups.set(key, [r]);
  }
  const bins = new Map<
    string,
    ReturnType<typeof summarize> & { anchor: number | null }
  >();
  for (const [key, group] of groups) {
    const stats = summarize(group);
    let anchor: number | null = null;
    for (const row of group) {
      if (
        row.status !== "review" &&
        row.date === stats.latest &&
        (anchor === null || row.id < anchor)
      )
        anchor = row.id;
    }
    bins.set(key, { ...stats, anchor });
  }
  return bins;
}
export type Bins = ReturnType<typeof aggregate>;

export function studyCell(pack: Pack, key: string, grid: number) {
  const [x, y] = key.split(",").map(Number);
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    x < 0 ||
    y < 0 ||
    x > 2000 ||
    y > 11000
  )
    return false;
  const [lon, lat] = utm.inverse([(x + 0.5) * grid, (y + 0.5) * grid]);
  return (
    lon >= 3.33 &&
    lon <= 3.67 &&
    lat >= 42.33 &&
    lat <= 42.67 &&
    !!lookup(pack, { lon, lat })?.tid
  );
}

export function validView(q: URLSearchParams, pack: Pack) {
  const allowed = (key: string, values: string[]) =>
    !q.has(key) || values.includes(q.get(key) ?? "");
  if (
    !allowed("layer", ["Relief", "Origins", "Coverage"]) ||
    !allowed("frontier", ["oldest", "visits", "records"]) ||
    !allowed("scope", ["picked"]) ||
    (q.has("frontier") && q.get("layer") !== "Coverage") ||
    (q.has("scope") && !q.has("frontier")) ||
    (q.has("candidate") &&
      (!q.has("frontier") ||
        !/^\d+,\d+$/.test(q.get("candidate") ?? "") ||
        !studyCell(
          pack,
          q.get("candidate") ?? "",
          Number(q.get("grid") ?? 500),
        ))) ||
    !allowed("grid", ["500", "1000"]) ||
    !allowed(
      "depth",
      depthBands.map((b) => b.id),
    )
  )
    return false;
  for (const [key, min, max] of [
    ["x", 3, 4],
    ["y", 42.2, 42.8],
    ["z", 0.55, 25],
  ] as const) {
    const v = q.get(key);
    if (v !== null && !(Number(v) >= min && Number(v) <= max)) return false;
  }
  const layers = q.get("show") || null;
  if (
    layers
      ?.split(",")
      .some((s) => !["positive", "review", "absence"].includes(s))
  )
    return false;
  const cells = q.getAll("cell");
  if (
    cells.length > 2 ||
    new Set(cells).size !== cells.length ||
    cells.some(
      (key) =>
        !/^\d+,\d+$/.test(key) ||
        !studyCell(pack, key, Number(q.get("grid") ?? 500)),
    )
  )
    return false;
  if (q.get("cruise") && !pack.rows.some((r) => r.cruise === q.get("cruise")))
    return false;
  if (
    q.get("year") &&
    !pack.rows.some((r) => r.date.slice(0, 4) === q.get("year"))
  )
    return false;
  if (q.has("id") || q.has("candidate")) {
    const band =
      depthBands.find((b) => b.id === q.get("depth")) ?? depthBands[0];
    const dive = (q.get("dive") ?? "").trim().toLowerCase();
    const cruise = q.get("cruise"),
      year = q.get("year");
    const show = q.get("show")?.split(",");
    const matches = (r: Row) =>
      (!cruise || r.cruise === cruise) &&
      (!year || r.date.startsWith(year)) &&
      (!show || show.includes(r.status)) &&
      r.dive.toLowerCase().includes(dive) &&
      matchesDepth(r.depth, band);
    const id = q.get("id");
    if (
      id !== null &&
      (q.get("layer") === "Coverage" ||
        !pack.rows.some((r) => String(r.id) === id && matches(r)))
    )
      return false;
    const candidate = q.get("candidate");
    if (candidate) {
      if (q.has("scope") && !cells.includes(candidate)) return false;
      const size = Number(q.get("grid") ?? 500);
      if (
        !pack.rows.some(
          (r) =>
            r.status !== "review" && matches(r) && cell(r, size) === candidate,
        )
      )
        return false;
    }
  }
  return true;
}

// Group the drawn symbols separately by evidence class. Never merge survey rows.
export function markers(
  rows: Row[],
  x: (lon: number) => number,
  y: (lat: number) => number,
  width: number,
  height: number,
) {
  type Marker = { x: number; y: number; rows: Row[] };
  const byStatus = {
    absence: new Map<number, Marker>(),
    review: new Map<number, Marker>(),
    positive: new Map<number, Marker>(),
  };
  for (const row of rows) {
    const px = x(row.lon),
      py = y(row.lat);
    if (px < 0 || py < 0 || px > width || py > height) continue;
    const step = row.status === "absence" ? 3 : 7;
    const key = Math.floor(py / step) * 100000 + Math.floor(px / step);
    const group = byStatus[row.status],
      marker = group.get(key);
    if (marker) marker.rows.push(row);
    else group.set(key, { x: px, y: py, rows: [row] });
  }
  return [
    ...byStatus.absence.values(),
    ...byStatus.review.values(),
    ...byStatus.positive.values(),
  ];
}
export function nearby(
  groups: ReturnType<typeof markers>,
  x: number,
  y: number,
) {
  return groups
    .map((g) => ({ g, d: Math.hypot(g.x - x, g.y - y) }))
    .filter(({ d }) => d <= 12)
    .reverse()
    .sort((a, b) => a.d - b.d)
    .flatMap(({ g }) => g.rows);
}
