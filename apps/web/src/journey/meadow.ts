import {
  AnimalResponse,
  School,
  type Observer,
} from "../../../../packages/science/behaviour";
import { currents } from "./radiance";
import * as T from "three";
import { sites, type Site } from "../../../../packages/science/swim";
import { shoal } from "../../../../packages/science/shoal";
import { batch, randomStream, skin } from "./marine";

const tau = Math.PI * 2;
// Form a single coloured mesh for the entire fish, including fins and eyes.
// Instances share geometry, with a different tail phase on each pass.
function fish(wrasse: boolean, small = false) {
  const parts = new T.Group();
  const rand = randomStream(38);
  const h = wrasse ? 0.39 : 0.64;
  skin(
    parts,
    small ? 16 : 56,
    small ? 24 : 100,
    (u, a) => {
      const r =
        Math.sin(Math.PI * u ** 0.76) ** 0.69 * (1 - u * 0.38) + 0.13 * u;
      return [-1.9 + 3.18 * u, h * r * Math.cos(a), r * 0.31 * Math.sin(a)];
    },
    (u, a) => {
      const y = Math.cos(a);
      if (wrasse) {
        const band = 0.16 * Math.sin(u * 11) + 0.04 * Math.sin(u * 45);
        return y > 0.68
          ? 0x12868b
          : y > band + 0.27
            ? 0x38d4be
            : y > band - 0.12
              ? 0xff6524
              : y > band - 0.28
                ? 0x125690
                : 0xffe6bd;
      }
      if (y > 0.84) return 0x4d817f;
      if (y < -0.78) return 0xf3edcd;
      return Math.cos(y * 33) > 0.32
        ? 0xe8a629
        : rand() < 0.25
          ? 0xb5cfc4
          : 0xd9e1d3;
    },
  );
  // Lip seam, fine gill arcs and a dark shoulder spot.
  if (!small) {
    for (const sign of [-1, 1]) {
      skin(
        parts,
        15,
        6,
        (u, a) => {
          const x = 0.003 + 0.089 * u;
          const r =
            Math.sin(Math.PI * x ** 0.76) ** 0.69 * (1 - x * 0.38) + 0.13 * x;
          return [
            -1.9 + 3.18 * x,
            -0.04 - 0.043 * u + 0.014 * Math.cos(a),
            sign * (0.295 * r + 0.012 * Math.sin(a)),
          ];
        },
        () => 0x362727,
      );
      skin(
        parts,
        20,
        6,
        (u, a) => {
          const angle = (u - 0.5) * 1.95;
          return [
            -1.04 + 0.135 * Math.cos(angle) + 0.013 * Math.cos(a),
            h * 0.84 * Math.sin(angle),
            sign * (0.278 * Math.cos(angle) + 0.017 * Math.sin(a)),
          ];
        },
        () => (wrasse ? 0x103f52 : 0x74745c),
      );
    }
  }
  const fin = wrasse ? 0xff8939 : 0xcfaa47;
  skin(
    parts,
    6,
    16,
    (u, a) => [
      1.23 + 0.6 * u + 0.22 * u * Math.abs(Math.cos(a)),
      (0.06 + 0.44 * u) * Math.cos(a),
      0.04 * Math.sin(a),
    ],
    (_, a) => (Math.sin(9 * a) > 0 ? fin : 0x947d4f),
  );
  for (const sign of [-1, 1]) {
    skin(
      parts,
      18,
      6,
      (u, a) => [
        -0.95 + u * 2.15,
        sign *
          (h *
            (Math.sin(Math.PI * (0.28 + u * 0.69) ** 0.76) ** 0.69 *
              (1 - (0.28 + u * 0.69) * 0.38) +
              0.1 * u) +
            0.11 * (0.7 + Math.cos(a)) * Math.sin(Math.PI * u)),
        0.03 * Math.sin(a),
      ],
      () => (wrasse ? 0x25a397 : 0x668884),
    );
    skin(
      parts,
      9,
      6,
      (u, a) => [
        -0.8 + u * 0.74,
        -0.16 * u + 0.09 * Math.sin(Math.PI * u) * Math.cos(a),
        sign * (0.248 + 0.12 * u + 0.02 * Math.sin(a)),
      ],
      () => fin,
    );
    for (const [size, color, z] of [
      [0.135, 0xffcf5a, 0.214],
      [0.098, 0x07121b, 0.247],
      [0.027, 0xffffff, 0.288],
    ]) {
      const ball = new T.SphereGeometry(1, small ? 6 : 14, small ? 4 : 9);
      ball.scale(size, size, size * 0.46);
      ball.translate(
        -1.36 - (size < 0.03 ? 0.03 : 0),
        0.067 + (size < 0.03 ? 0.039 : 0),
        z * sign,
      );
      const c = new T.Color(color);
      ball.setAttribute(
        "color",
        new T.Float32BufferAttribute(
          Array.from({ length: ball.getAttribute("position").count }, () =>
            c.toArray(),
          ).flat(),
          3,
        ),
      );
      parts.add(new T.Mesh(ball, new T.MeshBasicMaterial()));
    }
  }
  const geo = new T.BufferGeometry(),
    indices: number[] = [];
  const attributes: Record<string, number[]> = {
    position: [],
    normal: [],
    color: [],
  };
  for (const p of parts.children) {
    if (!(p instanceof T.Mesh)) continue;
    const offset = attributes.position.length / 3;
    for (const name of Object.keys(attributes))
      attributes[name].push(...p.geometry.getAttribute(name).array);
    for (const i of p.geometry.index.array) indices.push(i + offset);
    p.geometry.dispose();
    p.material.dispose();
  }
  for (const [key, data] of Object.entries(attributes))
    geo.setAttribute(key, new T.Float32BufferAttribute(data, 3));
  geo.setIndex(indices);
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.36,
  });
  mat.userData.motion = `
 float beat=clock*4.6+float(gl_InstanceID)*1.71+tailPhase;
 transformed.z+=.073*pow(max(0.,position.x+.7),2.)*sin(beat-position.x*2.4);
 `;
  const mesh = new T.InstancedMesh(geo, mat, small ? 42 : 1);
  geo.setAttribute(
    "tailPhase",
    new T.InstancedBufferAttribute(new Float32Array(mesh.count), 1),
  );
  mat.userData.tail = true;
  mesh.frustumCulled = false;
  return mesh;
}

