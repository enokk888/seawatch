import * as T from "three";
import { batch, randomStream } from "./marine";

const V = T.Vector3,
  tau = 2 * Math.PI;
const { sin, cos } = Math;
type Parent = T.Object3D;
type Finish = string | T.Material;
function skin(color: string, emissive = "#000000", opacity = 1) {
  return new T.MeshStandardMaterial({
    color,
    emissive,
    roughness: 0.36,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity === 1,
    side: T.DoubleSide,
  });
}
function shape(parent: Parent, geometry: T.BufferGeometry, finish: Finish) {
  const m = new T.Mesh(
    geometry,
    typeof finish === "string" ? skin(finish) : finish,
  );
  parent.add(m);
  return m;
}
function oval(
  parent: Parent,
  finish: Finish,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const m = shape(parent, new T.SphereGeometry(1, 32, 20), finish);
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  return m;
}
// Sweep a tapered profile along an arm, jaw or filament.
function strand(
  parent: Parent,
  finish: Finish,
  width: number,
  points: T.Vector3[],
  taper = 0,
) {
  const curve = new T.CatmullRomCurve3(points);
  const steps = Math.max(16, points.length * 2),
    tube = new T.TubeGeometry(curve, steps, width, 8);
  const pos = tube.attributes.position;
  for (let i = 0; i <= steps; i++) {
    const c = curve.getPointAt(i / steps);
    for (let j = 0; j <= 8; j++) {
      const k = i * 9 + j,
        v = new V().fromBufferAttribute(pos, k).lerp(c, (taper * i) / steps);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  return shape(parent, tube, finish);
}
function eye(
  g: Parent,
  x: number,
  y: number,
  z: number,
  r: number,
  color: string,
) {
  oval(g, "#110d23", x, y, z, r, r, r * 0.75);
  oval(g, skin(color, color), x, y, z + r * 0.39, r * 0.83, r * 0.82, r * 0.46);
  oval(g, "#030210", x, y, z + r * 0.56, r * 0.68, r * 0.66, r * 0.35);
  oval(
    g,
    new T.MeshBasicMaterial({ color: 0xffffff }),
    x - r * 0.27,
    y + r * 0.3,
    z + r * 0.86,
    r * 0.13,
    r * 0.13,
    r * 0.06,
  );
}

// Camera-facing soft radiance around a light source, occluded by solid skin.
function halo(
  parent: Parent,
  position: T.Vector3,
  color: number,
  size: number,
) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(position.toArray(), 3),
  );
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { tint: { value: new T.Color(color) }, size: { value: size } },
    vertexShader: `uniform float size;
void main(){
vec4 p=modelViewMatrix*vec4(position,1.);
gl_Position=projectionMatrix*p;
gl_PointSize=clamp(size*projectionMatrix[1][1]/max(.1,-p.z),1.,350.);
}`,
    fragmentShader: `uniform vec3 tint;void main(){
float r=distance(gl_PointCoord,vec2(.5));gl_FragColor=vec4(tint,exp(-r*r*22.)*.64);
}`,
  });
  parent.add(new T.Points(geometry, material));
  return material;
}

