// Scene units only. The three illustrations do not share a geographic position.
export const sites = {
  coral: { x: 0, y: 1.55, z: 0 },
  hake: { x: -3, y: 8, z: -3 },
  squid: { x: 3, y: 16, z: -1 },
  salema: { x: 0, y: 4.15, z: -2 },
  wrasse: { x: -4, y: 2.55, z: 0 },
  grass: { x: 4, y: 1.28, z: 0 },
};
export type Site = keyof typeof sites;
export const inMeadow = (key: Site) =>
  key === "salema" || key === "wrasse" || key === "grass";
export type Direction = "w" | "a" | "s" | "d" | "q" | "e";
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

export class Swim {
  x = 0;
  y = 2.3;
  z = 9;
  yaw = 0;
  pitch = -0.08;
  held = new Set<Direction>();
  guide: Site | null = null;
  meadow: boolean;
  constructor(start: Site) {
    this.meadow = inMeadow(start);
    const target = sites[start];
    this.x = target.x;
    this.y = target.y + 0.75;
    this.z = target.z + 9;
  }
  stop() {
    this.held.clear();
    this.guide = null;
  }
  turn(dx: number, dy: number) {
    this.guide = null;
    this.yaw = wrap(this.yaw + dx);
    this.pitch = clamp(this.pitch + dy, -1.35, 1.35);
  }
  step(dt: number, instant = false) {
    if (this.guide) {
      const site = sites[this.guide];
      const dx = site.x - this.x,
        dy = site.y + 0.6 - this.y,
        dz = site.z + 5.9 - this.z;
      const distance = Math.hypot(dx, dy, dz);
      const fraction = instant
        ? 1
        : Math.min(1, (dt * 4.4) / Math.max(0.5, distance));
      this.x += dx * fraction;
      this.y += dy * fraction;
      this.z += dz * fraction;
      const turn = instant ? 1 : 1 - Math.exp(-dt * 5);
      this.yaw *= 1 - turn;
      this.pitch += (-0.1 - this.pitch) * turn;
      if (
        instant ||
        (distance < 0.05 &&
          Math.abs(this.yaw) + Math.abs(this.pitch + 0.1) < 0.05)
      )
        this.guide = null;
      return;
    }
    const axis = (a: Direction, b: Direction) =>
      Number(this.held.has(a)) - Number(this.held.has(b));
    const forward = axis("w", "s"),
      right = axis("d", "a"),
      up = axis("e", "q");
    const speed = (4.2 * dt) / Math.max(1, Math.hypot(forward, right, up));
    const travel = forward * Math.cos(this.pitch);
    const x =
      this.x +
      speed * (travel * Math.sin(this.yaw) + right * Math.cos(this.yaw));
    const z =
      this.z +
      speed * (-travel * Math.cos(this.yaw) + right * Math.sin(this.yaw));
    this.x = clamp(x, -5, 5);
    this.z = clamp(z, -5, 10);
    // The open channel above the reef has a higher floor at the rocky edges.
    const floor = this.meadow
      ? 0.72
      : 1.2 +
        Math.min(
          2.4,
          Math.max(0, Math.abs(this.x) - 1.65) * 1.5 + Math.max(0, 2 - this.z),
        );
    this.y = clamp(
      this.y + speed * (up + forward * Math.sin(this.pitch)),
      floor,
      this.meadow ? 7 : 19,
    );
  }
  encounter(stops: { kind: Site }[]) {
    let best: Site | null = null,
      angle = Infinity;
    for (const { kind } of stops) {
      const b = this.bearing(kind);
      const off = Math.hypot(b.horizontal, b.vertical);
      if (b.near && off < angle) {
        angle = off;
        best = kind;
      }
    }
    return best;
  }
  bearing(key: Site) {
    const p = sites[key];
    const dx = p.x - this.x,
      dy = p.y - this.y,
      dz = p.z - this.z;
    const distance = Math.hypot(dx, dy, dz);
    const horizontal = wrap(Math.atan2(dx, -dz) - this.yaw);
    const vertical = Math.atan2(dy, Math.hypot(dx, dz)) - this.pitch;
    return {
      distance,
      horizontal,
      vertical,
      near:
        distance <= 6.8 &&
        Math.abs(horizontal) < 0.55 &&
        Math.abs(vertical) < 0.46,
    };
  }
}
