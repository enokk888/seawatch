// Artistic choreography in scene units. These are not measured animal traits.
import { sites, type Site } from "./swim";

type Swimmer = Exclude<Site, "coral" | "grass">;
type Point = { x: number; y: number; z: number };
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const traits = {
  squid: { interest: 0.65, alarm: 1, shelter: 1, seed: 871 },
  hake: { interest: 0.34, alarm: 0.78, shelter: -0.5, seed: 309 },
  wrasse: { interest: 1, alarm: 0.52, shelter: -1, seed: 462 },
  salema: { interest: 0.5, alarm: 0.65, shelter: 0.6, seed: 72 },
};

export type Observer = {
  eye: Point;
  forward: Point;
  torch: boolean;
  swim: boolean;
  inspecting: boolean;
};

// All fish share a view of the diver. In the dock scale distance by zoom,
// independent of the extra camera setback needed to frame a narrow phone.
export function observer(
  eye: Point,
  forward: Point,
  torch: boolean,
  swim: boolean,
  inspecting: boolean,
  focus: Site,
  zoom: number,
): Observer {
  if (swim) return { eye, forward, torch, swim, inspecting };
  const p = sites[focus];
  const distance = 7.6 / zoom;
  return {
    eye: {
      x: p.x - forward.x * distance,
      y: p.y - forward.y * distance,
      z: p.z - forward.z * distance,
    },
    forward,
    torch,
    swim,
    inspecting,
  };
}

function exposure(view: Observer, p: Point) {
  const dx = view.eye.x - p.x,
    dy = view.eye.y - p.y,
    dz = view.eye.z - p.z;
  const distance = Math.hypot(dx, dy, dz);
  const r = 1 / Math.max(distance, 0.01);
  const cosine =
    -(dx * view.forward.x + dy * view.forward.y + dz * view.forward.z) * r;
  const beam = view.torch
    ? clamp((cosine - 0.79) / 0.18) * clamp((14 - distance) / 5)
    : 0;
  return { distance, beam, x: dx * r, y: dy * r, z: dz * r };
}

export class AnimalResponse {
  x = 0;
  y = 0;
  z = 0;
  turn = 0;
  bank = 0;
  beat = 0;
  alarm = 0;
  interest = 0;
  private light?: number;
  private distance?: number;
  private lastEye?: Point;
  private still = 0;
  private wait = 0;
  private glance = 0;
  private cooldown = 0;
  private seed: number;
  private key: Swimmer;
  constructor(key: Swimmer, variation = 0) {
    this.key = key;
    this.seed = traits[key].seed ^ variation;
  }
  private random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  step(view: Observer, dt: number) {
    if (dt <= 0) return;
    const key = this.key,
      trait = traits[key];
    const a = exposure(view, sites[key]);
    const speed = ((this.distance ?? a.distance) - a.distance) / dt;
    const flash = a.beam - (this.light ?? a.beam);
    // Compare with recent illumination so sweeping the beam at high frame
    // rates has the same effect as a single switch-on.
    this.light = a.beam - flash * Math.exp(-dt * 5);
    const prev = this.lastEye ?? view.eye;
    const movement =
      Math.hypot(
        view.eye.x - prev.x,
        view.eye.y - prev.y,
        view.eye.z - prev.z,
      ) / dt;
    this.lastEye = { x: view.eye.x, y: view.eye.y, z: view.eye.z };
    this.distance = a.distance;
    this.cooldown -= dt;
    const near = clamp((4.8 - a.distance) / 2.3);
    const rush = clamp((speed - 1.6) / 2.4) * clamp((7.1 - a.distance) / 2.6);
    if (this.cooldown <= 0 && (flash > 0.35 || rush > 0.45)) {
      this.alarm = trait.alarm * (0.86 + 0.14 * this.random());
      this.cooldown = 2.4 + this.random() * 1.7;
    }
    this.alarm = Math.max(
      near,
      this.alarm * Math.exp(-dt * (key === "squid" ? 0.73 : 1.04)),
    );
    this.still = movement > 0.58 || this.alarm > 0.23 ? 0 : this.still + dt;
    this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = 1.8 + this.random() * 3.8;
      this.glance = this.random() * 2 - 1;
    }
    const notice =
      clamp((11 - a.distance) / 3) * clamp((this.still - 0.65) / 1.9);
    const curious =
      notice *
      trait.interest *
      (0.82 + 0.18 * this.glance) *
      (key === "squid" ? 1 - 0.72 * a.beam : 0.54 + 0.46 * a.beam);
    this.interest +=
      (curious - this.interest) * ease(this.alarm > 0.2 ? 6 : 1.6, dt);

