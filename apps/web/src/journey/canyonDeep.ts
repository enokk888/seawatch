import { copyFrame } from "./album";
import { currents } from "./radiance";
import * as T from "three";
import type { Station } from "../../../../packages/science/deep";
import { batch, colony, randomStream } from "./marine";

const tau = Math.PI * 2;
const stride = 10;

// Low ridges over larger folds, with a central opening onto distant blue water.
function cliffs(scene: T.Scene, count: number) {
  const rand = randomStream(956);
  const wall = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.98,
  });
  const stone = new T.MeshStandardMaterial({ roughness: 0.9 });
  const rubble = batch(scene, new T.IcosahedronGeometry(1, 1), stone);
  for (const sign of [-1, 1]) {
    const geo = new T.PlaneGeometry(1, 1, 80, 42 * (count + 2));
    const pos = geo.getAttribute("position"),
      colors: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) + 0.5;
      const y = pos.getY(i) * stride * (count + 2) - stride * (count - 1) * 0.5;
      const fold =
        Math.sin(0.71 * y + 0.52 * Math.sin(10 * u)) +
        Math.sin(4.5 * y + u * 6) * 0.16;
      const r = rand();
      const x = 1.32 + u * u * 12 + fold * 0.94 + r * 0.29;
      const z =
        4 -
        17 * (1 - u) ** 2 +
        Math.cos(u * 28 + y * 0.24) * 0.46 +
        fold * 0.4 +
        r * 0.35;
      pos.setXYZ(i, sign * x, y, z);
      colors.push(
        ...new T.Color(0x263e48)
          .lerp(new T.Color(0x97816f), r * 0.44 + fold * 0.2 + 0.22)
          .toArray(),
      );
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    scene.add(new T.Mesh(geo, wall));
    for (let i = 0; i < count * 62; i++) {
      const r = 0.2 + rand() ** 2 * 1.7;
      rubble.add(
        new T.Vector3(
          sign * (5.6 + rand() * 4),
          8 - rand() * stride * (count + 1),
          rand() * 6 - 5,
        ),
        r * 1.25,
        r * 0.9,
        r,
        new T.Color(rand() > 0.36 ? 0x364755 : 0x544e49),
      );
    }
  }
  rubble.finish();
}

// Illustrated solitary cups with nested rings of tapered, curving tentacles.
function cups(group: T.Group) {
  const rand = randomStream(47);
  const flesh = new T.MeshStandardMaterial({
    roughness: 0.39,
    emissive: 0x562006,
  });
  const stalks = batch(
    group,
    new T.CylinderGeometry(1, 0.51, 1, 20),
    new T.MeshStandardMaterial({ color: 0xffe6c1 }),
  );
  const arms = batch(group, new T.CylinderGeometry(0.68, 1, 1, 6), flesh);
  const core = batch(group, new T.SphereGeometry(1, 24, 12), flesh);
  const tips = batch(
    group,
    new T.IcosahedronGeometry(1, 1),
    new T.MeshStandardMaterial({ emissive: 0xec7344 }),
  );
  const up = new T.Vector3(0, 1, 0);
  for (const [x, y, z, s] of [
    [0, 0, 0, 1],
    [-1.03, -0.57, 0.3, 0.49],
    [1.14, -0.44, -0.15, 0.62],
  ]) {
    const p = new T.Vector3(x, y, z);
    const q = new T.Quaternion().setFromEuler(
      new T.Euler(0.88, x * 0.4, -0.23 + x * 0.38),
    );
    const axis = up.clone().applyQuaternion(q);
    stalks.add(
      p.clone().addScaledVector(axis, -s * 0.78),
      0.5 * s,
      s * 1.68,
      0.5 * s,
      new T.Color(0xe9aa78),
      axis,
    );
    core.add(p, 0.52 * s, 0.2 * s, 0.52 * s, new T.Color(0xed632b), axis);
    core.add(
      p.clone().addScaledVector(axis, 0.19 * s),
      0.16 * s,
      0.055 * s,
      0.16 * s,
      new T.Color(0x902123),
      axis,
    );
    for (let i = 0; i < 68; i++) {
      const a = i * 2.4,
        r = i % 2 ? 0.44 : 0.24,
        length = 0.65 + rand() * 0.63;
      let prev = p
        .clone()
        .add(
          new T.Vector3(r * Math.cos(a), 0.04, r * Math.sin(a))
            .multiplyScalar(s)
            .applyQuaternion(q),
        );
      for (let j = 1; j <= 6; j++) {
        const u = j / 6,
          b = a + 0.16 * Math.sin(i + u * 4),
          d = r + u * u * length * r * 1.36;
        const next = p
          .clone()
          .add(
            new T.Vector3(
              d * Math.cos(b),
              0.04 + length * (u - 0.42 * u ** 3),
              d * Math.sin(b),
            )
              .multiplyScalar(s)
              .applyQuaternion(q),
          );
        const direction = next.clone().sub(prev),
          size = s * (0.059 - 0.038 * u);
        arms.add(
          prev.clone().lerp(next, 0.5),
          size,
          direction.length() * 1.23,
          size,
          new T.Color(0xff7540).lerp(new T.Color(0xffebb2), u),
          direction.normalize(),
        );
        if (j === 6)
          tips.add(
            next,
            0.031 * s,
            0.032 * s,
            0.031 * s,
            new T.Color(0xffeca3),
          );
        prev = next;
      }
    }
  }
  stalks.finish();
  core.finish();
  arms.finish();
  tips.finish();
}

