export type Framing = { ratio: number; zoom: number; x: number; y: number };
export const original: Framing = { ratio: 0, zoom: 1, x: 0.5, y: 0.5 };
export const clampFrame = (n: number) => Math.max(0, Math.min(1, n));
export function crop(width: number, height: number, frame: Framing) {
  const aspect = frame.ratio || width / height;
  const w = Math.min(width, height * aspect) / frame.zoom;
  const h = Math.min(height, width / aspect) / frame.zoom;
  const pixelsWide = Math.max(1, Math.round(w));
  const pixelsHigh = Math.max(1, Math.round(h));
  return {
    x: Math.round((width - pixelsWide) * clampFrame(frame.x)),
    y: Math.round((height - pixelsHigh) * clampFrame(frame.y)),
    width: pixelsWide,
    height: pixelsHigh,
  };
}
export function pan(
  width: number,
  height: number,
  frame: Framing,
  dx: number,
  dy: number,
) {
  const area = crop(width, height, frame);
  return {
    ...frame,
    x:
      area.width === width
        ? frame.x
        : clampFrame(frame.x - (dx * area.width) / (width - area.width)),
    y:
      area.height === height
        ? frame.y
        : clampFrame(frame.y - (dy * area.height) / (height - area.height)),
  };
}
