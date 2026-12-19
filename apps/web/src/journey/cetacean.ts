import * as T from "three";
import { ramp } from "../../../../packages/science/trench";

const V = T.Vector3,
  C = T.Color;
const whale = [
  [0, 0.003, 0.012, 0.01],
  [0.018, 0.032, 0.029, 0.012],
  [0.07, 0.062, 0.054, 0.009],
  [0.16, 0.085, 0.081, 0.002],
  [0.26, 0.092, 0.098, 0],
  [0.38, 0.092, 0.1, 0],
  [0.52, 0.077, 0.082, 0.002],
  [0.68, 0.049, 0.055, 0.003],
  [0.79, 0.029, 0.036, 0.003],
  [0.92, 0.012, 0.018, 0],
  [1, 0.015, 0.01, 0],
];
const dolphin = [
  [0, 0.002, 0.003, -0.012],
  [0.012, 0.021, 0.013, -0.012],
  [0.078, 0.028, 0.021, -0.01],
  [0.105, 0.043, 0.039, 0],
  [0.148, 0.06, 0.065, 0.012],
  [0.23, 0.078, 0.082, 0.012],
  [0.34, 0.084, 0.085, 0.008],
  [0.48, 0.078, 0.079, 0.006],
  [0.63, 0.058, 0.06, 0.001],
  [0.82, 0.029, 0.036, -0.006],
  [0.94, 0.014, 0.021, -0.004],
  [1, 0.013, 0.012, 0],
];

