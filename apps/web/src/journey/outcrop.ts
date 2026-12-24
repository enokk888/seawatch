import * as T from "three";

// Weld the 80-face stone first. Shared vertices keep the broken silhouette
// continuous and give rounded highlights without another subdivision.
export function outcrop(ice = false) {
  const base = new T.IcosahedronGeometry(1, 1);
  const src = base.attributes.position;
  const vertices: number[] = [],
    indices: number[] = [],
    color: number[] = [];
  const seam = new Map<string, number>();
  const { abs, sin, cos, pow } = Math;
  for (let i = 0; i < src.count; i++) {
    const x = src.getX(i),
      y = src.getY(i),
      z = src.getZ(i);
    const key = [x, y, z].map((v) => Math.round(10000 * v)).join();
    let n = seam.get(key);
    if (n === undefined) {
      n = vertices.length / 3;
      seam.set(key, n);
      const fold =
        0.105 * sin(x * 7 + y * 4) * cos(z * 6 - y * 3) +
        0.069 * sin(y * 13 + z * 9 + x);
      const r = 0.91 + fold;
      const cut = (s: number) => Math.sign(s) * pow(abs(s), ice ? 0.61 : 0.79);
      vertices.push(r * cut(x), r * cut(y) + 0.074 * x - 0.048 * z, r * cut(z));
      const value =
        (0.64 + 0.29 * y + 0.23 * sin(13 * x + 5 * y - z) + fold) * 1.13;
      color.push(value * 0.94, value, value * (ice ? 1.18 : 0.93));
    }
    indices.push(n);
  }
  base.dispose();
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
