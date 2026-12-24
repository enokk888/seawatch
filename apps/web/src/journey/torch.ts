import type { PerspectiveCamera, Vector3 } from "three";

// Keep the input path independent of Three so still mode never loads WebGL.
const aim = new WeakMap<HTMLCanvasElement, { x: number; y: number }>();
export function pointLight(event: {
  currentTarget: HTMLCanvasElement;
  clientX: number;
  clientY: number;
}) {
  const el = event.currentTarget,
    box = el.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const clamp = (n: number) => Math.max(-1, Math.min(1, n));
  aim.set(el, {
    x: clamp((2 * (event.clientX - box.left)) / box.width - 1),
    y: clamp(1 - (2 * (event.clientY - box.top)) / box.height),
  });
}
export function lightPosition(el: HTMLCanvasElement) {
  return aim.get(el);
}
// Projection includes the portrait lens offset. The returned ray is in camera space.
export function lightDirection(
  el: HTMLCanvasElement,
  camera: PerspectiveCamera,
  out: Vector3,
) {
  const p = aim.get(el);
  return out
    .set(p?.x ?? 0, p?.y ?? 0, 0)
    .applyMatrix4(camera.projectionMatrixInverse)
    .normalize();
}