function shell(group: T.Group) {
  const rand = randomStream(76);
  for (const side of [-1, 1]) {
    const g = new T.PlaneGeometry(1, 1, 112, 54);
    const pos = g.getAttribute("position"),
      colors: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      const a = (pos.getX(i) + 0.5) * tau,
        r = pos.getY(i) + 0.5;
      const ridge =
        0.043 * Math.cos(a * 21) + 0.026 * Math.cos(r * 86 + Math.sin(7 * a));
      const edge = 1 + 0.09 * Math.sin(a * 5) + 0.07 * Math.sin(a * 3) + ridge;
      const x = r * Math.cos(a) * edge;
      const y = r * Math.sin(a) * edge;
      pos.setXYZ(
        i,
        side * (0.66 + x * 0.74 + y * 0.35),
        y * 1.32,
        (r * r * 0.6 + ridge - 0.45) * 0.84 - x * 0.18,
      );
      colors.push(
        ...new T.Color(0x81634e)
          .lerp(
            new T.Color(0xffedc4),
            0.84 - r ** 3 * 0.62 + ridge * 3 + rand() * 0.1,
          )
          .toArray(),
      );
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    group.add(
      new T.Mesh(
        g,
        new T.MeshStandardMaterial({
          vertexColors: true,
          side: T.DoubleSide,
          roughness: 0.65,
        }),
      ),
    );
  }
}

function specimen(kind: Station["kind"], index: number) {
  const group = new T.Group();
  if (kind === "gap") return group;
  // Continue the perch back into the cliff and down into the shadow.
  const rand = randomStream(885 + index);
  // Fractured strata extend into the canyon wall beneath each outcrop.
  const rock = new T.IcosahedronGeometry(1, 3);
  const position = rock.getAttribute("position");
  const shades: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    const seam = Math.sin(17 * y + 2 * x + Math.sin(z * 4));
    const r =
      1 +
      0.09 * seam +
      0.115 * Math.sin(6 * x + 4 * z) * Math.cos(5 * y) +
      0.06 * Math.sin(17 * z + 9 * x);
    position.setXYZ(i, x * r, Math.sign(y) * Math.abs(y) ** 0.76 * r, z * r);
    const l = 0.67 + 0.17 * seam + 0.16 * Math.cos(23 * z + 6 * x);
    shades.push(l, l, l);
  }
  rock.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
  rock.computeVertexNormals();
  const ledge = batch(
    group,
    rock,
    new T.MeshStandardMaterial({
      roughness: 0.94,
      flatShading: true,
      vertexColors: true,
    }),
  );
  const side = index % 2 ? -1 : 1;
  for (let i = 0; i < 42; i++) {
    const k = i / 42,
      r = 0.5 + rand() * 0.84;
    ledge.add(
      new T.Vector3(
        (rand() - 0.5) * 2.65 + side * k * 3,
        -1.46 - k * 4 - rand() * 0.62,
        -0.51 + rand() * 0.6 - k * 2,
      ),
      1.26 * r,
      r,
      0.96 * r,
      new T.Color(rand() > 0.42 ? 0x4d4647 : 0x273b4a),
    );
  }
  for (let i = 0; i < 64; i++) {
    const r = 0.06 + rand() * 0.18;
    ledge.add(
      new T.Vector3(
        (rand() - 0.5) * 3.25,
        -1.06 - rand() * 0.21,
        rand() * 1.14,
      ),
      r * 1.52,
      r,
      r,
      new T.Color(rand() > 0.48 ? 0x8e765d : 0x4b4844),
    );
  }
  ledge.add(
    new T.Vector3(0, -1.49, -0.41),
    1.96,
    0.68,
    1.52,
    new T.Color(0x5b5352),
  );
  for (let i = 0; i < 34; i++) {
    const k = i / 34;
    ledge.add(
      new T.Vector3(
        side * (k * 5.8 + 0.65 + rand()),
        -1.75 - k * 3.1 - rand() * 0.52,
        -1.47 - rand() * 1.8,
      ),
      2.3 + rand(),
      0.55 + rand(),
      1.7,
      new T.Color(0x384653),
    );
  }
  ledge.finish();
  if (kind === "cups") {
    const polyps = new T.Group();
    cups(polyps);
    polyps.position.y = -0.26;
    group.add(polyps);
  } else if (kind === "shell") shell(group);
  else {
    const fan = colony().group;
    fan.position.y = -1.05;
    fan.scale.setScalar(0.87);
    group.add(fan);
    if (kind === "wall") {
      const small = colony(true).group;
      for (let j = 0; j < 7; j++) {
        const arm = j ? small.clone() : small;
        arm.position.set(
          ((j % 3) - 1) * 1.23,
          -1.1 + Math.floor(j / 3) * 0.65,
          -0.65 - j * 0.1,
        );
        arm.scale.setScalar(0.65);
        arm.rotation.z = (1 - (j % 3)) * 0.58;
        group.add(arm);
      }
    }
  }
  return group;
}

