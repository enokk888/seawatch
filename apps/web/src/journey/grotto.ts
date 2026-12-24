import { outcrop } from "./outcrop";
import * as T from "three";
import { mouths, type Roam } from "../../../../packages/science/roam";
import type { Biome } from "../../../../packages/science/biomes";
import { batch, randomStream } from "./marine";

const hues = {
  lagoon: ["#44ffed", "#ffb142", "#ff6fca"],
  kelp: ["#ffc04a", "#48ffb3", "#fff56a"],
  arctic: ["#9feaff", "#55ffba", "#378aff"],
  vents: ["#ff5a18", "#ffb244", "#ff3459"],
  abyss: ["#34cbff", "#58ffe4", "#ae64ff"],
};
export function grotto(scene: T.Scene, id: Biome["id"], stone: T.Color) {
  const root = new T.Group();
  scene.add(root);
  const rand = randomStream(892 + hues[id][0].charCodeAt(1));
  const wallMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
  });
  wallMaterial.userData.textureStrength = 1.65;
  const walls = batch(root, outcrop(id === "arctic"), wallMaterial);
  const points: number[] = [],
    colors: number[] = [],
    seeds: number[] = [];
  const glow = new T.PointLight(0xffffff, 0, 9);
  root.add(glow);
  for (const [i, x] of mouths.entries()) {
    const tint = new T.Color(hues[id][i]);
    const relief =
      id === "abyss" ? 0.22 : id === "lagoon" ? 0.46 : id === "kelp" ? 0.63 : 1;
    const spires = id === "vents" || id === "arctic";
    const shade = () =>
      stone
        .clone()
        .lerp(tint, 0.035 * rand())
        .multiplyScalar(0.35 + rand() * 0.7);
    for (let j = 0; j < 12; j++) {
      const z = -6 - j * 0.81;
      for (const sign of [-1, 1]) {
        // Shoulder stones round the arch, with finer outcrops along the seam.
        for (let k = 0; k < 8; k++) {
          const a = rand() * Math.PI * 0.5;
          const r = 0.24 + rand() * 0.62;
          walls.add(
            new T.Vector3(
              x + sign * Math.sin(a) * (2.34 + r),
              1.64 + Math.cos(a) * (2.04 + r),
              z + 0.34 * rand(),
            ),
            r,
            r,
            0.62 + rand() * 0.4,
            shade(),
          );
        }
        if (j < 3) {
          const rise = relief * rand() * (spires ? 3 : 1.75);
          walls.add(
            new T.Vector3(x + sign * 3.1, 4.2 + rise * 0.45, z),
            1.23,
            rise + 0.9,
            1,
            shade(),
          );
        }
        for (let k = 0; k < 4; k++) {
          const w = 0.85 + rand() * 0.22;
          walls.add(
            new T.Vector3(x + sign * 3.23, k * 1.36, z),
            w,
            1.3 + rand() * 0.42,
            1.08,
            shade(),
          );
        }
      }
      for (let k = -2; k <= 2; k++)
        walls.add(
          new T.Vector3(
            x + k * 1.24,
            4.48 +
              0.42 * Math.cos(0.78 * j + i + k * 1.6) +
              0.43 * Math.sin(x + j * 0.6),
            z,
          ),
          1.36,
          1 + rand() * 0.32,
          1.09,
          shade(),
        );
    }
    for (let n = 0; n < 240; n++) {
      const a = rand() * Math.PI;
      const r = 0.06 + rand() ** 2 * 0.35;
      const dx = Math.cos(a) * (2.39 + r);
      const y = 1.49 + Math.sin(a) * (2.2 + r);
      walls.add(
        new T.Vector3(x + dx, y, -5.52),
        r,
        r * (spires ? 1.8 : 1),
        0.43 + rand() * 0.27,
        shade().lerp(tint, rand() * 0.24),
      );
      if (n % 4 === 0) mote(dx, y, -4.88, 1.3);
    }
    function mote(dx: number, y: number, z: number, size: number) {
      points.push(x + dx, y, z);
      colors.push(
        ...tint
          .clone()
          .lerp(new T.Color("white"), rand() ** 3 * 0.76)
          .toArray(),
      );
      seeds.push(rand() * 6.28, size);
    }
    // Scattered sparks draw the eye into the passage. Each chamber has its own moving constellation.
    for (let n = 0; n < 460; n++) {
      const f = rand();
      mote(
        Math.sin(f * 11) * 0.87 + (rand() - 0.5) * 1.3,
        0.5 + rand() * 0.6,
        3 - f * 16,
        0.25 + rand() * 0.65,
      );
    }
    for (let n = 0; n < 1900; n++) {
      const f = rand(),
        a = f * Math.PI * 2;
      const jitter = () => (rand() - 0.5) * (0.08 + 0.45 * rand() ** 3);
      const r =
        i === 0
          ? 1.32 + 0.25 * Math.sin(a * 7)
          : i === 1
            ? 0.4 + f * 1.6
            : 1.55 * Math.cos(3 * a);
      const angle = i === 1 ? a * 4 : a;
      mote(
        Math.cos(angle) * r + jitter(),
        1.92 + Math.sin(angle) * r * 0.87 + jitter(),
        -13.8 + 0.46 * Math.cos(a * 5) + jitter(),
        0.4 + rand() ** 3 * 1.5,
      );
    }
    for (let n = 0; n < 640; n++) {
      const a = rand() * 6.28;
      mote(
        Math.cos(a) * 2.12,
        1.87 + Math.sin(a) * 1.6,
        -5.7 - rand() * 9,
        0.45 + rand(),
      );
    }
  }
  walls.patches();
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("tint", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("seed", new T.Float32BufferAttribute(seeds, 2));
  const uniforms = { time: { value: 0 }, power: { value: 1 } };
  root.add(
    new T.Points(
      geo,
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `attribute vec3 tint;attribute vec2 seed;uniform float time,power;
 varying vec3 hue;varying float alpha;
 void main(){
 vec3 p=position;
 float a=time*.82+seed.x;
 p.xy+=.055*vec2(cos(a),sin(a));
 p.z+=.13*sin(time+p.x*2.);
 vec4 view=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*view;
 float d=max(.3,-view.z);
 hue=tint;
 alpha=power*(.52+.44*sin(a+time+p.z))*smoothstep(.2,1.,d)*(1.-smoothstep(10.,22.,d));
 gl_PointSize=clamp(seed.y*76./d,2.,90.);
 }`,
        fragmentShader: `varying vec3 hue;varying float alpha;
 void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(hue,alpha*(exp(-r*13.)+.12*exp(-r*5.)));}`,
      }),
    ),
  );
  return (t: number, on: boolean, pose?: Roam) => {
    root.visible = !!pose;
    if (!pose) return;
    uniforms.time.value = t;
    uniforms.power.value = on ? 0.72 : 1.6;
    const i = Math.max(0, Math.min(2, Math.round((pose.x - 3) / 10)));
    glow.color.set(hues[id][i]);
    glow.position.set(mouths[i], 2, -12.5);
    glow.intensity = (on ? 13 : 30) + 6 * Math.sin(t * 1.7);
  };
}
