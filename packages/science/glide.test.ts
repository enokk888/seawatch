import { it, expect } from "vitest";
import { Glide, buoyancy } from "./glide";
import { Roam } from "./roam";
import { Swim } from "./swim";
import { cleft, illustratedDepth } from "./trench";

it("integrates acceleration, a quarter turn and release across different frame rates", () => {
  function trace(rate: number) {
    const g = new Glide(),
      keys = new Set(["w"]);
    let x = 0,
      z = 0;
    const advance = (yaw: number) => {
      for (let i = 0; i < rate; i++) {
        g.step(1 / rate, keys, yaw, 0, 3.45, false);
        x += g.dx;
        z += g.dz;
        expect(Math.abs(g.bank)).toBeLessThan(0.026);
      }
    };
    advance(0);
    const ahead = z;
    advance(Math.PI / 2);
    expect(z).toBeLessThan(ahead - 0.48);
    const turn = x;
    keys.clear();
    advance(-Math.PI / 2);
    expect(x - turn).toBeGreaterThan(0.8);
    expect(x - turn).toBeLessThan(0.87);
    expect(g.speed).toBeLessThan(0.02);
    return [x, z];
  }
  const reference = trace(120);
  for (const rate of [10, 30, 60]) {
    trace(rate).forEach((value, i) => {
      expect(value).toBeCloseTo(reference[i], 8);
    });
  }
});
it("brakes on reversal, limits steep combined strokes and never coasts on pause", () => {
  const g = new Glide();
  g.step(1, new Set(["e", "w"]), 0, 1.3, 3.45, false);
  expect(g.speed).toBeLessThanOrEqual(1);
  g.step(0.1, new Set(["q"]), 0, 0, 3.45, false);
  expect(g.dy).toBeGreaterThan(0);
  g.step(0.1, new Set(["q"]), 0, 0, 3.45, false);
  expect(g.dy).toBeLessThan(0);
  for (const p of [new Roam("kelp", 0), new Swim("hake")]) {
    const step = (still: boolean) =>
      p instanceof Roam ? p.step(0.12, [], still) : p.step(0.12, still);
    p.held.add("d");
    step(false);
    expect(p.glide.bank).toBeLessThan(0);
    p.held.clear();
    const x = p.x;
    step(true);
    step(false);
    expect(p.x).toBe(x);
    expect(p.glide.bank).toBe(0);
  }
  for (let i = 0; i < 300; i++)
    expect(Math.abs(buoyancy(i * 0.1, 0))).toBeLessThan(0.066);
});
it("draws level with the guide, permits a look around and resumes without teleporting", () => {
  const r = new Roam("lagoon", 0);
  r.follow();
  let last = r.guideZ;
  for (let i = 0; i < 240; i++) {
    r.step(1 / 60, []);
    expect(r.guideZ).toBeLessThan(last);
    last = r.guideZ;
  }
  expect(r.guideX - r.x).toBeGreaterThan(2.4);
  expect(r.z - r.guideZ).toBeLessThan(1.45);
  r.turn(-0.3, 0.12);
  const before = [r.x, r.y, r.z, r.yaw, r.pitch, r.guideZ];
  r.step(1, []);
  expect(r.canResume).toBe(true);
  r.follow();
  expect([r.x, r.y, r.z, r.yaw, r.pitch, r.guideZ]).toEqual(before);
  r.step(10, []);
  expect(r.near).toBe("Pearl grotto");
  expect(r.abreast).toBe(0);
  r.reset();
  expect(r.canResume).toBe(false);
});
it("can leave the current, dive inside the cleft and rejoin without crossing its walls", () => {
  const p = new Roam("lagoon", 1);
  p.z = -41;
  const rim = illustratedDepth("lagoon", p);
  p.start("q");
  p.step(8, []);
  p.stop();
  expect(illustratedDepth("lagoon", p) - rim).toBeGreaterThan(14);
  expect(p.y).toBeCloseTo(0.72 - cleft(p.x, 41));
  p.start("a");
  p.step(2, []);
  p.stop();
  expect(p.y).toBeGreaterThanOrEqual(0.72 - cleft(p.x, -p.z));
  expect(p.x).toBeGreaterThan(11);
  p.ride();
  p.step(1, []);
  expect(p.z).toBe(-41);
  p.step(15, []);
  expect(p.wreck?.label).toBe("The Marigold");
});
it("slows for an overhead look, levels off at the wreck and hands back control", () => {
  const p = new Roam("arctic", 1);
  p.z = -17;
  p.ride();
  let lowest = 0;
  for (let i = 0; i < 1200 && p.riding; i++) {
    const last = p.z;
    p.step(1 / 60, []);
    expect(p.y).toBeLessThanOrEqual(3.86);
    if (last < -35 && last > -39) {
      expect(last - p.z).toBeLessThan(0.042);
      lowest = Math.min(lowest, p.pitch);
    }
  }
  expect(lowest).toBeLessThan(-1);
  expect(p.z).toBe(-54);
  expect(Math.abs(p.pitch)).toBeLessThan(0.04);
  expect(p.speed).toBe(0);
});

it("keeps the guide clear of the camera as the current leaves each grotto", () => {
  for (let i = 0; i < 3; i++) {
    const r = new Roam("lagoon", i);
    r.follow();
    r.step(14, []);
    r.ride();
    let closest = Infinity;
    while (-r.z < 28 && r.riding) {
      r.step(1 / 60, []);
      closest = Math.min(closest, Math.hypot(r.guideX - r.x, r.guideZ - r.z));
    }
    expect(closest).toBeGreaterThan(3.7);
    expect(r.departure).toBe(1);
    r.reset();
    expect(r.guideX).toBe(r.origin);
  }
});