export function angler() {
  const group = new T.Group(),
    body = skin("#384364", "#060922"),
    lip = skin("#715175", "#160827");
  oval(group, body, 0, 0, 0, 1.26, 0.98, 0.89);
  oval(group, body, 0.94, -0.13, 0, 1.1, 0.55, 0.49);
  const tail = new T.Group();
  group.add(tail);
  tail.position.set(1.62, -0.13, 0);
  const fin = skin("#7569a9", "#191446", 0.66);
  for (let i = -4; i <= 4; i++)
    oval(tail, fin, 0.49, i * 0.071, 0, 0.62, 0.094, 0.035).rotation.z =
      i * 0.16;
  const maw = oval(
    group,
    new T.MeshBasicMaterial({ color: 0x10051c }),
    -0.83,
    -0.24,
    0.88,
    0.58,
    0.74,
    0.085,
  );
  maw.rotation.z = -0.42;
  const rim = shape(maw, new T.TorusGeometry(1, 0.084, 8, 56), lip);
  rim.position.z = 1;
  const teeth = batch(
    maw,
    new T.ConeGeometry(1, 1, 7),
    skin("#e5dbca", "#35374d"),
  );
  for (let i = 0; i < 36; i++) {
    const a = (tau * i) / 36,
      l = 0.15 + 0.17 * (1 + sin(i * 3)) + 0.13 * Math.abs(sin(a));
    teeth.add(
      new V(cos(a) * (1 - l * 0.26), sin(a) * (1 - l * 0.46), 1.17),
      0.048,
      l,
      0.042,
      new T.Color("#ffe8c9"),
      new V(-cos(a) * 0.58, -sin(a), 0.33).normalize(),
    );
  }
  teeth.finish();
  eye(group, -0.12, 0.47, 0.81, 0.26, "#96edee");
  const rand = randomStream(452);
  const bumps = batch(
    group,
    new T.SphereGeometry(1, 8, 6),
    skin("#607795", "#0b1331"),
  );
  for (let i = 0; i < 96; i++) {
    const a = rand() * tau,
      b = rand() * Math.PI * 0.75,
      r = 0.014 + 0.052 * rand();
    bumps.add(
      new V(1.26 * cos(a) * sin(b), 0.98 * cos(b), 0.89 * sin(a) * sin(b)),
      r,
      r,
      r,
      new T.Color("#b5dce3"),
    );
  }
  bumps.finish();
  for (let i = 0; i < 7; i++)
    oval(
      group,
      fin,
      0.66,
      -0.28 - i * 0.048,
      0.79,
      0.64,
      0.084,
      0.058,
    ).rotation.z = 0.15 - i * 0.12;
  const stalk = new T.Group();
  group.add(stalk);
  stalk.position.set(-0.35, 0.8, 0);
  strand(
    stalk,
    skin("#7dbcce", "#145a72"),
    0.04,
    [
      new V(),
      new V(-0.3, 0.7, 0),
      new V(-1, 0.94, 0.13),
      new V(-1.6, 0.69, 0.36),
      new V(-1.77, 0.13, 0.69),
    ],
    0.56,
  );
  oval(
    stalk,
    new T.MeshBasicMaterial({ color: 0xdbffff }),
    -1.77,
    0.13,
    0.69,
    0.122,
    0.16,
    0.122,
  );
  const lure = new T.PointLight(0x49fffe, 5, 4);
  lure.position.set(-1.77, 0.13, 0.71);
  stalk.add(lure);
  const glow = halo(stalk, new V(-1.77, 0.13, 0.86), 0x38ffff, 638);
  group.rotation.y = 0.27;
  return {
    group,
    animate(t: number) {
      glow.uniforms.size.value = 648 + 115 * sin(t * 4);
      tail.rotation.y = 0.56 * sin(t * 3);
      stalk.rotation.z = 0.09 * cos(t * 2);
      lure.intensity = 4 + 2 * sin(4 * t);
      group.rotation.z = 0.1 * sin(t);
    },
  };
}

