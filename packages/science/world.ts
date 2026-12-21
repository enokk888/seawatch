export type Position = { lon: number; lat: number };
export const wrap = (v: number) => (((v % 360) + 540) % 360) - 180;
export const clampLat = (v: number) => Math.min(90, Math.max(-90, v));
export const sources: Record<number, string> = {
  0: "Land",
  10: "Single beam",
  11: "Multibeam",
  12: "Seismic",
  13: "Isolated sounding",
  14: "Chart sounding",
  15: "Lidar",
  16: "Optical",
  17: "Combined measurements",
  40: "Gravity-guided interpolation",
  41: "Interpolation",
  42: "Chart contours",
  43: "Electronic chart contours",
  44: "Measured and derived grid",
  45: "Airborne gravity",
  46: "Grounded iceberg",
  47: "Grounded float",
  48: "Animal-borne logger",
  70: "Mixed source grid",
  71: "Unknown source",
  72: "Steering point",
};
const width = 1440,
  height = 720,
  offset = 30.5 / 240;
export function decodeGrid(buffer: ArrayBuffer) {
  const count = width * height;
  if (buffer.byteLength !== count * 3)
    throw Error("Invalid global grid length");
  const data = new DataView(buffer);
  const z = new Int16Array(count),
    tid = new Uint8Array(buffer, 2 * count);
  for (let i = 0; i < count; i++) {
    z[i] = data.getInt16(i * 2, true);
    if (z[i] < -12000 || z[i] > 9000 || !Object.hasOwn(sources, tid[i]))
      throw Error("Invalid global sample");
  }
  return { z, tid };
}
export type Grid = ReturnType<typeof decodeGrid>;
export function sample(grid: Grid, p: Position) {
  const col = (Math.round((wrap(p.lon) + 180 - offset) * 4) + width) % width;
  const row = Math.min(
    height - 1,
    Math.max(0, Math.round((p.lat + 90 - offset) * 4)),
  );
  const i = row * width + col;
  return {
    lon: col / 4 - 180 + offset,
    lat: row / 4 - 90 + offset,
    elevation: grid.z[i],
    tid: grid.tid[i],
  };
}
// Local east/north angular offsets. Rotate a unit vector to the target, including at the poles.
export function destination(center: Position, east: number, north: number) {
  const rad = Math.PI / 180,
    dist = Math.hypot(east, north);
  if (!dist) return center;
  const a = center.lat * rad,
    scale = Math.sin(dist * rad) / dist,
    c = Math.cos(dist * rad);
  const x = c * Math.cos(a) - north * scale * Math.sin(a),
    y = east * scale,
    z = c * Math.sin(a) + north * scale * Math.cos(a);
  return {
    lon: wrap(center.lon + Math.atan2(y, x) / rad),
    lat: Math.atan2(z, Math.hypot(x, y)) / rad,
  };
}
export function coordinate(text: string): Position | null {
  const match = text
    .trim()
    .match(/^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const lat = Number(match[1]),
    lon = Number(match[2]);
  return Math.abs(lon) <= 180 && Math.abs(lat) <= 90
    ? { lat, lon: wrap(lon) }
    : null;
}
export function formatPoint(p: Position) {
  return (
    Math.abs(p.lat).toFixed(3) +
    (p.lat < 0 ? "° S" : "° N") +
    " · " +
    Math.abs(p.lon).toFixed(3) +
    (p.lon < 0 ? "° W" : "° E")
  );
}
export type Vertex = { x: number; y: number; h: number };
export function contour(triangle: Vertex[], level: number) {
  const line = [];
  for (let i = 0; i < 3; i++) {
    const a = triangle[i],
      b = triangle[(i + 1) % 3];
    if (a.h < level === b.h < level) continue;
    const t = (level - a.h) / (b.h - a.h);
    line.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
  }
  return line;
}
