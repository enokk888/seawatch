import { expect, it } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import { pointLight, lightDirection } from "../../apps/web/src/journey/torch";

it.each([
  [1440, 900, 0],
  [390, 844, 88],
])(
  "aims the dive light at the selected pixel on a %i by %i canvas",
  (width, height, offset) => {
    const camera = new PerspectiveCamera(65, width / height, 0.08, 65);
    camera.setViewOffset(width, height, 0, offset, width, height);
    camera.rotation.set(0.21, -1, 0, "YXZ");
    camera.position.set(12, -5, 9);
    camera.updateMatrixWorld();
    const canvas = {
      getBoundingClientRect: () => ({ width, height, left: 30, top: 15 }),
    } as HTMLCanvasElement;
    for (const [x, y] of [
      [0.5, 0.5],
      [0.12, 0.8],
      [0.9, 0.05],
    ]) {
      pointLight({
        currentTarget: canvas,
        clientX: 30 + x * width,
        clientY: 15 + y * height,
      });
      const ray = lightDirection(canvas, camera, new Vector3());
      expect(ray.length()).toBeCloseTo(1);
      const hit = ray
        .applyQuaternion(camera.quaternion)
        .multiplyScalar(5)
        .add(camera.position)
        .project(camera);
      expect(hit.x).toBeCloseTo(x * 2 - 1);
      expect(hit.y).toBeCloseTo(1 - y * 2);
    }
  },
);
