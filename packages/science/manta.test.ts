import * as T from "three";
import { expect, it } from "vitest";
import { mantaDisc, mantaCourse } from "../../apps/web/src/journey/manta";
import { creatures } from "../../apps/web/src/journey/biomeLife";
import { Roam } from "./roam";
import { biomes } from "./biomes";
import { orbitExit } from "../../apps/web/src/journey/orbitExit";

it("keeps a closed disc with opposing edge directions and a stable face through repeated strokes", () => {
  const { mesh, stroke } = mantaDisc();
  const edges = new Set<number>();
  const indices = mesh.index?.array ?? [];
  const { position, normal, mantle } = mesh.attributes;
  expect(indices.length).toBeGreaterThan(0);
  for (let i = 0; i < indices.length; i++) {
    const a = indices[i],
      b = indices[i % 3 === 2 ? i - 2 : i + 1];
    if (!edges.delete(b * position.count + a))
      edges.add(a * position.count + b);
  }
  expect(edges.size).toBe(0);
  const face =
    Array.from(mantle.array).findIndex(
      (_, i) => i % 3 === 0 && mantle.getX(i / 3) === 0,
    ) / 3;
  const before = position.array.slice();
  const heights = [];
  for (const t of [0, 0.6, 1.3, 1.95, 2.4, 4.7, 38, 4800]) {
    stroke(t);
    expect(position.getZ(face)).toBeCloseTo(1.04);
    expect(position.getY(face)).toBeCloseTo(0);
    expect(normal.getZ(face)).toBeGreaterThan(0.9);
    expect(normal.getY(face + 8)).toBeGreaterThan(0.9);
    heights.push(position.getY(0));
    // Average opposite points to recover each section's neutral axis.
    let x = 0,
      y = 0;
    for (let i = 1; i <= 40; i++) {
      const j = face + i * 32,
        k = i === 40 ? j : j + 16;
      const nextX = (position.getX(j) + position.getX(k)) / 2;
      const nextY = (position.getY(j) + position.getY(k)) / 2;
      expect(Math.hypot(nextX - x, nextY - y)).toBeCloseTo(0.06, 5);
      x = nextX;
      y = nextY;
    }
  }
  expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(1.2);
  stroke(0);
  expect(position.array).toEqual(before);
});

it.each([390 / 844, 1280 / 800])(
  "frames the opening pass at aspect %f and leads away on follow",
  (aspect) => {
    const pass = mantaCourse();
    const camera = new T.PerspectiveCamera(
      aspect < 1 ? 78 : 65,
      aspect,
      0.08,
      65,
    );
    camera.position.set(0, 2.3, 6);
    camera.updateMatrixWorld();
    const { mesh, stroke } = mantaDisc();
    const p = mesh.attributes.position;
    const ray = new T.Object3D();
    const v = new T.Vector3();
    let extent = 0;
    for (let i = 0; i <= 30; i++) {
      const t = i * 0.1;
      stroke(t);
      const pose = pass(t, 0, aspect);
      ray.position.set(pose.x, pose.y, 1.4 + pose.z);
      ray.scale.setScalar(pose.scale);
      ray.rotation.set(pose.pitch, pose.yaw, pose.roll, "YXZ");
      ray.updateMatrix();
      for (let j = 0; j < p.count; j++) {
        v.fromBufferAttribute(p, j).applyMatrix4(ray.matrix).project(camera);
        extent = Math.max(extent, Math.abs(v.x));
      }
    }
    expect(extent).toBeLessThan(1);
    expect(Math.cos(pass(0, 0, aspect).yaw)).toBeGreaterThan(0.9);
    expect(Math.cos(pass(9, 0, aspect).yaw)).toBeLessThan(-0.9);
    expect(Math.cos(pass(17, 0, aspect).yaw)).toBeGreaterThan(0.9);
    const end = pass(17, 4, aspect);
    expect(Math.cos(end.yaw)).toBeLessThan(-0.95);
    expect(pass(17, 4, aspect)).toEqual(end);
  },
);

it("latches a single exit across the angular seam even after hundreds of laps", () => {
  const course = orbitExit((t) => t, Math.PI);
  const start = Math.PI * 2000 - 0.01;
  const turn = course(start, 0.1);
  expect(course(start + 0.2, 0.4).exit).toEqual(turn.exit);
  expect(course(start + 5, 0.4).u).toBe(1);
  expect(course(start + 5, 0).u).toBe(0);
});

it.each(biomes.filter((site) => site.id === "kelp" || site.id === "arctic"))(
  "keeps the $id guide ahead after a turn and resets its bank on exit",
  (site) => {
    const scene = new T.Scene();
    const ticks: Array<(t: number) => void> = [];
    const lead = creatures(scene, site, ticks);
    const animal = scene.children[0];
    const pose = new Roam(site.id, 0);
    const previous = new T.Quaternion();
    let angle = 0;
    for (let i = 0; i <= 100; i++) {
      const t = 13 + i * 0.05;
      pose.travel = i * 0.055;
      lead(t, pose, 1);
      if (i) angle = Math.max(angle, previous.angleTo(animal.quaternion));
      previous.copy(animal.quaternion);
    }
    expect(angle).toBeLessThan(0.16);
    expect(
      new T.Vector3(-1, 0, 0).applyQuaternion(animal.quaternion).z,
    ).toBeLessThan(-0.9);
    for (const tick of ticks) tick(18);
    lead(18);
    expect(animal.rotation.x).toBe(0);
  },
);