    const flee = this.alarm;
    const reach =
      this.interest * (key === "squid" && !view.swim ? 0.76 : 1.48) -
      flee * (key === "squid" ? 3.4 : 2.1);
    // A side step keeps the channel open even on a head-on encounter.
    const side = (key === "squid" ? 1 : -1) * flee * (view.swim ? 2.45 : 0.97);
    const weight = view.inspecting ? 0.08 : 1;
    const follow = ease(2.2 + flee * 6, dt);
    const lateral = this.glance * 0.34 * notice;
    this.x += ((a.x * reach + side + lateral) * weight - this.x) * follow;
    this.y +=
      ((a.y * reach +
        trait.shelter * flee * 0.64 +
        this.glance * 0.16 * notice) *
        weight -
        this.y) *
      follow;
    this.z += (a.z * reach * weight - this.z) * follow;
    const face = key === "squid" ? 1 : -1;
    const yaw =
      (this.interest * (key === "squid" ? 0.5 : 0.89) + face * flee * 0.94) *
        a.z +
      this.glance * 0.28 * notice;
    this.turn += (weight * yaw - this.turn) * ease(3.2 + flee * 8, dt);
    this.bank +=
      (weight * (0.27 * flee * trait.shelter - 0.14 * this.interest) -
        this.bank) *
      follow;
    this.beat += dt * (flee * 9 + this.interest * 1.7);
  }
}

// A passing disturbance spreads along adjacent lanes. Read last frame's
// pressure for every neighbour before committing this frame's response.
export class School {
  private wave: Float32Array;
  private next: Float32Array;
  private lit: Float32Array;
  private pulse: Float32Array;
  constructor(count: number) {
    this.wave = new Float32Array(count);
    this.next = new Float32Array(count);
    this.pulse = new Float32Array(count);
    this.lit = new Float32Array(count).fill(-1);
  }
  offset(i: number, p: Point, view: Observer, dt: number) {
    const a = exposure(view, p);
    const lane = i % 6;
    const neighbour = Math.max(
      this.wave[i - 6] ?? 0,
      this.wave[i + 6] ?? 0,
      lane > 0 ? this.wave[i - 1] : 0,
      lane < 5 ? (this.wave[i + 1] ?? 0) : 0,
    );
    if (dt > 0) {
      const change = this.lit[i] < 0 ? 0 : a.beam - this.lit[i];
      this.lit[i] = a.beam - change * Math.exp(-dt * 5);
      this.pulse[i] = change > 0.32 ? 1 : this.pulse[i] * Math.exp(-dt * 2.7);
    }
    const pressure = Math.max(
      clamp((5.7 - a.distance) / 3),
      this.pulse[i],
      neighbour * 0.72,
    );
    const prev = this.wave[i];
    // The decay also has to dissipate the signal fed back from neighbours.
    const wave = prev + (pressure - prev) * ease(pressure > prev ? 6 : 4, dt);
    this.next[i] = wave;
    const side = lane < 3 ? -1 : 1;
    return {
      x: wave * (side * 1.42 - a.x * 1.9),
      y: wave * (side * 0.85 - a.y),
      z: -wave * a.z * 1.7,
      turn: wave * side * 0.8,
      wave,
    };
  }
  commit() {
    [this.wave, this.next] = [this.next, this.wave];
  }
}
