import { swimRig, hideDetail } from "./swimRig";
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

// Nose to flukes, in body lengths.
export function cetacean(parent: T.Group, big: boolean, individual = 0) {
  const profile = new T.CatmullRomCurve3(
    (big ? whale : dolphin).map(([x, w, h]) => new V(x, w, h)),
  );
  const offsets = (big ? whale : dolphin).map((a) => a[3]);
  const skin = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.43,
  });
  hideDetail(skin, 1, individual * 0.381, big ? 1.08 : 0.56);
  const top = new C(big ? "#294760" : "#67869b"),
    belly = new C(big ? "#c5d5d5" : "#e7f2ef");
  const verts: number[] = [],
    colors: number[] = [],
    triangles: number[] = [];
  const ribs = big ? 96 : 44;
  const bodyRings = big ? 120 : 96;
  const fins = [],
    flukes: [number, number][] = [];
  const folds = (a: number, x: number) =>
    big
      ? ramp(x, 0.01, 0.1) *
        (1 - ramp(x, 0.3, 0.53)) *
        ramp(-Math.sin(a), 0.12, 0.34) *
        (0.5 + 0.5 * Math.cos(a * 36)) ** 3
      : 0;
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
  for (let j = 0; j <= bodyRings; j++) {
    const u = j / bodyRings,
      p = profile.getPoint(u);
    const f = u * (offsets.length - 1),
      index = Math.min(offsets.length - 2, Math.floor(f));
    const y =
      offsets[index] + (f - index) * (offsets[index + 1] - offsets[index]);
    ring(
      (a) => {
        const radius =
          j === 0 || j === bodyRings ? 0 : 1 - 0.033 * folds(a, p.x);
        return new V(
          0.48 - p.x,
          y + Math.sin(a) * p.z * radius,
          Math.cos(a) * p.y * radius,
        );
      },
      (a) => {
        const h = Math.sin(a);
        const edge = big
          ? -0.29 +
            0.071 * Math.sin(p.x * 19) +
            0.05 * Math.cos(p.x * 61 + individual) +
            0.04 * Math.sin(p.x * 173)
          : -0.31 +
            0.18 * Math.cos(11 * p.x) +
            0.31 * ramp(p.x, 0.27, 0.39) * (1 - ramp(p.x, 0.42, 0.67));
        const c = top.clone().multiplyScalar(1.13 - 0.53 * h);
        if (!big) c.lerp(new C("#344d65"), ramp(h, 0.29, 0.48) * 0.7);
        return c
          .lerp(
            belly,
            ramp(edge - h, 0, big ? 0.14 : 0.24) * (1 - ramp(p.x, 0.68, 0.94)),
          )
          .multiplyScalar(1 - 0.48 * folds(a, p.x));
      },
      !j,
    );
  }
  // Swept planforms with cambered leading edges and a forked tail.
  for (const side of [-1, 1]) {
    const start = verts.length / 3;
    for (let j = 0; j <= 28; j++) {
      const f = j / 28;
      const chord = (0.058 + 0.019 * Math.sin(f * 3)) * (1 - f ** 2.5);
      ring(
        (a) =>
          new V(
            -0.486 -
              0.104 * f -
              0.024 * Math.exp(-f * 8) +
              chord * Math.cos(a) +
              0.0024 * Math.sin(52 * f) * Math.min(0, Math.cos(a)),
            0.018 * f + 0.009 * Math.sin(a) * (1 - f),
            side * (f * (big ? 0.166 : 0.135)),
          ),
        (a) =>
          big
            ? top
                .clone()
                .lerp(
                  belly,
                  0.72 *
                    ramp(-Math.sin(a), 0.15, 0.85) *
                    (1 - ramp(f, 0.7, 0.98)),
                )
            : top,
        j === 0,
      );
    }
    const shoulder = verts.length / 3;
    flukes.push([start, shoulder]);
    for (let j = 0; j <= 48; j++) {
      const f = j / 48;
      const span = big ? 0.258 : 0.112;
      ring(
        (a) =>
          new V(
            0.205 -
              f * (big ? 0.17 : 0.16) +
              (0.045 +
                0.009 * Math.sin(f * 6) +
                (big
                  ? 0.004 * Math.sin(56 * f) * Math.max(0, Math.cos(a))
                  : 0)) *
                (1 - f * f) *
                Math.cos(a),
            -0.022 - (big ? 0.112 : 0.084) * f + 0.011 * (1 - f) * Math.sin(a),
            side * (0.048 + span * f),
          ),
        () =>
          big
            ? belly
                .clone()
                .multiplyScalar(
                  0.8 +
                    0.08 * Math.sin(f * 57) -
                    0.48 * (1 - ramp(f, 0.11, 0.41)),
                )
            : top,
        j === 0,
      );
    }
    fins.push({
      start: shoulder,
      end: verts.length / 3,
      side,
      pivot: new V(0.205, -0.022, side * 0.065),
    });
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
  geo.computeVertexNormals();
  // Relative morph stays under the shoulders. The face remains rigid.
  const expansion = new Float32Array(verts.length);
  for (let i = 0; i < ribs * (bodyRings + 1); i++) {
    const x = 0.48 - verts[i * 3];
    const weight = 0.024 * ramp(x, 0.22, 0.33) * (1 - ramp(x, 0.35, 0.56));
    for (const k of [1, 2]) expansion[3 * i + k] = weight * verts[3 * i + k];
  }
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = [new T.BufferAttribute(expansion, 3)];
  const { mesh, stroke } = swimRig(geo, skin, {
    nose: 0.48,
    length: -1,
    midline: 0,
    amplitude: big ? 0.51 : 0.68,
    fins,
    flukes,
  });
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
    return o;
  }
  const skinDark = new T.MeshStandardMaterial({ color: "#425a6c" });
  const seam = new T.MeshStandardMaterial({ color: "#101e33" });
  const iris = new T.MeshStandardMaterial({
    color: "#766246",
    roughness: 0.27,
  });
  const eyes: { eye: T.Group; pupil: T.Mesh; ring: T.Mesh; r: number }[] = [];
  for (const side of [-1, 1]) {
    const x = big ? 0.268 : 0.315,
      width = big ? 0.089 : 0.065,
      r = big ? 0.006 : 0.009;
    const eye = new T.Group();
    eye.name = "eye";
    eye.position.set(x, 0.002, width * side);
    parent.add(eye);
    const rim = bead(0, 0, 0, r, skinDark);
    rim.scale.set(1.85 * r, 1.31 * r, 0.72 * r);
    const glass = bead(0, 0, side * 0.43 * r, r, black);
    const ring = bead(0, 0, side * 1.04 * r, 0.63 * r, iris);
    const pupil = bead(0, 0, side * 1.36 * r, 0.49 * r, black);
    const glint = bead(0.22 * r, 0.32 * r, side * 1.76 * r, 0.175 * r, white);
    eye.add(rim, glass, ring, pupil, glint);
    eyes.push({ eye, pupil, ring, r });
    // Trace the same elliptical sections as the hide so features sit flush.
    const facialPoint = (u: number, a: number) => {
      const p = profile.getPoint(u);
      const f = u * (offsets.length - 1),
        i = Math.floor(f);
      const y = T.MathUtils.lerp(offsets[i], offsets[i + 1], f - i);
      return new V(0.48 - p.x, y + Math.sin(a) * p.z, side * Math.cos(a) * p.y);
    };
    const vent = bead(0, 0, 0, 0.004, black);
    vent.position.copy(
      facialPoint(big ? 0.348 : 0.447, Math.PI / 2 - (big ? 0.095 : 0.026)),
    );
    vent.scale.set(0.009, 0.0015, 0.0029);
    vent.rotation.z = big ? -0.19 : -0.1;
    const jaw = Array.from({ length: 38 }, (_, k) => {
      const t = k / 37;
      return facialPoint(
        0.011 + t * (big ? 0.36 : 0.351),
        big
          ? -0.15 - 0.14 * Math.sin(Math.PI * t)
          : -0.17 - 0.34 * ramp(t, 0.42, 0.84),
      );
    });
    parent.add(
      new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(jaw), 48, 0.00155, 6, false),
        seam,
      ),
    );
    if (big) {
      for (let j = 0; j < 10; j++) {
        const f = 0.064 + j * 0.027;
        const point = facialPoint(f, 0.66 + 0.09 * Math.sin(j * 3.4));
        bead(
          point.x,
          point.y,
          point.z,
          0.0032 + 0.0013 * Math.sin(j * 1.8),
          skinDark,
        );
      }
    }
  }
  return (phase: number) => {
    stroke(phase);
    if (mesh.morphTargetInfluences)
      mesh.morphTargetInfluences[0] = 0.5 + 0.5 * Math.sin(phase * 0.37);
    for (const { eye, pupil, ring, r } of eyes) {
      eye.scale.y =
        1 -
        0.91 * (0.5 + 0.5 * Math.cos(0.83 * phase + individual + 1.6)) ** 130;
      pupil.position.x = ring.position.x = r * 0.19 * Math.sin(phase * 0.7);
    }
  };
}
