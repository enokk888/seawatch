import { outcrop } from "./outcrop";
import { waterTexture } from "./optics";
import { currentField } from "./waterMotion";
import { lightDirection, lightPosition } from "./torch";
import { retire, viewport } from "./rendering";
import { copyFrame } from "./album";
import {
  Drift,
  type Moment,
  type Passage,
} from "../../../../packages/science/moments";
import { visitors } from "./visitors";
import {
  AnimalResponse,
  observer as perceive,
} from "../../../../packages/science/behaviour";
import { adapt, approach, currents } from "./radiance";
import { meadow } from "./meadow";
import { sites, inMeadow, type Site } from "../../../../packages/science/swim";
import type { SwimSession } from "./SwimControls";
import { buoyancy } from "../../../../packages/science/glide";
import { columnVertex } from "./waterColumn";
import * as T from "three";
import type { Pack, Row } from "../../../../packages/contracts";
import { terrain } from "../dive/scene";
import { batch, colony, randomStream, swimmer } from "./marine";

function landscape(scene: T.Group, pack: Pack, row: Row) {
  const random = randomStream(514);
  // Keep the old grain generator's place in the terrain sequence.
  for (let i = 0; i < 256 * 256; i++) random();
  const map = waterTexture();
  const stone = new T.MeshStandardMaterial({
    map,
    roughness: 0.94,
  });
  stone.userData.strata = true;
  const shape = new T.IcosahedronGeometry(1, 4);
  const attr = shape.getAttribute("position");
  for (let i = 0; i < attr.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(attr, i);
    v.multiplyScalar(
      1 +
        0.108 * Math.sin(v.x * 8 + v.z * 3) * Math.cos(5 * v.y) +
        0.066 * Math.cos(v.z * 17 + v.y * 9) +
        0.033 * Math.sin(v.x * 38 - v.y * 24),
    );
    attr.setXYZ(i, v.x, v.y, v.z);
  }
  shape.computeVertexNormals();
  const normal = shape.attributes.normal;
  const radial = new T.Vector3(),
    face = new T.Vector3();
  for (let i = 0; i < attr.count; i++) {
    radial.fromBufferAttribute(attr, i).normalize();
    face.fromBufferAttribute(normal, i).lerp(radial, 0.52).normalize();
    normal.setXYZ(i, face.x, face.y, face.z);
  }
  const rocks = batch(scene, shape, stone);
  const rubble = batch(scene, outcrop(), stone);
  const ground = (x: number, z: number) =>
    -0.54 +
    0.26 * Math.cos(0.82 * x + z * 0.37) +
    0.19 * Math.sin(1.38 * z) +
    Math.max(0, Math.abs(x) - 3) * 0.51;
  const floor = new T.PlaneGeometry(34, 22, 104, 68);
  floor.rotateX(-Math.PI / 2);
  floor.translate(0, 0, -2);
  const points = floor.getAttribute("position");
  for (let i = 0; i < points.count; i++)
    points.setY(i, ground(points.getX(i), points.getZ(i)) + random() * 0.09);
  floor.computeVertexNormals();
  const sand = new T.Mesh(floor, stone.clone());
  sand.material.color.setHex(0x67726e);
  scene.add(sand);
  rocks.add(new T.Vector3(0, -0.52, 0), 1.92, 0.8, 1.14, new T.Color(0x695450));
  for (let i = 0; i < 310; i++) {
    const x = random() * 25 - 12.5,
      z = random() * 17 - 12,
      r = 0.11 + random() ** 3 * 1.52;
    if (Math.abs(x) < 2.4 && z > -1.6) continue;
    const layer = r < 0.61 || z < -6 ? rubble : rocks;
    layer.add(
      new T.Vector3(x, ground(x, z), z),
      r * 1.4,
      r * (0.5 + random()),
      r,
      new T.Color(random() > 0.65 ? 0x675952 : 0x364950),
      new T.Vector3(random() - 0.5, 1, random() - 0.5).normalize(),
    );
  }
  rocks.finish();
  rubble.finish();
  const gravel = batch(scene, new T.IcosahedronGeometry(1), stone);
  for (let i = 0; i < 1400; i++) {
    const x = random() * 14 - 7,
      z = random() * 9 - 5,
      r = 0.02 + random() ** 4 * 0.21;
    gravel.add(
      new T.Vector3(x, ground(x, z) + 0.036, z),
      r,
      r * 0.68,
      r,
      new T.Color(random() < 0.35 ? 0xae7951 : 0x526568),
    );
  }
  gravel.finish();
  // Compress the survey into a scenic backdrop. Preserve all grid holes.
  const rows = terrain(pack, row),
    base = rows[0][32].z;
  if (base !== null) {
    const positions: number[] = [],
      triangles: number[] = [];
    const width = rows[0].length;
    rows.forEach((line, j) => {
      line.forEach(({ north, right, z }, i) => {
        const k = i + j * width;
        positions.push(
          right * 0.016,
          (base - (z ?? base)) * 0.039 - 1.4,
          -5 - north * 0.016,
        );
        if (
          i &&
          j &&
          z !== null &&
          line[i - 1].z !== null &&
          rows[j - 1][i].z !== null &&
          rows[j - 1][i - 1].z !== null
        )
          triangles.push(k - width - 1, k - width, k, k - width - 1, k, k - 1);
      });
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setIndex(triangles);
    geo.computeVertexNormals();
    scene.add(
      new T.Mesh(
        geo,
        new T.MeshStandardMaterial({ color: 0x295363, flatShading: true }),
      ),
    );
  }
  const { group: coral, focus } = colony();
  coral.position.y = 0.12;
  scene.add(coral);
  const small = colony(true).group;
  for (const [x, z, r] of [
    [-2.6, -1, 0.61],
    [2.5, -1.7, 0.76],
    [1.41, 0.63, 0.36],
    [-1.42, 0.51, 0.28],
    [-4, -3, 0.75],
    [4, -4, 0.79],
  ]) {
    const fan = x === -2.6 ? small : small.clone();
    fan.position.set(x, Math.max(-0.35, ground(x, z)), z);
    fan.scale.setScalar(r);
    fan.rotation.y = random() - 0.5;
    scene.add(fan);
  }
  // Continue the illustrated shelf behind the starting camera for a full turn.
  const shelf = new T.Group();
  const bank = new T.PlaneGeometry(34, 22, 92, 60);
  bank.rotateX(-Math.PI / 2);
  bank.translate(0, 0, 19.65);
  const baseHeight = (x: number, z: number) =>
    ground(x, z) + Math.max(0, z - 11) * (0.16 + 0.09 * Math.sin(x * 0.88));
  const coords = bank.getAttribute("position");
  for (let i = 0; i < coords.count; i++) {
    const x = coords.getX(i),
      z = coords.getZ(i);
    coords.setY(i, baseHeight(x, z) + random() * 0.14);
  }
  bank.computeVertexNormals();
  shelf.add(new T.Mesh(bank, sand.material));
  const ridge = batch(shelf, new T.IcosahedronGeometry(1, 2), stone);
  for (let i = 0; i < 170; i++) {
    const x = random() * 25 - 12.5,
      z = 12 + random() * 16;
    const r =
      0.08 +
      random() ** 2 * Math.min(1.7, (z - 11) * 0.19, 0.23 + Math.abs(x) * 0.27);
    ridge.add(
      new T.Vector3(x, baseHeight(x, z), z),
      r * 1.35,
      r * (0.7 + random()),
      r,
      new T.Color(random() > 0.6 ? 0x755a4c : 0x34494f),
    );
  }
  ridge.finish();
  for (const [x, z, r] of [
    [-2.8, 15, 0.73],
    [2.5, 14.5, 0.87],
    [0.4, 17.5, 0.67],
    [-3.9, 11.6, 0.38],
  ]) {
    const fan = small.clone();
    fan.position.set(x, baseHeight(x, z), z);
    fan.scale.setScalar(r);
    shelf.add(fan);
  }
  scene.add(shelf);
  return { coral: focus.add(coral.position), shelf };
}

// The same shafts fade through distant geometry and open water.
const water = `
uniform float clock,light,night;
vec3 waterColor(vec3 rayDir){
 vec3 sun=normalize(vec3(1.,5.,-4.));
 float h=smoothstep(-.52,.85,rayDir.y);
 vec2 slope=rayDir.xz-rayDir.y*sun.xz/sun.y;
 float x=dot(slope,normalize(vec2(4.,1.)))*inversesqrt(.03+dot(slope,slope))+.32;
 x+=.012*sin(x*8.+clock*.3);
 float bands=.41+.23*sin(19.*x+sin(clock*.4))+.17*sin(48.*x+clock*.28)+.09*sin(112.*x-clock*.27)+.05*cos(191.*x);
 float glow=pow(max(0.,dot(rayDir,sun)),3.)*(.25+.75*h);
 vec3 c=mix(vec3(.002,.047,.09),vec3(.008,.22,.29),h+light*.45);
 float rays=pow(max(.0,bands+.14),2.);
 c+=vec3(.28,.76,.82)*glow*(.36+rays)*(.66+light*.64);
 vec3 midnight=vec3(.002,.017,.065)+vec3(.025,.16,.28)*glow*(.54+rays);
 midnight+=vec3(.0,.14,.18)*pow(max(0.,dot(rayDir,normalize(vec3(.2,.07,-1.)))),12.);
 return mix(c,midnight,night);
}`;
function ocean(scene: T.Scene) {
  const clock = { value: 0 },
    light = { value: 0 },
    night = { value: 0 },
    viewRay = { value: new T.Matrix4() };
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: true,
      depthWrite: false,
      uniforms: { clock, light, night, viewRay },
      vertexShader: columnVertex,
      fragmentShader: `
 varying vec3 ray;
 ${water}
 void main(){
 gl_FragColor=vec4(waterColor(normalize(ray)),1.);
 }`,
    }),
  );
  sky.renderOrder = 9999;
  sky.frustumCulled = false;
  scene.add(sky);
  const random = randomStream(24),
    geo = new T.BufferGeometry();
  geo.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 4800 }, () => [
        random() * 30 - 15,
        random() * 30 - 3,
        random() * 33 - 14,
      ]).flat(),
      3,
    ),
  );
  const snow = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms: { clock, night },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        currentField +
        `uniform float clock,night; varying float alpha;
 void main(){
 vec3 p=position;
 p.y=mod(p.y+3.-clock*.063,30.)-3.;
 p.xz+=.84*swCurrent(p,clock);
 vec4 q=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*q;
 gl_PointSize=clamp(34./max(.1,-q.z),1.,24.);
 alpha=(.47+.31*sin(p.x*39.+clock))*(1.-night*.61)*smoothstep(0.,2.,-q.z);}`,
      fragmentShader: `varying float alpha;void main(){
 gl_FragColor=vec4(.48,1.,.94,alpha*pow(1.-smoothstep(.0,.5,length(gl_PointCoord-.5)),2.));}`,
    }),
  );
  snow.frustumCulled = false;
  scene.add(snow);
  return { clock, light, night, viewRay };
}

