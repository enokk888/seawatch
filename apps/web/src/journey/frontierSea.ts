import * as T from "three";
import {
  chimneys,
  echo,
  inRange,
  lander,
} from "../../../../packages/science/abyssal";
import type { Roam } from "../../../../packages/science/roam";
import { batch, randomStream } from "./marine";
import { cetacean } from "./cetacean";

const V = T.Vector3,
  C = T.Color,
  { sin, cos } = Math;
const tau = Math.PI * 2;
export function finish(color: string, emissive = "#000000") {
  return new T.MeshStandardMaterial({
    color,
    emissive,
    roughness: 0.72,
    flatShading: true,
  });
}
export function solid(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  material: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
export function rod(
  parent: T.Object3D,
  mat: T.Material,
  r: number,
  points: T.Vector3[],
) {
  return solid(
    parent,
    new T.TubeGeometry(new T.CatmullRomCurve3(points), points.length * 4, r, 9),
    mat,
  );
}

export function basin(scene: T.Scene) {
  const rand = randomStream(944),
    floor = new T.PlaneGeometry(42, 94, 105, 235);
  floor.rotateX(-Math.PI / 2);
  const pos = floor.attributes.position,
    tones = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    const edge = Math.max(0, Math.abs(x) - 5);
    const y =
      0.095 * sin(x * 2 + z) +
      0.12 * sin(z * 1.6) +
      0.14 * rand() +
      edge * 0.54 * (0.9 + 0.3 * sin(z) + 0.34 * rand());
    pos.setY(i, y - 0.22);
    const value = (0.64 + 0.4 * rand()) * (0.84 + 0.13 * sin(3 * x + z * 2));
    tones.push(0.22 * value, 0.33 * value, 0.4 * value);
  }
  floor.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
  floor.computeVertexNormals();
  solid(
    scene,
    floor,
    new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }),
    0,
    0,
    -30,
  );
  const basalt = batch(
    scene,
    new T.IcosahedronGeometry(1, 0),
    finish("#ffffff"),
  );
  for (let i = 0; i < 1900; i++) {
    const side = i % 2 ? 1 : -1,
      z = 9 - 82 * rand(),
      wall = i < 340;
    const x = side * (wall ? 9 + 6 * rand() : 7 * rand()),
      r = wall ? 0.8 + 2.7 * rand() : 0.026 + 0.33 * rand() ** 3;
    basalt.add(
      new V(x, -0.1, z),
      r,
      r * (wall ? 1 + 2 * rand() : 0.8),
      r,
      new C("#35576a").multiplyScalar(0.38 + rand()),
      new V(0.6 * rand() - 0.3, 1, 0.4 * rand()).normalize(),
    );
  }
  basalt.finish();
  const path = batch(
    scene,
    new T.OctahedronGeometry(1),
    finish("#67e8ed", "#15999e"),
  );
  for (let i = 0; i < 210; i++) {
    const d = rand() * 51;
    path.add(
      new V(0.76 * sin(d * 0.53) + 0.48 * (rand() - 0.5), 0.09, -d),
      0.024,
      0.09 * rand() + 0.035,
      0.035,
      new C("#c7fffa"),
    );
  }
  path.finish();
  const dust = new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 3800 }, () => [
        18 * rand() - 9,
        12 * rand(),
        6 - 78 * rand(),
      ]).flat(),
      3,
    ),
  );
  const snow = new T.Points(
    dust,
    new T.PointsMaterial({
      color: 0x9befff,
      size: 0.018,
      opacity: 0.54,
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(snow);
  return (t: number) => {
    snow.position.set(0.35 * sin(t * 0.4), 0.25 * cos(t * 0.52), 0);
  };
}

function smokers(scene: T.Scene) {
  const rand = randomStream(313);
  const crust = batch(scene, new T.IcosahedronGeometry(1), finish("#ffffff"));
  const tubes = batch(
    scene,
    new T.CylinderGeometry(0.7, 1, 1, 7),
    finish("#fff5d5"),
  );
  const tips = batch(
    scene,
    new T.IcosahedronGeometry(1),
    finish("#f43834", "#bb2113"),
  );
  const crystals = batch(
    scene,
    new T.ConeGeometry(1, 1, 5),
    finish("#ffd996", "#b3450c"),
  );
  const particles = [];
  const ore = finish("#a25329", "#f86916");
  for (const [x, d, h, r] of chimneys) {
    solid(
      scene,
      new T.CylinderGeometry(r * 0.39, r, h, 12),
      finish("#453232"),
      x,
      h / 2,
      -d,
    );
    for (let i = 0; i < 380; i++) {
      const a = tau * rand(),
        u = rand(),
        width = r * (1 - 0.64 * u),
        s = width * (0.12 + rand() * 0.36);
      crust.add(
        new V(x + cos(a) * width, h * u, -d + sin(a) * width),
        s,
        s * 1.45,
        s,
        new C(rand() < 0.21 ? "#ad6228" : "#3f3639").multiplyScalar(
          0.48 + rand(),
        ),
      );
    }
    solid(
      scene,
      new T.TorusGeometry(0.36 * r, 0.069, 7, 28),
      ore,
      x,
      h,
      -d,
    ).rotation.x = Math.PI / 2;
    for (let i = 0; i < 79; i++) {
      const a = rand() * tau,
        b = r + 0.35 + rand() * 0.87,
        l = 0.25 + rand() * 0.91;
      const p = new V(x + b * cos(a), -0.11, -d + b * sin(a)),
        axis = new V(0.3 * cos(a), 1, 0.35 * sin(a)).normalize();
      if (i % 3 === 0) crystals.add(p, 0.15, l * 1.8, 0.15, new C(), axis);
      else {
        tubes.add(
          p.clone().addScaledVector(axis, l * 0.5),
          0.035,
          l,
          0.035,
          new C(),
          axis,
        );
        const crown = p.addScaledVector(axis, l);
        for (let j = -1; j <= 1; j++) {
          const ray = axis
            .clone()
            .add(new V(j * 0.39, 0, 0.2 * sin(i)))
            .normalize();
          tips.add(
            crown.clone().addScaledVector(ray, 0.077),
            0.031,
            0.126,
            0.041,
            new C(),
            ray,
          );
        }
      }
    }
    for (let i = 0; i < 145; i++)
      particles.push(x, h, -d, rand(), rand() * tau);
  }
  crust.finish();
  tubes.finish();
  tips.finish();
  crystals.finish();
  const plume = new T.InstancedInterleavedBuffer(
    new Float32Array(particles),
    5,
  );
  const quad = new T.PlaneGeometry(1, 1);
  const geom = new T.InstancedBufferGeometry();
  geom.setIndex(quad.index);
  geom.setAttribute("position", quad.attributes.position);
  geom.instanceCount = particles.length / 5;
  geom.setAttribute("mouth", new T.InterleavedBufferAttribute(plume, 3, 0));
  geom.setAttribute("seed", new T.InterleavedBufferAttribute(plume, 2, 3));
  const time = { value: 0 };
  const smoke = solid(
    scene,
    geom,
    new T.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 mouth;attribute vec2 seed;uniform float time;varying float u;varying vec2 p;
 void main(){
 u=fract(seed.x+time*(.17+.014*seed.y));
 vec3 pt=mouth+vec3((.1+u*.88)*sin(seed.y+time*.56)+u*u*1.8,u*6.,(.13+.47*u)*cos(seed.y+time));
 vec4 v=modelViewMatrix*vec4(pt,1.);
 v.xy+=position.xy*(.57+u*2.7);
 gl_Position=projectionMatrix*v;p=position.xy;
 }`,
      fragmentShader: `varying vec2 p;varying float u;
 void main(){gl_FragColor=vec4(mix(vec3(.39,.135,.04),vec3(.009,.013,.028),smoothstep(.0,.13,u)),.55*exp(-dot(p,p)*21.)*(1.-u));}`,
    }),
  );
  smoke.frustumCulled = false;
  const flare = new T.PointLight(0xff6422, 34, 11);
  flare.position.set(0.1, 2.4, -7);
  scene.add(flare);
  return (t: number) => {
    time.value = t;
    flare.intensity = 31 + 4 * sin(3 * t) + 3 * sin(7 * t);
  };
}

function skeleton(scene: T.Scene) {
  const bone = finish("#decaa2", "#201b17");
  const vertebrae = batch(scene, new T.IcosahedronGeometry(1, 1), bone);
  const knobs = batch(scene, new T.CylinderGeometry(0.45, 1, 1, 8), bone);
  const ivory = new C();
  for (let i = 0; i < 38; i++) {
    const f = i / 37,
      d = 26 + i * 0.59,
      y = 4.15 - 3.88 * T.MathUtils.smoothstep(f, 0.32, 1);
    const x = f ** 3 * 3,
      r = 0.55 - 0.38 * f;
    vertebrae.add(new V(x, y, -d), r, r, 0.29, ivory);
    knobs.add(
      new V(x, y + r, -d),
      r * 0.32,
      r * 2.13,
      r * 0.34,
      ivory,
      new V(0.04, 1, -0.28).normalize(),
    );
    for (const s of [-1, 1]) {
      knobs.add(
        new V(x + s * r, y, -d),
        r * 0.31,
        r * 1.76,
        r * 0.31,
        ivory,
        new V(s, 0.2, -0.25).normalize(),
      );
      if (i < 16) {
        const a = 2.24 + 0.61 * sin(i * 0.27) - i * 0.038;
        rod(scene, bone, 0.172 - 0.004 * i, [
          new V(0.24 * s, y, -d),
          new V(s * a * 0.74, y - 0.38, -d - 0.21),
          new V(s * a, y - 1.6, -d - 0.42),
          new V(s * a * 0.86, 0.78, -d - 0.68),
          new V(s * a * 0.61, 0.1, -d - 0.94),
        ]);
      }
    }
  }
  for (const s of [-1, 1]) {
    // Paired upper and lower jaws open into the rib vault.
    rod(scene, bone, 0.31, [
      new V(s * 0.21, 3.8, -20.4),
      new V(1.34 * s, 3.75, -22),
      new V(s * 2.31, 3.06, -24.4),
      new V(s * 1.88, 2.28, -26),
    ]);
    rod(scene, bone, 0.25, [
      new V(0.12 * s, 0.18, -19.8),
      new V(s * 1.78, 0.42, -21.6),
      new V(s * 2.55, 0.65, -24),
      new V(s * 1.88, 2.28, -26),
    ]);
    vertebrae.add(new V(s * 1.1, 3.71, -25), 1.52, 0.68, 1.52, ivory);
    vertebrae.add(new V(s * 2.21, 2.97, -25.5), 0.57, 0.79, 0.87, ivory);
    rod(scene, bone, 0.32, [
      new V(s * 2.45, 1, -27),
      new V(s * 3.6, 0.38, -26),
      new V(s * 4.34, 0.27, -27.1),
    ]);
    for (let j = 0; j < 5; j++)
      rod(scene, bone, 0.085, [
        new V(s * 4.27, 0.28, -27),
        new V(s * (4.32 + j * 0.29), 0.24, -28),
        new V(s * (4.3 + j * 0.38), 0.1, -30.6 + j * 0.19),
      ]);
  }
  vertebrae.finish();
  knobs.finish();
  const cable = finish("#dc6928", "#331004");
  for (const start of [33, 42.6]) {
    rod(
      scene,
      cable,
      0.067,
      Array.from({ length: 50 }, (_, i) => {
        const d = T.MathUtils.lerp(start, start === 33 ? 41.9 : 55, i / 49);
        return new V(
          0.9 + 0.49 * sin(d * 0.76),
          0.145 + 0.035 * sin(d * 3),
          -d,
        );
      }),
    );
  }
  const blue = new T.PointLight(0x20f6ef, 56, 15);
  blue.position.set(0, 2, -30);
  scene.add(blue);
}

function lanterns(scene: T.Scene) {
  const rand = randomStream(558);
  const fish = new T.Group();
  scene.add(fish);
  const bodies = batch(fish, new T.SphereGeometry(1, 10, 7), finish("#83b8c2"));
  const fins = batch(fish, new T.ConeGeometry(1, 1, 6), finish("#36bba2"));
  const spots = batch(
    fish,
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({ color: 0x61ffe7 }),
  );
  for (let i = 0; i < 32; i++) {
    const p = new V(rand() * 4 - 2, rand() * 1.34 - 0.67, rand() * 2.2 - 1.1);
    const r = 0.07 + 0.06 * rand();
    bodies.add(p, r * 2.5, r, r * 0.75, new C());
    fins.add(
      p.clone().add(new V(-r * 2.54, 0, 0)),
      r,
      r * 1.55,
      r * 0.33,
      new C(),
      new V(1, 0, 0),
    );
    spots.add(
      p.clone().add(new V(r * 1.41, 0.016, r * 0.59)),
      0.018,
      0.018,
      0.018,
      new C(),
    );
  }
  bodies.finish();
  fins.finish();
  spots.finish();
  return (t: number) => {
    const a = t * 0.66;
    fish.position.set(3.4 * sin(a), 1.81 + 0.47 * sin(2 * a), -25 + 2 * cos(a));
    fish.rotation.y = Math.atan2(2 * sin(a), 3.4 * cos(a));
    fish.rotation.z = 0.16 * sin(t * 2);
  };
}

function relic(scene: T.Scene) {
  const steel = finish("#738493"),
    paint = finish("#f18a25", "#3b1504"),
    black = finish("#122939");
  const base = new T.Group();
  scene.add(base);
  base.position.z = -lander;
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      rod(base, steel, 0.086, [
        new V(x * 1.52, 0.13, z * 1.25),
        new V(x * 0.82, 1.3, z * 0.68),
      ]);
      solid(
        base,
        new T.CylinderGeometry(0.33, 0.41, 0.13, 12),
        paint,
        x * 1.52,
        0.14,
        z * 1.25,
      );
      solid(
        base,
        new T.SphereGeometry(0.34, 16, 12),
        paint,
        x * 0.83,
        1.3,
        z * 0.68,
      );
    }
  solid(base, new T.BoxGeometry(2.42, 0.34, 1.93), paint, 0, 0.91);
  solid(base, new T.BoxGeometry(2.54, 0.12, 2), black, 0, 0.79);
  solid(base, new T.CylinderGeometry(0.69, 0.74, 0.58, 24), steel, 0, 1.34);
  for (let i = 0; i < 7; i++)
    solid(
      base,
      new T.BoxGeometry(0.13, 0.21, 0.04),
      black,
      i * 0.24 - 0.72,
      0.92,
      0.973,
    ).rotation.z = -0.42;
  for (const s of [-1, 1]) {
    rod(base, black, 0.038, [
      new V(0.52 * s, 1.34, 0.4),
      new V(0.82 * s, 1.59, 0.78),
      new V(1.16 * s, 0.97, 0.94),
      new V(1.39 * s, 0.54, 1.14),
    ]);
    solid(
      base,
      new T.CylinderGeometry(0.13, 0.13, 0.086, 16),
      steel,
      s,
      0.91,
      1,
    ).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 4; i++)
    solid(
      base,
      new T.TorusGeometry(0.704, 0.02, 6, 36),
      black,
      0,
      1.14 + 0.082 * i,
    ).rotation.x = Math.PI / 2;
  rod(base, black, 0.067, [
    new V(0.88, 0.9, 0.95),
    new V(1, 0.26, 1.36),
    new V(0.9 + 0.49 * sin(55 * 0.76), 0.145, 0),
  ]);
  const beacon = new T.MeshBasicMaterial({ color: 0xffa245 });
  solid(base, new T.CylinderGeometry(0.64, 0.64, 0.085, 32), beacon, 0, 1.65);
  for (let i = 0; i < 3; i++)
    solid(
      base,
      new T.SphereGeometry(0.057, 10, 9),
      beacon,
      0.25 * i - 0.25,
      1.34,
      0.72,
    );
  rod(base, steel, 0.035, [new V(-1, 0.9, -0.6), new V(-1.28, 3.24, -0.64)]);
  solid(base, new T.SphereGeometry(0.11), beacon, -1.28, 3.24, -0.64);
  const ghost = new T.Group();
  base.add(ghost);
  const animate = cetacean(ghost, true);
  const time = { value: 0 };
  const hologram = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time },
    vertexShader: `varying vec3 n;varying vec3 v;varying float h;
 #include <common>
 #include <skinning_pars_vertex>
 void main(){
 #include <beginnormal_vertex>
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 n=normalMatrix*objectNormal;v=(modelViewMatrix*vec4(transformed,1.)).xyz;h=(modelMatrix*vec4(transformed,1.)).y;gl_Position=projectionMatrix*vec4(v,1.);}`,
    fragmentShader: `uniform float time;varying vec3 n;varying vec3 v;varying float h;
 void main(){
 float edge=pow(1.-abs(dot(normalize(n),normalize(v))),2.);
 float line=smoothstep(.22,.62,sin(122.*h-6.*time));
 gl_FragColor=vec4(.19,.95,1.,.16+.62*edge+.27*line);
 }`,
  });
  ghost.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.material.dispose();
      o.material = hologram;
    }
    if (o instanceof T.Line) o.visible = false;
  });
  ghost.scale.setScalar(4.65);
  const beam = solid(
    base,
    new T.CylinderGeometry(2.15, 0.42, 1.48, 48, 1, true),
    new T.MeshBasicMaterial({
      color: 0x22edff,
      opacity: 0.09,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    0,
    2.4,
  );
  const glow = new T.PointLight(0xff7926, 9, 10);
  glow.position.set(0, 2, 0.8);
  base.add(glow);
  return (t: number, awake: boolean) => {
    ghost.visible = beam.visible = awake;
    time.value = t;
    beacon.color
      .set(awake ? 0x44ffff : 0xff731c)
      .multiplyScalar(0.66 + 0.34 * cos(t * 4));
    glow.color.copy(beacon.color);
    if (awake) {
      animate(t * 1.8);
      ghost.position.set(0.17 * sin(t), 3.12 + 0.09 * sin(t * 1.8), 0);
      ghost.rotation.set(0.16, 0.42 * sin(t * 0.6), 0.07 * cos(t));
    }
  };
}

export function frontierSea() {
  const scene = new T.Scene();
  scene.background = new C("#041326");
  scene.fog = new T.FogExp2("#07273c", 0.076);
  const drift = basin(scene),
    rise = smokers(scene),
    project = relic(scene);
  skeleton(scene);
  const shoal = lanterns(scene);
  const sun = new T.DirectionalLight(0x6bbaff, 1.25);
  sun.position.set(-4, 7, -3);
  const lamp = new T.SpotLight(0xfff1d8, 195, 22, 0.67, 0.91, 1.72);
  scene.add(
    sun,
    new T.HemisphereLight(0xa6eaff, 0x293d7f, 0.68),
    lamp,
    lamp.target,
  );
  const target = new V();
  function render(
    pose: Roam,
    t: number,
    camera: T.PerspectiveCamera,
    on: boolean,
  ) {
    const { x, y, z } = pose;
    camera.position.set(x, y, z);
    const narrow = camera.aspect < 1;
    camera.rotation.set(
      pose.pitch - (narrow ? 0.26 : 0.046),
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
    lamp.intensity = on ? 138 : 0;
    const awake = !on && inRange(x, y, -z);
    shoal(t);
    drift(t);
    rise(t);
    project(t, awake);
    function framed(a: number, b: number, c: number, range: number) {
      target.set(a, b, -c);
      if (target.distanceTo(camera.position) > range) return false;
      target.project(camera);
      return (
        Math.abs(target.x) < 0.98 &&
        Math.abs(target.y) < 0.9 &&
        Math.abs(target.z) < 1
      );
    }
    if (awake && framed(0, 3.1, lander, 9)) return echo;
    if (framed(0, 1.3, lander, 12)) return "Survey lander";
    if ([23, 26, 29, 32, 35, 38, 41, 44].some((d) => framed(0, 2, d, 12)))
      return "Whale fall";
    if (chimneys.some(([cx, d, h]) => framed(cx, h * 0.7, d, 12)))
      return "Vent garden";
    return undefined;
  }
  return { scene, render };
}
