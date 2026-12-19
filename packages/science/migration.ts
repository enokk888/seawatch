import { ramp } from "./trench";

export type Passage =
  "Distant call" | "Whale family" | "Silver vortex" | "Dolphin pod";
export const podStart = 34;
export function passage(t: number): Passage {
  return t < 5
    ? "Distant call"
    : t < 20
      ? "Whale family"
      : t < 28
        ? "Silver vortex"
        : "Dolphin pod";
}
// Local animation coordinates. The camera travels with the pod after the crossing.
export function whaleCourse(t: number, index: number) {
  const u = t - [0, 1.8, 3.8][index];
  const f = ramp(u, 4, 14);
  return {
    x: (u - 13) * 1.48,
    y: [0.6, 2.4, -1.1][index] + 0.42 * Math.sin(0.63 * u),
    z: -11 - 17 * (1 - f) - [0, 1, 6][index],
    yaw: -Math.atan2(
      10.2 * Math.max(0, (u - 4) / 10) * Math.max(0, 1 - (u - 4) / 10),
      1.48,
    ),
  };
}
// One dolphin rolls after a longer swim. The interval varies by dive.
export function rollTime(t: number, seed: number) {
  const elapsed = t - 42 - seed * 1.8;
  return elapsed < 0 ? -1 : elapsed % (28 + seed * 2);
}
export function dolphinCourse(t: number, i: number, seed: number) {
  const s = t - 28,
    a = 0.56 * s + i * 2.39 + seed;
  const side = i % 2 ? 1 : -1;
  const behind = 1 - ramp(s, 0, 6);
  // One outrider crosses the bow while the others hold staggered lanes.
  const crossing = i === 2 ? Math.sin(s * 0.54 + seed) : side;
  const x =
    crossing * (1.65 + 0.64 * Math.sin(a) + 0.21 * i) + 2.7 * side * behind;
  const y = 0.62 * Math.sin(1.38 * s + i * 2.42) + 0.45 * Math.cos(a) + 0.26;
  const z =
    -3.85 - i * 1.12 + 0.85 * Math.cos(0.74 * s + i) + behind * (6 + i * 0.6);
  return {
    x,
    y,
    z,
    yaw:
      Math.PI / 2 +
      (i === 2
        ? -0.72 * Math.cos(s * 0.54 + seed)
        : side * (0.38 + 0.29 * Math.cos(a))) -
      0.55 * side * behind,
    roll:
      0.18 * Math.sin(a) +
      (i === 2 ? 2 * Math.PI * ramp(rollTime(t, seed), 0, 2.4) : 0),
    pitch: 0.17 * Math.cos(1.38 * s + i * 2.42),
  };
}
export function callShape(t: number) {
  const echo = t > 6;
  const u = Math.min(
    1,
    Math.max(0, echo ? (t - 6.2) / 5.8 : (t - 0.15) / 4.85),
  );
  const arc = Math.sin(Math.PI * u);
  return {
    gain: arc * arc * (echo ? 0.13 : 0.21),
    hz: (echo ? 93 : 122) + 39 * arc - 29 * u + 2 * Math.sin(7 * t),
    side: echo ? -0.44 + 0.63 * u : -0.78 + 0.38 * u,
  };
}
