import { expect, it } from "vitest";
import { Roam, passages } from "./roam";
import { biomes } from "./biomes";
it("reaches fifteen distinct chambers and hands control back", () => {
  const found = new Set<string>();
  for (const { id } of biomes)
    for (let i = 0; i < 3; i++) {
      const r = new Roam(id, i);
      r.following = true;
      r.step(14, []);
      expect(r.following).toBe(false);
      expect(r.near).toBe(passages[id][i]);
      found.add(r.near);
      r.start("d");
      r.step(3, []);
      expect(r.x - r.origin).toBeLessThanOrEqual(2.1);
      r.stop();
      r.start("s");
      r.step(4, []);
      expect(r.near).toBe("");
    }
  expect(found.size).toBe(15);
});
it("respects obstacles, ice, looking direction and interrupted movement", () => {
  const r = new Roam("arctic", 0);
  r.start("w");
  r.step(3, [{ x: 3, z: 2, r: 0.8, top: 4 }]);
  expect(r.z).toBeCloseTo(3, 1);
  r.stop();
  r.turn(Math.PI / 2, 0);
  r.start("w");
  r.start("e");
  r.step(2, []);
  expect(r.x).toBeGreaterThan(7);
  expect(r.y).toBe(3.86);
  r.reset();
  r.following = true;
  r.step(2, []);
  r.turn(1, 0);
  const before = r.z;
  r.step(3, []);
  expect(r.z).toBe(before);
});

it("rides from every channel to two different wrecks and returns upstream", async () => {
  const { Scene, Mesh } = await import("three");
  const { transect } = await import("../../apps/web/src/journey/transect");
  const { end, wrecks } = await import("./trench");
  const obstacles: import("./roam").Obstacle[] = [];
  const scene = new Scene();
  const render = transect(scene, obstacles);
  render(54, 0);
  let floors = 0;
  scene.traverse((obj) => {
    if (obj instanceof Mesh && obj.geometry.type === "PlaneGeometry") {
      floors++;
      const normals = obj.geometry.getAttribute("normal");
      for (let i = 0; i < normals.count; i++)
        if (normals.getY(i) <= 0) throw Error("Inverted bed");
    }
  });
  expect(floors).toBe(6);
  for (let station = 0; station < 3; station++) {
    const r = new Roam("lagoon", station);
    r.following = true;
    r.step(14, obstacles);
    for (const w of wrecks) {
      r.ride();
      r.step(20, obstacles);
      expect(r.wreck?.label).toBe(w.label);
      expect(r.riding).toBe(false);
    }
    r.ride();
    r.step(10, obstacles);
    expect(r.z).toBe(-end);
    r.turn(Math.PI - r.yaw, -r.pitch);
    r.start("w");
    r.step(70, obstacles);
    expect(r.z).toBe(8);
  }
});
it("lets the swimmer take control without moving through a wreck or drifting on pause", () => {
  const r = new Roam("kelp", 1);
  r.ride();
  r.step(8, []);
  r.turn(0.2, 0);
  expect(r.riding).toBe(false);
  const z = r.z;
  r.step(1, []);
  expect(r.z).toBe(z);
  r.x = 8;
  r.z = -52;
  r.y = 1.5;
  r.yaw = r.pitch = 0;
  r.start("w");
  r.step(5, []);
  expect(r.z).toBeGreaterThan(-59);
  expect(r.wreck?.label).toBe("The Marigold");
});
