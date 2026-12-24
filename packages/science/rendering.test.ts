import * as T from "three";
import { batch } from "../../apps/web/src/journey/marine";
import { expect, it, vi } from "vitest";
import {
  DrawingBudget,
  viewport,
  softwareRasterizer,
} from "../../apps/web/src/journey/rendering";

it("discounts loading and idle gaps and restores detail gradually after sustained recovery", () => {
  const budget = new DrawingBudget();
  let now = 0;
  const advance = (ms: number) => {
    now += ms;
    return budget.sample(now);
  };
  expect(advance(0)).toBe(1);
  for (let i = 0; i < 9; i++) expect(advance(65)).toBe(1);
  expect(advance(8000)).toBe(1);
  for (let i = 0; i < 9; i++) expect(advance(65)).toBe(1);
  expect(advance(65)).toBe(0.84);
  for (let i = 0; i < 40; i++) advance(65);
  expect(advance(65)).toBe(0.55);
  for (let i = 0; i < 199; i++) expect(advance(25)).toBe(0.55);
  expect(advance(25)).toBe(0.7);
  for (let i = 0; i < 400; i++) advance(25);
  expect(advance(25)).toBe(1);
});

it("resizes once per budget change, preserves small screens and restores full size for photography", () => {
  const setDrawingBufferSize = vi.fn();
  const { size, fullSize } = viewport({ setDrawingBufferSize });
  for (let i = 0; i < 40; i++) size(320, 680, 1, i * 60);
  expect(setDrawingBufferSize).toHaveBeenCalledTimes(1);
  size(1600, 900, 1, 2500);
  expect(setDrawingBufferSize).toHaveBeenCalledWith(
    1600,
    900,
    Math.sqrt(540000 / (1600 * 900)),
  );
  expect(fullSize()).toBe(true);
  expect(setDrawingBufferSize).toHaveBeenLastCalledWith(1600, 900, 1);
  expect(fullSize()).toBe(false);
  expect(size(1600, 900, 1, 2560)).toBe(true);
  expect(size(1600, 900, 1, 2620)).toBe(false);
});

it("responds to repeated software-renderer stalls without resizing for one shader compile", () => {
  const budget = new DrawingBudget();
  for (const ms of [0, 500, 1000, 1500]) expect(budget.sample(ms)).toBe(1);
  expect(budget.sample(2000)).toBe(0.84);
});

it("keeps every instance and colour paired when a formation crosses patch boundaries", () => {
  const parent = new T.Group();
  const instances = batch(
    parent,
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
  );
  const points = [-0.1, 0, 6, 0.5, -3];
  points.forEach((x, i) => {
    instances.add(new T.Vector3(x, 0, 1), 1, 1, 1, new T.Color(i / 8, 0, 0));
  });
  instances.patches();
  expect(parent.children).toHaveLength(3);
  const output: number[] = [];
  for (const mesh of parent.children as T.InstancedMesh[]) {
    mesh.computeBoundingSphere();
    for (let i = 0; i < mesh.count; i++) {
      const m = new T.Matrix4(),
        c = new T.Color();
      mesh.getMatrixAt(i, m);
      mesh.getColorAt(i, c);
      const centre = new T.Vector3().setFromMatrixPosition(m);
      expect(mesh.boundingSphere?.containsPoint(centre)).toBe(true);
      expect(centre.x).toBeCloseTo(points[c.r * 8]);
      output.push(c.r * 8);
    }
  }
  expect(output.sort()).toEqual([0, 1, 2, 3, 4]);
});

it("starts software WebGL at the existing minimum scale but keeps full-resolution photos", () => {
  expect(
    softwareRasterizer("ANGLE (Google, Vulkan 1.3.0 SwiftShader Device)"),
  ).toBe(true);
  expect(softwareRasterizer("Mesa llvmpipe")).toBe(true);
  expect(softwareRasterizer("ANGLE Metal Renderer: Apple M1")).toBe(false);
  expect(softwareRasterizer("")).toBe(false);
  const setDrawingBufferSize = vi.fn();
  const { size, fullSize } = viewport({ setDrawingBufferSize }, true);
  size(1600, 900, 1, 0);
  expect(setDrawingBufferSize).toHaveBeenLastCalledWith(
    1600,
    900,
    Math.sqrt(540000 / (1600 * 900)),
  );
  expect(fullSize()).toBe(true);
  expect(setDrawingBufferSize).toHaveBeenLastCalledWith(1600, 900, 1);
  size(320, 640, 1, 10);
  expect(setDrawingBufferSize).toHaveBeenLastCalledWith(320, 640, 1);
});