export function comb() {
  const group = new T.Group();
  const glass = skin("#61bcf6", "#0e2457", 0.19);
  oval(group, glass, 0, 0, 0, 0.92, 1.37, 0.92);
  oval(group, skin("#bf71ea", "#361666", 0.39), 0, 0.19, 0, 0.29, 0.66, 0.29);
  const ribs = batch(
    group,
    new T.SphereGeometry(1, 8, 5),
    new T.MeshBasicMaterial(),
  );
  const silk = skin("#81eeff", "#2b7097", 0.68);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    const rib = [];
    for (let j = 0; j < 37; j++) {
      const b = (0.08 + (0.84 * j) / 36) * Math.PI,
        r = 0.93 * sin(b),
        p = new V(r * cos(a), 1.38 * cos(b), r * sin(a));
      rib.push(p);
      ribs.add(
        p,
        0.075,
        0.016,
        0.075,
        new T.Color().setHSL((j / 27 + i * 0.061) % 1, 0.96, 0.62),
      );
    }
    strand(group, silk, 0.012, rib);
  }
  const mesh = ribs.finish();
  for (const sign of [-1, 1]) {
    strand(
      group,
      silk,
      0.018,
      Array.from(
        { length: 28 },
        (_, j) =>
          new V(
            sign * (0.37 + 0.05 * j + 0.25 * sin(j * 0.32)),
            -1 - j * 0.098,
            0.34 * cos(j * 0.4),
          ),
      ),
      0.94,
    );
  }
  return {
    group,
    animate(t: number) {
      group.rotation.y = t * 0.43;
      group.rotation.z = 0.37 + 0.13 * sin(t);
      group.scale.y = 1 + 0.088 * sin(3 * t);
      for (let i = 0; i < mesh.count; i++)
        mesh.setColorAt(
          i,
          new T.Color().setHSL(
            ((i % 37) / 27 + Math.floor(i / 37) * 0.061 + t * 0.56) % 1,
            0.95,
            0.62,
          ),
        );
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
}

export function vampire() {
  const group = new T.Group(),
    skinRed = skin("#ca414b", "#390d29"),
    web = skin("#f3575a", "#540b2a", 0.78);
  oval(group, skinRed, 0, 0.58, 0, 0.73, 0.96, 0.68);
  const skirt = new T.Group();
  group.add(skirt);
  const fins: T.Mesh[] = [];
  for (const s of [-1, 1]) {
    eye(group, 0.39 * s, 0.39, 0.56, 0.295, "#55e4ff");
    const fin = oval(group, web, 0.73 * s, 1, 0, 0.56, 0.12, 0.33);
    fins.push(fin);
  }
  const tip = skin("#adfcff", "#5ae2ff");
  const arm = (a: number, u: number) => {
    const r = 0.5 + u * 0.88 + 0.21 * sin(u * 4);
    return new V(r * cos(a), 0.18 - u * 1.9, r * sin(a));
  };
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    const path = Array.from({ length: 18 }, (_, j) => arm(a, j / 17));
    strand(skirt, skinRed, 0.11, path, 0.86);
    const end = path[17];
    halo(skirt, end, 0x68ffff, 180);
    oval(skirt, tip, end.x, end.y, end.z, 0.05, 0.077, 0.05);
    const v = [],
      indices = [];
    for (let j = 0; j <= 12; j++)
      for (let k = 0; k <= 8; k++) {
        const u = (j / 12) * (0.98 - 0.34 * sin((k * Math.PI) / 8));
        v.push(...arm(a + (k * tau) / 64, u).toArray());
        const n = j * 9 + k;
        if (j * k) indices.push(n - 10, n - 1, n, n - 10, n, n - 9);
      }
    const patch = new T.BufferGeometry();
    patch.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    patch.setIndex(indices);
    patch.computeVertexNormals();
    shape(skirt, patch, web);
  }
  return {
    group,
    animate(t: number) {
      const f = 0.5 + 0.5 * cos((t - 30) * 1.84);
      skirt.scale.set(0.65 + 0.53 * f, 1.18 - 0.38 * f, 0.65 + 0.53 * f);
      group.rotation.y = 0.47 * sin(t * 0.95);
      group.rotation.z = 0.15 * cos(t);
      fins[0].rotation.z = sin(t * 3) * 0.51;
      fins[1].rotation.z = -fins[0].rotation.z;
    },
  };
}