function blades(group: T.Group) {
  const rand = randomStream(42);
  const geo = new T.PlaneGeometry(1, 1, 1, 8);
  geo.translate(0, 0.5, 0);
  const pos = geo.getAttribute("position"),
    colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    pos.setX(i, pos.getX(i) * (1 - y ** 6));
    colors.push(
      ...new T.Color(0x072e28).lerp(new T.Color(0xc0e256), y * y).toArray(),
    );
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const mat = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.81,
  });
  mat.userData.motion = `
 vec3 root=instanceMatrix[3].xyz;
 vec2 flow=swCurrent(root,clock);
 float blade=position.y*position.y;
 // Rotate the shared world current back into each blade's local axes.
 vec3 local=vec3(flow.x,0.,flow.y)*mat3(instanceMatrix);
 vec3 sx=instanceMatrix[0].xyz;
 transformed.x+=blade*local.x*.42/max(.001,dot(sx,sx));
 transformed.z+=blade*local.z*.42;
 transformed.y-=blade*.08*dot(flow,flow);
 `;
  const mesh = new T.InstancedMesh(geo, mat, 3600);
  const dummy = new T.Object3D();
  for (let n = 0; n < 360; n++) {
    const x = n < 12 ? 4 + rand() - 0.5 : rand() * 31 - 15;
    const z = n < 12 ? rand() - 0.5 : rand() * 27 - 15;
    const length = n < 12 ? 2.45 : 0.36 + rand() * 1.34;
    for (let j = 0; j < 10; j++) {
      dummy.position.set(
        x + rand() * 0.45 - 0.23,
        -0.16,
        z + rand() * 0.4 - 0.2,
      );
      dummy.rotation.set(
        (rand() - 0.5) * 0.8,
        rand() * tau,
        (rand() - 0.5) * 0.9,
      );
      dummy.scale.set(0.055 + rand() * 0.1, length * (0.63 + rand() * 0.52), 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(n * 10 + j, dummy.matrix);
    }
  }
  group.add(mesh);
}

