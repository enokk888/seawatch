import * as T from "three";
import { haloTexture, jelly } from "./biomeLife";
import { randomStream } from "./marine";
import { floorAt, ramp } from "../../../../packages/science/trench";
import type { Roam } from "../../../../packages/science/roam";

const V = T.Vector3,
  tau = 2 * Math.PI;
function octopus(parent: T.Group) {
  const animal = new T.Group();
  parent.add(animal);
  const skin = new T.MeshStandardMaterial({
    color: "#df6438",
    roughness: 0.52,
    emissive: "#3d0c20",
  });
  // Cool backscatter along the silhouette, warm mottled mantle lit from above.
  skin.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 skinPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n skinPoint=position;",
      );
    shader.fragmentShader =
      "varying vec3 skinPoint;\n" +
      shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
 float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
 vec3 p=skinPoint*21.;
 float spot=smoothstep(.72,.97,sin(p.x+cos(p.y))*sin(p.y*1.35+p.z));
 float fill=max(0.,dot(normal,normalize(vec3(-.6,.75,.32))));
 totalEmissiveRadiance+=vec3(.62,.094,.035)*fill*(.75+.54*spot)+vec3(.26,.12,.44)*rim+vec3(.1,.022,.03)*spot;`,
      );
  };
  const amber = new T.MeshBasicMaterial({ color: "#ffbf61" });
  const ink = new T.MeshBasicMaterial({ color: "#240f26" });
  const speck = new T.MeshBasicMaterial({ color: "#ffba94" });
  const sphere = new T.SphereGeometry(1, 24, 16);
  function oval(
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
  ) {
    const mesh = new T.Mesh(sphere, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(a, b, c);
    animal.add(mesh);
    return mesh;
  }
  const mantle = oval(skin, 0, 0.39, -0.23, 0.41, 0.54, 0.49);
  mantle.rotation.x = -0.48;
  oval(skin, 0, 0.16, 0.05, 0.43, 0.32, 0.38);
  for (const side of [-1, 1]) {
    const x = side * 0.29;
    oval(skin, x, 0.32, 0.25, 0.19, 0.175, 0.15);
    oval(amber, x, 0.32, 0.346, 0.131, 0.105, 0.087);
    oval(ink, x, 0.325, 0.425, 0.094, 0.035, 0.021);
    oval(speck, x - 0.046, 0.353, 0.437, 0.018, 0.018, 0.01);
  }
  // Each arm is a tapered tube with a travelling curl and paired sucker rows.
  const rings = 26,
    sides = 8;
  const geo = new T.BufferGeometry();
  const vertices = new T.BufferAttribute(
    new Float32Array(8 * rings * sides * 3),
    3,
  );
  geo.setAttribute("position", vertices);
  const indices: number[] = [];
  for (let arm = 0; arm < 8; arm++)
    for (let j = 1; j < rings; j++)
      for (let k = 0; k < sides; k++) {
        const base = (arm * rings + j) * sides;
        const a = base + k,
          b = base + ((k + 1) % sides);
        indices.push(a - sides, b - sides, a, a, b - sides, b);
      }
  geo.setIndex(indices);
  skin.side = T.DoubleSide;
  const arms = new T.Mesh(geo, skin);
  arms.frustumCulled = false;
  animal.add(arms);
  const suckers = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    speck,
    8 * 2 * 11,
  );
  suckers.frustumCulled = false;
  animal.add(suckers);
  const dummy = new T.Object3D();
  const path = Array.from({ length: rings }, () => new V());
  const tangent = new V(),
    lateral = new V(),
    normal = new V(),
    p = new V();
  return (t: number, approach: number) => {
    mantle.scale.y = 0.54 + 0.034 * Math.sin(t * 2.35);
    let index = 0;
    for (let arm = 0; arm < 8; arm++) {
      const a = (tau * (arm + 0.5)) / 8;
      const side = new V(Math.cos(a), 0, -Math.sin(a));
      for (let j = 0; j < rings; j++) {
        const u = j / (rings - 1),
          curl = u * u * (3.25 + 1.24 * Math.sin(t * 0.8 + arm));
        const r = 0.18 + 0.86 * u + 0.26 * u * Math.sin(curl);
        const y =
          -u * 0.65 +
          0.16 * Math.sin(u * 5 - t * 1.6 + arm) * u +
          0.27 * u * u * (1 - Math.cos(curl));
        path[j]
          .set(Math.sin(a) * r, y, Math.cos(a) * r)
          .addScaledVector(side, u * 0.15 * Math.sin(u * 6 + arm + t));
      }
      for (let j = 0; j < rings; j++) {
        const u = j / (rings - 1),
          r = 0.128 * (1 - u) ** 1.1 + 0.006;
        tangent
          .subVectors(
            path[Math.min(j + 1, rings - 1)],
            path[Math.max(0, j - 1)],
          )
          .normalize();
        normal.crossVectors(tangent, side).normalize();
        lateral.crossVectors(normal, tangent);
        for (let k = 0; k < sides; k++) {
          const b = (tau * k) / sides;
          p.copy(path[j])
            .addScaledVector(lateral, r * Math.cos(b))
            .addScaledVector(normal, r * Math.sin(b));
          vertices.setXYZ((arm * rings + j) * sides + k, p.x, p.y, p.z);
        }
        if (j % 2 === 0 && j >= 2 && j <= 22)
          for (const sign of [-1, 1]) {
            dummy.position
              .copy(path[j])
              .addScaledVector(lateral, r * 0.36 * sign)
              .addScaledVector(normal, -r * 0.88);
            dummy.scale.setScalar(0.23 * r);
            dummy.updateMatrix();
            suckers.setMatrixAt(index++, dummy.matrix);
          }
      }
    }
    vertices.needsUpdate = suckers.instanceMatrix.needsUpdate = true;
    geo.computeVertexNormals();
    animal.position.set(
      8.65 + 2.2 * approach + 0.17 * Math.sin(t * 0.89),
      -6.46 + 1.28 * approach + 0.09 * Math.sin(t * 1.4),
      -58.87 + 1.65 * approach,
    );
    animal.rotation.y = 0.62 + 0.16 * Math.sin(t * 0.61);
    animal.rotation.z = 0.09 * Math.cos(t);
    animal.scale.setScalar(0.64 + 0.19 * approach);
  };
}

export function nightLife(root: T.Group) {
  const visitors = new T.Group();
  root.add(visitors);
  const den = new T.Group(),
    bloom = new T.Group();
  visitors.add(den, bloom);
  const crawl = octopus(den);
  const ticks: ((t: number) => void)[] = [];
  let lamp = false;
  const map = haloTexture();
  const bells = Array.from({ length: 6 }, (_, i) => {
    const g = new T.Group();
    bloom.add(g);
    jelly(g, i, ticks, map, () => lamp);
    return g;
  });
  const rand = randomStream(5309);
  const dots = new T.BufferGeometry(),
    pts: number[] = [];
  for (let n = 0; n < 8200; n++) {
    const d = rand() * 134 - 7;
    pts.push(rand() * 34 - 4, floorAt(d) + rand() * 6, -d);
  }
  dots.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  const uniforms = { time: { value: 0 }, glow: { value: 0 } };
  visitors.add(
    new T.Points(
      dots,
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `uniform float time,glow;varying float alpha;varying vec3 tint;
 void main(){
 vec3 p=position;p.y+=.21*sin(time*.8+p.x);
 float wave=sin(p.x*.96+p.z*.55-time*1.55+sin(p.y*3.));
 vec4 view=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*view;
 float d=max(.3,-view.z);
 alpha=glow*(.06+pow(max(0.,wave),5.))*(1.-smoothstep(4.,15.,d))*smoothstep(.2,1.1,d);
 tint=mix(vec3(.12,.95,.93),vec3(.46,.19,1.),.5+.5*cos(p.z*.46+p.x));
 gl_PointSize=clamp(125.*alpha/d,2.,64.);
 }`,
        fragmentShader: `varying float alpha;varying vec3 tint;
 void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(tint,alpha*exp(-r*10.));}`,
      }),
    ),
  );
  return (pose: Roam | undefined, t: number, on: boolean) => {
    visitors.visible = !!pose && pose.tide.darkness > 0.001;
    if (!pose || !visitors.visible) return;
    const tide = pose.tide,
      d = -pose.z;
    const u = t + tide.offset;
    lamp = on;
    uniforms.time.value = u;
    uniforms.glow.value = tide.darkness * (on ? 0.54 : 1.55);
    den.visible = Math.abs(d - 60) < 16;
    bloom.visible = Math.abs(d - 108) < 16;
    if (den.visible) {
      crawl(
        u,
        tide.calm *
          (0.75 + Math.min(0.25, tide.memory[0].visits * 0.1)) *
          tide.darkness,
      );
      den.children[0].scale.multiplyScalar(ramp(tide.darkness, 0.2, 0.9));
      return den.children;
    }
    if (bloom.visible) {
      for (const tick of ticks) tick(u);
      bells.forEach((g, i) => {
        const a = i * 2.4 + u * 0.14;
        const f = tide.calm;
        g.position.set(
          17.6 - 2 * f + Math.cos(a) * (1.3 + i * 0.55),
          -8.94 + Math.sin(i * 3.8) * 1.13 + 0.4 * Math.sin(u * 0.75 + i),
          -108.6 + 1.7 * f + Math.sin(a) * 1.35,
        );
        g.scale.setScalar(
          ramp(tide.darkness, 0.05, 0.9) *
            (0.39 + 0.22 * Math.cos(i * 4.6) + 0.17 * f),
        );
      });
      return bells;
    }
  };
}
