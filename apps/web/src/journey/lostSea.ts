import * as T from "three";
import { tapes, reunion } from "../../../../packages/science/lost";
import type { Roam } from "../../../../packages/science/roam";
import { basin, finish, solid, rod } from "./frontierSea";
import { cetacean } from "./cetacean";
import { batch, randomStream } from "./marine";

const V = T.Vector3,
  C = T.Color,
  pi = Math.PI;
const { sin, cos } = Math;
export function lostSea() {
  const scene = new T.Scene(),
    rand = randomStream(1759);
  scene.background = new C("#031529");
  scene.fog = new T.FogExp2("#05253e", 0.065);
  const snow = basin(scene);
  const iron = finish("#395364"),
    brass = finish("#cb7140", "#241107"),
    white = finish("#c3cdbf"),
    rubber = finish("#0d1e2b"),
    rust = finish("#984724"),
    gold = new T.MeshBasicMaterial({ color: 0xffae48 }),
    ice = new T.MeshBasicMaterial({ color: 0x61ffec });
  const pulse = new T.MeshBasicMaterial({ color: 0xff7632 });
  const glass = new T.MeshStandardMaterial({
    color: 0x469490,
    transparent: true,
    opacity: 0.29,
    roughness: 0.22,
    side: T.DoubleSide,
    depthWrite: false,
  });
  function box(
    m: T.Material,
    x: number,
    y: number,
    d: number,
    w: number,
    h: number,
    l: number,
  ) {
    return solid(scene, new T.BoxGeometry(w, h, l), m, x, y, -d);
  }
  function hoop(
    m: T.Material,
    x: number,
    y: number,
    d: number,
    r: number,
    width: number,
  ) {
    return solid(scene, new T.TorusGeometry(r, width, 7, 48), m, x, y, -d);
  }
  function light(
    hex: number,
    y: number,
    d: number,
    intensity: number,
    range: number,
  ) {
    const l = new T.PointLight(hex, intensity, range);
    l.position.set(0, y, -d);
    scene.add(l);
    return l;
  }
  const bolts = batch(scene, new T.IcosahedronGeometry(1), iron);
  function flange(d: number, r: number, y: number) {
    hoop(brass, 0, y, d, r, 0.21);
    hoop(rubber, 0, y, d - 0.04, r - 0.2, 0.065);
    for (let i = 0; i < 32; i++) {
      const a = (i * pi) / 16;
      bolts.add(
        new V(r * sin(a), y + r * cos(a), -d + 0.2),
        0.067,
        0.067,
        0.067,
        new C(),
      );
    }
  }
  function pod(x: number, d: number) {
    solid(
      scene,
      new T.CylinderGeometry(2.16, 2.4, 3.8, 24),
      white,
      x,
      1.98,
      -d,
    );
    for (const y of [0.46, 3.48, 3.85])
      solid(scene, new T.CylinderGeometry(2.38, 2.38, 0.2, 28), iron, x, y, -d);
    solid(
      scene,
      new T.SphereGeometry(2.13, 32, 14, 0, 2 * pi, 0, pi / 2),
      glass,
      x,
      3.92,
      -d,
    );
    for (let i = 0; i < 6; i++)
      hoop(iron, x, 3.92, d, 2.14, 0.043).rotation.y = (i * pi) / 6;
    solid(scene, new T.CylinderGeometry(0.065, 0.065, 4, 8), iron, x, 5, -d);
    solid(scene, new T.SphereGeometry(0.14), pulse, x, 7, -d);
    for (let i = -1; i <= 1; i++) {
      const h = hoop(
        iron,
        x + 0.93 * i,
        2.45,
        d - 2.17 + 0.18 * i * i,
        0.39,
        0.09,
      );
      h.rotation.y = i * 0.4;
      const w = solid(
        scene,
        new T.CircleGeometry(0.36, 20),
        ice,
        x + 0.93 * i,
        2.45,
        -d + 2.21 - 0.18 * i * i,
      );
      w.rotation.y = i * 0.4;
    }
  }
  // Kestrel's pressure hull, torn open at both bulkheads.
  const hull = finish("#43606a");
  hull.side = T.DoubleSide;
  solid(
    scene,
    new T.CylinderGeometry(2.29, 2.29, 12, 40, 1, true),
    hull,
    0,
    2.24,
    -13,
  ).rotation.x = pi / 2;
  for (let i = 0; i <= 8; i++) {
    const d = 7 + i * 1.5;
    hoop(iron, 0, 2.24, d, 2.27, 0.13);
    if (i % 2 === 0) hoop(i === 0 ? gold : ice, 0, 2.24, d + 0.12, 2.18, 0.032);
  }
  for (let i = 0; i < 6; i++) {
    for (const s of [-1, 1]) {
      const d = 8.6 + 1.66 * i;
      hoop(brass, s * 2.19, 2.88, d, 0.25, 0.056).rotation.y = pi / 2;
      solid(
        scene,
        new T.CircleGeometry(0.21, 16),
        i === 2 ? gold : rubber,
        s * 2.23,
        2.88,
        -d,
      ).rotation.y = (pi * s) / 2;
    }
  }
  box(brass, 0, 4.27, 18.3, 0.19, 2.6, 0.89).rotation.x = 0.32;
  flange(7, 2.32, 2.24);
  flange(19, 2.32, 2.24);
  box(iron, 0, 5.1, 11, 1.52, 2.06, 3.65);
  box(brass, 0, 5.7, 11, 1.59, 0.22, 3.72);
  for (const s of [-1, 1]) {
    box(rubber, 0.34 * s, 5.39, 9.15, 0.48, 0.22, 0.11);
    box(iron, s * 2.75, 2, 10, 3.8, 0.22, 1.86).rotation.z = s * 0.12;
    rod(scene, iron, 0.082, [
      new V(0.41 * s, 5.9, -11),
      new V(0.41 * s, 7.2 + s * 0.4, -11),
      new V(0.41 * s, 7.32 + s * 0.4, -10.65),
    ]);
    box(brass, s * 1.55, 1.15, 13, 0.4, 0.48, 10);
    box(gold, s * 1.33, 1.35, 13, 0.055, 0.048, 10);
    for (let i = 0; i < 6; i++) {
      const d = 9.6 + i * 1.4;
      box(rubber, 1.91 * s, 2.28, d, 0.34, 1.27, 1.09);
      box(i === 4 ? gold : ice, 1.728 * s, 2.43, d, 0.042, 0.42, 0.78);
      box(iron, 1.64 * s, 1.77, d, 0.68, 0.11, 1.1);
    }
  }
  box(iron, 0, 0.42, 13, 2.88, 0.18, 12);
  const grate = batch(scene, new T.BoxGeometry(1, 1, 1), rubber);
  for (let i = 0; i < 66; i++)
    grate.add(new V(0, 0.52, -7 - 0.18 * i), 2.52, 0.04, 0.06, new C());
  grate.finish();
  const growth = batch(scene, new T.IcosahedronGeometry(1), rust);
  for (let i = 0; i < 340; i++) {
    const a = rand() * 2 * pi,
      r = 0.03 + rand() ** 3 * 0.18;
    growth.add(
      new V(2.42 * cos(a), 2.24 + 2.42 * sin(a), -6.92 - rand() * 0.52),
      r,
      r * 1.7,
      r,
      new C().setHSL(0.07 + rand() * 0.16, 0.47, 0.47),
    );
  }
  growth.finish();
  light(0xff8731, 2.96, 9, 13, 6);
  light(0x20d7fe, 2.96, 15, 19, 7);
  // Flooded wet lab with bent conduits and a school in the rafters.
  for (const s of [-1, 1]) {
    pod(s * 5, 32.7);
    box(iron, s * 3.47, 2.35, 30, 3.05, 4.7, 0.64);
    box(white, s * 3.47, 2.35, 42, 3.05, 4.7, 0.64);
    box(glass, 4.4 * s, 2.52, 36, 0.12, 4.34, 12);
    box(iron, 3.5 * s, 1.09, 36, 1.29, 0.21, 10.6);
    for (let j = 0; j < 4; j++) {
      const d = 32 + j * 2.57;
      solid(
        scene,
        new T.CylinderGeometry(0.51, 0.51, 1.68, 16),
        glass,
        s * 3.36,
        2.09,
        -d,
      );
      for (const y of [1.32, 2.91])
        solid(
          scene,
          new T.CylinderGeometry(0.57, 0.57, 0.17, 16),
          iron,
          s * 3.36,
          y,
          -d,
        );
      for (let k = 0; k < 4; k++) {
        solid(
          scene,
          new T.SphereGeometry(0.105, 10, 7),
          j % 2 ? ice : gold,
          3.36 * s + 0.22 * cos(k * 2),
          1.6 + k * 0.32,
          -d + 0.17 * sin(k),
        );
      }
    }
  }
  box(iron, 0, 0.2, 36, 9.4, 0.32, 12.6);
  box(glass, 0, 4.78, 36, 9, 0.14, 12);
  for (let i = 0; i < 7; i++) {
    const d = 30 + 2 * i;
    box(white, 0, 4.62, d, 9.6, 0.38, 0.35);
    box(ice, 0, 4.4, d, 3.78, 0.07, 0.17);
    for (const s of [-1, 1]) {
      box(iron, s * 4.4, 2.25, d, 0.24, 4.48, 0.24);
      box(brass, s * 1.7, 0.42, d + 0.91, 0.12, 0.07, 1.58);
    }
  }
  for (const d of [29.6, 41.6]) flange(d, 2.28, 2.34);
  for (let i = 0; i < 5; i++) {
    const x = 0.35 * i - 0.9;
    rod(scene, rubber, 0.05, [
      new V(x, 4.58, -32),
      new V(x, 3.38 + rand(), -33.8),
      new V(x + 0.3, 4.63, -37),
    ]);
  }
  light(0x29eadc, 3.2, 35, 34, 10);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      box(brass, s * 3.48, 0.67 + i * 0.22, 29.64, 2.72, 0.083, 0.045);
    box(iron, s * 3.57, 2.54, 29.6, 2.31, 1.67, 0.11);
    for (let i = -1; i <= 1; i++)
      box(
        i === 0 ? ice : glass,
        s * 3.57 + 0.65 * i,
        2.54,
        29.51,
        0.56,
        1.33,
        0.08,
      );
  }
  // A recorder sits beside the swim lane at each stop.
  for (const { d } of tapes) {
    const x = -0.94;
    box(iron, x, 0.83, d + 3.45, 1.12, 0.89, 0.54);
    box(rubber, x, 1.52, d + 3.45, 1.18, 0.81, 0.62);
    for (const s of [-1, 1]) {
      const cx = x + 0.28 * s;
      hoop(brass, cx, 1.55, d + 3.11, 0.195, 0.037);
      hoop(pulse, cx, 1.55, d + 3.09, 0.088, 0.025);
      for (let j = 0; j < 3; j++) {
        const a = (2 * pi * j) / 3;
        box(
          white,
          cx + 0.144 * sin(a),
          1.55 + 0.144 * cos(a),
          d + 3.09,
          0.038,
          0.06,
          0.025,
        ).rotation.z = -a;
      }
    }
    for (let i = 0; i < 7; i++)
      box(
        i % 2 ? pulse : gold,
        x + 0.135 * (i - 3),
        1.24,
        d + 3.09,
        0.085,
        0.043,
        0.045,
      );
    rod(scene, rubber, 0.046, [
      new V(x, 0.92, -d - 3.16),
      new V(x + 0.32, 0.53, -d - 2.93),
      new V(x - 0.37, 0.48, -d - 2.11),
    ]);
  }
  flange(55, 3.84, 3.86);
  for (let i = 0; i < 24; i++) {
    const a = (i * pi) / 12,
      x = sin(a) * 3.81,
      y = 3.86 + cos(a) * 3.81;
    box(iron, x, y, 55, 0.49, 0.79, 0.64).rotation.z = -a;
    box(ice, x, y, 54.64, 0.13, 0.51, 0.08).rotation.z = -a;
  }
  bolts.finish();
  const shimmer = light(0x63baff, 4, 56, 48, 16);
  const rings = Array.from({ length: 3 }, () =>
    hoop(
      new T.MeshBasicMaterial({
        color: 0x5dffe7,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      }),
      0,
      3.86,
      55,
      0.99,
      0.009,
    ),
  );
  const fish = batch(
    scene,
    new T.OctahedronGeometry(1),
    finish("#aae5dc", "#154852"),
  );
  for (let i = 0; i < 74; i++)
    fish.add(
      new V(4 * rand() - 2, 1.8 * rand(), 3 * rand()),
      0.187,
      0.076,
      0.056,
      new C(),
    );
  const school = fish.finish();
  const podGroup = new T.Group();
  scene.add(podGroup);
  const whales = [8.1, 3.75, 6.6].map((size, i) => {
    const animal = new T.Group();
    podGroup.add(animal);
    animal.scale.setScalar(size);
    const move = cetacean(animal, true, i);
    animal.traverse((o) => {
      if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial)
        o.material.emissive.set("#16537a");
    });
    return (t: number) => {
      move(t * 1.63 + i);
      animal.position.set(
        2.25 * sin(t * 0.46 + i * 2),
        [4, 2.21, 6.3][i] + 0.26 * sin(t * 1.37 + i),
        -59 - i,
      );
      animal.rotation.y = 0.48 * cos(t * 0.46 + i * 2);
    };
  });
  const sun = new T.DirectionalLight(0x79caff, 1.4);
  sun.position.set(-5, 8, 2);
  const lamp = new T.SpotLight(0xffefd6, 129, 20, 0.69, 0.85, 1.8);
  scene.add(
    sun,
    new T.HemisphereLight(0xa6eaff, 0x293d7f, 0.63),
    lamp,
    lamp.target,
  );
  const aim = new V();
  function render(
    pose: Roam,
    t: number,
    camera: T.PerspectiveCamera,
    on: boolean,
  ) {
    const narrow = camera.aspect < 1;
    camera.position.set(pose.x, pose.y, pose.z);
    camera.rotation.set(
      pose.pitch -
        (narrow ? 0.21 : 0.024) +
        (pose.answered && pose.z < -46 ? 0.12 : 0),
      -pose.yaw,
      0,
      "YXZ",
    );
    camera.clearViewOffset();
    camera.fov = narrow ? 96 : 66;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    lamp.position.copy(camera.position);
    lamp.target.position
      .set(0, 0, -1)
      .applyQuaternion(camera.quaternion)
      .add(camera.position);
    lamp.intensity = on ? 129 : 0;
    pulse.color.set(0xff741a).multiplyScalar(0.69 + 0.31 * cos(t * 4));
    school.position.set(
      2.6 * sin(0.62 * t),
      2.17 + 0.2 * sin(t),
      -39 + 1.6 * cos(0.62 * t),
    );
    snow(t);
    rings.forEach((ring, i) => {
      const u = (t * 0.36 + i / 3) % 1;
      ring.visible = pose.answered;
      ring.position.z = -55 - u * 6;
      ring.scale.setScalar(1 + u * 5);
      if (ring.material instanceof T.MeshBasicMaterial)
        ring.material.opacity = 0.46 * Math.sin(u * pi);
    });
    podGroup.visible = pose.answered;
    shimmer.intensity = pose.answered ? 185 : 48;
    if (pose.answered) for (const move of whales) move(t);
    function framed(d: number, h: number, range: number) {
      aim.set(0, h, -d);
      if (aim.distanceTo(camera.position) > range) return false;
      aim.project(camera);
      return (
        Math.abs(aim.x) < 0.98 && Math.abs(aim.y) < 0.94 && Math.abs(aim.z) < 1
      );
    }
    if (pose.answered && framed(59, 3.6, 16)) return reunion;
    if (framed(55, 3.2, 13)) return tapes[2].site;
    if ([30, 34, 38, 42].some((d) => framed(d, 2.45, 13))) return tapes[1].site;
    if ([7, 11, 15, 19].some((d) => framed(d, 2.2, 13))) return tapes[0].site;
    return undefined;
  }
  return { scene, render };
}
