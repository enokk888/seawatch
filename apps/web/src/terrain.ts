import type { Pack } from "../../../packages/contracts";

// Smooth display surface only. The inspector always looks up the original cell.
function cubic(a: number, b: number, c: number, d: number, t: number) {
  return (
    b +
    0.5 *
      t *
      (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  );
}
export function relief(pack: Pack, source: boolean) {
  const canvas = document.createElement("canvas"),
    s = 12,
    w = 240 * s,
    h = 144 * s;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas unavailable");
  const image = ctx.createImageData(w, h);
  const tmp = new Float32Array(w * 144),
    z = new Float32Array(w * h);
  for (let y = 0; y < 144; y++) {
    const v = (x: number) =>
      pack.elevation[y * 240 + Math.min(239, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / s - 0.5,
        i = Math.floor(u);
      tmp[y * w + x] = cubic(v(i - 1), v(i), v(i + 1), v(i + 2), u - i);
    }
  }
  for (let y = 0; y < h; y++) {
    const u = (y + 0.5) / s - 0.5,
      j = Math.floor(u),
      row = (dy: number) => w * Math.min(143, Math.max(0, j + dy));
    const a = row(-1),
      b = row(0),
      c = row(1),
      d = row(2);
    for (let x = 0; x < w; x++)
      z[y * w + x] = cubic(
        tmp[a + x],
        tmp[b + x],
        tmp[c + x],
        tmp[d + x],
        u - j,
      );
  }
  // Deterministic sub-pixel grain without a trigonometric call per pixel.
  let seed = 137;
  for (let i = 0; i < z.length; i++) {
    const y = Math.floor(i / w),
      x = i % w,
      depth = -z[i],
      tid = pack.tid[Math.floor(y / s) * 240 + Math.floor(x / s)];
    const dx = x ? z[i] - z[i - 1] : 0,
      dy = y ? z[i] - z[i - w] : 0;
    const shade = Math.tanh((dx * 0.85 + dy * 0.65) / 5);
    const t = Math.max(0, Math.min(1, (depth - 55) / 850)),
      v = (1 - t) ** 2;
    const line = Math.round(depth / 25);
    const iso = Math.abs(depth - 25 * line);
    const contour =
      Math.max(0, 1 - iso / (0.1 + Math.sqrt(dx * dx + dy * dy) * 0.56)) *
      (line % 4 === 0 ? 36 : 14);
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    const noise = seed * (3 / 2147483648);
    const light = shade * 38 + contour + noise;
    let r = 4 + 14 * v,
      g = 24 + 83 * v,
      b = 49 + 83 * v;
    if (source) {
      [r, g, b] =
        tid === 17
          ? [20, 104, 110]
          : tid === 16
            ? [80, 156, 165]
            : [145, 85, 38];
    }
    if (tid === 0) {
      r = 43;
      g = 60;
      b = 67;
    }
    image.data[4 * i] = r + light * 0.64;
    image.data[4 * i + 1] = g + light;
    image.data[4 * i + 2] = b + light;
    image.data[4 * i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
