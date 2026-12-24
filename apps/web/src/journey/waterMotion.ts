import * as T from "three";

// The field lives in metres in scene space. A broad surge and cross-swell
// pass through nearby plants and suspended matter at the same phase.
export const currentField = `
vec2 swCurrent(vec3 p,float t){
  float swell=sin(dot(p.xz,vec2(.43,.28))+.23*p.y-t*.81);
  float eddy=sin(dot(p.xz,vec2(-.76,.49))-.29*p.y-t*1.28);
  return vec2(.21+.64*swell+.19*eddy,.35*eddy-.28*swell);
}
`;

// All surface effects share the same world-space diver position, even
// when rendering from the light. Frozen simulation time freezes the wake.
export function waterClock() {
  const wake = { value: new T.Vector4(0, 0, 0, 0) };
  return {
    value: 0,
    wake,
    update(t: number, position: T.Vector3, speed: number) {
      const dt = t - this.value;
      this.value = t;
      if (!dt) return;
      const w = wake.value;
      const reset =
        dt < 0 ||
        dt > 0.5 ||
        (w.x - position.x) ** 2 +
          (w.y - position.y) ** 2 +
          (w.z - position.z) ** 2 >
          9;
      const power = reset
        ? 0
        : T.MathUtils.damp(
            w.w,
            T.MathUtils.clamp(speed, 0, 1),
            speed > w.w ? 5 : 2.4,
            dt,
          );
      w.set(position.x, position.y, position.z, power);
    },
  };
}
export type WaterClock = ReturnType<typeof waterClock>;
export const wakeField = `
uniform vec4 swWake;
vec2 swDisplace(vec3 p){
  vec3 r=p-swWake.xyz;
  return r.xz*(1.-smoothstep(.21,5.,dot(r,r)))*swWake.w;
}
`;

// Both passes use the same deformation. The root has zero flexibility,
// and the free end can twist without pulling away from the stem.
export function drift(mesh: T.Mesh, clock: WaterClock, casts = false) {
  const deform = (material: T.Material) => {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.swClock = clock;
      shader.uniforms.swWake = clock.wake;
      shader.vertexShader =
        currentField +
        wakeField +
        "uniform float swClock; attribute vec2 flex;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
        vec2 flow=swCurrent(position,swClock)+.92*swDisplace(position);
        float flutter=sin(4.7*position.y+position.x*2.9+position.z*2.2-2.37*swClock);
        transformed.xz+=flow*flex.x;
        transformed.y+=flex.y*flutter-.062*flex.x*dot(flow,flow);
        transformed.z+=.45*flex.y*flutter;`,
        );
    };
  };
  if (Array.isArray(mesh.material)) throw Error("Expected one plant material");
  deform(mesh.material);
  mesh.receiveShadow = true;
  if (casts) {
    mesh.castShadow = true;
    mesh.customDepthMaterial = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      side: T.DoubleSide,
    });
    deform(mesh.customDepthMaterial);
  }
  mesh.geometry.computeBoundingSphere();
  if (mesh.geometry.boundingSphere) mesh.geometry.boundingSphere.radius += 1.8;
}

export type Plant = {
  x: number;
  y: number;
  z: number;
  height: number;
  phase: number;
};

// One indexed ribbon mesh per patch. Both margins share the same midrib.
// The base of each blade sits on a ring of the stem, including under sway.
export function kelpPatch(plants: Plant[], clock: WaterClock, casts: boolean) {
  const pos: number[] = [],
    tints: number[] = [],
    flex: number[] = [],
    indices: number[] = [];
  const { sin, cos, PI } = Math;
  const palette = ["#bd9c33", "#8fa530", "#668b2a", "#d1ad44"].map(
    (c) => new T.Color(c),
  );
  function vertex(
    x: number,
    y: number,
    z: number,
    c: T.Color,
    v: number,
    bend: number,
    flutter: number,
  ) {
    pos.push(x, y, z);
    tints.push(c.r * v, c.g * v, c.b * v);
    flex.push(bend, flutter);
  }
  for (const { x, y, z, height, phase } of plants) {
    const count = Math.ceil(height * 2.35);
    let last = 0;
    for (let j = 0; j <= count; j++) {
      const h = (height * j) / count;
      const a = phase + j * 2.4;
      const offset = 0.4 * T.MathUtils.smoothstep(h, 0.54, 2.88);
      const px = x + offset * sin(h * 0.75 + phase),
        pz = z + offset * cos(h * 0.55 + phase);
      const py = y + h;
      const base = pos.length / 3,
        bend = Math.max(0, h - 0.54) * 0.078;
      const c = palette[j % 4];
      for (let k = 0; k < 5; k++) {
        const angle = (k * 2 * PI) / 5;
        vertex(
          px + 0.034 * cos(angle),
          py,
          pz + 0.034 * sin(angle),
          c,
          0.52,
          bend,
          0,
        );
        if (j) {
          const next = (k + 1) % 5;
          indices.push(
            last + k,
            base + k,
            last + next,
            last + next,
            base + k,
            base + next,
          );
        }
      }
      last = base;
      if (!j) continue;
      // The gas float is attached to the blade base. Use three small
      // rings with the same flex as the stipe instead of a separate draw.
      for (let m = 0; m < 3; m++) {
        const r = m === 1 ? 0.069 : 0.022;
        const center = pos.length / 3;
        for (let k = 0; k < 6; k++) {
          const theta = (k * PI) / 3;
          vertex(
            px + r * cos(theta),
            py + 0.085 * m - 0.039,
            pz + r * sin(theta),
            c,
            1.1 + 0.19 * m,
            bend,
            0,
          );
          if (m) {
            const next = (k + 1) % 6;
            indices.push(
              center + k - 6,
              center + k,
              center + next - 6,
              center + next - 6,
              center + k,
              center + next,
            );
          }
        }
      }
      const length = 0.96 + 0.38 * cos(a * 3.1) + 0.27 * sin(a * 0.74);
      const width = 0.153 + 0.054 * sin(a * 4.49);
      const pitch = 0.92 + 0.47 * sin(a * 2.13);
      for (let k = 0; k <= 9; k++) {
        const u = k / 9;
        const w =
          0.006 + width * sin(PI * u) ** 0.69 * (1 + 0.18 * sin(u * 22 + a));
        const d = u * length;
        const yaw = a + 0.26 * sin(4 * u + phase);
        const rise = pitch * sin(u * 2.18) + u * 0.105 * cos(u * 8 + a);
        const i = pos.length / 3;
        for (const side of [-1, 0, 1]) {
          const twist = 0.93 * sin(a + u * 5.7);
          const edge = side * w * cos(twist);
          vertex(
            px + cos(yaw) * d + sin(yaw) * edge,
            py + rise + side * w * sin(twist) + (side ? 0 : 0.32 * w),
            pz + sin(yaw) * d - cos(yaw) * edge,
            c,
            (0.54 + 0.65 * u) * (side === 0 ? 1.32 : 0.81 + 0.09 * side),
            bend + 0.34 * u * u,
            0.18 * u * u,
          );
        }
        if (k)
          for (let m = i; m < i + 2; m++)
            indices.push(m - 3, m - 2, m, m, m - 2, m + 1);
      }
    }
  }
  const geo = foliage(pos, tints, flex, indices);
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.69,
  });
  const mesh = new T.Mesh(geo, mat);
  drift(mesh, clock, casts);
  return mesh;
}
export function foliage(
  pos: number[],
  tints: number[],
  flex: number[],
  indices: number[],
) {
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  geo.setAttribute("flex", new T.Float32BufferAttribute(flex, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
