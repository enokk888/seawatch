import { expect, it } from "vitest";
import * as T from "three";
import { outcrop } from "../../apps/web/src/journey/outcrop";
import { shelf } from "../../apps/web/src/journey/reefGrowth";
import { jelly } from "../../apps/web/src/journey/biomeLife";

it.each([false, true])(
  "welds each outcrop into a closed, indexed surface (ice %s)",
  (ice) => {
    const geo = outcrop(ice);
    const { normal, position, color } = geo.attributes;
    const indices = geo.getIndex()?.array ?? [];
    expect(indices.length).toBe(240);
    expect(position.count).toBe(42);
    expect(Math.min(...color.array)).toBeGreaterThanOrEqual(0);
    const edges = new Map<string, number>();
    for (let i = 0; i < indices.length; i++) {
      const a = indices[i],
        b = indices[i % 3 === 2 ? i - 2 : i + 1];
      const edge = [Math.min(a, b), Math.max(a, b)].join();
      edges.set(edge, (edges.get(edge) ?? 0) + 1);
    }
    expect(edges.size).toBe(120);
    expect([...edges.values()].every((count) => count === 2)).toBe(true);
    for (let i = 0; i < position.count; i++) {
      const n = new T.Vector3().fromBufferAttribute(normal, i);
      expect(n.length()).toBeCloseTo(1);
      expect(
        n.dot(new T.Vector3().fromBufferAttribute(position, i)),
      ).toBeGreaterThan(0);
    }
  },
);

it("keeps all tentacles attached during contraction in one line draw", () => {
  const group = new T.Group();
  const ticks: Array<(t: number) => void> = [];
  jelly(group, 0, ticks, new T.Texture(), () => true);
  const lines = group.children.filter(
    (o): o is T.LineSegments => o instanceof T.LineSegments,
  );
  expect(lines).toHaveLength(1);
  const threads = lines[0].geometry;
  expect(threads.index?.count).toBe(18 * 19 * 2);
  const bell = group.children[0];
  const tip = new T.Vector3();
  for (const t of [0, 0.7, 2.1]) {
    for (const tick of ticks) tick(t);
    for (let i = 0; i < 18; i++) {
      tip.fromBufferAttribute(threads.attributes.position, i * 20);
      expect(Math.hypot(tip.x, tip.z)).toBeCloseTo(0.625 * bell.scale.x);
      expect(tip.y).toBeCloseTo(-0.1 * bell.scale.y);
    }
  }
});

it("closes each table coral with a shaded base and upright lip using fewer triangles than three cylinders", () => {
  const geometry = shelf();
  const { normal, color } = geometry.attributes;
  expect(geometry.index?.count).toBeLessThan(3 * 32 * 4 * 3);
  expect(normal.getY(normal.count - 2)).toBeLessThan(-0.9);
  expect(normal.getY(normal.count - 1)).toBeGreaterThan(0.9);
  expect(Math.max(...color.array)).toBeGreaterThan(1.5);
});