export function colony() {
  const group = new T.Group();
  const bell = skin("#ffa367", "#8f3720", 0.64),
    thread = skin("#ffa375", "#b24119", 0.74);
  const path = Array.from(
    { length: 70 },
    (_, i) =>
      new V(0.78 * sin(i * 0.158), (29 - i) * 0.152, cos(i * 0.158) * 0.65),
  );
  strand(group, thread, 0.026, path);
  const bells = batch(group, new T.SphereGeometry(1, 16, 10), bell);
  const lights = batch(
    group,
    new T.SphereGeometry(1, 10, 8),
    new T.MeshBasicMaterial(),
  );
  for (const [i, p] of path.entries()) {
    const s = i % 2 ? 1 : -1;
    bells.add(
      p.clone().add(new V(0.164 * s, 0, 0)),
      0.23,
      0.14,
      0.21,
      new T.Color("#ffddcb"),
      new V(-0.7 * s, 1, 0).normalize(),
    );
    lights.add(p, 0.114, 0.121, 0.114, new T.Color());
    if (i % 3 === 0)
      strand(
        group,
        thread,
        0.013,
        Array.from({ length: 19 }, (_, j) =>
          p
            .clone()
            .add(
              new V(
                s * (j * 0.09 + 0.26 * sin(j * 0.26)),
                -j * 0.12 + 0.24 * sin(j * 0.32),
                sin(j * 0.32 + i) * 0.44,
              ),
            ),
        ),
        0.94,
      );
  }
  bells.finish();
  const chain = lights.finish();
  group.rotation.z = -0.78;
  return {
    group,
    animate(t: number) {
      group.rotation.y = 0.36 * sin(t * 0.7);
      for (let i = 0; i < chain.count; i++)
        chain.setColorAt(
          i,
          new T.Color("#7d100d").lerp(
            new T.Color("#fffee0").multiplyScalar(3),
            (0.5 + 0.5 * cos(t * 4 - i * 0.38)) ** 4,
          ),
        );
      if (chain.instanceColor) chain.instanceColor.needsUpdate = true;
    },
  };
}

// An invented outline, deliberately left unidentified.
export function leviathan() {
  const group = new T.Group(),
    black = new T.MeshBasicMaterial({ color: 0x010516, fog: false });
  oval(group, black, -1, 0, 0, 6, 2.14, 2.44);
  oval(group, black, 3, -0.13, 0, 5, 1.45, 1.52);
  for (let i = 0; i < 13; i++) {
    const h = 2.11 - 0.024 * (i - 5) ** 2;
    strand(
      group,
      black,
      0.33,
      [
        new V(i * 0.6 - 4, h - 0.36, 0),
        new V(i * 0.6 - 3.6, h + 0.22, 0),
        new V(i * 0.6 - 2.6, h + 0.38 + 0.64 * sin(i * 0.27), 0),
      ],
      0.99,
    );
  }
  const arms: T.Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9;
    const arm = strand(
      group,
      black,
      0.33,
      Array.from(
        { length: 22 },
        (_, j) =>
          new V(
            j * (0.47 + 0.06 * (i % 4)),
            j * 0.17 * sin(a) + 0.72 * sin(j * 0.47 + a),
            j * 0.22 * cos(a),
          ),
      ),
      0.99,
    );
    arm.position.set(4, sin(a), cos(a));
    arms.push(arm);
  }
  for (const s of [-1, 1]) {
    strand(
      group,
      black,
      1.38,
      [
        new V(-3, 0, 0),
        new V(-1, 0.15, s * 3),
        new V(3, 1, s * 5),
        new V(5, 2, s * 6),
      ],
      0.97,
    );
  }
  const ember = new T.MeshBasicMaterial({ color: 0x6ee5ed, fog: false });
  halo(group, new V(-5.24, 0.18, 1.87), 0x2685ba, 1160);
  oval(group, ember, -5.24, 0.18, 1.74, 0.22, 0.11, 0.08);
  return {
    group,
    animate(t: number) {
      group.rotation.z = -0.1 + 0.08 * sin(t * 0.68);
      arms.forEach((arm, i) => {
        arm.rotation.z = 0.19 * sin(t * 0.8 + i * 0.8);
      });

      ember.color
        .setScalar(0.28 + 0.26 * cos(t * 2))
        .multiply(new T.Color("#7bdeff"));
    },
  };
}
