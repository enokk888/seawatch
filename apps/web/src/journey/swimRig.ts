import * as T from "three";

type Limb = { start: number; end: number; side: number; pivot: T.Vector3 };
type Build = {
  nose: number;
  length: number;
  midline: number;
  amplitude: number;
  flukes?: [number, number][];
  fins?: Limb[];
};

// Signed length lets the two model families keep their native facing.
// Bind in local space before applying scene placement or animal scale.
export function swimRig(
  geometry: T.BufferGeometry,
  material: T.MeshStandardMaterial,
  build: Build,
) {
  const { nose, length, midline, amplitude, flukes = [], fins = [] } = build;
  const mesh = new T.SkinnedMesh(geometry, material);
  mesh.frustumCulled = false;
  const bones: T.Bone[] = [];
  const start = 0.31,
    step = 0.09,
    last = 7;
  for (let j = 0; j <= last; j++) {
    const bone = new T.Bone();
    bone.name = j === last ? "flukes" : `spine-${j}`;
    if (!j) {
      mesh.add(bone);
      bone.position.set(nose + length * start, midline, 0);
    } else {
      bones[j - 1].add(bone);
      bone.position.x = step * length;
    }
    bones.push(bone);
  }
  for (const fin of fins) {
    const bone = new T.Bone();
    bone.name = `flipper-${fin.side}`;
    bone.position.copy(fin.pivot).sub(bones[0].position);
    bones[0].add(bone);
    bones.push(bone);
  }
  const pos = geometry.getAttribute("position");
  const indices = new Uint16Array(pos.count * 4),
    weights = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) {
    const limb = fins.findIndex((f) => i >= f.start && i < f.end);
    if (limb >= 0 || flukes.some(([a, b]) => i >= a && i < b)) {
      indices[i * 4] = limb >= 0 ? last + 1 + limb : last;
      weights[i * 4] = 1;
      continue;
    }
    const f = T.MathUtils.clamp(
      ((pos.getX(i) - nose) / length - start) / step,
      0,
      last,
    );
    const j = Math.floor(f),
      u = f - j;
    indices[i * 4] = j;
    indices[i * 4 + 1] = Math.min(last, j + 1);
    weights[i * 4] = 1 - u;
    weights[i * 4 + 1] = u;
  }
  geometry.setAttribute("skinIndex", new T.Uint16BufferAttribute(indices, 4));
  geometry.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  mesh.bind(new T.Skeleton(bones));
  const stroke = (phase: number) => {
    const beat = phase + 0.24 * Math.sin(phase * 0.51);
    const power = amplitude * (0.79 + 0.21 * Math.cos(phase * 0.38));
    let pitch = 0;
    for (let j = 1; j <= last; j++) {
      const f = j / last;
      // Local angles are differences of absolute tangents. The blade
      // feathers back against the stroke as the peduncle changes direction.
      const angle =
        power *
        (f * Math.sin(beat - 3.1 * f) -
          (j === last ? 0.74 * Math.cos(beat - 3.1) : 0));
      bones[j].rotation.set(
        0,
        0.019 * f * Math.sin(phase * 0.53 - f * 2),
        angle - pitch,
      );
      pitch = angle;
    }
    for (const [i, fin] of fins.entries()) {
      const bank = 0.09 * Math.sin(phase * 0.52);
      bones[last + 1 + i].rotation.set(
        bank + fin.side * 0.23 * Math.sin(beat - 0.8),
        fin.side * 0.12 * Math.cos(beat),
        0.08 * Math.sin(beat),
      );
    }
  };
  return { mesh, stroke, tail: bones[last] };
}

// Sample the shared ocean grain in rest space so pigment and scars travel
// with the animal. Illumination remains in world space in optics.ts.
export function hideDetail(
  material: T.MeshStandardMaterial,
  length: number,
  seed: number,
  contrast: number,
) {
  material.userData.textureStrength = 0.19;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.hideScale = {
      value: new T.Vector3(1 / length, seed, contrast),
    };
    shader.vertexShader =
      "varying vec3 restPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nrestPoint=position;",
      );
    shader.fragmentShader =
      "varying vec3 restPoint; uniform vec3 hideScale;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 vec3 skinPos=restPoint*hideScale.x;
 vec2 skinUV=skinPos.xy+skinPos.z*vec2(.36,.79)+hideScale.y;
 vec4 mottles=texture2D(swChart,skinUV*3.1);
 vec4 flecks=texture2D(swChart,skinUV*13.+mottles.rg*.12);
 float hideGrain=(mottles.r-.5)*1.6+(flecks.b-.5)*.51;
 float pale=smoothstep(.64,.84,flecks.r+.19*(mottles.g-.42));
 float rake=skinUV.y*185.+sin(22.*skinUV.x)+mottles.g;
 float scars=smoothstep(.75,.97,cos(rake*6.28))*smoothstep(.65,.83,mottles.g)*(1.-smoothstep(.13,.5,fwidth(rake)));
 diffuseColor.rgb*=max(.25,1.+hideScale.z*hideGrain);
 diffuseColor.rgb+=hideScale.z*(pale*.16+scars*.13)*vec3(.75,.93,1.);
 `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
 roughnessFactor=clamp(roughnessFactor+.21*hideGrain+.16*pale,.25,.74);`,
        );
  };
}
