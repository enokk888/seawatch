import { ramp, wrecks } from "./trench";
import type { Chapter } from "./diary";

export const residents = ["a curious octopus", "a moonlit jelly bloom"];
export type Memory = { visits: number; seen: boolean; quiet: number };
export function remember(
  chapters: Chapter[],
  active: string,
  synthetic: boolean,
) {
  return wrecks.map((w, i) => {
    let seen = false;
    let visits = 0,
      quiet = 0;
    for (const c of chapters) {
      if (c.synthetic !== synthetic) continue;
      if (
        !c.entries.some(
          (e) =>
            e.kind === "discovery" &&
            e.region === "Illustrated passage" &&
            e.label === w.label,
        )
      )
        continue;
      seen = true;
      if (c.id === active) continue;
      visits++;
      if (
        c.entries.some((e) => e.kind === "moment" && e.label === residents[i])
      )
        quiet++;
    }
    return { visits, quiet, seen };
  });
}
// One simulated day lasts four minutes of active free swimming.
export class Tide {
  fixedLight?: string;
  setLight(sun?: { time: number; label: string }) {
    this.fixedLight = sun?.label;
    this.time = sun?.time ?? 0;
    this.calm = 0;
  }
  time = 0;
  calm = 0;
  private last = -1;
  constructor(
    readonly seed = 0,
    readonly memory: Memory[] = wrecks.map(() => ({
      visits: 0,
      quiet: 0,
      seen: false,
    })),
  ) {}
  get phase() {
    const s = this.time;
    return s < 42 || s >= 222
      ? "Day"
      : s < 78
        ? "Dusk"
        : s < 162
          ? "Night"
          : "Dawn";
  }
  get darkness() {
    return ramp(this.time, 42, 78) - ramp(this.time, 162, 222);
  }
  get late() {
    return this.time >= 42 && this.time < 162;
  }
  get offset() {
    return this.seed * 6.283;
  }
  change(night: boolean) {
    this.fixedLight = undefined;
    this.time = night ? 100 : 0;
    this.calm = 0;
  }
  advance(
    dt: number,
    index: number,
    lit: boolean,
    speed: number,
    stillFrame: boolean,
  ) {
    if (!this.fixedLight) this.time = (this.time + dt) % 240;
    if (index !== this.last) {
      this.calm = 0;
      this.last = index;
    }
    const m = this.memory[index];
    const shy = !m || lit || speed > 0.22 || this.darkness < 0.8;
    const patience =
      5.5 +
      this.seed * 2 -
      Math.min(3, (m?.quiet ?? 0) * 1.3 + (m?.visits ?? 0) * 0.35);
    if (stillFrame) this.calm = shy ? 0 : 1;
    else
      this.calm = Math.max(
        0,
        Math.min(1, this.calm + dt * (shy ? -1.35 : 1 / patience)),
      );
  }
}
