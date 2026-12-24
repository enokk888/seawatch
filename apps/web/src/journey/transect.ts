import {
  kelpPatch,
  type Plant,
  currentField,
  wakeField,
  waterClock,
  type WaterClock,
} from "./waterMotion";
import * as T from "three";
import {
  cleft,
  floorAt,
  ramp,
  wrecks,
} from "../../../../packages/science/trench";
import { nightLife } from "./nightLife";
import type { Obstacle, Roam } from "../../../../packages/science/roam";
import { batch, randomStream } from "./marine";
import { shipwreck } from "./shipwreck";

const V = T.Vector3,
  C = T.Color;
export function transect(
  scene: T.Scene,
  obstacles: Obstacle[],
  shared?: WaterClock,
) {
  const root = new T.Group();
  scene.add(root);
  const rand = randomStream(1247);
  const jets: number[] = [],
    seeds: number[] = [];
  const clock = shared ?? waterClock();
  const chunks: T.Group[] = [];
  for (let n = 0; n < 6; n++) {
    const group = new T.Group();
    root.add(group);
    chunks.push(group);
    const stone = batch(
      group,
      new T.IcosahedronGeometry(1, 1),
      new T.MeshStandardMaterial({ flatShading: true }),
    );
    const tall = batch(
      group,
      new T.CylinderGeometry(0.56, 1, 1, 8),
      new T.MeshStandardMaterial(),
    );
    const flecks = batch(
      group,
      new T.IcosahedronGeometry(1, 0),
      new T.MeshBasicMaterial(),
    );
    const bed = new T.PlaneGeometry(62, 20, 145, 45);
    bed.rotateX(-Math.PI / 2);
    const pos = bed.getAttribute("position"),
      colors: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + 10,
        d = 27.5 + 20 * n - pos.getZ(i) + 10;
      const y =
        floorAt(d) -
        cleft(x, d) -
        0.26 +
        0.19 * Math.sin(x * 1.68 - d * 0.48) +
        0.18 * Math.cos(d * 1.48 + x * 0.44) +
        0.058 * Math.sin(x * 5 - d * 4) +
        0.065 * Math.cos(d * 8);
      pos.setXYZ(i, x, y, -d);
      colors.push(
        ...new C(n === 0 ? "#67754c" : "#445066")
          .multiplyScalar(0.52 + 0.48 * rand())
          .toArray(),
      );
    }
    bed.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    bed.computeVertexNormals();
    group.add(
      new T.Mesh(bed, new T.MeshStandardMaterial({ vertexColors: true })),
    );
    for (let j = 0; j < 320; j++) {
      const d = 19 + 20 * n + rand() * 20,
        x = rand() * 39 - 6;
      const h = rand() ** 3 * 0.45 + 0.05;
      stone.add(
        new V(x, floorAt(d) - cleft(x, d) - 0.15, -d),
        h * 1.6,
        h,
        h,
        new C("#364450").multiplyScalar(0.4 + rand()),
      );
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 30; j++) {
        const d = 19 + 20 * n + j * 0.68,
          base = floorAt(d);
        const x = 13 + side * (21 + rand() * 1.25);
        const height = 4 + rand() * 4 + 10 * ramp(d, 29, 44);
        stone.add(
          new V(x, base + height * 0.3, -d),
          3.1,
          height * 0.81,
          3.8,
          new C("#254157").multiplyScalar(0.46 + rand()),
        );
      }
    }
    // Fractured ridges divide the three entrances without blocking their central lanes.
    for (const x of [8, 18]) {
      for (let i = 0; i < 28; i++) {
        const d = 19 + 20 * n + rand() * 20;
        if (d < 35 || (d > 50 && d < 68) || (d > 95 && d < 118)) continue;
        const r = 0.55 + rand() * 1.36;
        const p = x + Math.sin(d * 0.66) * 0.87;
        const h = d < 50 ? 2 + rand() * 8 : 1 + 4 * rand();
        const base = floorAt(d);
        stone.add(
          new V(p, base, -d),
          r,
          h,
          r,
          new C("#385565").multiplyScalar(0.45 + rand()),
        );
        obstacles.push({ x: p, z: -d, r, top: h });
        for (let k = 0; k < 8; k++) {
          const a = rand() * 6.28;
          flecks.add(
            new V(
              p + Math.sin(a) * r,
              base + h * rand() * 0.63,
              -d + Math.cos(a) * r,
            ),
            0.045,
            0.068,
            0.045,
            new C("#7bffed"),
          );
        }
      }
    }
    if (n === 0) {
      const plants: Plant[] = [];
      for (let j = 0; j < 85; j++) {
        const x = rand() * 34 - 4,
          d = 19 + rand() * 14;
        if (
          Math.abs(x - 3 - Math.round((x - 3) / 10) * 10) < 1.9 ||
          Math.abs(Math.abs(x - 13) - 10 * (1 - ramp(d, 18, 38))) < 2
        )
          continue;
        const h = 4 + rand() * 6;
        plants.push({ x, y: floorAt(d) - 0.55, z: -d, height: h, phase: j });
      }
      group.add(kelpPatch(plants, clock, false));
    }
    if (n === 2 || n === 4) shipwreck(group, wrecks[n === 2 ? 0 : 1], n === 4);
    if (n === 2 || n === 3) {
      for (let j = 0; j < 36; j++) {
        const x = rand() * 33 - 4,
          d = 69 + rand() * 20;
        if (
          Math.abs(x - 3 - Math.round((x - 3) / 10) * 10) < 1.85 ||
          Math.floor((d - 19) / 20) !== n
        )
          continue;
        const h = 1 + rand() * 4.4;
        const y = floorAt(d);
        tall.add(new V(x, y + h / 2, -d), 0.64, h, 0.64, new C("#3d2c32"));
        obstacles.push({ x, z: -d, r: 0.66, top: h });
        for (let k = 0; k < 110; k++) {
          jets.push(x, y + h, -d);
          seeds.push(
            k / 110,
            2.4 * k + 1.6 * x,
            0.1 + 0.85 * Math.abs(Math.sin(k * 87 + x)),
          );
        }
        for (let k = 0; k < 18; k++) {
          const a = k * 2.4;
          flecks.add(
            new V(x + 0.32 * Math.cos(a), y + h, -d + 0.32 * Math.sin(a)),
            0.063,
            0.06,
            0.053,
            new C(k % 3 ? "#ff7745" : "#ffe3a2"),
          );
        }
      }
    }
    flecks.finish();
    stone.finish();
    tall.finish();
  }
  const plume = new T.BufferGeometry();
  plume.setAttribute("position", new T.Float32BufferAttribute(jets, 3));
  plume.setAttribute("seed", new T.Float32BufferAttribute(seeds, 3));
  const smoke = new T.Points(
    plume,
    new T.ShaderMaterial({
      uniforms: { time: clock },
      transparent: true,
      depthWrite: false,
      vertexShader:
        currentField +
        `attribute vec3 seed;uniform float time;varying float f;varying float opacity;
 void main(){
 f=fract(seed.x+time*.22);float a=seed.y+f*5.;
 float r=(.17+f*.8)*seed.z;
 vec3 p=position+vec3(r*cos(a)+f*f*1.35,f*4.5,r*sin(a));p.xz+=f*f*swCurrent(p,time);
 vec4 view=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*view;
 float d=max(.3,-view.z);
 opacity=(1.-f)*.49*(1.-smoothstep(8.,22.,d))*smoothstep(.2,1.,d);
 gl_PointSize=clamp((180.+f*480.)/d,2.,152.);
 }`,
      fragmentShader: `varying float f;varying float opacity;
 void main(){float r=length(gl_PointCoord-.5);
 gl_FragColor=vec4(mix(vec3(.96,.23,.05),vec3(.11,.15,.22),smoothstep(.0,.28,f)),opacity*(1.-smoothstep(.03,.5,r)));}`,
    }),
  );
  root.add(smoke);
  const dust = new T.BufferGeometry(),
    pts: number[] = [];
  for (let j = 0; j < 6200; j++) {
    const d = 17 + rand() * 117;
    const x = rand() * 34 - 4;
    pts.push(x, floorAt(d) + rand() * 9 - cleft(x, d) * 0.78, -d);
  }
  dust.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  const snow = new T.Points(
    dust,
    new T.PointsMaterial({
      size: 0.038,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      color: "#95f3ff",
      blending: T.AdditiveBlending,
    }),
  );
  snow.material.onBeforeCompile = (shader) => {
    shader.uniforms.swTime = clock;
    shader.uniforms.swWake = clock.wake;
    shader.vertexShader =
      currentField +
      wakeField +
      "uniform float swTime;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      transformed.xz+=.69*swCurrent(position,swTime)+.55*swDisplace(position);
      transformed.y+=.21*cos(swTime*.57+position.x);`,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `diffuseColor.a*=1.-smoothstep(.05,.25,dot(gl_PointCoord-.5,gl_PointCoord-.5));
     #include <opaque_fragment>`,
    );
  };
  root.add(snow);
  // Fish move along and across the current. Bodies and tails share the same tangent.
  const count = 140,
    mat = new T.MeshStandardMaterial({ color: "#8bcbd9", emissive: "#123545" });
  const fish = new T.InstancedMesh(new T.SphereGeometry(1, 8, 5), mat, count);
  const tails = new T.InstancedMesh(
    new T.ConeGeometry(1, 1, 4).rotateZ(-Math.PI / 2),
    mat,
    count,
  );
  fish.frustumCulled = tails.frustumCulled = false;
  root.add(fish, tails);
  const dummy = new T.Object3D();
  // A ribbon of fish winds between the canyon walls. Use the same two
  // geometries at every depth and only submit this school near the drop.
  const shoalSize = 122;
  const silver = new T.MeshStandardMaterial({
    color: "#62cfdc",
    emissive: "#238ba3",
    roughness: 0.36,
  });
  const shoal = new T.InstancedMesh(fish.geometry, silver, shoalSize);
  const fins = new T.InstancedMesh(tails.geometry, silver, shoalSize);
  shoal.frustumCulled = fins.frustumCulled = false;
  root.add(shoal, fins);
  const direction = new V();
  function spiral(t: number, pose?: Roam) {
    const eye = pose ? floorAt(-pose.z) + pose.y : 0;
    for (let i = 0; i < shoalSize; i++) {
      const a = t * 0.49 + i * 0.084 + 0.29 * Math.sin(i * 42);
      const r = 0.93 + 0.45 * Math.sin(i * 52),
        span = 3.5 + 0.69 * Math.cos(i * 25);
      const x = 13 + r * Math.cos(a);
      const d = 41.4 + span * Math.sin(a);
      const depth = i * 0.061 + 0.92 * Math.cos(i * 27);
      const y = -5.3 - depth + 1.6 * Math.cos(a + 0.47);
      dummy.position.set(x, y, -d);
      if (pose) {
        // Part around a free swimmer without shifting the rest of the school.
        const dx = x - pose.x,
          dy = y - eye,
          dz = -d - pose.z;
        const gap = Math.hypot(dx, dy, dz);
        if (gap < 1.6) {
          const push = (0.67 * (1 - ramp(gap, 0, 1.6))) / Math.max(0.05, gap);
          dummy.position.x += dx * push;
          dummy.position.y += dy * push;
          dummy.position.z += dz * push;
        }
      }
      direction
        .set(-r * Math.sin(a), -1.6 * Math.sin(a + 0.47), -span * Math.cos(a))
        .normalize();
      dummy.quaternion.setFromUnitVectors(axis, direction);
      dummy.rotateY(0.095 * Math.sin(6 * t + i));
      dummy.scale.set(0.166, 0.047, 0.034);
      dummy.updateMatrix();
      shoal.setMatrixAt(i, dummy.matrix);
      dummy.translateX(-0.172);
      dummy.rotateY(0.45 * Math.sin(6 * t + i - 0.8));
      dummy.scale.set(0.058, 0.096, 0.033);
      dummy.updateMatrix();
      fins.setMatrixAt(i, dummy.matrix);
    }
    shoal.instanceMatrix.needsUpdate = fins.instanceMatrix.needsUpdate = true;
  }
  const axis = new V(1, 0, 0);
  const beacon = new T.PointLight("#ff9a4e", 0, 10);
  root.add(beacon);
  let visitors: ReturnType<typeof nightLife> | undefined;
  return (d: number, t: number, pose?: Roam, on = true) => {
    const darkness = pose?.tide.darkness ?? 0;
    if (darkness > 0 && !visitors) visitors = nightLife(root);
    const residents = visitors?.(pose, t, on);
    const season = pose?.tide.offset ?? 0;
    const feeding = ramp(Math.sin(t * 0.38 + season), 0.45, 0.95);
    root.visible = d > -7;
    if (!shared) clock.value = t;
    smoke.visible = d > 45 && d < 114;
    if (!root.visible) return;
    chunks.forEach((g, i) => {
      g.visible = Math.abs(33 + 20 * i - d) < 48;
    });

    const wreck = wrecks[d > 84 ? 1 : 0];
    beacon.position.set(wreck.x - 1.6, floorAt(wreck.d) + 2.9, -wreck.d + 1.6);
    beacon.intensity = (13 + 1.6 * Math.sin(t * 2.5)) * (1 - 0.44 * darkness);
    beacon.color.setHex(0xff9a4e).lerp(new C(0x995cff), darkness);
    shoal.visible = fins.visible = d > 15 && d < 68;
    if (shoal.visible) spiral(t, pose);
    // Reuse the distant wreck light while it is outside the visible reach.
    if (d < 48) {
      const glow = ramp(d, 21, 32) * (1 - ramp(d, 43, 48));
      beacon.position.set(13, -8, -41);
      beacon.color.setHex(0x24cdff);
      beacon.intensity = glow * (69 + 7 * Math.sin(t * 0.86));
    } else beacon.intensity *= ramp(d, 48, 52);
    fish.count = tails.count = Math.floor(count * (1 - 0.93 * darkness));
    for (let i = 0; i < count; i++) {
      const a = t * 0.22 + i * 0.035 + season;
      const z = 25 + (i % 5) * 19 + Math.sin(a) * 13 + Math.sin(i * 21) * 2;
      const x = 13 + Math.cos(a) * (9 - 5 * feeding) + Math.sin(i * 42) * 2;
      dummy.position.set(
        x,
        floorAt(z) + 3.6 - 1.65 * feeding + Math.cos(i * 53 + t * 0.7) * 1.24,
        -z,
      );
      dummy.rotation.set(
        0,
        Math.atan2(13 * Math.cos(a), -9 * Math.sin(a)),
        0.08 * Math.sin(t * 3 + i),
        "YXZ",
      );
      dummy.scale.set(0.215, 0.083, 0.05);
      dummy.updateMatrix();
      fish.setMatrixAt(i, dummy.matrix);
      dummy.translateX(-0.21);
      dummy.rotation.y += 0.46 * Math.sin(t * 7 + i);
      dummy.scale.set(0.083, 0.12, 0.04);
      dummy.updateMatrix();
      tails.setMatrixAt(i, dummy.matrix);
    }
    fish.instanceMatrix.needsUpdate = tails.instanceMatrix.needsUpdate = true;
    return residents;
  };
}
