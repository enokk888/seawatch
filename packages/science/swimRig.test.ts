import { expect, it } from "vitest";
import * as T from "three";
import { cetacean } from "../../apps/web/src/journey/cetacean";
import { swimRig } from "../../apps/web/src/journey/swimRig";

it.each([true, false])(
  "keeps the face still while the fins and tail articulate (large = %s)",
  (big) => {
    const animal = new T.Group();
    animal.scale.setScalar(8);
    const pose = cetacean(animal, big);
    const mesh = animal.children.find((o) => o instanceof T.SkinnedMesh);
    if (!(mesh instanceof T.SkinnedMesh)) throw Error("missing skeleton");
    const eye = animal.getObjectByName("eye");
    const { skinIndex, skinWeight, position } = mesh.geometry.attributes;
    const vertices = new Map<number, number>();
    let maxError = 0;
    for (let i = 0; i < position.count; i++) {
      const j = skinIndex.getX(i);
      maxError = Math.max(
        maxError,
        Math.abs(skinWeight.getX(i) + skinWeight.getY(i) - 1),
      );
      if (
        j >= mesh.skeleton.bones.length ||
        skinIndex.getY(i) >= mesh.skeleton.bones.length
      )
        throw Error("missing bone");
      vertices.set(j, i);
    }
    expect(maxError).toBeLessThan(1e-6);
    const sample = (phase: number) => {
      pose(phase);
      animal.updateMatrixWorld(true);
      const get = (i: number) => mesh.getVertexPosition(i, new T.Vector3());
      return {
        head: get(0),
        tail: get(vertices.get(7) ?? 0),
        left: get(vertices.get(8) ?? 0),
        right: get(vertices.get(9) ?? 0),
        blink: eye?.scale.y,
        breath: mesh.morphTargetInfluences?.[0],
      };
    };
    const first = sample(0);
    const frames = Array.from({ length: 64 }, (_, i) => sample(i * 0.14));
    expect(frames.every((f) => f.head.equals(first.head))).toBe(true);
    for (const part of ["tail", "left", "right"] as const) {
      const heights = frames.map((f) => f[part].y);
      expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(
        part === "tail" ? 0.1 : 0.027,
      );
    }
    expect(frames.some((f) => (f.blink ?? 1) < 0.25)).toBe(true);
    expect(frames.some((f) => f.breath !== first.breath)).toBe(true);
    expect(sample(0)).toEqual(first);
  },
);

it("carries a separately attached tail with the last vertebra on forward-facing habitat models", () => {
  const g = new T.BufferGeometry().setFromPoints([
    new T.Vector3(),
    new T.Vector3(3, -0.14, 0),
  ]);
  const { mesh, stroke, tail } = swimRig(g, new T.MeshStandardMaterial(), {
    nose: 0,
    length: 3,
    midline: -0.14,
    amplitude: 0.54,
  });
  const attachment = new T.Group();
  attachment.position.x = 0.18;
  tail.add(attachment);
  for (const p of [0, 1.5, 3, 4.5]) {
    stroke(p);
    mesh.updateMatrixWorld(true);
    expect(
      attachment
        .getWorldPosition(new T.Vector3())
        .distanceTo(mesh.getVertexPosition(1, new T.Vector3())),
    ).toBeLessThan(1e-6);
  }
});
