import type { Occurrence, Species } from "../contracts/life";
export const pigments = {
  Animals: "#ffaf70",
  "Plants & algae": "#a2ed8b",
  Plankton: "#ccacff",
  Sponges: "#ffd765",
  Corals: "#ff7b82",
};
export const sites = {
  world: {
    title: "World ocean",
    bounds: [-180, -90, 180, 90],
    provider: "GEBCO",
    ocean: "Global atlas",
  },
  lion: {
    title: "Gulf of Lion",
    bounds: [3, 42.2, 4, 42.8],
    provider: "OBIS",
    ocean: "Mediterranean Sea",
  },
  monterey: {
    title: "Monterey Bay",
    bounds: [-122.5, 36.4, -121.65, 37],
    provider: "NOAA",
    ocean: "North Pacific",
  },
} as const;
export type Site = keyof typeof sites;
export const regions = ["lion", "monterey"] as const;
export const match = (t: Species, q: string) =>
  [t.name, t.label, t.family, t.clade, ...t.aliases].some((s) =>
    s.toLowerCase().includes(q.trim().toLowerCase()),
  );
export function range(values: (number | null)[], suffix = "") {
  const valid = values.filter((v): v is number => v !== null);
  if (!valid.length) return "Unknown";
  const a = Math.min(...valid),
    b = Math.max(...valid);
  return (a === b ? String(a) : `${a}–${b}`) + suffix;
}
export function eventKey(r: Occurrence) {
  return r.event.trim() && !/^(unknown|na|n\/a|-999|0)$/i.test(r.event.trim())
    ? JSON.stringify([r.source, r.event])
    : null;
}
export function cooccurring(rows: Occurrence[], selected: number) {
  const events = new Set<string>();
  for (const r of rows) {
    const key = eventKey(r);
    if (r.taxon === selected && key) events.add(key);
  }
  const shared = new Map<number, Set<string>>();
  for (const r of rows) {
    const key = eventKey(r);
    if (r.taxon === selected || !key || !events.has(key)) continue;
    if (!shared.has(r.taxon)) shared.set(r.taxon, new Set());
    shared.get(r.taxon)?.add(key);
  }
  return [...shared]
    .map(([id, keys]) => ({ id, count: keys.size }))
    .sort((a, b) => b.count - a.count);
}
export function globePixel(x: number, y: number, lon: number, lat: number) {
  const z2 = 1 - x * x - y * y;
  if (z2 < 0) return null;
  const rad = Math.PI / 180,
    z = Math.sqrt(z2),
    c = Math.cos(lat * rad),
    s = Math.sin(lat * rad);
  return [
    ((lon + Math.atan2(x, z * c - y * s) / rad + 540) % 360) - 180,
    Math.asin(Math.max(-1, Math.min(1, y * c + z * s))) / rad,
  ];
}

export function projectGlobe(
  lon: number,
  lat: number,
  originLon: number,
  originLat: number,
) {
  const r = Math.PI / 180,
    delta = (lon - originLon) * r,
    s = Math.sin(lat * r),
    c = Math.cos(lat * r),
    u = Math.sin(originLat * r),
    v = Math.cos(originLat * r);
  if (s * u + c * v * Math.cos(delta) < 0) return null;
  return [c * Math.sin(delta), s * v - c * u * Math.cos(delta)];
}