export function meadow() {
  const group = new T.Group();
  const sand = new T.Mesh(
    new T.PlaneGeometry(50, 50),
    new T.MeshStandardMaterial({ color: 0x7d9778 }),
  );
  sand.rotation.x = -Math.PI / 2;
  sand.position.y = -0.12;
  sand.material.userData.sand = true;
  group.add(sand);
  const rand = randomStream(49);
  const pebbles = batch(
    group,
    new T.IcosahedronGeometry(1, 1),
    new T.MeshStandardMaterial(),
  );
  for (let i = 0; i < 860; i++) {
    const x = rand() * 32 - 16,
      z = rand() * 30 - 16,
      r = 0.05 + rand() ** 4 * (Math.abs(x) > 7 || z < -6 ? 1.95 : 0.3);
    pebbles.add(
      new T.Vector3(x, -0.13, z),
      r,
      r * 0.62,
      r * 0.86,
      new T.Color(rand() > 0.5 ? 0x66796a : 0x35534a),
    );
  }
  pebbles.finish();
  const grass = new T.Group();
  blades(grass);
  const salema = fish(false),
    wrasse = fish(true),
    school = fish(false, true);
  group.add(salema, wrasse, school, grass);
  const { cloud: sparkle, time, wake, power, visitor } = currents(5200);
  sparkle.position.y = 2.9;
  const previous = new T.Vector3();
  let lit = false;
  group.add(sparkle);
  const dummy = new T.Object3D();
  const variation = Math.floor(Math.random() * 4294967296);
  const reactions = {
    salema: new AnimalResponse("salema", variation),
    wrasse: new AnimalResponse("wrasse", variation),
  };
  const formation = new School(school.count);
  function update(
    view: Observer,
    t: number,
    dt: number,
    eye: T.Vector3,
    available: Set<Site>,
    glow: number,
    distant: number,
    focus: Site | null,
    pin: T.Vector3,
  ) {
    time.value = t;
    if (!glow || !lit || dt === 0) wake.value = 0;
    else
      wake.value = Math.min(
        1,
        wake.value * Math.exp(-dt * 1.6) + eye.distanceTo(previous),
      );
    previous.copy(eye);
    lit = glow > 0.01;
    sparkle.visible = lit;
    power.value = glow * 1.35;
    visitor.value.set(0, 100, 0);
    grass.visible = available.has("grass");
    school.visible = available.has("salema");
    for (const [key, mesh] of [
      ["salema", salema],
      ["wrasse", wrasse],
    ] as const) {
      mesh.visible = available.has(key);
      const p = sites[key],
        hero = focus === key;
      const roam = hero ? 0.16 : 0.68;
      const phase = t + (key === "wrasse" ? 3.6 : 0);
      dummy.position.set(
        p.x + roam * Math.sin(phase * 0.61),
        p.y + 0.12 * Math.sin(phase * 1.12),
        p.z + roam * Math.sin(phase * 0.48),
      );
      dummy.rotation.set(
        0.05,
        hero
          ? 0.18 + 0.21 * Math.cos(phase * 0.74)
          : 0.35 + 0.64 * Math.cos(phase * 0.74),
        0.063 * Math.cos(t * 0.91),
      );
      const response = reactions[key];
      response.step(view, dt);
      const weight = hero
        ? (1 - distant) * (view.inspecting && dt === 0 ? 0 : 1)
        : 1;
      dummy.position.x += weight * response.x;
      dummy.position.y += weight * response.y;
      dummy.position.z += weight * response.z;
      dummy.rotation.y += weight * response.turn;
      dummy.rotation.z += weight * response.bank;
      const tail = mesh.geometry.getAttribute("tailPhase");
      tail.setX(0, response.beat);
      tail.needsUpdate = true;
      if (hero) {
        dummy.position.x += distant * 4;
        dummy.position.z -= distant * 9;
        dummy.rotation.y += distant * 0.84;
        visitor.value.copy(dummy.position).sub(sparkle.position);
      }
      dummy.scale.setScalar(hero ? 1.05 : 0.7);
      dummy.updateMatrix();
      mesh.setMatrixAt(0, dummy.matrix);
      mesh.instanceMatrix.needsUpdate = true;
      if (hero) pin.set(-0.2, 0.03, 0.31).applyMatrix4(dummy.matrix);
    }
    if (focus === "grass") pin.set(4.1 + 0.2 * Math.sin(t), 1.45, 0);
    if (school.visible) {
      const tail = school.geometry.getAttribute("tailPhase");
      for (let i = 0; i < school.count; i++) {
        const p = shoal(t, i);
        // Bring the front rows through the reachable swim channel.
        if (view.swim) p.z += 3.1;
        const shift = formation.offset(i, p, view, dt);
        dummy.position.set(p.x + shift.x, p.y + shift.y, p.z + shift.z);
        tail.setX(i, tail.getX(i) + dt * shift.wave * 10);
        dummy.rotation.set(
          0,
          p.heading + shift.turn + 0.09 * Math.cos(i + t),
          0.08 * Math.sin(i + t),
        );
        dummy.scale.setScalar(0.23 + 0.072 * Math.sin(i * 12.73));
        dummy.updateMatrix();
        school.setMatrixAt(i, dummy.matrix);
      }
      formation.commit();
      tail.needsUpdate = true;
      school.instanceMatrix.needsUpdate = true;
    }
  }
  return { group, update };
}
