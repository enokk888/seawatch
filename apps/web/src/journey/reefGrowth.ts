import * as T from "three";
import { batch, randomStream } from "./marine";
const V = T.Vector3,
  C = T.Color;
const { sin, cos } = Math;

// A ruffled, cupped rim shared by the thin colour bands of each table coral.
export function shelf() {
  const geo = new T.CylinderGeometry(1, 0.79, 1, 32, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const r =
      1 + 0.09 * sin(5 * a) + 0.042 * sin(11 * a + 0.42) + 0.026 * cos(14 * a);
    const d = Math.hypot(p.getX(i), p.getZ(i));
    p.setXYZ(
      i,
      p.getX(i) * r,
      p.getY(i) + d * (0.32 + 0.46 * sin(7 * a) + 0.19 * cos(18 * a)),
      p.getZ(i) * r,
    );
  }
  geo.computeVertexNormals();
  return geo;
}

export function growth(
  scene: T.Scene,
  ground: (x: number, z: number) => number,
  kelp: boolean,
  clock: { value: number },
) {
  const rand = randomStream(5221);
  // Branch axes are biased back towards vertical to form an open fan.
  const stems = batch(
    scene,
    new T.CylinderGeometry(0.63, 1, 1, 4, 1, true),
    new T.MeshStandardMaterial({ roughness: 0.83 }),
  );
  const buds = batch(
    scene,
    new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial(),
  );
  if (!kelp) {
    for (let i = 0; i < 42; i++) {
      const x = (i % 3) * 10 + (i % 2 ? 1 : -1) * (0.87 + rand() * 3.5),
        z = 3.35 - 8 * rand();
      const root = new V(x, ground(x, z) - 0.06, z),
        s = 0.49 + rand() * 0.84;
      const yaw = rand() * 2 - 1;
      const tone = new C(["#fa5c35", "#d5466f", "#ffa740", "#ad608c"][i % 4]);
      function branch(a: T.Vector3, angle: number, l: number, n: number) {
        const heading = angle * 0.84 + 0.34 * (rand() - 0.5);
        const v = new V(
          sin(heading) * cos(yaw),
          cos(heading),
          sin(heading) * sin(yaw) + 0.38 * (rand() - 0.5),
        ).normalize();
        const b = a.clone().addScaledVector(v, l);
        const width = 0.011 * s * (1 + n * 0.55);
        stems.add(
          a.clone().lerp(b, 0.5),
          width,
          l * 1.16,
          width,
          tone.clone().multiplyScalar(1.46 - 0.172 * n),
          v,
        );
        if (n > 0) {
          branch(b, heading + 0.13, l * 0.83, n - 1);
          branch(b, heading - 0.54, l * (0.65 + 0.32 * rand()), n - 1);
        } else
          buds.add(
            b,
            0.019 * s,
            0.029 * s,
            0.019 * s,
            tone.clone().lerp(new C("#ffed9e"), 0.54),
            v,
          );
      }
      for (let a = -1; a <= 1; a++) branch(root, 0.71 * a + 0.36, 0.34 * s, 4);
    }
    stems.patches();
    buds.patches();
  }
  // Each blade bends about its fixed root. Its colour and width taper at the tip.
  const pos: number[] = [],
    colors: number[] = [],
    idx: number[] = [],
    bend: number[] = [];
  for (let i = 0; i < 218; i++) {
    const x = rand() * 32 - 6,
      z = rand() * 9 - 4;
    const base = new C(kelp ? "#808d21" : i % 3 ? "#138b7c" : "#9ea844");
    const scale = 0.17 + 0.45 * rand();
    for (let j = 0; j < 18; j++) {
      const a = rand() * Math.PI * 2,
        l = scale * (0.44 + rand()),
        r = rand() * 0.44;
      const px = x + r * sin(a),
        pz = z + r * cos(a),
        y = ground(px, pz) - 0.054;
      for (let k = 0; k <= 4; k++) {
        const u = k / 4,
          w = (0.014 + 0.025 * sin(u * 3)) * (1 - u * u),
          f = (r + 0.16) * l * u * u;
        const m = pos.length / 3;
        for (const side of [-1, 1]) {
          pos.push(
            px + sin(a) * f + side * w * cos(a),
            y + l * u,
            pz + cos(a) * f - side * w * sin(a),
          );
          colors.push(
            ...base
              .clone()
              .multiplyScalar(0.22 + u * 1.28 + side * 0.11)
              .toArray(),
          );
          bend.push(u * u);
        }
        if (k) idx.push(m - 2, m - 1, m, m, m - 1, m + 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("bend", new T.Float32BufferAttribute(bend, 1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.currentTime = clock;
    shader.vertexShader =
      "uniform float currentTime;attribute float bend;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 transformed.x+=.12*bend*sin(currentTime*1.6+position.z+position.x*.75);`,
      );
  };
  scene.add(new T.Mesh(geo, mat));
}