export type Animal = Site;
export function canyon(
  canvas: HTMLCanvasElement,
  pack: Pack,
  row: Row,
  marker: HTMLSpanElement,
  notify: (kind: Moment | undefined, preview: boolean) => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
  });
  const camera = new T.PerspectiveCamera(42, 1, 0.08, 65);
  const scene = new T.Scene();
  const fog = new T.FogExp2(0x073247, 0.069);
  scene.fog = fog;
  const { light, clock, night, viewRay } = ocean(scene);
  const trail = currents(3400);
  scene.add(trail.cloud);
  let lastKind: Animal = "coral",
    arrival = 0;
  const deep = new T.Group();
  scene.add(deep);
  let shallows: ReturnType<typeof meadow> | undefined;
  const { coral, shelf } = landscape(deep, pack, row);
  const pin = new T.Vector3();
  const hake = swimmer(false),
    squid = swimmer(true);
  deep.add(hake.group, squid.group);
  const rim = new T.DirectionalLight(0x79eaff, 2.84);
  rim.position.set(1, 5, -4);
  const lamp = new T.PointLight(0xffdfbe, 45, 11);
  const ambient = new T.HemisphereLight(0x88ccff, 0x142649, 0.86);
  const focus = new T.SpotLight(0xfff0d7, 0, 20, 0.36, 0.83, 1.55);
  scene.add(ambient, rim, lamp, focus, focus.target);
  let width = 0,
    height = 0,
    frame = 0,
    last = 0,
    dirty = true;
  let level = 1.43,
    yaw = 0,
    pitch = 0.12,
    zoom = 1;
  const variation = Math.floor(Math.random() * 4294967296);
  const drift = new Drift(variation);
  const visitors3D = visitors();
  scene.add(visitors3D.group);
  let current: Passage | undefined;
  const reactions = {
    squid: new AnimalResponse("squid", variation),
    hake: new AnimalResponse("hake", variation),
  };
  const forward = new T.Vector3();
  const state = {
    inspecting: false,
    guided: false,
    swim: null as SwimSession | null,
    kind: "coral" as Animal,
    yaw,
    pitch,
    zoom,
    paused: false,
    torch: true,
    reduced: false,
    sparkle: false,
    available: new Set<Animal>(),
  };
  const center = new T.Vector3(),
    desired = new T.Vector3();
  const observer = new ResizeObserver(refresh);
  observer.observe(canvas);

  function shade(obj: T.Object3D) {
    if (
      !(obj instanceof T.Mesh) ||
      !(obj.material instanceof T.MeshStandardMaterial)
    )
      return;
    const { motion, sand, tail, strata } = obj.material.userData;
    obj.material.customProgramCacheKey = () =>
      motion ?? (strata ? "strata" : sand ? "sand" : "water");
    obj.material.onBeforeCompile = (shader) => {
      if (motion)
        shader.vertexShader =
          currentField +
          (tail ? "attribute float tailPhase;" : "") +
          "uniform float clock;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>\n${motion}`,
          );
      if (strata) {
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <map_fragment>",
            `
          vec3 point=cameraPosition-vViewPosition*mat3(viewMatrix);
          vec2 uvStone=point.xz+point.y*vec2(.31,.77);
          vec4 grain=texture2D(map,uvStone*.42);
          vec4 detail=texture2D(map,uvStone*1.93+grain.r*.12);
          float seam=smoothstep(.71,.97,sin(point.y*24.+grain.r*6.+detail.g));
          diffuseColor.rgb*=max(.21,.32+grain.r*.9+.55*(detail.r-.5)-.16*seam);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.18,.16),smoothstep(.59,.87,grain.r)*.46);
        `,
          )
          .replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
          normal=normalize(normal+mat3(viewMatrix)*vec3(grain.r-detail.r,detail.b-.5,grain.g-detail.g)*.42);`,
          );
      }
      if (sand) {
        shader.vertexShader =
          "varying vec2 bed;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\n bed=position.xy;",
          );
        shader.fragmentShader =
          "varying vec2 bed;\n" +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `
       #include <color_fragment>
       vec2 p=bed*2.7;
       for(int i=1;i<4;i++){p+=sin(p.yx*1.25+clock*.58+float(i));}
       float ray=pow(max(0.,1.-abs(sin(p.x)+cos(p.y))),4.);
       diffuseColor.rgb*=.72+.35*sin(bed.x+cos(bed.y))+.7*ray;
       `,
          );
      }
      // Preserve colour when a swimmer passes directly through the lamp.
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
        if(peak>.38) outgoingLight*=(.38+.48*(1.-exp(-2.08*(peak-.38))))/peak;
        outgoingLight*=exp(-vec3(.072,.029,.012)*max(0.,length(vViewPosition)-1.4));
        #include <opaque_fragment>
      `,
      );
      Object.assign(shader.uniforms, { clock, light, night });
      shader.fragmentShader = `${water}\n${shader.fragmentShader.replace(
        "#include <fog_fragment>",
        `
     vec3 world=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
     vec2 uvLight=world.xz*.97+world.y*vec2(.46,.13);
     uvLight+=.48*sin(uvLight.yx*1.7+clock*.54)+.22*cos(uvLight*3.1-clock*.41);
     float vein=1.-smoothstep(.0,.26,abs(sin(uvLight.x*3.)+cos(uvLight.y*3.)));
     float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
     float top=max(0.,dot(normal,mat3(viewMatrix)*normalize(vec3(1.,5.,-4.))));
     gl_FragColor.rgb*=1.+(1.-night)*(.06+.36*light)*top*vein;
     gl_FragColor.rgb+=vec3(.04,.44,.55)*edge*(.11+.62*night)*(.45+top);
     float rangeToEye=fogDensity*length(vViewPosition);
     float haze=pow(max(0.,rangeToEye-.19),2.);
     float clearWater=exp(-haze)*(1.-smoothstep(.59,.91,rangeToEye));
     gl_FragColor.rgb=mix(gl_FragColor.rgb,waterColor(normalize(world-cameraPosition)),1.-clearWater);
     `,
      )}`;
    };
  }
  scene.traverse(shade);
  const { size, fullSize } = viewport(renderer);
  let lastPose = "",
    wasSwimming = false;
  // A paused camera only needs a frame after input. Free swim still polls held keys.
  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function refresh() {
    dirty = true;
    schedule();
  }
  function resume() {
    if (document.querySelector("dialog[open]")) return;
    dialogs.disconnect();
    last = performance.now();
    refresh();
  }
  // Some panels unmount instead of emitting a close event.
  const dialogs = new MutationObserver(resume);
  function visibility() {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      state.swim?.pose.stop();
    } else {
      last = performance.now();
      refresh();
    }
  }
  function draw(now: number) {
    frame = 0;
    const dt = Math.min(0.14, (now - last) / 1000);
    last = now;
    const swim = state.swim;
    if (document.hidden) return;
    if (document.querySelector("dialog[open]")) {
      swim?.pose.stop();
      dialogs.observe(document.body, {
        subtree: true,
        childList: true,
        attributeFilter: ["open"],
      });
      return;
    }
    if (!state.paused || swim) schedule();
    if (swim) {
      swim.pose.step(dt, state.reduced || state.paused);
      swim.update();
    }
    const shallow = inMeadow(state.kind);
    const site = sites[state.kind];
    const target = site.y;
    desired.set(shallow ? site.x : 0, 0, shallow ? site.z : 0);
    if (shallow && !shallows) {
      shallows = meadow();
      shallows.group.traverse(shade);
      scene.add(shallows.group);
    }
    const switchZone = deep.visible === shallow;
    deep.visible = !shallow;
    if (shallows) shallows.group.visible = shallow;
    if (
      switchZone ||
      wasSwimming !== !!swim ||
      lastKind !== state.kind ||
      state.inspecting
    )
      drift.clear();
    const moving =
      Math.abs(level - target) +
        Math.abs(yaw - state.yaw) +
        Math.abs(pitch - state.pitch) +
        Math.abs(zoom - state.zoom) >
      0.001;
    if (swim && state.paused) {
      const { x, y, z, pitch, yaw } = swim.pose;
      const pose = [
        x,
        y,
        z,
        pitch,
        yaw,
        lightPosition(canvas)?.x,
        lightPosition(canvas)?.y,
      ].join(",");
      if (!dirty && lastPose === pose) return;
      lastPose = pose;
    } else lastPose = "";
    if (state.paused && !dirty && !moving && !swim) return;
    if (dirty) {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      dirty = false;
    }
    size(
      width,
      height,
      Math.min(1.65, devicePixelRatio, Math.sqrt(2350000 / (width * height))),
    );
    if ((wasSwimming && !swim) || switchZone) {
      level = target;
      center.copy(desired);
    }
    wasSwimming = !!swim;
    const a = state.reduced || state.paused ? 1 : 1 - Math.exp(-dt * 6);
    level +=
      (target - level) *
      (state.reduced || state.paused ? 1 : 1 - Math.exp(-dt * 2.9));
    center.lerp(desired, a);
    yaw += (state.yaw - yaw) * a;
    pitch += (state.pitch - pitch) * a;
    zoom += (state.zoom - zoom) * a;
    if (!state.paused) clock.value += dt;
    const t = clock.value,
      phone = state.guided ? height >= width : width < 720 && height > width;
    const altitude = swim?.pose.y ?? level;
    const instant = state.reduced || state.paused;
    if (lastKind !== state.kind) {
      lastKind = state.kind;
      arrival = t;
    }
    if (instant || swim || state.zoom !== 1) arrival = t - 4;
    const distant = approach(t - arrival);
    night.value = adapt(night.value, state.torch, dt, instant);
    const dark = night.value;
    trail.time.value = t;
    trail.cloud.position.set(0, swim ? 9 : level, 0);
    trail.swim.value = swim ? 1 : 0;
    trail.visitor.value.set(0, 100, 0);
    trail.power.value = dark * (swim ? 1.28 : 0.94);
    trail.cloud.visible = !shallow && dark > 0.01;
    light.value = shallow
      ? 1.18
      : T.MathUtils.clamp((altitude - 1.43) / 14.57, 0, 1);

    if (swim) {
      const pose = swim.pose;
      camera.clearViewOffset();
      camera.aspect = width / height;
      camera.fov = phone ? 94 : 61;
      if (phone)
        camera.setViewOffset(width, height, 0, height * 0.105, width, height);
      camera.updateProjectionMatrix();
      camera.position.set(
        pose.x,
        pose.y + (instant ? 0 : buoyancy(clock.value, pose.glide.speed)),
        pose.z,
      );
      camera.rotation.set(pose.pitch, -pose.yaw, pose.glide.bank, "YXZ");
      fog.density = 0.066;
      lamp.position
        .set(-0.6, 0.6, -1.7)
        .applyQuaternion(camera.quaternion)
        .add(camera.position);
    } else {
      camera.fov = 42;
      const distance =
        Math.max(6.7, ((phone ? 9 : 13.1) * height) / width) / zoom;
      const angle = yaw + 0.032 * Math.sin(t * 0.37);
      const scale = distance * Math.cos(pitch);
      camera.position.set(
        scale * Math.sin(angle),
        level + distance * Math.sin(pitch),
        scale * Math.cos(angle),
      );
      camera.position.add(center);
      camera.lookAt(center.x, level, center.z);
      camera.setViewOffset(
        width,
        height,
        phone ? width * 0.046 : -width * 0.155,
        phone ? height * 0.185 : 0,
        width,
        height,
      );
      fog.density = 0.49 / distance;
      lamp.position
        .copy(camera.position)
        .sub(center)
        .sub(new T.Vector3(0, level, 0))
        .normalize()
        .multiplyScalar(3.9);
      lamp.position.add(center);
      lamp.position.y += level + 1.35;
      lamp.position.x -= 1.75;
    }
    lamp.intensity = (1 - dark) ** 3 * (shallow ? 37 : 68);
    focus.intensity = swim ? (1 - dark) ** 3 * (shallow ? 50 : 84) : 0;
    if (swim) {
      lamp.intensity *= 0.56;
      focus.position.copy(camera.position);
      lightDirection(canvas, camera, focus.target.position)
        .applyQuaternion(camera.quaternion)
        .add(camera.position);
    }
    ambient.intensity = T.MathUtils.lerp(shallow ? 1.7 : 0.86, 0.21, dark);
    rim.intensity = T.MathUtils.lerp(shallow ? 3.2 : 2.84, 1.85, dark);
    const view = perceive(
      camera.position,
      camera.getWorldDirection(forward),
      state.torch,
      !!swim,
      state.inspecting,
      state.kind,
      zoom,
    );
    const step = state.paused ? 0 : dt;
    if (shallow)
      shallows?.update(
        view,
        t,
        step,
        camera.position,
        state.available,
        state.sparkle ? dark : 0,
        distant,
        swim ? null : state.kind,
        pin,
      );
    for (const [model, y] of [
      [hake, 8],
      [squid, 16],
    ] as const) {
      const key = model === hake ? "hake" : "squid";
      const site = sites[key];
      model.group.visible =
        state.available.has(key) && (!!swim || Math.abs(level - y) < 6);
      if (model.group.visible) {
        model.group.position.y = y + 0.095 * Math.sin(t * 0.9);
        const response = reactions[key];
        if (swim || state.kind === key) response.step(view, step);
        model.animate(t, response.beat, response.alarm);
        model.group.position.z = swim ? site.z : -distant * 10;
        if (!swim) {
          model.group.position.x += distant * (key === "squid" ? -4 : 4);
          model.group.rotation.y += distant * (key === "squid" ? -0.82 : 0.8);
        }
        if (swim) model.group.position.x += site.x;
        const weight = swim
          ? 1
          : (1 - distant) * (view.inspecting && step === 0 ? 0 : 1);
        model.group.position.x += response.x * weight;
        model.group.position.y += response.y * weight;
        model.group.position.z += response.z * weight;
        model.group.rotation.y += response.turn * weight;
        model.group.rotation.z += response.bank * weight;
        if (!swim && state.kind === key)
          trail.visitor.value
            .copy(model.group.position)
            .sub(trail.cloud.position);
      }
    }
    const event = drift.step(
      state.inspecting || swim?.pose.guide ? 0 : step,
      !state.torch,
      shallow,
    );
    visitors3D.draw(event, camera, dark, !!swim);
    // Give arrivals a chance to enter the frame before counting a moment.
    const visible =
      event && (event.preview || event.progress >= 0.2) ? event : undefined;
    if (visible !== current) {
      current = visible;
      notify(visible?.kind, !!visible?.preview);
    }
    shelf.visible = !!swim;
    viewRay.value
      .makeRotationFromQuaternion(camera.quaternion)
      .multiply(camera.projectionMatrixInverse);
    renderer.render(scene, camera);
    if (swim) return;
    if (state.kind === "coral") pin.copy(coral);
    else if (!shallow) (state.kind === "squid" ? squid : hake).locate(pin);
    pin.project(camera);
    const x = ((1 + pin.x) * width) / 2,
      y = ((1 - pin.y) * height) / 2;
    marker.style.transform = `translate3d(${x}px,${y}px,0)`;
    marker.classList.toggle("below", phone && y < 193);
    marker.style.opacity =
      Math.abs(level - target) < 0.3 &&
      y > 114 &&
      x > 62 &&
      x < width - 68 &&
      y < height * (phone ? 0.51 : 0.83)
        ? "1"
        : "0";
  }
  document.addEventListener("visibilitychange", visibility);
  schedule();
  return {
    state,
    capture() {
      if (renderer.getContext().isContextLost()) throw Error();
      fullSize();
      renderer.render(scene, camera);
      return {
        canvas: copyFrame(canvas),
        scene: inMeadow(state.kind)
          ? "Seagrass meadow"
          : "Lacaze-Duthiers Canyon",
        light: state.torch ? "Dive light on" : "Dive light off",
        moment: drift.active?.kind,
        preview: drift.active?.preview,
      };
    },
    preview(kind?: Moment) {
      if (kind) drift.preview(kind, state.paused);
      else drift.clear();
      refresh();
    },
    refresh,
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      dialogs.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      const materials = new Set<T.Material>(),
        geos = new Set<T.BufferGeometry>();
      scene.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
        if (o instanceof T.Mesh || o instanceof T.Points) {
          geos.add(o.geometry);
          materials.add(o.material);
        }
      });
      for (const g of geos) g.dispose();
      for (const m of materials) {
        if (m instanceof T.MeshStandardMaterial) m.map?.dispose();
        m.dispose();
      }
      renderer.dispose();
      retire(canvas, renderer.getContext());
    },
  };
}
