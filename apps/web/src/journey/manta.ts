import * as T from "three";
import { orbitExit } from "./orbitExit";

const { sin, cos, PI, abs, exp } = Math;
const smooth = T.MathUtils.smoothstep;
const half = 40,
  sides = 32,
  step = 2.4 / half;

// Rings run from the leading edge over the back and under the belly.
// A single shared pole at each tip closes the disc without a seam.
export function mantaDisc() {
  const xyz: number[] = [],
    indices: number[] = [];
  for (let col = -half; col <= half; col++) {
    const x = col * step,
      s = abs(col) / half;
    const nose = 1.04 - 1.6 * s ** 1.67 + 0.12 * sin(s * PI);
    const rear = -1.05 + 0.49 * s ** 0.64 + 0.16 * sin(s * PI);
    const thick = 0.245 * exp(-((s / 0.24) ** 2)) + 0.075 * (1 - s);
    for (let j = 0; j < (abs(col) === half ? 1 : sides); j++) {
      const a = (j * 2 * PI) / sides;
      xyz.push(
        x,
        thick * sin(a) * (1 + 0.23 * cos(a)) + 0.045 * (1 - s) * sin(a) ** 2,
        (nose + rear + (nose - rear) * cos(a)) * 0.5,
      );
    }
  }
  const tip = xyz.length / 3 - 1;
  for (let j = 0; j < sides; j++) {
    const n = (j + 1) % sides;
    indices.push(0, 1 + j, 1 + n);
    for (let k = 1; k < tip - sides; k += sides) {
      indices.push(
        k + j,
        k + sides + j,
        k + n,
        k + n,
        k + sides + j,
        k + sides + n,
      );
    }
    indices.push(tip - sides + j, tip, tip - sides + n);
  }
  const mesh = new T.BufferGeometry();
  const rest = new T.Float32BufferAttribute(xyz, 3);
  const pos = rest.clone().setUsage(T.DynamicDrawUsage);
  mesh.setAttribute("position", pos);
  mesh.setAttribute("mantle", rest);
  mesh.setIndex(indices);
  mesh.boundingSphere = new T.Sphere(new T.Vector3(), 2.65);
  // Integrate local angles along each half-span so a stroke folds the
  // tips inward instead of stretching them. Trailing edges lag the front.
  function stroke(t: number) {
    const beat = 2.14 * t + 0.22 * sin(0.74 * t) - 0.87;
    const effort = 0.57 + 0.43 * smooth(cos(0.91 * t), -0.92, 0.04);
    for (const sign of [-1, 1]) {
      let x = 0,
        y = 0;
      for (let i = 1; i <= half; i++) {
        const s = i / half;
        const phase = beat - 1.85 * s;
        const angle =
          effort *
          smooth(s, 0.16, 1.1) *
          (1.2 * sin(phase) + 0.16 * sin(phase * 2) + sign * 0.07 * sin(t));
        x += step * cos(angle);
        y += step * sin(angle);
        const pole = i === half;
        const start = pole
          ? sign < 0
            ? 0
            : tip
          : 1 + (half - 1 + sign * i) * sides;
        const twist = 0.22 * effort * smooth(s, 0.2, 0.79) * cos(phase);
        const center =
          (rest.getZ(start) + rest.getZ(pole ? start : start + sides / 2)) *
          0.5;
        const dx = sin(angle),
          dy = cos(angle);
        for (let j = start; j < start + (pole ? 1 : sides); j++) {
          const h = rest.getY(j) + twist * (rest.getZ(j) - center);
          pos.setXYZ(j, sign * (x - h * dx), y + h * dy, rest.getZ(j));
        }
      }
    }
    pos.needsUpdate = true;
    mesh.computeVertexNormals();
  }
  stroke(0);
  return { mesh, stroke };
}