// Nose to flukes, in body lengths. A shared travelling wave displaces the
// peduncle, dorsal fin and both flukes so no joint opens between meshes.
export function cetacean(parent: T.Group, big: boolean) {
  const profile = new T.CatmullRomCurve3(
    (big ? whale : dolphin).map(([x, w, h]) => new V(x, w, h)),
  );
  const offsets = (big ? whale : dolphin).map((a) => a[3]);
  const skin = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.43,
  });
  const shimmer = { value: 0 };
  skin.onBeforeCompile = (shader) => {
    shader.uniforms.shimmer = shimmer;
    shader.vertexShader =
      "varying vec3 skinAt;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n skinAt=position;",
      );
    shader.fragmentShader =
      "varying vec3 skinAt;uniform float shimmer;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 vec2 p=skinAt.xz*66.;float t=shimmer*.61;
 float pattern=sin(p.x+sin(p.y+t))+cos(p.y*1.12+sin(p.x*.9+t))+sin(p.y*.54+p.x*.9+t);
 diffuseColor.rgb*=1.+.64*smoothstep(-.02,.08,skinAt.y)*exp(-abs(pattern)*5.);
 `,
      );
  };
  const top = new C(big ? "#294760" : "#67869b"),
    belly = new C(big ? "#c5d5d5" : "#e7f2ef");
  const verts: number[] = [],
    colors: number[] = [],
    triangles: number[] = [];
  const ribs = 44;
  function ring(
    point: (a: number) => T.Vector3,
    tint: (a: number) => T.Color,
    first: boolean,
  ) {
    const start = verts.length / 3;
    for (let k = 0; k < ribs; k++) {
      const a = (k / ribs) * Math.PI * 2;
      verts.push(...point(a).toArray());
      colors.push(...tint(a).toArray());
      const i = start + k,
        j = start + ((k + 1) % ribs);
      if (!first) triangles.push(i - ribs, j - ribs, i, i, j - ribs, j);
    }
  }
  for (let j = 0; j <= 96; j++) {
    const u = j / 96,
      p = profile.getPoint(u);
    const f = u * (offsets.length - 1),
      index = Math.min(offsets.length - 2, Math.floor(f));
    const y =
      offsets[index] + (f - index) * (offsets[index + 1] - offsets[index]);
    ring(
      (a) => new V(0.48 - p.x, y + Math.sin(a) * p.z, Math.cos(a) * p.y),
      (a) => {
        const h = Math.sin(a);
        const edge = big
          ? -0.39 + 0.1 * Math.sin(p.x * 13)
          : -0.31 +
            0.18 * Math.cos(11 * p.x) +
            0.31 * ramp(p.x, 0.27, 0.39) * (1 - ramp(p.x, 0.42, 0.67));
        const c = top.clone().multiplyScalar(1.13 - 0.53 * h);
        if (!big) c.lerp(new C("#344d65"), ramp(h, 0.29, 0.48) * 0.7);
        return c.lerp(
          belly,
          ramp(edge - h, 0, 0.24) * (1 - ramp(p.x, 0.68, 0.94)),
        );
      },
      !j,
    );
  }
  // Swept planforms with cambered leading edges and a forked tail.
  for (const side of [-1, 1]) {
    for (let j = 0; j <= 28; j++) {
      const f = j / 28;
      const chord = (0.058 + 0.019 * Math.sin(f * 3)) * (1 - f ** 2.5);
      ring(
        (a) =>
          new V(
            -0.506 - 0.086 * f + chord * Math.cos(a),
            0.018 * f + 0.009 * Math.sin(a) * (1 - f),
            side * (0.006 + f * (big ? 0.166 : 0.135)),
          ),
        () => top,
        j === 0,
      );
    }
    for (let j = 0; j <= 30; j++) {
      const f = j / 30;
      const span = big ? 0.258 : 0.112;
      ring(
        (a) =>
          new V(
            0.205 -
              f * (big ? 0.17 : 0.16) +
              (0.045 + 0.009 * Math.sin(f * 6)) * (1 - f * f) * Math.cos(a),
            -0.022 - (big ? 0.112 : 0.084) * f + 0.011 * (1 - f) * Math.sin(a),
            side * (0.048 + span * f),
          ),
        () =>
          big
            ? belly.clone().multiplyScalar(0.76 + 0.16 * Math.sin(f * 43))
            : top,
        j === 0,
      );
    }
  }
  for (let j = 0; j <= 20; j++) {
    const f = j / 20;
    ring(
      (a) =>
        new V(
          (big ? -0.17 : 0.035) - 0.085 * f + 0.077 * Math.cos(a) * (1 - f),
          (big ? 0.04 : 0.066) + f * (big ? 0.05 : 0.102),
          0.014 * Math.sin(a) * (1 - f),
        ),
      () => top,
      j === 0,
    );
  }
  const geo = new T.BufferGeometry();
  const position = new T.Float32BufferAttribute(verts, 3);
  geo.setAttribute("position", position);
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(triangles);
  const mesh = new T.Mesh(geo, skin);
  mesh.frustumCulled = false;
  parent.add(mesh);
  const black = new T.MeshStandardMaterial({
    color: "#061421",
    roughness: 0.14,
  });
  const white = new T.MeshBasicMaterial({ color: "#c8f4ff" });
  const spot = new T.SphereGeometry(1, 10, 7);
  function bead(x: number, y: number, z: number, r: number, m: T.Material) {
    const o = new T.Mesh(spot, m);
    o.scale.setScalar(r);
    o.position.set(x, y, z);
    parent.add(o);
  }
  const skinDark = new T.MeshStandardMaterial({ color: "#425a6c" });
  const pleat = new T.LineBasicMaterial({ color: "#627688" });
  const seam = new T.LineBasicMaterial({ color: "#101e33" });
  for (const side of [-1, 1]) {
    const eye = big ? 0.268 : 0.315,
      width = big ? 0.086 : 0.065;
    bead(eye, 0.002, side * width, big ? 0.007 : 0.012, black);
    bead(
      eye + 0.003,
      0.005,
      side * (width + (big ? 0.005 : 0.009)),
      big ? 0.0016 : 0.0026,
      white,
    );
    const jaw = big
      ? [
          [0.472, 0.004, 0.025],
          [0.415, 0.002, 0.061],
          [0.357, -0.016, 0.078],
          [0.277, -0.02, 0.089],
        ]
      : [
          [0.474, -0.014, 0.016],
          [0.413, -0.014, 0.027],
          [0.35, -0.021, 0.052],
          [0.319, -0.02, 0.059],
        ];
    parent.add(
      new T.Line(
        new T.BufferGeometry().setFromPoints(
          jaw.map(([x, y, z]) => new V(x, y, side * z)),
        ),
        seam,
      ),
    );
    if (big) {
      for (let j = 0; j < 9; j++) {
        const p = profile.getPoint(0.07 + j * 0.027);
        bead(
          0.48 - p.x,
          p.z * 0.69 + 0.009,
          p.y * 0.72 * side,
          0.0045,
          skinDark,
        );
      }
      for (let j = 0; j < 7; j++) {
        const a = 0.23 + j * 0.122;
        const line = [];
        for (let k = 0; k < 24; k++) {
          const f = 0.17 + k * 0.012;
          const p = profile.getPoint(f);
          line.push(
            new V(
              0.48 - p.x,
              -Math.cos(a) * p.z - 0.001 + 0.003 * (1 - k / 23),
              Math.sin(a) * p.y * side,
            ),
          );
        }
        parent.add(
          new T.Line(new T.BufferGeometry().setFromPoints(line), pleat),
        );
      }
    }
  }
  return (phase: number) => {
    shimmer.value = phase * (big ? 0.7 : 0.24);
    for (let i = 0; i < position.count; i++) {
      const x = 0.48 - verts[i * 3];
      const flex = ramp(x, 0.34, 1.12);
      position.setY(
        i,
        verts[i * 3 + 1] +
          flex * (big ? 0.086 : 0.116) * Math.sin(phase - x * 4.4),
      );
    }
    position.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
