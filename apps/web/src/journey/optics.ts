import { currentField, wakeField, type WaterClock } from "./waterMotion";
import { scatter, type columnUniforms } from "./waterColumn";
import * as T from "three";
import { randomStream } from "./marine";
import type { Obstacle } from "../../../../packages/science/roam";

// Tileable mineral grain, ripple displacement and cellular light in one upload.
export function seascape(size = 256) {
  const rand = randomStream(1207);
  const data = new Uint8Array(size * size * 4);
  const lattice = Array.from({ length: 65536 }, () => rand());
  function fetch(x: number, y: number, n: number) {
    return lattice[((x + n) % n) + 256 * ((y + n) % n)];
  }
  const ease = (v: number) => v * v * (3 - 2 * v);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  function noise(x: number, y: number, n: number) {
    const a = Math.floor(x * n),
      b = Math.floor(y * n),
      u = ease(x * n - a),
      v = ease(y * n - b);
    return mix(
      mix(fetch(a, b, n), fetch(a + 1, b, n), u),
      mix(fetch(a, b + 1, n), fetch(a + 1, b + 1, n), u),
      v,
    );
  }
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = i / size,
        v = j / size,
        k = (j * size + i) * 4;
      const fine = noise(u, v, 128),
        cloud = noise(u, v, 8);
      data[k] =
        255 *
        (0.35 * cloud +
          0.27 * noise(u, v, 16) +
          0.16 * noise(u, v, 32) +
          0.12 * noise(u, v, 64) +
          0.1 * fine);
      data[k + 1] = 255 * (0.72 * noise(u, v, 4) + 0.28 * cloud);
      data[k + 2] = 255 * (0.58 * fine + 0.42 * rand());
      const x = u * 7 + 0.71 * noise(u, v, 5),
        y = v * 7 + 0.65 * noise(v, u, 5);
      let first = 8,
        second = 8;
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) {
          const p = Math.floor(x) + a,
            q = Math.floor(y) + b;
          const d =
            (p + 0.12 + 0.76 * fetch(p, q, 7) - x) ** 2 +
            (q + 0.12 + 0.76 * fetch(q, p, 7) - y) ** 2;
          if (d < first) {
            second = first;
            first = d;
          } else if (d < second) second = d;
        }
      data[k + 3] =
        255 * Math.exp(-19 * (Math.sqrt(second) - Math.sqrt(first)));
    }
  return data;
}

