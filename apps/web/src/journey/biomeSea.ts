import { currentField, kelpPatch, type Plant, waterClock } from "./waterMotion";
import { outcrop } from "./outcrop";
import { lightDirection } from "./torch";
import { retire, viewport, softwareRasterizer } from "./rendering";
import { cameraDistance } from "../../../../packages/science/habitatFilm";
import { growth, shelf } from "./reefGrowth";
import { optics, plankton } from "./optics";
import { lostSea } from "./lostSea";
import { frontierSea } from "./frontierSea";
import { midnightSea } from "./midnightSea";
import {
  mouths,
  type Roam,
  type Obstacle,
} from "../../../../packages/science/roam";
import { migrationSea } from "./migrationSea";
import { transect } from "./transect";
import { floorAt, ramp } from "../../../../packages/science/trench";
import { grotto } from "./grotto";
import * as T from "three";
import { batch, randomStream } from "./marine";
import { creatures } from "./biomeLife";
import { copyFrame } from "./album";
import type { Biome } from "../../../../packages/science/biomes";
const V = T.Vector3,
  C = T.Color;
const palettes = {
  lagoon: ["#00638a", "#8effef", "#a9f6fc", "#cbad84"],
  kelp: ["#0a4844", "#e7f497", "#ccdc76", "#6d603f"],
  arctic: ["#075780", "#c6feff", "#bcf2ff", "#3a7292"],
  vents: ["#001221", "#205972", "#4284a9", "#372e35"],
  abyss: ["#010821", "#163570", "#5565c4", "#444465"],
};
type Step = (t: number) => void;
export function sea(canvas: HTMLCanvasElement, site: Biome) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
  });
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const software = softwareRasterizer(
    info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "",
  );
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.08, 65);
  const rand = randomStream(138 + site.mix);
  const { id } = site;
  const reef = id === "lagoon",
    ice = id === "arctic",
    kelp = id === "kelp",
    vent = id === "vents",
    abyss = id === "abyss",
    dark = vent || abyss;
  const [water, sky, light, sand] = palettes[id];
  const ticks: Step[] = [];
  scene.fog = new T.FogExp2(water, dark ? 0.117 : ice ? 0.096 : 0.101);
  const time = waterClock();
  const swChart = { value: null as T.Texture | null };
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: true,
      depthWrite: false,
      uniforms: {
        time,
        shelter: { value: 0 },
        water: { value: new C(water) },
        sky: { value: new C(sky) },
        strength: { value: dark ? 0 : 1 },
        viewRay: { value: new T.Matrix4() },
      },
      vertexShader: `uniform mat4 viewRay; varying vec3 ray;
 void main(){
   vec4 clip=vec4(position.xy,1.,1.);
   ray=(viewRay*clip).xyz;
   gl_Position=clip;
 }`,
      fragmentShader: `varying vec3 ray;uniform vec3 water,sky;uniform float time,strength,shelter;uniform sampler2D swChart;
 void main(){
   vec3 d=normalize(ray);
   float h=smoothstep(-.4,.84,d.y);
   vec3 col=water*(.47+.79*h)+sky*(.012+.16*h*h);
   float day=strength*(1.-shelter);
   if(day>0.){
     vec2 surface=d.xz*(.108/max(.085,d.y));
     vec4 wave=texture2D(swChart,surface+time*vec2(.014,-.011));
     vec4 chop=texture2D(swChart,surface*2.35+wave.rg*.19-time*.012);
     float sun=pow(max(0.,dot(d,normalize(vec3(-.41,.63,-1.)))),14.);
     float reflection=smoothstep(.12,.67,d.y+.13*(wave.r-.5));
     float crest=smoothstep(.45,.87,wave.r*.65+chop.r*.35+chop.a*.16);
     col+=day*(sky*(.12*h+.22*sun)+reflection*(sky*(.1+.44*wave.r)+vec3(.86,1.,.98)*crest*(.21+1.52*sun)));
   }
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }`,
    }),
  );
  backdrop.frustumCulled = false;
  backdrop.renderOrder = 9999;
  scene.add(backdrop);
  // Scattered light between the observer and the geometry fades before the bottom.
  if (!dark) {
    const rays = new T.Mesh(
      backdrop.geometry,
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        transparent: true,
        blending: T.AdditiveBlending,
        uniforms: backdrop.material.uniforms,
        vertexShader: backdrop.material.vertexShader,
        fragmentShader: `varying vec3 ray;uniform vec3 sky;uniform float time,shelter;uniform sampler2D swChart;
    void main(){
      vec3 d=normalize(ray);
      vec3 sun=normalize(vec3(-.41,.63,-1.));
      vec3 plane=d-sun*dot(d,sun);
      vec2 uv=vec2(dot(plane,normalize(vec3(1.,0.,-.41))),plane.y);
      float path=uv.x*inversesqrt(dot(uv,uv)+.014);
      vec4 shaft=texture2D(swChart,vec2(path*.62+time*.008,uv.y*.067-time*.009));
      float bloom=pow(max(0.,dot(d,sun)),8.);
      float stripe=smoothstep(.38,.86,shaft.r+.2*shaft.a);
      float scatter=(.068+.27*bloom)*(.21+stripe)*smoothstep(-.47,.36,d.y);
      gl_FragColor=vec4(mix(sky,vec3(1.),.53),(1.-shelter)*scatter);
    }`,
      }),
    );
    rays.frustumCulled = false;
    rays.renderOrder = 10;
    scene.add(rays);
  }
  const hemi = new T.HemisphereLight(
    light,
    dark ? "#3e2e4b" : "#60758d",
    dark ? 0.76 : 1.52,
  );
  const sun = new T.DirectionalLight(
    ice ? "#d8fbff" : dark ? "#7ebeff" : "#fff3cc",
    dark ? 1.12 : 2.55,
  );
  const daylight = sun.intensity;
  sun.position.set(-5, 9, -3);
  const lamp = new T.SpotLight(
    vent ? "#ffc8a7" : "#d6faff",
    1,
    22,
    0.55,
    0.72,
    1.48,
  );
  scene.add(hemi, sun, lamp, lamp.target);
  const ground = new T.PlaneGeometry(62, 43, 145, 105);
  ground.rotateX(-Math.PI / 2);
  const elev = (x: number, z: number) =>
    -0.26 +
    0.13 * Math.sin(x * 1.68 + z * 0.48) +
    0.18 * Math.cos(z * 1.48 - x * 0.44) +
    0.058 * Math.sin(x * 5 + z * 4) +
    0.023 * Math.cos(z * 8);
  const pos = ground.getAttribute("position"),
    colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + 10,
      z = pos.getZ(i) - 6;
    pos.setXYZ(i, x, elev(x, z), z);
    colors.push(...new C(sand).multiplyScalar(0.66 + rand() * 0.31).toArray());
  }
  ground.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  const bed = new T.MeshStandardMaterial({ vertexColors: true });
  scene.add(new T.Mesh(ground, bed));
  const mineral = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.93,
  });
  mineral.userData.textureStrength = 1.84;
  const rock = batch(scene, outcrop(), mineral);
  const coralMat = new T.MeshStandardMaterial({
    roughness: 0.83,
    vertexColors: true,
  });
  coralMat.userData.textureStrength = 1.44;
  if (reef)
    coralMat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec2 plate;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nplate=position.xz;",
        );
      shader.fragmentShader =
        "varying vec2 plate;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
      float radial=length(plate);
      vec4 pores=texture2D(swChart,plate*3.);
      float rings=sin(46.*radial+3.*pores.r);
      float rim=smoothstep(.86,1.04,radial+.05*pores.g);
      diffuseColor.rgb*=.91+.14*rings+.4*pores.a;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.74,.46),rim*.46);`,
        );
    };
  const discs = batch(scene, shelf(), coralMat);
  const shaft = batch(
    scene,
    new T.CylinderGeometry(0.76, 1, 1, 8),
    new T.MeshStandardMaterial(),
  );
  const bulb = batch(
    scene,
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial(),
  );
  function stick(a: T.Vector3, b: T.Vector3, r: number, c: T.Color) {
    const axis = b.clone().sub(a);
    shaft.add(
      a.clone().lerp(b, 0.5),
      r,
      axis.length() * 1.08,
      r,
      c,
      axis.normalize(),
    );
  }
  const stone = new C(
    ice
      ? "#497ca0"
      : vent
        ? "#483d40"
        : abyss
          ? "#2c3954"
          : kelp
            ? "#535448"
            : "#826960",
  );
  const rocks: Obstacle[] = [];
  const channel = (x: number, r: number) =>
    mouths.some((m) => Math.abs(x - m) < r + 1.85);
  for (let i = 0; i < 790; i++) {
    const x = rand() * 50 - 15,
      z = rand() * 22 - 18;
    const s = rand() ** 3 * (z < -6 ? 3.9 : 1.28) + 0.05;
    let h = (abyss ? 0.15 : 0.37 + rand() * 0.63) * s;
    if (channel(x, s)) h = Math.min(0.55, h);
    if (h > 0.35) rocks.push({ x, z, r: s, top: elev(x, z) + h });
    rock.add(
      new V(x, elev(x, z) - s * 0.06, z),
      s,
      h,
      s * 0.87,
      stone.clone().multiplyScalar(0.4 + rand() * 0.82),
    );
  }
  if (reef) {
    const palette = [
      "#f5732e",
      "#dc814c",
      "#f3b54a",
      "#ed7776",
      "#86a46b",
      "#b96472",
    ];
    for (let i = 0; i < 145; i++) {
      const x = rand() * 35 - 7,
        z = rand() * 12 - 8;
      if (Math.abs(x % 10) < 1.9 && z > 1) continue;
      const y = elev(x, z),
        s = (0.3 + rand() * 0.95) * (channel(x, 0.1) ? 0.55 : 1);
      rocks.push({ x, z, r: s, top: y + s * 1.52 });
      rock.add(new V(x, y, z), s, s * 0.67, s, stone);
      const c = new C(palette[i % palette.length]);
      const root = new V(x, y + s * 0.42, z);
      if (i % 3 === 0 || Math.abs(x - 10) < 1.2) {
        for (let j = 0; j < 5; j++) {
          const r = s * (0.88 - j * 0.083 + 0.083 * Math.sin(i * 3.4 + j)),
            h = y + s * (0.63 + j * 0.19);
          const p = new V(
            x + Math.cos(i + j * 2.7) * s * 0.36,
            h,
            z + Math.sin(i + j * 2.7) * s * 0.4,
          );
          discs.add(
            p,
            r,
            0.11 * s,
            r * 0.91,
            c,
            new V(
              0.16 * Math.sin(i + j * 2.7),
              1,
              0.14 * Math.cos(i + j * 2.7),
            ).normalize(),
          );
        }
      } else {
        for (let k = 0; k < 8; k++) {
          const angle = k * 2.4;
          const tip = root
            .clone()
            .add(
              new V(
                Math.sin(angle) * 0.52,
                0.38 + rand() * 0.68,
                Math.cos(angle) * 0.5,
              ).multiplyScalar(s),
            );
          stick(root, tip, 0.067 * s, c);
          for (let j = -1; j < 2; j++) {
            const q = tip
              .clone()
              .add(
                new V(
                  j * 0.14,
                  0.16 + rand() * 0.2,
                  rand() * 0.26 - 0.13,
                ).multiplyScalar(s),
              );
            stick(tip, q, 0.042 * s, c);
            bulb.add(
              q,
              0.044 * s,
              0.054 * s,
              0.044 * s,
              c.clone().lerp(new C("#fff3a1"), 0.65),
            );
          }
        }
      }
    }
  }
  if (kelp) {
    const plants: Plant[] = [];
    for (let k = 0; k < 76; k++) {
      const x = rand() * 39 - 9,
        z = rand() * 15 - 12;
      if (channel(x, -0.35)) continue;
      if (z > -2 && Math.abs(x - Math.round(x / 10) * 10) < 1.8) continue;
      const root = new V(x, elev(x, z), z);
      for (let i = 0; i < 8; i++)
        stick(
          root.clone().add(new V(Math.sin(i) * 0.54, 0, Math.cos(i) * 0.57)),
          root.clone().add(new V(0, 0.54, 0)),
          0.05,
          new C("#906328"),
        );
      const h = 7 + rand() * 6;
      plants.push({ x, y: root.y, z, height: h, phase: k });
    }
    scene.add(kelpPatch(plants, time, true));
    shaft.patches();
  }
  if (ice) {
    const iceMat = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.37,
      emissive: "#17516b",
    });
    iceMat.userData.textureStrength = 1.25;
    const blocks = batch(scene, outcrop(true), iceMat);
    for (let i = 0; i < 470; i++) {
      const x = rand() * 52 - 16,
        z = rand() * 27 - 20;
      if (Math.abs(x - 10 + Math.sin(z) * 1.8) < 1.3) continue;
      const s = 1 + rand() * 2.2;
      blocks.add(
        new V(x, 6.85 + rand() * 0.69, z),
        s,
        0.67 + rand() * 1.61,
        s,
        new C("#a5eaff").multiplyScalar(0.38 + rand()),
      );
      if (i % 4 === 0)
        blocks.add(new V(x, 5.7, z), 0.4, 1.47, 0.74, new C("#7acdee"));
    }
    blocks.patches();
  }
  if (vent) {
    const smokeGeometry = new T.BufferGeometry(),
      smoke: number[] = [],
      data: number[] = [];
    for (let i = 0; i < 37; i++) {
      let x = i < 3 ? i * 10 : rand() * 43 - 10;
      const z = i < 3 ? -0.7 : -2 - rand() * 12;
      const h = i < 3 ? [3.5, 1.5, 4.2][i] : 1 + rand() * 5;
      for (const m of mouths)
        if (Math.abs(x - m) < 2.7)
          x = m + (x < m ? -1 : 1) * (2.7 + Math.abs(x - m) * 0.55);
      rocks.push({ x, z, r: 0.78, top: h * 1.1 });
      for (let j = 0; j < 10; j++) {
        const r = (0.43 + rand() * 0.12) * (1 - j * 0.064);
        rock.add(
          new V(x + Math.sin(j * 0.68) * 0.05, (j * h) / 10, z),
          r * 1.32,
          h * 0.26,
          r,
          stone.clone().multiplyScalar(rand() + 0.6),
        );
      }
      discs.add(new V(x, h, z), 0.23, 0.08, 0.23, new C("#d6965f"));
      for (let j = 0; j < 185; j++) {
        smoke.push(x, h, z);
        data.push(rand(), rand() * 6.28, rand());
      }
    }
    smokeGeometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(smoke, 3),
    );
    smokeGeometry.setAttribute("seed", new T.Float32BufferAttribute(data, 3));
    const smokeMat = new T.ShaderMaterial({
      uniforms: { time, swChart },
      transparent: true,
      depthWrite: false,
      vertexShader:
        currentField +
        `uniform float time;attribute vec3 seed;varying float a;void main(){
 float u=fract(seed.x+time*(.17+.059*seed.z));float angle=seed.y+u*5.+sin(time*.61+position.x+u*5.);vec3 p=position+vec3(cos(angle)*(.13+u*.97)*seed.z+u*u*1.2,u*5.,sin(angle)*(.08+u*.9)*seed.z);p.xz+=u*u*1.37*swCurrent(p,time);
 vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(108.,(175.+u*540.)/max(1.,-v.z));a=(1.-u)*.58*(1.-smoothstep(6.,28.,-v.z));}`,
      fragmentShader: `uniform sampler2D swChart;uniform float time;varying float a;
 void main(){
   vec2 p=gl_PointCoord-.5;
   vec2 curl=texture2D(swChart,.29*p+vec2(.02,.07)*time).rg;
   float density=1.-smoothstep(.04,.5,length(p+.17*(curl-.5)));
   gl_FragColor=vec4(vec3(.015,.021,.033)+.073*curl.x,a*density*(.67+curl.y));
 }`,
    });
    scene.add(new T.Points(smokeGeometry, smokeMat));
    const frills = batch(
      scene,
      new T.ConeGeometry(1, 1, 6),
      new T.MeshStandardMaterial({ roughness: 0.72 }),
    );
    for (let i = 0; i < 420; i++) {
      const x = (i % 3) * 10 + (rand() - 0.5) * 5,
        z = rand() * 4 - 2;
      const a = new V(x, elev(x, z), z),
        b = a
          .clone()
          .add(
            new V(
              rand() * 0.44 - 0.22,
              0.34 + rand() * (i % 3 === 1 ? 1.54 : 0.85),
              rand() * 0.3,
            ),
          );
      const stem = a.clone().lerp(b, 0.62);
      stem.x -= 0.063;
      stick(a, stem, 0.034, new C("#c6ae9c"));
      stick(stem, b, 0.032, new C("#ffe1c5"));
      const direction = b.clone().sub(stem).normalize();
      discs.add(b, 0.038, 0.038, 0.038, new C("#fff4d2"), direction);
      for (let j = 0; j < 7; j++) {
        const axis = direction
          .clone()
          .add(new V(Math.sin(j) * 0.34, 0, Math.cos(j) * 0.34))
          .normalize();
        const length = 0.13 + 0.082 * rand();
        frills.add(
          b.clone().addScaledVector(axis, length * 0.48),
          0.032,
          length,
          0.023,
          new C(["#b21e27", "#ec2e16", "#ff6951"][j % 3]),
          axis,
        );
      }
    }
    const fans = frills.finish();
    fans.material.onBeforeCompile = (shader) => {
      shader.uniforms.currentTime = time;
      shader.vertexShader =
        "uniform float currentTime;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
     transformed.x+=(position.y+.5)*.49*sin(currentTime*1.6+instanceMatrix[3].x*4.+instanceMatrix[3].z*2.);`,
        );
    };
    for (let i = 0; i < 1200; i++) {
      const n = i % 3,
        angle = i * 2.4,
        f = rand();
      const r = (0.42 + rand() * 0.28) * (1 - f * 0.63),
        y = [3.5, 1.5, 4.2][n] * f;
      const scale = rand() * 0.13 + 0.025;
      rock.add(
        new V(
          n * 10 + Math.cos(angle) * r,
          y,
          -0.7 + Math.sin(angle) * r * 0.85,
        ),
        scale,
        scale * (1 + rand()),
        scale,
        new C(i % 7 ? "#463740" : "#a1643e"),
      );
    }
    for (const x of [0, 10, 20]) {
      const glow = new T.PointLight("#ffa263", 10, 5);
      glow.position.set(x - 0.56, 1.32, 0.42);
      scene.add(glow);
      ticks.push((t) => {
        glow.intensity =
          15.4 + 1.6 * Math.sin(1.86 * t + x) + 0.8 * Math.sin(4.3 * t);
      });
    }
  }
  const contacts = reef || kelp ? growth(scene, elev, kelp, time, rocks) : [];
  rock.patches();
  if (reef || vent) {
    discs.patches();
    shaft.patches();
    bulb.patches();
  }
  // Small patches of life on the bed break up the larger formations.
  const gravel = batch(
    scene,
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ flatShading: true }),
  );
  for (let i = 0; i < 3800; i++) {
    const x = rand() * 32 - 6,
      z = rand() * 11 - 6;
    const r = 0.009 + 0.088 * rand() ** 3;
    gravel.add(
      new V(x, elev(x, z) + 0.02, z),
      r,
      r * (abyss ? 0.89 : 0.54),
      r * 0.86,
      stone.clone().multiplyScalar(rand() + 0.22),
    );
  }
  gravel.patches();
  // Only substantial silhouettes cast. Gravel, thin grass and schools
  // receive shade without repeating their geometry in the depth pass.
  const guides = new T.Group();
  guides.userData = scene.userData;
  scene.add(guides);
  const lead = creatures(guides, site, ticks);
  if (!dark && !software) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    sun.castShadow = true;
    sun.target.position.set(10, 0, -4);
    scene.add(sun.target);
    sun.position.copy(sun.target.position).add(new V(-20, 36, -12));
    const shadow = sun.shadow;
    shadow.autoUpdate = false;
    const compact = canvas.clientWidth < 600;
    shadow.mapSize.set(compact ? 640 : 1024, compact ? 480 : 768);
    Object.assign(shadow.camera, {
      left: -26,
      right: 26,
      bottom: -20,
      top: 20,
      near: 1,
      far: 78,
    });
    shadow.camera.updateProjectionMatrix();
    shadow.normalBias = 0.036;
    shadow.bias = -0.00043;

    scene.traverse((o) => {
      if (
        !(o instanceof T.Mesh) ||
        !(o.material instanceof T.MeshStandardMaterial)
      )
        return;
      o.receiveShadow = true;
      if (o.material === mineral || o.material === coralMat)
        o.castShadow = true;
    });
    guides.traverse((o) => {
      if (o instanceof T.Mesh && !(o instanceof T.InstancedMesh))
        o.castShadow = true;
    });
  }
  const caves = grotto(scene, id, stone);
  const dots = new T.BufferGeometry(),
    snow: number[] = [];
  for (let i = 0; i < 3200; i++)
    snow.push(rand() * 43 - 11, rand() * 12 - 1, rand() * 22 - 16);
  dots.setAttribute("position", new T.Float32BufferAttribute(snow, 3));
  const lens = optics([...rocks, ...contacts], bed);
  const dust = plankton(dots, dark, lens.axis, time);
  scene.add(dust.particles);
  ticks.push(() => dust.step(scene.userData.lit));
  if (abyss) {
    const glow = new T.BufferGeometry();
    const points = [];
    for (let i = 0; i < 3500; i++)
      points.push(rand() * 34 - 7, rand() * 3.8 - 0.1, rand() * 8 - 5);
    glow.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    const visible = { value: 0 };
    const material = new T.ShaderMaterial({
      uniforms: { time, visible },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `uniform float time;uniform float visible;varying float strength;void main(){
       vec3 p=position;p.y+=.13*sin(time+p.x);float phase=sin(p.x*1.72+p.z-time*1.51+sin(p.y*4.));
       strength=visible*pow(max(0.,phase),6.)*(.6+.4*sin(p.z*170.+4.*time));
       vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(28.,100.*strength/max(1.,-v.z)+3.);
     }`,
      fragmentShader: `varying float strength;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.19,.81,1.,strength*exp(-8.*r));}`,
    });
    scene.add(new T.Points(glow, material));
    ticks.push(() => {
      visible.value = scene.userData.lit ? 0.07 : 1;
    });
  }

  swChart.value = lens.chart;
  backdrop.material.uniforms.swChart = swChart;
  const prepared = new WeakSet<T.Scene>();
  function develop(water: T.Scene, t: number, light: number) {
    if (!prepared.has(water)) {
      lens.prepare(water, kelp && water === scene);
      prepared.add(water);
    }
    lens.update(t, light, scene.userData.lit);
    renderer.render(water, camera);
  }
  let lost: ReturnType<typeof lostSea> | undefined;
  let frontier: ReturnType<typeof frontierSea> | undefined;
  let midnight: ReturnType<typeof midnightSea> | undefined;
  let offshore: ReturnType<typeof migrationSea> | undefined;
  let current = scene;
  let route: ReturnType<typeof transect> | undefined;
  const seaColor = new C(water),
    skyColor = new C(sky),
    green = new C("#12493e"),
    gold = new C("#bede76"),
    blue = new C("#03132c"),
    haze = new C("#17528a"),
    black = new C("#01041a");
  const { size, fullSize } = viewport(renderer, software);
  function render(
    t: number,
    station: number,
    yaw: number,
    tilt: number,
    zoom: number,
    on: boolean,
    pose?: Roam,
    film = 0,
  ) {
    scene.userData.lit = on;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    size(w, h, Math.min(1.65, devicePixelRatio, 1800 / Math.max(w, h)));
    if (pose?.lost) {
      lost ??= lostSea();
      current = lost.scene;
      camera.aspect = w / h;
      const subject = lost.render(pose, t, camera, on);
      develop(current, t, 0);
      return subject;
    }
    if (pose?.frontier) {
      frontier ??= frontierSea();
      current = frontier.scene;
      camera.aspect = w / h;
      const subject = frontier.render(pose, t, camera, on);
      develop(current, t, 0);
      return subject;
    }
    if (pose?.migration !== undefined) {
      let voyage:
        ReturnType<typeof migrationSea> | ReturnType<typeof midnightSea>;
      if (pose.midnight) {
        midnight ??= midnightSea();
        voyage = midnight;
      } else {
        offshore ??= migrationSea();
        voyage = offshore;
      }
      current = voyage.scene;
      camera.aspect = w / h;
      const subject = voyage.render(pose, pose.migration, camera, on);
      develop(
        current,
        pose.migration ?? t,
        pose.migration !== undefined && !pose.midnight ? 0.67 : 0,
      );
      return subject;
    }
    current = scene;
    if (pose && !route) {
      route = transect(scene, rocks, time);
      prepared.delete(scene);
    }
    const distance = pose ? -pose.z : -10;
    const residents = route?.(distance, t, pose, on);
    const dusk = pose?.tide.darkness ?? 0;
    const forest = ramp(distance, 12, 25),
      deep = ramp(distance, 29, 48),
      night = ramp(distance, 83, 106);
    const uniforms = backdrop.material.uniforms;
    uniforms.water.value
      .copy(seaColor)
      .lerp(green, forest)
      .lerp(blue, deep)
      .lerp(black, night)
      .lerp(black, 0.96 * dusk);
    uniforms.sky.value
      .copy(skyColor)
      .lerp(gold, forest)
      .lerp(haze, deep)
      .multiplyScalar(1 - 0.8 * night)
      .lerp(haze, dusk)
      .multiplyScalar(1 - 0.7 * dusk);
    scene.fog?.color.copy(uniforms.water.value);
    const middle = Math.max(0, 1 - Math.abs(station - 1)),
      x = station * 10;
    const high = middle * (kelp ? 2.45 : ice ? 1.27 : 0);

    for (const fn of ticks) fn(t);
    const subject = lead(t, pose, w / h);
    const arc = film * 0.24 * Math.sin(t * 0.21);
    const d = cameraDistance(w / h, reef, zoom, film, t);
    camera.position.set(
      x + Math.sin(yaw + arc) * d,
      2.38 + high + tilt * 0.92 + Math.sin(t * 0.54) * 0.052,
      d * Math.cos(yaw + arc),
    );
    const aim = new V(
      x,
      (vent ? 1.77 : 1.96) + high * 1.42 + tilt * 3 + (w < h ? -0.59 : 0),
      0,
    );
    if (film) {
      aim.y -= film * (w < h ? 0.94 : 0.54);
      const track = film * (1 - Math.min(1, station)) * (vent ? 0 : 1);
      if (subject) {
        aim.x += (subject.x - x) * track * 0.79;
        aim.y += (subject.y - 2) * track * 0.78;
      }
      camera.position.y += film * (0.29 * Math.sin(t * 0.34) + 0.48 * middle);
      aim.y += film * ((w < h ? 0.59 : 0) - (reef || vent ? 0.69 * middle : 0));
    }
    if (pose) {
      camera.position.set(
        pose.x,
        floorAt(distance) + pose.y + 0.035 * Math.sin(t * 1.05),
        pose.z,
      );
      const c = Math.cos(pose.pitch);
      aim
        .set(
          Math.sin(pose.yaw) * c,
          Math.sin(pose.pitch),
          -Math.cos(pose.yaw) * c,
        )
        .add(camera.position);
    }
    time.update(t, camera.position, pose?.speed ?? 0);
    camera.lookAt(aim);
    camera.aspect = w / h;
    // A wider portrait lens keeps the hull in frame at the two overlooks.
    const overlook =
      ramp(distance, 45, 54) * (1 - ramp(distance, 56, 62)) +
      ramp(distance, 95, 103) * (1 - ramp(distance, 105, 110));
    camera.fov = pose ? (w < h ? 78 + 23 * overlook : 65) : 52;
    camera.setViewOffset(
      w,
      h,
      !pose && w > 760 ? -w * 0.146 * (1 - film) : 0,
      0,
      w,
      h,
    );
    camera.updateProjectionMatrix();
    lamp.position.copy(camera.position);
    if (pose) {
      lightDirection(canvas, camera, lens.axis).negate();
      lamp.target.position
        .copy(lens.axis)
        .negate()
        .applyQuaternion(camera.quaternion)
        .add(camera.position);
    } else {
      lens.axis.set(0, 0, 1);
      lamp.target.position.copy(aim);
    }
    lamp.angle = pose ? 0.38 : 0.55;
    lamp.intensity = on ? (pose ? 48 + 48 * deep : dark ? 84 : 30) : 0;
    const shade = pose
      ? Math.max(
          0,
          Math.min(
            1,
            (-pose.z - 4) / 4,
            (17 + pose.z) / 3,
            (4.5 - Math.min(...mouths.map((m) => Math.abs(pose.x - m)))) / 2,
          ),
        )
      : 0;

    sun.intensity =
      (daylight + (2.2 - daylight) * forest) *
      (1 - shade * 0.94) *
      (1 - deep * 0.74);
    hemi.intensity =
      (dark ? 0.76 + 1.12 * forest : 1.52) *
      (on ? 1 : 0.4) *
      (1 - shade * 0.82) *
      (1 - deep * 0.72);
    sun.intensity *= 1 - 0.96 * dusk;
    hemi.intensity *= 1 - 0.68 * dusk;
    backdrop.material.uniforms.shelter.value = Math.max(shade, deep, dusk);
    uniforms.viewRay.value
      .makeRotationFromQuaternion(camera.quaternion)
      .multiply(camera.projectionMatrixInverse);

    // Past the lit shallows the shadow camera sees no relevant casters.
    // Fade out before stopping depth draws and refresh on the return swim.
    if (sun.castShadow) {
      const strength = (1 - ramp(distance, 12, 22)) * (1 - dusk) * (1 - shade);
      sun.shadow.intensity = 0.84 * strength;
      sun.shadow.needsUpdate = !sun.shadow.map || strength > 0.001;
    }
    caves(t, on, pose);
    develop(
      scene,
      t,
      dark ? 0 : (1 - Math.max(shade, deep, dusk)) * (ice ? 0.55 : 1),
    );
    return residents?.some((o) => {
      const p = o.getWorldPosition(new V()).project(camera);
      return Math.abs(p.x) < 0.96 && Math.abs(p.y) < 0.85 && Math.abs(p.z) < 1;
    });
  }
  return {
    render,
    rocks,
    capture() {
      if (renderer.getContext().isContextLost()) throw Error();
      fullSize();
      renderer.render(current, camera);
      return copyFrame(canvas);
    },
    dispose() {
      for (const water of [
        scene,
        offshore?.scene,
        midnight?.scene,
        frontier?.scene,
        lost?.scene,
      ])
        water?.traverse((o) => {
          if (o instanceof T.Sprite) {
            o.material.map?.dispose();
            o.material.dispose();
          }
          if (o instanceof T.InstancedMesh) o.dispose();
          if (o instanceof T.SkinnedMesh) o.skeleton.dispose();
          if (
            o instanceof T.Mesh ||
            o instanceof T.Points ||
            o instanceof T.Line
          ) {
            if (o instanceof T.Mesh) o.customDepthMaterial?.dispose();
            o.geometry.dispose();
            o.material.dispose();
          }
        });
      sun.shadow.dispose();
      lens.dispose();
      renderer.dispose();
      retire(canvas, renderer.getContext());
    },
  };
}
