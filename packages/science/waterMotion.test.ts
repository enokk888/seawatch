import * as T from "three";
import { expect, it } from "vitest";
import { kelpPatch, waterClock } from "../../apps/web/src/journey/waterMotion";
import { growth } from "../../apps/web/src/journey/reefGrowth";

const plant = { x: 1, y: -0.26, z: 3, height: 8, phase: 2.6 };
it("keeps the holdfast fixed and flexes the canopy in a single indexed patch", () => {
  const mesh = kelpPatch([plant], waterClock(), true);
  const { position, flex } = mesh.geometry.attributes;
  expect(flex.count).toBe(position.count);
  expect(mesh.geometry.index?.count).toBeGreaterThan(0);
  if (!mesh.geometry.index) throw Error("Missing stipe indices");
  expect(Math.max(...mesh.geometry.index.array)).toBeLessThan(position.count);
  let fixed = 0,
    moving = 0;
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) <= plant.y + 0.01) {
      expect(flex.getX(i)).toBe(0);
      expect(flex.getY(i)).toBe(0);
      fixed++;
    }
    if (flex.getY(i) > 0.15) moving++;
  }
  expect(fixed).toBeGreaterThan(2);
  expect(moving).toBeGreaterThan(20);
});

it("uses the same displacement and time for visible and shadow vertices", () => {
  const clock = waterClock();
  const patch = kelpPatch([plant], clock, true);
  const compile = (material: T.Material) => {
    const program = {
      vertexShader: "#include <begin_vertex>",
      uniforms: {},
    } as Parameters<T.Material["onBeforeCompile"]>[0];
    material.onBeforeCompile(program, {} as T.WebGLRenderer);
    expect(program.uniforms.swClock).toBe(clock);
    expect(program.uniforms.swWake).toBe(clock.wake);
    return program.vertexShader;
  };
  expect(patch.castShadow).toBe(true);
  if (!patch.customDepthMaterial) throw Error("Missing kelp shadow material");
  expect(compile(patch.material)).toEqual(compile(patch.customDepthMaterial));
  const remote = kelpPatch([plant], clock, false);
  expect(remote.customDepthMaterial).toBeUndefined();
  expect(remote.castShadow).toBe(false);
});

it("eases the wake, freezes for photos and resets on jumps", () => {
  const clock = waterClock();
  const p = new T.Vector3(3, 2, 6);
  clock.update(0.1, p, 0);
  clock.update(0.2, p, 1);
  const first = clock.wake.value.clone();
  expect(first.w).toBeGreaterThan(0);
  expect(first.w).toBeLessThan(1);
  clock.update(0.2, p.clone().addScalar(1), 0);
  expect(clock.wake.value).toEqual(first);
  clock.update(0.3, p, 0);
  expect(clock.wake.value.w).toBeLessThan(first.w);
  expect(clock.wake.value.w).toBeGreaterThan(0);
  clock.update(0.4, p.addScalar(10), 1);
  expect(clock.wake.value.w).toBe(0);
  clock.update(0.5, p, 1);
  clock.update(0.1, p, 1);
  expect(clock.wake.value.w).toBe(0);
});

it("keeps grass roots clear of mapped boulders and visual shadows out of the swim obstacles", () => {
  const rocks = [{ x: 3, z: 2, r: 3, top: 2 }];
  const scene = new T.Scene();
  const contacts = growth(scene, () => 0, true, waterClock(), rocks);
  expect(rocks).toHaveLength(1);
  expect(contacts.length).toBeGreaterThan(20);
  const blades = scene.children[0] as T.Mesh;
  const pos = blades.geometry.attributes.position;
  let nearest = Infinity;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) < -0.05)
      nearest = Math.min(nearest, Math.hypot(pos.getX(i) - 3, pos.getZ(i) - 2));
  }
  expect(nearest).toBeGreaterThan(2.88);
  expect(nearest).toBeLessThan(3.5);
});
