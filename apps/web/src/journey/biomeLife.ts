import { orbitExit } from "./orbitExit";
import { manta, mantaCourse } from "./manta";
import { swimRig, hideDetail } from "./swimRig";
import type { Roam } from "../../../../packages/science/roam";
import * as T from "three";
import { randomStream } from "./marine";
import type { Biome } from "../../../../packages/science/biomes";
const V = T.Vector3;
const tau = Math.PI * 2;
const lit = (color: string) =>
  new T.MeshStandardMaterial({ color, roughness: 0.52 });
function oval(
  parent: T.Object3D,
  mat: T.Material,
  x: number,
  y: number,
  z: number,
  a: number,
  b: number,
  c: number,
) {
  const mesh = new T.Mesh(new T.SphereGeometry(1, 24, 16), mat);
  mesh.position.set(x, y, z);
  mesh.scale.set(a, b, c);
  parent.add(mesh);
  return mesh;
}
// A swept foil with a rounded leading edge and a thin trailing edge.
// The local Z axis runs from shoulder to tip on each side.
function flipper(
  side: number,
  whale: boolean,
  rear: boolean,
  coat: T.Material,
) {
  const blade = new T.SphereGeometry(1, 24, 16);
  const p = blade.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = (p.getY(i) + 1) / 2;
    const chord = p.getX(i);
    const reach = rear ? (whale ? 0.87 : 0.36) : whale ? 0.51 : 0.85;
    const sweep = rear
      ? whale
        ? 0.42 * u * u
        : 0.5 * u
      : 0.52 * u + 0.065 * Math.sin(Math.PI * u);
    const width = rear ? (whale ? 0.24 : 0.145) : whale ? 0.21 : 0.246;
    const taper = whale ? 1.21 - 0.56 * u : 1.04 - 0.23 * u;
    const y = rear ? 0.039 * u * u : -0.24 * u;
    p.setXYZ(
      i,
      sweep + width * chord * taper,
      y + p.getZ(i) * 0.068 * (1 - 0.46 * chord),
      side * (reach * u - (rear ? 0.048 : 0.09)),
    );
  }
  // Map the sphere pole to the tip. One of the mirrored blades reverses winding.
  if (side > 0) {
    const index = blade.index;
    if (index)
      for (let i = 0; i < index.count; i += 3) {
        const first = index.getX(i);
        index.setX(i, index.getX(i + 1));
        index.setX(i + 1, first);
      }
  }
  blade.computeVertexNormals();
  return new T.Mesh(blade, coat);
}
// Elliptical sections run from the animal's nose to its tail.
function mammal(
  parent: T.Group,
  whale: boolean,
  ticks: ((t: number) => void)[],
) {
  const body = new T.Group();
  parent.add(body);
  const coat = lit(whale ? "#e6f4ff" : "#886449"),
    ink = lit("#081728");
  const sections = whale
    ? [
        [0, 0.001, 0.03],
        [0.1, 0.12, 0.04],
        [0.185, 0.164, 0.056],
        [0.295, 0.326, 0.101],
        [0.48, 0.39, 0.13],
        [0.72, 0.402, 0.057],
        [1.14, 0.42, 0],
        [1.56, 0.36, -0.05],
        [2.12, 0.24, -0.1],
        [2.6, 0.12, -0.14],
        [3, 0.08, -0.14],
      ]
    : [
        [0, 0.06, 0],
        [0.15, 0.135, 0],
        [0.3, 0.19, 0.04],
        [0.46, 0.2, 0.04],
        [0.71, 0.19, -0.06],
        [1, 0.29, -0.12],
        [1.38, 0.29, -0.14],
        [1.87, 0.21, -0.15],
        [2.22, 0.11, -0.13],
        [2.38, 0.06, -0.12],
      ];
  const geo = new T.BufferGeometry(),
    pts: number[] = [],
    idx = [];
  const spine = new T.CatmullRomCurve3(
    sections.map(([x, r, y]) => new V(x, r, y)),
  );
  const pigment: number[] = [];
  for (const [j, { x, y: r, z: y }] of spine.getPoints(56).entries()) {
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * tau,
        side = Math.sin(a);
      const ridge = whale
        ? 0.058 *
          Math.exp(-(((x - 1.72) / 0.51) ** 2)) *
          Math.max(0, side) ** 42
        : 0;
      pts.push(x, y + side * r + ridge, Math.cos(a) * r * 0.9);
      const k = j * 32 + i,
        n = j * 32 + ((i + 1) % 32);
      if (j) idx.push(k - 32, k, n, n, n - 32, k - 32);
      const shade = whale
        ? 0.86 - 0.16 * side
        : 1.04 - 0.4 * side + 0.06 * Math.cos(a * 4 + x * 6);
      pigment.push(shade, shade, shade);
    }
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(pigment, 3));
  const hide = coat.clone();
  hide.vertexColors = true;
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  hide.side = T.DoubleSide;
  const end = sections[sections.length - 1][0];
  hideDetail(hide, end, whale ? 0.6 : 0.3, whale ? 0.32 : 0.61);
  const rig = swimRig(geo, hide, {
    nose: 0,
    length: end,
    midline: sections[sections.length - 1][2],
    amplitude: whale ? 0.49 : 0.14,
  });
  body.add(rig.mesh);
  const tail = new T.Group();
  rig.tail.add(tail);
  tail.position.x = end * 0.035;
  const fins: T.Group[] = [];
  for (const sign of [-1, 1]) {
    oval(
      body,
      ink,
      whale ? 0.44 : 0.235,
      whale ? 0.07 : 0.074,
      sign * (whale ? 0.336 : 0.147),
      0.043,
      0.036,
      0.03,
    );
    oval(
      body,
      lit("#fff9df"),
      whale ? 0.43 : 0.225,
      whale ? 0.082 : 0.085,
      sign * (whale ? 0.361 : 0.17),
      0.011,
      0.011,
      0.011,
    );
    const shoulder = new T.Group();
    shoulder.position.set(
      whale ? 0.87 : 1.02,
      whale ? -0.145 : -0.18,
      sign * (whale ? 0.25 : 0.164),
    );
    body.add(shoulder);
    fins.push(shoulder);
    shoulder.add(flipper(sign, whale, false, coat));
    tail.add(flipper(sign, whale, true, coat));
  }
  if (!whale) {
    oval(body, ink, 0.035, 0.005, 0, 0.074, 0.065, 0.09);
    for (const side of [-1, 1]) {
      oval(body, coat, 0.429, 0.073, 0.18 * side, 0.061, 0.036, 0.027);
      for (let i = 0; i < 6; i++)
        body.add(
          new T.Line(
            new T.BufferGeometry().setFromPoints([
              new V(0.085, -0.04, 0.09 * side),
              new V(0.107 + i * 0.018, -0.054 - i * 0.004, 0.19 * side),
              new V(
                0.132 + i * 0.049,
                -0.07 - i * 0.02,
                (0.21 + i * 0.01) * side,
              ),
            ]),
            new T.LineBasicMaterial({ color: "#f8dbc1" }),
          ),
        );
    }
  } else {
    for (const side of [-1, 1])
      body.add(
        new T.Line(
          new T.BufferGeometry().setFromPoints([
            new V(0.012, 0.012, 0.02 * side),
            new V(0.094, 0.006, 0.114 * side),
            new V(0.2, 0.023, 0.151 * side),
          ]),
          new T.LineBasicMaterial({ color: "#637787" }),
        ),
      );
  }
  body.position.x = -end * 0.5;
  ticks.push((t) => {
    const beat = (whale ? 1.71 : 2.33) * t + 0.27 * Math.sin(0.53 * t);
    rig.stroke(beat);
    const spread = (0.5 - 0.5 * Math.cos(beat)) ** 2;
    for (const [i, fin] of fins.entries()) {
      const sign = i === 0 ? -1 : 1;
      fin.rotation.set(
        sign *
          (whale
            ? 0.14 * Math.sin(beat - 0.4)
            : 0.25 * Math.sin(beat) - 0.21 * spread),
        sign * (whale ? 0.17 + 0.1 * Math.cos(beat) : 0.66 - 1.09 * spread),
        whale ? -0.17 : 0.15 - 0.41 * spread,
        "YXZ",
      );
    }
    tail.rotation.x = (whale ? 0.082 : 0.24) * Math.cos(t * 1.17);
  });
}
export function jelly(
  parent: T.Group,
  phase: number,
  ticks: ((t: number) => void)[],
  haloMap: T.Texture,
  lamp: () => boolean,
) {
  const tint = !phase ? "#ffac74" : phase % 2 ? "#71deea" : "#829dec";
  const bell = new T.Group();
  parent.add(bell);
  const mat = new T.MeshBasicMaterial({
    color: tint,
    transparent: true,
    opacity: 0.27,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const dome = new T.Mesh(
    new T.SphereGeometry(0.64, 64, 14, 0, tau, 0, 1.73),
    mat,
  );
  // Grazing light catches the scalloped outline of a transparent bell.
  dome.material = mat;
  dome.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 bellUV; varying float edgeGlow;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
   bellUV=uv;edgeGlow=pow(max(0.,1.-abs(dot(normalize(normalMatrix*normal),normalize(mvPosition.xyz)))),1.6);`,
      );
    shader.fragmentShader =
      "varying vec2 bellUV; varying float edgeGlow;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `float angle=bellUV.x*6.2831853;
   float canal=cos(angle*14.+.32*sin(bellUV.y*9.));
   float vein=smoothstep(.935,1.,canal)*(1.-smoothstep(.7,1.,bellUV.y));
   float rim=1.-smoothstep(.0,.052,bellUV.y);
   diffuseColor.a=opacity*(.28+edgeGlow*1.72+vein*.89+rim*2.35);
   outgoingLight+=vec3(.2,.37,.45)*(edgeGlow+rim);
   #include <opaque_fragment>`,
      );
  };
  bell.add(dome);
  // Radial falloff in view space keeps the bell's halo attached during orbits.
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: haloMap,
      color: tint,
      blending: T.AdditiveBlending,
      depthWrite: false,
      opacity: 0.66,
    }),
  );
  halo.scale.setScalar(3.34);
  halo.position.y = 0.12;
  bell.add(halo);
  const organ = lit(tint);
  organ.emissive.set(tint);
  organ.emissiveIntensity = 0.9;
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5;
    oval(
      bell,
      organ,
      Math.cos(a) * 0.177,
      0.23,
      Math.sin(a) * 0.177,
      0.066,
      0.148,
      0.046,
    ).rotation.z = Math.sin(a) * 0.94;
  }
  if (phase < 6)
    for (let k = 0; k < 4; k++) {
      const sheet = new T.PlaneGeometry(1, 1, 4, 36);
      const p = sheet.attributes.position;
      const arms = new T.MeshBasicMaterial({
        color: tint,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        opacity: 0.27,
        blending: T.AdditiveBlending,
      });
      parent.add(new T.Mesh(sheet, arms));
      ticks.push((t) => {
        for (let j = 0; j <= 36; j++) {
          const u = j / 36,
            a = (k * tau) / 4 + u * 5 + t * 0.34,
            r = 0.115 + 0.09 * u;
          for (let i = 0; i <= 4; i++) {
            const s = (i - 2) / 2,
              w = s * (0.084 + 0.044 * Math.sin(u * 48)) * (1 - u ** 3);
            p.setXYZ(
              j * 5 + i,
              r * Math.cos(a) +
                w * Math.sin(u * 31) +
                0.17 * u * Math.sin(t * 1.6 - u * 5),
              0.09 - u * (1.17 + 0.12 * k) + w * 0.23,
              r * Math.sin(a) + w * Math.cos(31 * u),
            );
          }
        }
        p.needsUpdate = true;
      });
    }
  // One indexed line draw per animal. Roots contract with the bell,
  // while the travelling wave reaches the trailing ends later.
  const threads = new T.BufferGeometry();
  const pairs: number[] = [];
  const strands = phase < 6 ? 18 : 10;
  const vertices = new T.BufferAttribute(new Float32Array(strands * 20 * 3), 3);
  for (let i = 0; i < strands; i++) {
    for (let j = 1; j < 20; j++) pairs.push(i * 20 + j - 1, i * 20 + j);
  }
  threads.setAttribute("position", vertices);
  threads.setIndex(pairs);
  threads.boundingSphere = new T.Sphere(new V(0, -1, 0), 1.85);
  parent.add(
    new T.LineSegments(
      threads,
      new T.LineBasicMaterial({
        color: tint,
        transparent: true,
        opacity: 0.43,
        depthWrite: false,
      }),
    ),
  );
  ticks.push((t) => {
    const rhythm = t * (1.68 + 0.21 * Math.sin(phase * 7)) + phase;
    const beat = rhythm + 0.26 * Math.sin(rhythm);
    const pulse = Math.sin(beat);
    bell.scale.set(1 + 0.12 * pulse, 0.84 - 0.13 * pulse, 1 + 0.12 * pulse);

    mat.opacity = 0.31 + 0.062 * pulse;
    for (let i = 0; i < strands; i++) {
      const a = (i * tau) / strands;
      for (let j = 0; j < 20; j++) {
        const u = j / 19;
        const radius =
          0.625 * (1 + 0.12 * Math.sin(beat - 4 * u)) * (1 - 0.46 * u);
        vertices.setXYZ(
          i * 20 + j,
          radius * Math.sin(a) + u * 0.28 * Math.sin(t * 1.34 - u * 6 + a),
          -0.1 * bell.scale.y - u * (1.16 + (0.77 * (i % 5)) / 4),
          radius * Math.cos(a) + u * 0.18 * Math.cos(a + u * 5 - t),
        );
      }
    }
    vertices.needsUpdate = true;
    halo.material.opacity = (lamp() ? 0.47 : 0.99) * (0.7 + 0.3 * pulse);
    organ.emissiveIntensity = 0.88 + 0.48 * pulse;
  });
}
export function creatures(
  scene: T.Object3D,
  site: Biome,
  ticks: ((t: number) => void)[],
) {
  const rand = randomStream(824);
  const ice = site.id === "arctic",
    reef = site.id === "lagoon",
    abyss = site.id === "abyss";
  const vent = site.id === "vents";
  let leader: T.Group | undefined;
  let haloMap: T.CanvasTexture | undefined;
  if (abyss || vent) {
    haloMap = haloTexture();
  }
  for (let j = 0; j < (vent ? 1 : abyss ? 24 : ice ? 3 : 2); j++) {
    const g = new T.Group(),
      animal = new T.Group();
    if (!j) leader = g;
    g.add(animal);
    scene.add(g);
    const first = !j,
      base = j === 1 ? 20 : !j ? 0 : ice ? 19 : rand() * 30 - 5;
    if (haloMap) jelly(animal, j, ticks, haloMap, () => scene.userData.lit);
    else if (reef) manta(animal, ticks);
    else mammal(animal, ice, ticks);
    const scale = first
      ? 1
      : abyss
        ? 0.35 + rand() * 0.65
        : j === 1
          ? 0.89
          : 0.48;
    g.scale.setScalar(scale);
    const y = first ? 2.24 : abyss ? 1.7 + rand() * 4 : j === 1 ? 2.2 : 3.47;
    const z = first ? 0 : abyss ? -rand() * 6 : -1.6;
    const a = rand() * 6;
    ticks.push((t) => {
      if (abyss) {
        g.position.set(
          base + 0.48 * Math.sin(0.28 * t + a),
          y + 0.24 * Math.sin(t * 0.81 + a),
          z + 0.29 * Math.cos(0.49 * t + a),
        );
        g.rotation.y = t * 0.12;
      } else {
        // Follow a looping route, pointing the nose along its tangent.
        const u =
          t * (ice ? 0.21 : reef ? 0.22 : 0.32) +
          (first ? (reef ? -0.16 : 0) : a);
        g.position.set(
          base - 1.42 * Math.sin(u),
          y + 0.28 * Math.sin(t * 0.81 + a),
          z + 1.06 * Math.cos(u) - 0.91,
        );
        g.rotation.order = "YXZ";
        g.rotation.y =
          Math.atan2(-1.06 * Math.sin(u), 1.42 * Math.cos(u)) -
          (reef ? Math.PI / 2 : 0);
        g.rotation.z = (reef ? 0.34 : 0.105) * Math.sin(0.73 * t + a);
      }
    });
  }
  const mantaPass = mantaCourse();
  const mammalTurn = orbitExit(
    (t) => 0.24 + t * (ice ? 0.29 : 0.44) + 0.05 * Math.sin(t * 1.3),
    Math.PI / 2,
  );
  function lead(t: number, pose?: Roam, aspect = 1) {
    if (!leader) return;
    leader.visible = !vent || !!pose;
    const body = leader.children[0];
    if (reef) body.rotation.order = "YXZ";
    const portrait = T.MathUtils.smoothstep(aspect, 0.4, 0.74);
    const exitTurn = pose ? pose.outward * pose.departure : 0;
    const rise = pose ? 1.8 * pose.departure : 0;
    if (reef && pose) {
      const pass = mantaPass(t, pose.travel, aspect);
      body.rotation.set(0, 0, 0);
      leader.scale.setScalar(pass.scale);
      leader.position.set(
        pose.guideX + pass.x,
        pass.y + rise,
        pose.guideZ + pass.z,
      );
      leader.rotation.set(
        pass.pitch,
        pass.yaw - 1.23 * exitTurn,
        pass.roll - 0.26 * Math.sin(Math.PI * exitTurn),
        "YXZ",
      );
      return;
    }
    leader.scale.setScalar(ice ? 0.78 : vent ? 0.72 : 1);
    if (reef) body.rotation.set(0.16 + 0.064 * Math.sin(t * 1.2), 0, 0);
    if (!pose && reef) leader.rotation.z = 0.14 * Math.sin(t * 0.73);
    if (!pose) leader.scale.setScalar(ice ? 1.14 : reef ? 0.96 : 1.16);
    if (!pose) {
      // Returning to the documentary should restore its own level camera pass.
      leader.rotation.x = 0;
      return leader.position;
    }
    const phase = pose.travel * 0.62;
    if (!haloMap) {
      const { a, u, exit } = mammalTurn(t, pose.travel);
      const bank = Math.sin(u * Math.PI);
      const r = 0.68 + 0.48 * portrait;
      const cruise = phase + 0.51 * t;
      leader.position.set(
        pose.guideX - (1 - u) * r * Math.sin(a) + u * 0.48 * Math.sin(cruise),
        2.12 + 0.21 * Math.sin(t * 0.83) + 0.19 * bank + rise,
        pose.guideZ +
          (1 - u) * r * (Math.cos(a) - 0.86) +
          0.12 * Math.sin(cruise),
      );
      leader.rotation.set(
        (0.18 + 0.2 * bank) * Math.sin(t * 0.94),
        -(1 - u) * a - u * (exit + 0.21 * Math.cos(cruise)) - 1.23 * exitTurn,
        -0.135 * Math.cos(t * 0.83),
        "YXZ",
      );
      return;
    }
    const broadside = Math.max(
      0,
      1 - pose.travel * 0.48,
      Math.min(1, (pose.travel - 13) / 3),
    );
    leader.position.set(
      pose.guideX +
        (vent ? 1.02 + 0.49 * portrait : 0) * broadside +
        0.47 * Math.sin(phase) +
        0.21 * Math.sin(t * 0.84),
      2.05 + 0.19 * Math.sin(t * 0.92) + 0.064 * Math.cos(t * 1.68) + rise,
      pose.guideZ + 0.21 * Math.cos(t * 0.56),
    );
    leader.rotation.set(
      0.13 * Math.sin(0.53 * t),
      t * 0.22,
      0.1 * Math.sin(t * 0.86),
      "YXZ",
    );
  }
  if (abyss || vent) return lead;
  const gold = reef
    ? ["#ffbd30", "#f58348", "#78f7ed"]
    : ["#76c9ec", "#b2deed", "#6a9bca"];
  // One instanced draw per body part. Independent phases give the school
  // a soft edge and keep the tails moving even as the shoal turns.
  const count = ice ? 46 : 152;
  const profile = new T.SphereGeometry(1, 14, 9);
  const sides = profile.attributes.position;
  const scales = [];
  for (let i = 0; i < sides.count; i++) {
    const x = sides.getX(i),
      y = sides.getY(i),
      f = 1 - 0.39 * x;
    sides.setXYZ(i, x, y * f, sides.getZ(i) * f);
    const v =
      (0.94 - 0.46 * y) * (0.98 - 0.4 * Math.exp(-((y * 9) ** 2))) +
      0.15 * Math.cos(x * 16);
    const lateral = Math.exp(-((y * 4.4) ** 2));
    const bar = 0.72 * Math.exp(-(((x + 0.32) * 10) ** 2));
    const sheen = Math.max(0.08, v * (1 - bar));
    scales.push(
      sheen * (1 - 0.39 * lateral),
      sheen,
      sheen * (1 + 0.55 * lateral),
    );
  }
  profile.computeVertexNormals();
  profile.setAttribute("color", new T.Float32BufferAttribute(scales, 3));
  const bodies = new T.InstancedMesh(
    profile,
    new T.MeshStandardMaterial({ roughness: 0.36, vertexColors: true }),
    count,
  );
  // Only the flexible rear body moves. Use the same per-instance bend
  // to locate each tail root, including during a paused photo.
  const bends = new T.InstancedBufferAttribute(new Float32Array(count), 1);
  profile.setAttribute("bend", bends);
  bodies.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute float bend;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      transformed.z+=bend*pow(max(0.,position.x),2.)/.22;`,
      );
  };
  const fork = new T.Shape();
  fork.moveTo(0, 0.5);
  fork.lineTo(-1, -0.5);
  fork.lineTo(0, -0.18);
  fork.lineTo(1, -0.5);
  const tails = new T.InstancedMesh(
    new T.ShapeGeometry(fork),
    new T.MeshStandardMaterial({ side: T.DoubleSide }),
    count,
  );
  const eyes = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    lit("#0c1521"),
    count * 2,
  );
  scene.add(bodies, tails, eyes);
  const fish = new T.Object3D(),
    part = new T.Object3D(),
    matrix = new T.Matrix4();
  const school = Array.from({ length: count }, (_, i) => {
    const size = 0.084 + rand() * 0.139;
    const c = new T.Color(gold[i % 3]).multiplyScalar(0.62 + rand() * 0.66);
    bodies.setColorAt(i, c);
    tails.setColorAt(i, c);
    return {
      size,
      phase: rand() * 1.7 - 0.85,
      home: (i % 3) * 10,
      dx: rand() * 5 - 2.5,
      height: 1.04 + rand() * 1.53 + (i % 3 === 2 ? 0.75 : 0),
      z: -1.9 - rand() * 3,
    };
  });
  ticks.push((t) => {
    school.forEach(({ size, phase, home, dx, height, z }, i) => {
      const u = t * 0.41 + phase + home;
      const x = dx - 2.28 * Math.sin(u);
      fish.position.set(
        home + x,
        height +
          0.36 * Math.sin(x * 1.1 + t * 0.47) +
          0.15 * Math.sin(phase * 10 + t * 2),
        z + 1.03 * Math.cos(u),
      );
      fish.rotation.set(
        0,
        Math.atan2(-Math.sin(u), 2.28 * Math.cos(u)),
        0.16 * Math.sin(u * 2 + phase),
        "YXZ",
      );
      fish.scale.setScalar(size);
      fish.updateMatrix();
      function draw(mesh: T.InstancedMesh, index: number) {
        part.updateMatrix();
        mesh.setMatrixAt(
          index,
          matrix.multiplyMatrices(fish.matrix, part.matrix),
        );
      }
      part.position.set(0, 0, 0);
      part.rotation.set(0, 0, 0);
      part.scale.set(1, 0.36, 0.22);
      draw(bodies, i);
      const beat = t * (8.1 + phase * 1.1) + i * 2;
      const bend = 0.118 * Math.sin(beat);
      bends.setX(i, bend);
      const swing = 0.48 * Math.sin(beat - 0.89);
      part.position.set(
        0.9 + 0.39 * Math.cos(swing),
        0,
        bend * 0.81 + 0.39 * Math.sin(swing),
      );
      part.rotation.set(0, -swing, Math.PI / 2, "YXZ");
      part.scale.set(0.41, 0.78, 0.18);
      draw(tails, i);
      part.scale.setScalar(0.076);
      for (let n = 0; n < 2; n++) {
        part.position.set(-0.56, 0.092, n ? 0.216 : -0.216);
        draw(eyes, i * 2 + n);
      }
    });
    bends.needsUpdate = true;
    for (const mesh of [bodies, tails, eyes])
      mesh.instanceMatrix.needsUpdate = true;
  });
  return lead;
}

export function haloTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  if (!ctx) throw Error();
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "#fff");
  grad.addColorStop(0.36, "#ffffff65");
  grad.addColorStop(1, "#ffffff00");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
