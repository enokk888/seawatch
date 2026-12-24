// An invented transect in local scene units. Positive distance runs down the -Z axis.
export const reaches = [
  { at: 16, label: "Ribbon forest", habitat: "kelp" },
  { at: 34, label: "Lantern canyon", habitat: "abyss" },
  { at: 50, label: "Anchor sound", habitat: "abyss" },
  { at: 69, label: "Chimney gardens", habitat: "vents" },
  { at: 91, label: "Midnight ridge", habitat: "abyss" },
] as const;
export const wrecks = [
  { label: "The Marigold", x: 8.1, d: 60, size: 1 },
  { label: "The Petrel", x: 17.9, d: 108, size: 0.78 },
];
export const end = 119;
export function ramp(d: number, a: number, b: number) {
  const f = Math.max(0, Math.min(1, (d - a) / (b - a)));
  return f * f * (3 - 2 * f);
}
export function floorAt(d: number) {
  return -8 * ramp(d, 33, 51) - 4 * ramp(d, 88, 102);
}
// Lantern canyon is cut below the reference route. A free swimmer can
// descend inside the cleft while the guided path stays above its rim.
export function cleft(x: number, d: number) {
  if (d <= 33 || d >= 51) return 0;
  const centre = 13 + 0.52 * Math.sin(d * 0.68);
  const width = 3.45 + 0.32 * Math.cos(d * 0.93);
  return (
    15 *
    ramp(d, 33, 39) *
    (1 - ramp(d, 45, 51)) *
    (1 - ramp(Math.abs(x - centre), 0.88, width))
  );
}
// Illustrated coordinates, shared by the water plane and the swim gauge.
export const entryDepth = {
  lagoon: 8,
  kelp: 13,
  arctic: 6,
  vents: 2510,
  abyss: 4350,
};
export function illustratedDepth(
  id: keyof typeof entryDepth,
  pose?: { y: number; z: number; frontier?: boolean; migration?: number },
) {
  if (!pose) return entryDepth[id];
  const floor =
    pose.frontier || pose.migration !== undefined ? 0 : floorAt(-pose.z);
  return Math.max(0, Math.round(entryDepth[id] + 2.3 - pose.y - floor));
}
export function reach(d: number) {
  for (let i = reaches.length - 1; i >= 0; i--)
    if (d >= reaches[i].at) return reaches[i];
}
export function wreckAt(x: number, d: number) {
  return wrecks.find(
    (w) => Math.hypot((w.x - x) * 0.78, w.d - d) < 8.6 * w.size,
  );
}
export function blocked(x: number, y: number, d: number) {
  return wrecks.some((w) => {
    const a = (x - w.x) / w.size,
      b = (d - w.d) / w.size;
    return (
      (Math.abs(a) < 4.4 &&
        Math.abs(b) < 1.9 &&
        y < (Math.abs(a + 1.6) < 1.65 ? 4.7 : 2.7) * w.size) ||
      (Math.abs(a - 1) < 0.45 && Math.abs(b) < 0.5)
    );
  });
}
export function flow(d: number) {
  return (
    ramp(d, 17, 25) *
    (1 - ramp(d, 111, end)) *
    (0.32 + 0.17 * Math.sin(d * 0.24))
  );
}
