import { drift, foliage, type WaterClock } from "./waterMotion";
import * as T from "three";
import { mouths, type Obstacle } from "../../../../packages/science/roam";
import { randomStream } from "./marine";
const V = T.Vector3,
  C = T.Color;
const { sin, cos } = Math;

// A closed cross-section with a pale growing edge, shaded underside and
// shallow basin. All rings share a rim profile so the lips cannot separate.
export function shelf() {
  const geo = new T.BufferGeometry();
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const sides = 37;
  const rings = [
    [0.23, -0.49, 0.34],
    [0.94, 0.04, 0.68],
    [1, 0.23, 1.9],
    [0.94, 0.39, 1.42],
    [0.84, 0.22, 0.85],
  ];
  for (const [d, h, light] of rings) {
    for (let i = 0; i < sides; i++) {
      const a = (i * Math.PI * 2) / sides;
      const r =
        d *
        (1 +
          0.092 * sin(5 * a) +
          0.035 * sin(9 * a + 0.42) +
          0.016 * cos(12 * a));
      const y =
        h +
        d *
          d *
          (0.42 + 0.28 * sin(7 * a) + 0.082 * cos(12 * a) + 0.36 * sin(3 * a));
      positions.push(r * cos(a), y, r * sin(a));
      const v = light * (0.95 + 0.13 * sin(13 * a) + 0.08 * cos(4 * a));
      colors.push(v, v, v);
    }
  }
  const bottom = sides * rings.length,
    top = bottom + 1;
  positions.push(0, -0.52, 0, 0, 0.03, 0);
  colors.push(0.23, 0.23, 0.23, 0.45, 0.45, 0.45);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    indices.push(bottom, i, j, top, bottom - sides + j, bottom - sides + i);
    for (let k = 1; k < rings.length; k++) {
      const a = i + k * sides,
        b = j + k * sides;
      indices.push(a - sides, a, b, a - sides, b, b - sides);
    }
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function growth(
  scene: T.Scene,
  ground: (x: number, z: number) => number,
  kelp: boolean,
  clock: WaterClock,
  rocks: Obstacle[],
) {
  const rand = randomStream(5221);
  const shade: Obstacle[] = [];
  if (!kelp) scene.add(seaFans(ground, clock, shade));
  // Do not seed grass inside large rocks or massive colonies.
  const exposed = rocks.filter((r) => r.r > 0.21 && r.z > -9 && r.z < 10);
  // Each blade bends about its fixed root. Its colour and width taper at the tip.
  const pos: number[] = [],
    colors: number[] = [],
    idx: number[] = [],
    bend: number[] = [];
  for (let i = 0; i < 218; i++) {
    const x = rand() * 32 - 6,
      z = rand() * 9 - 4;
    const base = new C(
      kelp
        ? ["#879933", "#b69533", "#5e8e4a"][i % 3]
        : ["#aeb650", "#4b9f70", "#2da68a", "#91bd5f"][i % 4],
    );
    const scale = 0.23 + (kelp ? 0.72 : 0.51) * rand();
    const start = pos.length;
    for (let j = 0; j < 18; j++) {
      const a = rand() * Math.PI * 2,
        l = scale * (0.44 + rand()),
        r = rand() * 0.44;
      const px = x + r * sin(a),
        pz = z + r * cos(a),
        y = ground(px, pz) - 0.054;
      if (
        exposed.some(
          (o) => (o.x - px) ** 2 + (o.z - pz) ** 2 < o.r * o.r * 0.95,
        )
      )
        continue;
      for (let k = 0; k <= 5; k++) {
        const u = k / 5,
          w = (0.016 + 0.028 * sin(u * 3)) * (1 - 0.93 * u * u),
          f = (r + 0.29) * l * u * u;
        const m = pos.length / 3;
        for (const side of [-1, 1]) {
          pos.push(
            px + sin(a) * f + side * w * cos(a),
            y + l * u * (1 - 0.23 * u * u),
            pz + cos(a) * f - side * w * sin(a),
          );
          colors.push(
            ...base
              .clone()
              .multiplyScalar(0.22 + u * 1.28 + side * 0.11)
              .toArray(),
          );
          bend.push(l * 0.37 * u * u, 0.049 * l * u * u);
        }
        if (k) idx.push(m - 2, m - 1, m, m, m - 1, m + 1);
      }
    }
    if (pos.length > start)
      shade.push({ x, z, r: 0.19 + scale * 0.23, top: 0 });
  }
  const geo = foliage(pos, colors, bend, idx);
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const blades = new T.Mesh(geo, mat);
  drift(blades, clock);
  scene.add(blades);
  return shade;
}

// Soft fans spread in a shallow plane. Branch joints at the same position
// use the same bend weight, so the tips trail without opening gaps.
export function seaFans(
  ground: (x: number, z: number) => number,
  clock: WaterClock,
  shade: Obstacle[] = [],
) {
  const pos: number[] = [],
    tints: number[] = [],
    flex: number[] = [],
    indices: number[] = [];
  const rand = randomStream(843);
  for (const center of mouths)
    for (const side of [-1, 1])
      for (let i = 0; i < 8; i++) {
        const x = center + side * (i === 0 ? 2.16 : 1.75 + rand() * 2.49);
        const z = i === 0 ? 3.14 : 2.55 - i * 0.99 + rand() * 0.65;
        const root = new V(x, ground(x, z) - 0.13, z);
        const size = i === 0 ? (side < 0 ? 1.19 : 0.94) : 0.59 + rand() * 1.06;
        shade.push({ x, z, r: 0.22 * size, top: 0 });
        const yaw = side * (0.35 + rand() * 0.64);
        const tone = new C(
          ["#f2632e", "#d54865", "#fca044", "#cb5368", "#bc4453"][
            (i + (side > 0 ? 1 : 0)) % 5
          ],
        );
        const axis = new V(cos(yaw), 0, sin(yaw));
        const cross = new V(-sin(yaw), 0, cos(yaw));
        const endpoint = (
          p: T.Vector3,
          w: number,
          across: T.Vector3,
          brightness: number,
        ) => {
          const h = Math.max(0, (p.y - root.y) / size);
          for (const edge of [-1, 1]) {
            pos.push(
              p.x + w * across.x * edge,
              p.y + w * across.y * edge,
              p.z + w * across.z * edge,
            );
            const color = tone
              .clone()
              .lerp(new C("#ffca87"), 0.29 * Math.min(1, h * h))
              .multiplyScalar(brightness * (1 + edge * 0.18));
            tints.push(color.r, color.g, color.b);
            flex.push(0.19 * size * h * h, 0.024 * h * h);
          }
        };
        function branch(
          a: T.Vector3,
          angle: number,
          length: number,
          n: number,
        ) {
          const heading = angle * 0.82 + (rand() - 0.5) * 0.69;
          const b = a
            .clone()
            .addScaledVector(axis, length * sin(heading))
            .addScaledVector(cross, length * (rand() - 0.5) * 0.47);
          b.y += length * cos(heading);
          const width = (0.007 + 0.00077 * n * n) * size;
          const normal = axis.clone().multiplyScalar(cos(heading));
          normal.y = -sin(heading);
          for (const across of [normal, cross]) {
            const j = pos.length / 3;
            endpoint(a, width, across, 1.21 - 0.11 * n);
            endpoint(
              b,
              width * (n ? 0.82 : 0.54),
              across,
              n ? 1.3 - 0.11 * n : 2.8,
            );
            indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
          }
          if (!n) {
            // Short side sprays break up the fork pattern at the growing tips.
            for (const sign of [-1, 1]) {
              const arm = a.clone().lerp(b, 0.31 + 0.19 * sign);
              const tip = arm
                .clone()
                .lerp(b, 0.91)
                .addScaledVector(normal, sign * 0.044 * size);
              const j = pos.length / 3;
              endpoint(arm, width * 0.69, normal, 1.14);
              endpoint(tip, width * 1.07, normal, 3.8);
              indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
            }
          }
          if (n > 0) {
            branch(
              b,
              heading + 0.22 + 0.23 * rand(),
              length * (0.66 + 0.23 * rand()),
              n - 1,
            );
            branch(
              b,
              heading - 0.22 - 0.23 * rand(),
              length * (0.66 + 0.23 * rand()),
              n - 1,
            );
          }
        }
        for (let j = -2; j <= 2; j++) branch(root, j * 0.41, 0.35 * size, 5);
      }
  const mesh = new T.Mesh(
    foliage(pos, tints, flex, indices),
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.81,
    }),
  );
  mesh.material.emissive.set("#351105");
  drift(mesh, clock, true);
  return mesh;
}
