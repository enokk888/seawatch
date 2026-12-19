import { tapes, passageClear } from "./lost";
import { clearFloor, fall, signal } from "./abyssal";
import { end, flow, blocked, reach, wreckAt, ramp } from "./trench";
import { Tide } from "./tide";
import type { Biome } from "./biomes";

export const passages = {
  lagoon: ["Pearl grotto", "Sunburst arch", "Orchid vault"],
  kelp: ["Amber hollow", "Jade passage", "Cathedral of gold"],
  arctic: ["Crystal throat", "Aurora hall", "Blue crevasse"],
  vents: ["Ember tunnel", "Sulphur gate", "Ruby furnace"],
  abyss: ["Whispering rift", "Ghost lanterns", "Violet eclipse"],
};
export const guides = {
  lagoon: "manta",
  kelp: "sea lion",
  arctic: "beluga",
  vents: "jelly",
  abyss: "jelly",
};
export const mouths = [3, 13, 23];
export const keys = ["w", "a", "s", "d", "e", "q"] as const;
export type Stroke = (typeof keys)[number];
const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(v, max));
export type Obstacle = { x: number; z: number; r: number; top: number };

// Scene units only. The three open channels line up with the grotto geometry.
export class Roam {
  frontier = false;
  lost = false;
  answered = false;
  guideTo(i: number) {
    this.stop();
    this.destination = tapes[i].d;
    this.riding = true;
  }
  private destination = 0;
  overlook() {
    this.stop();
    this.x = -6;
    this.y = 4.8;
    this.z = -21;
    this.yaw = 0.69;
    this.pitch = -0.22;
  }
  trace() {
    this.stop();
    this.destination = -this.z < fall - 0.1 ? fall : signal;
    this.riding = true;
  }
  midnight = false;
  migration?: number;
  offshore(time = 0) {
    this.stop();
    this.x = this.y = this.z = this.yaw = this.pitch = 0;
    this.migration = time;
  }
  x = 0;
  y = 2.3;
  z = 6;
  yaw = 0;
  pitch = 0;
  held = new Set<Stroke>();
  following = false;
  riding = false;
  private lane = 0;
  get zone() {
    return reach(-this.z);
  }
  get wreck() {
    return wreckAt(this.x, -this.z);
  }
  get beyond() {
    return -this.z >= 8;
  }
  ride() {
    this.stop();
    this.lane = mouths.reduce((a, b) =>
      Math.abs(a - this.x) < Math.abs(b - this.x) ? a : b,
    );
    this.riding = true;
  }
  travel = 0;
  speed = 0;
  private forward = 0;
  private side = 0;
  private lift = 0;
  constructor(
    readonly id: Biome["id"],
    readonly station: number,
    readonly tide = new Tide(),
  ) {
    this.reset();
  }
  revisit(i: number) {
    this.reset();
    this.z = i === 0 ? -54 : -103.5;
    this.x = 13;
    this.y = 2.65;
    this.yaw = i === 0 ? -0.69 : 0.83;
    this.tide.change(true);
  }
  get origin() {
    return mouths[this.station];
  }
  get near() {
    const i = mouths.findIndex((x) => Math.abs(x - this.x) < 2.35);
    return i >= 0 && this.z <= -8 && this.z >= -15 && this.y < 3.65
      ? passages[this.id][i]
      : "";
  }
  get guideZ() {
    return 1.4 - this.travel;
  }
  reset() {
    if (this.frontier) {
      this.stop();
      this.x = this.z = this.yaw = this.pitch = 0;
      this.y = 2.1;
      if (this.lost) {
        this.x = -5.7;
        this.y = 4.5;
        this.yaw = 0.54;
        this.pitch = -0.085;
      }
      return;
    }
    if (this.migration !== undefined) {
      this.offshore(this.migration);
      return;
    }
    this.stop();
    this.x = this.origin;
    this.y = 2.3;
    this.z = 6;
    this.yaw = this.pitch = this.travel = 0;
  }
  stop() {
    this.held.clear();
    this.riding = false;
    this.following = false;
    this.forward = this.side = this.lift = this.speed = 0;
  }
  turn(dx: number, dy: number) {
    this.riding = false;
    this.following = false;
    this.yaw += dx;
    this.pitch = clamp(this.pitch + dy, -1.34, 1.34);
  }
  start(k: Stroke) {
    this.riding = false;
    this.following = false;
    this.held.add(k);
  }
  private clear(x: number, y: number, z: number, rocks: Obstacle[]) {
    if (blocked(x, y, -z)) return false;
    if (z < -4.95 && z > -16.05) {
      for (const center of mouths) {
        const d = Math.abs(x - center);
        if (d < 4.45 && (d > 2.1 || y > 3.32 - 0.21 * d * d)) return false;
      }
    }
    return !rocks.some(
      (r) =>
        y < r.top + 0.24 && (x - r.x) ** 2 + (z - r.z) ** 2 < (r.r + 0.17) ** 2,
    );
  }
  step(seconds: number, rocks: Obstacle[]) {
    // Short substeps keep collision and drag stable even on slow renderers.
    for (let left = seconds; left > 1e-8; left -= 1 / 60) {
      const dt = Math.min(left, 1 / 60);
      if (this.frontier && this.riding) {
        const k = 1 - Math.exp(-dt * 3);
        this.yaw -= k * Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw));
        this.pitch += k * (-0.055 - this.pitch);
        this.x *= 1 - k;
        this.y += (2.1 - this.y) * k;
        const remaining = this.destination + this.z;
        this.speed = Math.min(1, Math.abs(remaining) * 0.75);
        this.z -= Math.sign(remaining) * dt * 4.4 * this.speed;
        if (
          Math.abs(remaining) < 0.015 &&
          (!this.lost ||
            Math.abs(this.x) +
              Math.abs(this.y - 2.1) +
              Math.abs(Math.sin(this.yaw / 2)) <
              0.055)
        ) {
          this.z = -this.destination;
          this.stop();
        }
        continue;
      }
      if (this.riding) {
        const d = -this.z;
        const next = Math.min(end, d + dt * 4.25);
        const lane = this.lane + (13 - this.lane) * ramp(next, 18, 38);
        const target = next < 65 ? 8.1 : 17.9;
        const bearing = Math.atan2(
          target - 13,
          Math.max(3, (next < 65 ? 60 : 108) - next),
        );
        const look =
          ramp(next, 45, 54) * (1 - ramp(next, 55, 59)) +
          ramp(next, 93, 102) * (1 - ramp(next, 104, 107));
        const k = 1 - Math.exp(-dt * 3);
        const yaw = bearing * look;
        const pitch =
          -0.39 * (ramp(next, 28, 34) - ramp(next, 44, 51)) -
          0.27 * (ramp(next, 83, 90) - ramp(next, 96, 102));
        this.yaw +=
          k * Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw));
        this.pitch += k * (pitch - this.pitch);
        const x = this.x + (lane - this.x) * k;
        const y = this.y + (2.6 + 0.24 * Math.sin(d * 0.3) - this.y) * k;
        if (this.clear(x, this.y, this.z, rocks)) this.x = x;
        if (this.clear(this.x, y, this.z, rocks)) this.y = y;
        if (!this.clear(this.x, this.y, -next, rocks)) {
          this.stop();
          continue;
        }
        this.z = -next;
        this.speed = 1;
        if (
          next >= end ||
          (d < 54 && next >= 54) ||
          (d < 103.5 && next >= 103.5)
        )
          this.stop();
        continue;
      }
      if (this.following) {
        this.travel = Math.min(
          16.1,
          this.travel +
            dt *
              Math.min(
                1.95,
                0.42 + this.travel * 2,
                0.4 + (16.1 - this.travel) * 1.6,
              ),
        );
        this.z = 6 - this.travel;
        this.x = this.origin + 0.34 * Math.sin(this.travel * 0.65);
        this.y = 2.3 + 0.22 * Math.sin(this.travel * 0.53);
        this.yaw = -0.07 * Math.sin(this.travel * 0.65);
        this.pitch = -0.065;
        this.speed = 1;
        if (this.travel >= 16.1) this.stop();
        continue;
      }
      const axis = (a: Stroke, b: Stroke) =>
        Number(this.held.has(a)) - Number(this.held.has(b));
      const f = axis("w", "s"),
        s = axis("d", "a"),
        l = axis("e", "q");
      const gain = 3.45 / Math.max(1, Math.hypot(f, s, l));
      const blend = 1 - Math.exp(-dt * 10);
      this.forward += (f * gain - this.forward) * blend;
      this.side += (s * gain - this.side) * blend;
      this.lift += (l * gain - this.lift) * blend;
      this.speed = Math.hypot(this.forward, this.side, this.lift) / 3.45;
      if (this.speed < 0.001) {
        this.speed = 0;
        continue;
      }
      const u = Math.sin(this.yaw),
        v = Math.cos(this.yaw),
        h = this.forward * Math.cos(this.pitch);
      if (this.frontier) {
        const x = clamp(this.x + dt * (u * h + v * this.side), -6, 6);
        const z = clamp(this.z + dt * (-v * h + u * this.side), -62, 3);
        const y = clamp(
          this.y + dt * (this.lift + this.forward * Math.sin(this.pitch)),
          0.7,
          7,
        );
        const clear = this.lost ? passageClear : clearFloor;
        if (clear(x, this.y, -this.z)) this.x = x;
        if (clear(this.x, y, -this.z)) this.y = y;
        if (clear(this.x, this.y, -z)) this.z = z;
        continue;
      }
      if (this.migration !== undefined) {
        this.x = clamp(this.x + dt * (u * h + v * this.side), -7, 7);
        this.z = clamp(this.z + dt * (-v * h + u * this.side), -5, 6);
        this.y = clamp(
          this.y + dt * (this.lift + this.forward * Math.sin(this.pitch)),
          -4,
          4,
        );
        continue;
      }
      const x = clamp(this.x + dt * (u * h + v * this.side), -5, 28);
      const z = clamp(
        this.z +
          dt *
            (-v * h +
              u * this.side -
              flow(-this.z) *
                (1 +
                  0.24 * Math.sin(this.tide.offset + this.tide.time * 0.12)) *
                Math.abs(this.forward)),
        -end,
        8,
      );
      const y = clamp(
        this.y + dt * (this.lift + this.forward * Math.sin(this.pitch)),
        0.72,
        this.id === "arctic" ? 3.86 : 5.7,
      );
      if (this.clear(x, this.y, this.z, rocks)) this.x = x;
      if (this.clear(this.x, y, this.z, rocks)) this.y = y;
      if (this.clear(this.x, this.y, z, rocks)) this.z = z;
      // Keep the guide ahead of a swimmer who elects to follow by hand.
      if (Math.abs(this.x - this.origin) < 2.4)
        this.travel = Math.max(this.travel, Math.min(19, 5.25 - this.z));
    }
  }
}