function skin() {
  const mat = new T.MeshStandardMaterial({ roughness: 0.58 });
  mat.userData.textureStrength = 0.18;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute vec3 mantle;varying vec3 restRay;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nrestRay=mantle;",
      );
    shader.fragmentShader =
      "varying vec3 restRay;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
     float u=abs(restRay.x),z=restRay.z;
     vec2 st=restRay.xz;
     vec4 skinNoise=texture2D(swChart,st*.83);
     float patchZ=z-.18-.62*u+.26*u*u+.09*(skinNoise.r-.5);
     float shoulder=(1.-smoothstep(.07,.28,abs(patchZ)))*smoothstep(.2,.52,u)*(1.-smoothstep(.7,1.44,u));
     vec3 back=mix(vec3(.009,.021,.036),vec3(.61,.74,.72),shoulder*.86);
     vec3 belly=vec3(.73,.81,.76);
     if(restRay.y<0.){
       float row=(z+.11+.53*(u-.3)*(u-.3))/.142;
       float gill=(1.-smoothstep(.027,.14,abs(fract(row+.5)-.5)))*step(-.4,row)*step(row,4.4)*smoothstep(.09,.21,u)*(1.-smoothstep(.39,.54,u));
       vec2 cell=st*8.;
       vec2 id=floor(cell);
       vec3 seed=texture2D(swChart,(id+.5)/256.).rgb;
       float spot=(1.-smoothstep(.1,.32,length(fract(cell)-.5+(seed.rg-.5)*.51)))*step(.72,seed.b)*(1.-smoothstep(.48,.98,u))*step(z,.58);
       belly*=1.-.91*max(spot,gill);
     }
     diffuseColor.rgb=mix(back,belly,smoothstep(.002,.036,-restRay.y))*(.84+.32*skinNoise.r);
   `,
      );
  };
  return mat;
}

export function manta(parent: T.Group, ticks: Array<(t: number) => void>) {
  const disc = mantaDisc();
  const ink = new T.MeshStandardMaterial({ color: "#091627", roughness: 0.51 });
  const pale = new T.MeshStandardMaterial({ color: "#cadad9" });
  const pupil = new T.MeshStandardMaterial({
    color: "#02050b",
    roughness: 0.13,
  });
  const sphere = new T.SphereGeometry(1, 18, 12);
  function oval(
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const part = new T.Mesh(sphere, mat);
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    parent.add(part);
    return part;
  }
  parent.add(new T.Mesh(disc.mesh, skin()));
  const mouth = oval(pupil, 0, -0.013, 1.026, 0.394, 0.071, 0.074);
  const lip = oval(pale, 0, -0.08, 1.016, 0.375, 0.029, 0.06);
  for (const sign of [-1, 1]) {
    oval(ink, 0.458 * sign, 0.056, 0.917, 0.127, 0.121, 0.156);
    oval(pupil, 0.535 * sign, 0.088, 1.006, 0.065, 0.061, 0.067);
    oval(pale, 0.561 * sign, 0.114, 1.055, 0.013, 0.012, 0.014);
    // A rolled, open ribbon with a pale inner edge for each cephalic fin.
    const lobe = new T.PlaneGeometry(1, 1, 14, 18);
    const p = lobe.attributes.position;
    const colors: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const v = p.getY(i) + 0.5,
        u = p.getX(i) + 0.5;
      const a = u * (3.25 + 1.93 * v) - 0.93;
      const r = 0.142 - 0.079 * v;
      p.setXYZ(
        i,
        sign * (0.416 - 0.103 * v * v + r * cos(a)),
        0.03 + 0.111 * v * v + r * sin(a),
        0.88 + 0.604 * v - 0.053 * u,
      );
      const c = new T.Color("#10243a").lerp(
        new T.Color("#d0e7e4"),
        smooth(u, 0.66, 0.97),
      );
      colors.push(...c.toArray());
    }
    lobe.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    lobe.computeVertexNormals();
    parent.add(
      new T.Mesh(
        lobe,
        new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }),
      ),
    );
  }
  const sail = new T.Shape();
  sail.moveTo(0, 0);
  sail.quadraticCurveTo(0.18, 0.27, 0.39, 0.29);
  sail.quadraticCurveTo(0.3, 0.15, 0.43, 0);
  const dorsal = new T.Mesh(
    new T.ExtrudeGeometry(sail, {
      depth: 0.014,
      bevelSize: 0.014,
      bevelThickness: 0.012,
      bevelSegments: 2,
    }),
    ink,
  );
  dorsal.position.set(-0.007, 0.056, -0.66);
  dorsal.rotation.y = PI / 2;
  parent.add(dorsal);
  const whip = new T.CylinderGeometry(0.047, 0.006, 2.52, 8, 26);
  whip.rotateX(PI / 2);
  whip.translate(0, 0, -2.16);
  const p = whip.attributes.position,
    rest = p.clone();
  parent.add(new T.Mesh(whip, ink));
  ticks.push((t) => {
    disc.stroke(t);
    const gape = 0.058 + 0.019 * sin(1.48 * t);
    mouth.scale.y = gape;
    lip.position.y = -gape - 0.01;
    for (let i = 0; i < p.count; i++) {
      const u = (-rest.getZ(i) - 0.9) / 2.52;
      p.setXY(
        i,
        rest.getX(i) + 0.21 * u * u * sin(1.21 * t - 4 * u),
        rest.getY(i) + u * (0.12 * sin(2.14 * t - 3 * u) - 0.14),
      );
    }
    p.needsUpdate = true;
  });
}

export function mantaCourse() {
  const turn = orbitExit(
    (time) => 0.22 + 0.362 * time - 0.13 * sin(0.68 * time),
    PI,
  );
  return (t: number, travel: number, aspect: number) => {
    const fit = smooth(aspect, 0.4, 0.82);
    const { a, exit, u } = turn(t, travel);
    const arc = sin(PI * u);
    const beat = 2.14 * t + 0.22 * sin(0.74 * t);
    const phase = 0.62 * travel + 0.51 * t;
    const radius = 0.49 + 0.64 * fit;
    const opening = smooth(t, 0, 6.8);
    return {
      scale: 0.506 + 0.359 * fit,
      x:
        (1 - u) * radius * (cos(a) - 0.74 * (1 - opening)) +
        0.45 * sin(phase) * u,
      y: 2.18 + 0.064 * sin(beat - 1.6) + 0.13 * sin(0.74 * t) + 0.18 * arc,
      z: (1 - u) * (radius * sin(a) - 0.63) + u * (0.21 * cos(t * 0.57) - 0.18),
      yaw: -a * (1 - u) - (exit + 0.22 * cos(phase)) * u,
      pitch:
        (0.12 + 0.19 * cos(a)) * (1 - u) + 0.049 * sin(beat - 0.4) - 0.11 * arc,
      roll:
        (-0.1 - 0.33 * sin(a)) * (1 - u) - 0.33 * arc + 0.11 * sin(0.68 * t),
    };
  };
}