function texture(data: Uint8Array, size: number) {
  const map = new T.DataTexture(data, size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// Soft footprints in the same XZ space as the shallows' obstacle map.
export function footprints(rocks: Obstacle[], size = 256) {
  const pixels = new Uint8Array(size * size * 4).fill(255);
  for (const rock of rocks) {
    const x = ((rock.x + 21) * size) / 62,
      y = ((rock.z + 27.5) * size) / 43;
    const w = ((0.3 + 1.66 * rock.r) * size) / 62,
      h = (w * 62) / 43;
    for (
      let j = Math.max(0, Math.floor(y - h));
      j <= Math.min(size - 1, y + h);
      j++
    )
      for (
        let i = Math.max(0, Math.floor(x - w));
        i <= Math.min(size - 1, x + w);
        i++
      ) {
        const f = Math.max(0, 1 - ((x - i) / w) ** 2 - ((y - j) / h) ** 2);
        const k = (j * size + i) * 4;
        pixels[k] = Math.min(pixels[k], 255 * (1 - 0.79 * f * f));
      }
  }
  return pixels;
}

const surface = `
#include <color_fragment>
vec3 swP=cameraPosition-vViewPosition*mat3(viewMatrix);
vec2 swUv=swP.xz+swP.y*vec2(.31,.77);
vec4 swA=texture2D(swChart,swUv*.219);
vec4 swB=texture2D(swChart,swUv*.96+swA.g*.13);
float swGrain=(swA.r-.5)*1.3+(swB.r-.5)*.8+(swB.b-.5)*.35;
float swRange=length(vViewPosition);
#ifdef SW_COLUMN
vec2 swWater=(swP.xz-swP.y*swSun.xz/swSun.y)*.216;
#else
vec2 swWater=(swP.xz+swP.y*vec2(.36,.15))*.216;
#endif
vec4 swFlow=vec4(0.); float swShimmer=0.;
if(swDay>0.){
swFlow=texture2D(swChart,swWater*.68+swTime*vec2(.014,-.023));
float swLace=texture2D(swChart,swWater+swFlow.rg*.136+swTime*.013).a;
swShimmer=(swLace+swFlow.a*.48)*(.52+swA.g);
#ifdef SW_CANOPY
  float gap=smoothstep(.33,.69,swFlow.r+.17*(swFlow.g-.5));
  diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.48,.65,.56),vec3(1.32,1.21,.95),gap),swDay);
#endif
}
diffuseColor.rgb*=max(.15,1.+swGrain*swRough);
`;
const sand = `
float swRipples=sin(swP.z*23.+swP.x*6.+7.*swA.g+1.4*swB.g);
float swDune=smoothstep(.22,.74,swA.r);
diffuseColor.rgb*=mix(vec3(.69,.78,.67),vec3(1.13,1.05,.96),swDune);
diffuseColor.rgb*=(.89+.18*swRipples+.22*swGrain)*texture2D(swShade,(swP.xz+vec2(21.,27.5))/vec2(62.,43.)).r;
`;
const water = `
float swUp=clamp((normal*mat3(viewMatrix)).y*.72+.49,.0,1.);
float swRim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
outgoingLight*=mix(1.,.66+1.95*swShimmer,swDay*swUp*min(1.,swRough+.19));
#ifdef SW_COLUMN
outgoingLight*=exp(-vec3(.114,.042,.016)*max(0.,swRange-1.)*(.46+.54*swDay));
#else
outgoingLight*=exp(-vec3(.078,.034,.014)*max(0.,swRange-1.)*swDay);
#endif
outgoingLight+=vec3(.045,.17,.24)*swRim*(.15+swDay*.85)*swUp;
float swPeak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
if(swPeak>.46) outgoingLight*=(.46+.47*(1.-exp(-2.13*(swPeak-.46))))/swPeak;

float swAxis=dot(normalize(vViewPosition),swDirection);
#ifdef SW_COLUMN
vec3 swRay=-normalize(vViewPosition)*mat3(viewMatrix);
float swPath=max(0.,swRange-.85)*swMist;
float swVeil=1.-exp(-swPath*swPath);
outgoingLight=mix(outgoingLight,swColumn(swRay,swRange,swAxis),swVeil);
#else
float swDiffuse=1.-exp(-.037*swRange);
float swBeam=smoothstep(.845,.994,swAxis);
outgoingLight+=vec3(.023,.055,.075)*swBeam*swLamp*(1.-swDay)*swDiffuse;
outgoingLight+=vec3(.012,.111,.16)*swDiffuse*swDay*(.3+swFlow.g);
#endif
#include <opaque_fragment>
`;

// All sites share the same seeded 256 KiB pattern. GPU textures remain
// scene-owned so retiring a dive never invalidates another renderer.
let pattern: Uint8Array | undefined;
export function waterTexture() {
  pattern ??= seascape();
  return texture(pattern, 256);
}
export function optics(rocks: Obstacle[], bed: T.Material) {
  const chart = waterTexture(),
    shade = texture(footprints(rocks), 256);
  const clock = { value: 0 },
    day = { value: 0 },
    lamp = { value: 0 };
  const axis = new T.Vector3(0, 0, 1);
  const visited = new WeakSet<T.Material>();
  function prepare(
    scene: T.Scene,
    canopy = false,
    column?: ReturnType<typeof columnUniforms>,
  ) {
    scene.traverse((o) => {
      if (
        !(o instanceof T.Mesh) ||
        !(o.material instanceof T.MeshStandardMaterial)
      )
        return;
      const m = o.material;
      if (visited.has(m)) return;
      visited.add(m);
      const floor = m === bed;
      const previous = m.onBeforeCompile,
        key = m.customProgramCacheKey();
      m.customProgramCacheKey = () =>
        key +
        (floor ? "/sand" : "/water") +
        (canopy ? "/kelp" : "") +
        (column ? "/column" : "");
      m.onBeforeCompile = (shader, renderer) => {
        previous.call(m, shader, renderer);
        Object.assign(shader.uniforms, {
          ...column,
          swTime: clock,
          swDay: day,
          swLamp: lamp,
          swDirection: { value: axis },
          swChart: { value: chart },
          swShade: { value: shade },
          swRough: {
            value: floor
              ? 1.18
              : (m.userData.textureStrength ?? (m.flatShading ? 1.45 : 0.41)),
          },
        });
        shader.fragmentShader =
          (canopy ? "#define SW_CANOPY\n" : "") +
          "uniform vec3 swDirection;uniform sampler2D swChart,swShade;uniform float swDay,swTime,swRough,swLamp;\n" +
          (column ? `#define SW_COLUMN\n${scatter}` : "") +
          shader.fragmentShader
            .replace(
              "#include <fog_fragment>",
              column ? "" : "#include <fog_fragment>",
            )
            .replace("#include <color_fragment>", surface + (floor ? sand : ""))
            .replace(
              "#include <normal_fragment_maps>",
              `#include <normal_fragment_maps>
vec3 swDetail=mat3(viewMatrix)*vec3(swB.g-swA.g,swB.r-swA.r,swB.b-.5);
normal=normalize(normal+swDetail*max(0.,swRough-.48)*.35);`,
            )
            .replace("#include <opaque_fragment>", water);
      };
    });
  }
  return {
    prepare,
    axis,
    chart,
    update(t: number, light: number, lit: boolean) {
      lamp.value = lit ? 1 : 0;
      clock.value = t;
      day.value = light;
    },
    dispose() {
      chart.dispose();
      shade.dispose();
    },
  };
}

export function plankton(
  dots: T.BufferGeometry,
  deep: boolean,
  axis: T.Vector3,
  clock: WaterClock,
) {
  const beam = { value: 1 };
  const particles = new T.Points(
    dots,
    new T.ShaderMaterial({
      uniforms: {
        clock,
        beam,
        swWake: clock.wake,
        axis: { value: axis },
        tint: { value: new T.Color(deep ? "#99c5ff" : "#dcfff7") },
      },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        currentField +
        wakeField +
        `uniform vec3 axis;uniform float clock,beam;varying float strength;varying float blur;
 void main(){
 vec3 p=position;float seed=dot(position,vec3(3.43,7.23,1.22));
 p.y=mod(p.y+1.-clock*(.046+.022*sin(seed)),12.)-1.;
 p.xz+=.69*swCurrent(p,clock)+.11*vec2(sin(seed+clock*.61),cos(seed+clock*.27));
 p.xz+=.55*swDisplace(p);
 vec4 v=modelViewMatrix*vec4(p,1.);
 float d=max(.2,-v.z);
 float cone=smoothstep(.86,1.,dot(axis,-normalize(v.xyz)));
 blur=1.-smoothstep(.55,3.8,d);
 float speck=.46+.54*pow(.5+.5*cos(seed),4.);
 gl_PointSize=clamp((19.+60.*blur)*speck/d,1.,38.);
 gl_Position=projectionMatrix*v;
 strength=(.25+cone*beam*.48+.14*sin(clock+seed))*smoothstep(.25,1.3,d)*(1.-smoothstep(7.,20.,d))*(1.-blur*.77);
 }`,
      fragmentShader: `uniform vec3 tint;varying float strength;varying float blur;
 void main(){vec2 p=gl_PointCoord-.5;gl_FragColor=vec4(tint,strength*exp(-dot(p,p)*(15.-blur*7.)));}`,
    }),
  );
  return {
    particles,
    step(on: boolean) {
      beam.value = on ? 1 : 0;
    },
  };
}