export function deepScene(canvas: HTMLCanvasElement, stops: Station[]) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(49, 1, 0.1, 80);
  const water = new T.Color(0x031626),
    fog = new T.FogExp2(0x032137, 0.047);
  scene.background = water;
  scene.fog = fog;
  cliffs(scene, stops.length);
  const models = stops.map((s, i) => specimen(s.kind, i));
  scene.add(...models);
  const rim = new T.DirectionalLight(0x499dc9, 1.4);
  rim.position.set(-4, 7, -4);
  const fill = new T.HemisphereLight(0x6ab6e1, 0x151426, 0.43);
  const lamp = new T.SpotLight(0xffe5c4, 320, 22, 0.297, 0.72, 1.8);
  scene.add(rim, fill, lamp, lamp.target);
  // Place separate eddies in the water column, never on a station marker.
  const eddies = currents(2100);
  scene.add(eddies.cloud);
  const rand = randomStream(44);
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 4700 }, () => [
        rand() * 26 - 13,
        rand() * 19 - 9,
        rand() * 19 - 11,
      ]).flat(),
      3,
    ),
  );
  const time = { value: 0 },
    beam = { value: new T.Vector2() },
    ratio = { value: 1 };
  const radius = { value: 0.5 };
  const particles = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { time, beam, ratio, radius },
      vertexShader: `uniform float time,ratio,radius;uniform vec2 beam;varying float strength;void main(){
 float seed=fract(position.z*327.611);
 vec3 p=position;p.x+=.38*sin(p.z+time*.5);
 p.y=mod(p.y-cameraPosition.y-time*(.04+seed*.12)+9.5,19.)-9.5+cameraPosition.y;
 vec4 v=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*v;
 float travel=clamp((-v.z-.65)/8.35,0.,1.8);
 vec2 axis=mix(vec2(-.76,1.04),beam*vec2(ratio,1.)*4.1,travel);
 float hit=1.-smoothstep(.0,.06+4.1*radius*travel,length(v.xy-axis));
 strength=(.13+hit*1.35)*smoothstep(.0,1.6,-v.z)*(.35+seed*.65);
 gl_PointSize=clamp((17.+seed*34.)/max(.1,-v.z),1.,32.);}`,
      fragmentShader: `varying float strength;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.71,.91,1.,strength*exp(-23.*d*d));}`,
    }),
  );
  particles.frustumCulled = false;
  scene.add(particles);
  // Integrate forward scatter along a camera ray up to the observation
  // plane. The vehicle lamp sits above and left of the lens.
  const scatter = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: T.AdditiveBlending,
      uniforms: { beam, ratio, radius, time },
      vertexShader:
        "varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,1.,1.);}",
      fragmentShader: `varying vec2 p;uniform vec2 beam;uniform float ratio,radius,time;
   void main(){
    vec2 uv=p*vec2(ratio,1.);
    vec2 aim=beam*vec2(ratio,1.);
    vec2 d=(uv-aim)/radius;
    float halo=exp(-dot(d,d)*2.);
    float dust=0.;
    for(int i=0;i<8;i++){
      float t=(float(i)+1.)*.125;
      vec2 ray=uv*(.65+t*8.35)*.456;
      vec2 axis=mix(vec2(-.76,1.04),aim*4.1,t);
      vec2 delta=(ray-axis)/(.06+radius*t*4.1);
      dust+=pow(max(0.,1.-dot(delta,delta)),2.)*(1.15-t);
    }
    float ripple=.93+.07*sin(p.y*18.+sin(10.*p.x+time*.24)+time*.61);
    gl_FragColor=vec4(vec3(.44,.8,.99)*(.064*halo+.072*dust*ripple),1.);
   }`,
    }),
  );
  scatter.frustumCulled = false;
  scatter.renderOrder = 3;
  scene.add(scatter);
  let w = 0,
    h = 0;
  function render(
    position: number,
    x: number,
    y: number,
    t: number,
    wide: boolean,
    cinematic = false,
  ) {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    if (w !== width || h !== height) {
      w = width;
      h = height;
      renderer.setPixelRatio(
        Math.min(1.5, devicePixelRatio, Math.sqrt(1800000 / (w * h))),
      );
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const phone = w < 720 && h > w;
    const span = 18 * Math.tan((camera.fov * Math.PI) / 360);
    const cy = -position * stride;
    const fade = position / Math.max(1, stops.length - 1);
    camera.position.set(
      0.11 * Math.sin(t * 0.43),
      cy,
      cinematic ? 9.6 - 1.6 * Math.sin(t * 0.15) : 9,
    );
    if (cinematic) camera.lookAt((((x - 0.5) * span * w) / h) * 0.32, cy, 0);
    time.value = t;
    ratio.value = w / h;
    beam.value.set(x * 2 - 1, 1 - y * 2);
    lamp.position.set(camera.position.x - 0.76, cy + 1.04, 8.35);
    eddies.cloud.position.set(0, -Math.round(position) * stride - 0.9, -2);
    eddies.time.value = t;
    const pass = 1 - Math.abs(position - Math.round(position)) * 2;
    eddies.power.value =
      stops[Math.round(position)].kind === "gap"
        ? 0
        : pass * pass * (0.54 + fade * 0.3);
    lamp.target.position.set(
      camera.position.x + ((x - 0.5) * span * w) / h,
      cy + (0.5 - y) * span,
      0,
    );
    lamp.angle = wide ? 0.49 : 0.267;
    lamp.intensity = wide ? 217 : 318;
    radius.value = wide ? 0.96 : 0.61;
    rim.intensity = 1.75 - fade * 1.41;
    fill.intensity = 0.41 - 0.28 * fade;
    water.setRGB(0.001, 0.012 - 0.009 * fade, 0.028 - 0.019 * fade);
    fog.color.copy(water);
    models.forEach((g, i) => {
      g.visible = Math.abs(position - i) < 1.27;
      if (stops[i].kind === "cups")
        g.children[1].rotation.z = 0.041 * Math.sin(t * 1.14);
      const a = targetAt(i, phone);
      g.position.set(
        ((a.x - 0.5) * span * w) / h,
        -i * stride + (0.5 - a.y) * span,
        0,
      );
      g.scale.setScalar(phone ? Math.min(0.78, (1.36 * w) / h) : 1);
    });
    renderer.render(scene, camera);
  }
  return {
    render,
    capture() {
      if (renderer.getContext().isContextLost()) throw Error();
      renderer.render(scene, camera);
      return copyFrame(canvas);
    },
    dispose() {
      scene.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
        if (o instanceof T.Mesh || o instanceof T.Points) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
export function targetAt(i: number, phone: boolean) {
  return {
    x: phone ? [0.52, 0.38, 0.59, 0.42][i % 4] : [0.67, 0.54, 0.73, 0.6][i % 4],
    y: phone ? 0.316 : [0.46, 0.53, 0.42, 0.49][i % 4],
  };
}
