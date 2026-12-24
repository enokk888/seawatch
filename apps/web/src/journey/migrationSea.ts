import * as T from "three";
import {
  passage,
  whaleCourse,
  dolphinCourse,
  rollTime,
  type Passage,
} from "../../../../packages/science/migration";
import { ramp } from "../../../../packages/science/trench";
import type { Roam } from "../../../../packages/science/roam";
import { cetacean } from "./cetacean";
import { randomStream } from "./marine";

export function migrationSea() {
  const scene = new T.Scene();
  const fog = new T.FogExp2("#043855", 0.063);
  scene.fog = fog;
  const time = { value: 0 },
    glow = { value: 1 },
    look = { value: new T.Vector2() };
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { time, glow, look },
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `varying vec2 v;uniform float time,glow;uniform vec2 look;
 void main(){
 vec2 uv=v+look;float h=clamp(uv.y,0.,1.2);
 float a=(uv.x-.59)/max(.2,1.46-uv.y)*22.+.16*sin(time*.45);
 float rays=sin(a)+sin(2.4*a+time*.24)+.84*sin(4.66*a-time*.36)+.57*sin(9.*a+time*.23);
 float cloud=exp(-length(vec2((uv.x-.56)*1.14,uv.y-1.09))*4.);
 float ripple=sin(uv.x*53.+sin(uv.y*167.+time))*sin(uv.y*122.+sin(uv.x*66.+time));
 vec3 base=mix(vec3(.0006,.004,.021),vec3(.001,.105,.19),h*h);
 vec3 sun=vec3(.16,.76,.98)*(cloud*(.95+.29*ripple*smoothstep(.76,1.,h))+.093*h*h*smoothstep(.34,2.88,rays));
 gl_FragColor=vec4((base+sun)*glow,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -9999;
  scene.add(sky);
  const hemi = new T.HemisphereLight("#b3edff", "#3b7d98", 1.3);
  const sun = new T.DirectionalLight("#e3ffff", 3);
  sun.position.set(1, 6, -3);
  const lamp = new T.SpotLight("#c0f1ff", 36, 22, 0.55, 0.88, 1.58);
  scene.add(hemi, sun, lamp, lamp.target);
  const animals = Array.from({ length: 10 }, (_, i) => {
    const group = new T.Group();
    scene.add(group);
    const animate = cetacean(group, i < 3, i);
    return { group, animate };
  });
  const rand = randomStream(623),
    particles = new T.BufferGeometry(),
    pts: number[] = [];
  for (let i = 0; i < 5200; i++)
    pts.push(rand() * 50 - 25, rand() * 30 - 15, rand() * 44 - 36);
  particles.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  const dust = new T.Points(
    particles,
    new T.PointsMaterial({
      size: 0.022,
      color: "#9ddff6",
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(dust);
  const wakes = new T.BufferGeometry(),
    trail = new T.BufferAttribute(new Float32Array(7 * 128 * 3), 3);
  wakes.setAttribute("position", trail);
  const wake = new T.Points(
    wakes,
    new T.PointsMaterial({
      color: "#62f7ff",
      size: 0.052,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  wake.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
 float radius=length(gl_PointCoord-.5);
 diffuseColor.a*=exp(-radius*7.)*(1.-smoothstep(.34,.5,radius));`,
    );
  };
  wake.frustumCulled = false;
  scene.add(wake);
  const shoal = new T.Group();
  scene.add(shoal);
  const count = 1400;
  const silver = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshStandardMaterial({
      color: "#92c8db",
      metalness: 0.16,
      roughness: 0.36,
    }),
    count,
  );
  const fork = new T.InstancedMesh(
    new T.ConeGeometry(1, 1, 3).rotateZ(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: "#6596b3" }),
    count,
  );
  silver.frustumCulled = fork.frustumCulled = false;
  shoal.add(silver, fork);
  const school = Array.from({ length: count }, () => ({
    angle: rand() * Math.PI * 2,
    y: rand() * 2 - 1,
    r: 0.34 + 0.66 * Math.sqrt(rand()),
    size: 0.075 + 0.067 * rand(),
  }));
  const dummy = new T.Object3D();
  function render(
    pose: Roam,
    t: number,
    camera: T.PerspectiveCamera,
    on: boolean,
  ) {
    const seed = pose.tide.offset;
    const light =
      (0.17 + 0.83 * ramp(t, 3, 13)) * (1 - 0.64 * pose.tide.darkness);
    glow.value = light;
    time.value = t;
    look.value.set(0.24 * Math.sin(pose.yaw), pose.pitch * 0.38);
    fog.color.set("#024664").multiplyScalar(light);
    fog.density = 0.105 - 0.061 * ramp(t, 5, 13);
    sun.intensity = 3.45 * light;
    hemi.intensity = 1.68 * light;
    camera.position.set(pose.x, pose.y + 0.055 * Math.sin(0.63 * t), pose.z);
    camera.rotation.set(pose.pitch, -pose.yaw, 0, "YXZ");
    camera.clearViewOffset();
    const portrait = ramp(1.15 - camera.aspect, 0, 0.5);
    const closePass = ramp(t, 7, 12.7) * (1 - ramp(t, 13.4, 19));
    camera.fov = T.MathUtils.lerp(
      57 - 14 * closePass,
      96 - 5 * closePass,
      portrait,
    );
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    lamp.position.copy(camera.position);
    lamp.target.position
      .set(0, 0, -1)
      .applyQuaternion(camera.quaternion)
      .add(camera.position);
    lamp.intensity = on ? 18 : 0;
    const shift = ramp(t, 25, 34);
    const drift = shift * Math.max(0, t - 25) * 2.65;
    const specks = particles.getAttribute("position");
    for (let i = 0; i < specks.count; i++)
      specks.setZ(i, ((pts[3 * i + 2] + 36 + drift) % 44) - 36);
    specks.needsUpdate = true;
    dust.position.z = Math.sin(0.35 * t);
    wake.visible = t >= 30 && pose.tide.darkness > 0.04;
    wake.material.opacity = pose.tide.darkness * ramp(t, 30, 34) * 0.8;
    const narrow = ramp(1 - camera.aspect, 0, 0.52);
    dust.position.x = 0.48 * Math.sin(0.41 * t);
    const inView = (p: T.Vector3) => {
      const q = p.clone().project(camera);
      return Math.abs(q.x) < 1.02 && Math.abs(q.y) < 0.9 && Math.abs(q.z) < 1;
    };
    let subject: Passage | "Barrel roll" | undefined;
    let rolling = false;
    for (const [i, { group, animate }] of animals.entries()) {
      const whale = i < 3;
      group.visible = whale ? t >= 5 && t < 38 : t >= 26;
      if (!group.visible) continue;
      if (whale) {
        const c = whaleCourse(t, i);
        group.position.set(c.x, c.y, c.z);
        group.rotation.set(
          0.14 * Math.sin(0.64 * t + i),
          c.yaw,
          0.07 * Math.cos(0.58 * t + i),
          "YXZ",
        );
        group.scale.setScalar([11.6, 5.5, 9.3][i]);
        animate(t * 1.35 + i + seed);
      } else {
        const c = dolphinCourse(t, i - 3, seed);
        const x = c.x * 0.99 + 0.54 * pose.x;
        const z = c.z - 1.42 * narrow + 0.65 * pose.z;
        group.position.set(x, c.y + 0.44 * pose.y, z);
        if (wake.visible) {
          for (let k = 0; k < 128; k++) {
            const u = (k / 128 + t * 1.1) % 1;
            const r = 0.024 + 0.34 * u;
            trail.setXYZ(
              (i - 3) * 128 + k,
              x - (1 + u * 1.46) * Math.cos(c.yaw) + r * Math.sin(k * 42),
              group.position.y +
                0.18 * Math.sin(t * 4.25 + i - 4.4 - 5 * u) +
                r * Math.cos(k * 26),
              z + (1 + u * 1.46) * Math.sin(c.yaw),
            );
          }
          trail.needsUpdate = true;
        }
        group.rotation.set(c.roll, c.yaw, c.pitch, "YXZ");
        group.scale.setScalar(i === 5 ? 1.55 : 2.47);
        animate(t * 4.25 + i);
      }
      if (i === 5 && inView(group.position)) {
        const roll = rollTime(t, seed);
        rolling = roll > 0.25 && roll < 2.15;
      }
      if (
        inView(group.position) &&
        (!whale || t > 8) &&
        group.position.distanceTo(camera.position) < 21
      )
        subject = whale ? "Whale family" : "Dolphin pod";
    }
    shoal.visible = t > 14 && t < 36;
    if (shoal.visible) {
      shoal.position.set(
        1.7 * Math.sin(t * 0.53),
        0.5,
        -32 + 24 * ramp(t, 14, 24) - 23 * shift,
      );
      const split = ramp(t, 25, 32);
      shoal.scale.setScalar(1 - ramp(t, 31, 36));
      for (let i = 0; i < count; i++) {
        const f = school[i],
          a = f.angle + t * (1.15 - 0.42 * f.r) + seed;
        const r = (3.25 + split * 7) * f.r * Math.sqrt(1 - f.y * f.y);
        dummy.position.set(
          r * Math.cos(a),
          f.y * 2.7 + 0.3 * Math.sin(a * 2 + t),
          r * Math.sin(a),
        );
        dummy.rotation.set(
          0,
          -a - Math.PI / 2,
          0.22 * Math.sin(2 * a + t),
          "YXZ",
        );
        dummy.scale.set(f.size, 0.31 * f.size, 0.15 * f.size);
        dummy.updateMatrix();
        silver.setMatrixAt(i, dummy.matrix);
        dummy.translateX(-f.size);
        dummy.scale.set(0.4 * f.size, 0.5 * f.size, 0.1 * f.size);
        dummy.updateMatrix();
        fork.setMatrixAt(i, dummy.matrix);
      }
      silver.instanceMatrix.needsUpdate =
        fork.instanceMatrix.needsUpdate = true;
      if (passage(t) === "Silver vortex" && inView(shoal.position))
        subject = "Silver vortex";
    }
    return rolling ? "Barrel roll" : subject;
  }
  return { scene, render };
}
