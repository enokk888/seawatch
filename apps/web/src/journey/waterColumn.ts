import * as T from "three";
import type { Biome } from "../../../../packages/science/biomes";
import { ramp } from "../../../../packages/science/trench";

export const sunDirection = new T.Vector3(-0.49, 1, -0.91).normalize();

// The route is compressed for exploration. These are art-directed optical
// distances in scene units, independent of the survey and instrument data.
export function columnLight(
  id: Biome["id"],
  distance: number,
  height: number,
  dusk: number,
  shelter: number,
) {
  const dark = id === "vents" || id === "abyss";
  const forest = ramp(distance, 12, 25);
  const fall = ramp(distance, 26, 52);
  const lower = ramp(distance, 54, 104);
  const vertical = ramp(height, 0.72, 5.7);
  const open = (1 - dusk) * (1 - shelter);
  const clarity =
    id === "kelp"
      ? 0.105
      : id === "vents"
        ? 0.133
        : id === "abyss"
          ? 0.094
          : 0.079;
  const density = dark
    ? clarity
    : T.MathUtils.lerp(
        T.MathUtils.lerp(clarity, 0.108, forest),
        0.086 + 0.022 * lower,
        fall,
      );
  const daylight = dark
    ? 0
    : open *
      (1 - fall) ** 2 *
      (id === "arctic" ? 0.52 : 1) *
      (0.78 + 0.36 * vertical);
  return {
    density: density + 0.019 * shelter + 0.012 * dusk,
    daylight,
    ambient:
      (dark ? 0.4 : 1) *
      (0.83 + 0.28 * vertical) *
      (1 - 0.83 * fall) *
      (1 - 0.58 * lower) *
      (1 - 0.78 * shelter) *
      (1 - 0.8 * dusk),
    depth: fall,
    lower,
    forest,
  };
}

// A tile of surface slopes. Integer wave numbers keep the edges continuous.
// The two pairs of channels are advected at independent speeds in the sky.
let slopes: Uint8Array | undefined;
export function surfaceSlopes(size: number) {
  const data = new Uint8Array(size * size * 4);
  const waves = [
    [2, 3],
    [5, -2],
    [7, 4],
    [4, 9],
    [13, -7],
    [17, 3],
    [11, 19],
    [27, -5],
    [35, 14],
    [19, -39],
    [57, -11],
    [51, 43],
  ];
  const table = Array.from({ length: size }, (_, i) =>
    Math.sin((i * 2 * Math.PI) / size),
  );
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const k = 4 * (y * size + x);
      let ax = 0,
        ay = 0,
        bx = 0,
        by = 0;
      for (let i = 0; i < waves.length; i++) {
        const [a, b] = waves[i];
        const wave =
          table[(((a * x + b * y + 37 * i * i) % size) + size) % size];
        if (i < 6) {
          ax += wave * a * 0.019;
          ay += wave * b * 0.019;
        } else {
          bx += wave * a * 0.005;
          by += wave * b * 0.005;
        }
      }
      data[k] = 128 + Math.round(127 * ax);
      data[k + 1] = 128 + Math.round(127 * ay);
      data[k + 2] = 128 + Math.round(127 * bx);
      data[k + 3] = 128 + Math.round(127 * by);
    }
  return data;
}

export function columnUniforms(water: string, sky: string, dark: boolean) {
  let map: T.DataTexture | null = null;
  if (!dark) {
    slopes ??= surfaceSlopes(256);
    map = new T.DataTexture(slopes, 256, 256);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.magFilter = T.LinearFilter;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
  }
  return {
    swSea: { value: new T.Color(water) },
    swSky: { value: new T.Color(sky) },
    swSun: { value: sunDirection },
    swMist: { value: 0.1 },
    swSurface: { value: map },
    swLevel: { value: 10.3 },
  };
}

// Sky and opaque geometry share the same directional bands. Nearby
// surfaces cut the path short, reducing the contribution of the shafts.
export const scatter = `
uniform vec3 swSea,swSky,swSun;
uniform float swMist;
vec3 swColumn(vec3 d,float range,float axis){
  float up=smoothstep(-.52,.88,d.y);
  float path=1.-exp(-range*.13);
  vec3 radiance=swSea*(.28+1.39*up)+swSky*.032*up*up;
  if(swDay>.001){
    float facing=max(0.,dot(d,swSun));
    float glow=pow(facing,10.);
    vec2 ray=d.xz-d.y*swSun.xz/swSun.y;
    vec2 root=cameraPosition.xz-cameraPosition.y*swSun.xz/swSun.y;
    // In the plane across the sun, the angle of a column is constant
    // along its height. Broad and fine bands drift at different speeds.
    vec2 basis=normalize(vec2(-swSun.z,swSun.x));
    float side=dot(ray,basis)*inversesqrt(.015+dot(ray,ray));
    float offset=dot(root,basis)*.047;
    vec4 nearBand=texture2D(swChart,vec2(side*.74+offset+swTime*.009,.08*ray.y-swTime*.008));
    vec4 farBand=texture2D(swChart,vec2(side*1.63+offset*.52-swTime*.012,.16*ray.x+swTime*.006));
    float shaft=.56*smoothstep(.35,.8,nearBand.r+.12*nearBand.a)+.44*smoothstep(.42,.82,farBand.r+.13*farBand.a);
    float depth=smoothstep(.5,13.,range);
    radiance+=swDay*(swSky*(.085*up*up+.24*glow)+
      mix(swSky,vec3(1.),.36)*shaft*shaft*(.11+.84*glow)*(.2+.8*depth)*smoothstep(-.58,.44,d.y));
  }
  float cone=.56*smoothstep(.84,1.,axis)+.44*smoothstep(.963,1.,axis);
  radiance+=vec3(.018,.056,.084)*cone*cone*swLamp*path*(1.-clamp(swDay,0.,1.));
  return radiance;
}
`;

export const columnVertex = `uniform mat4 viewRay; varying vec3 ray;
 void main(){
   vec4 clip=vec4(position.xy,1.,1.);
   ray=(viewRay*clip).xyz;
   gl_Position=clip;
 }`;

export const columnSky =
  `
varying vec3 ray;
uniform sampler2D swChart,swSurface;
uniform float swTime,swDay,swLamp,swLevel;
uniform vec3 swDirection;
` +
  scatter +
  `
void main(){
  vec3 d=normalize(ray);
  float axis=dot(-mat3(viewMatrix)*d,swDirection);
  vec3 col=swColumn(d,55.,axis);
  if(swDay>.001 && d.y>.09){
    vec2 p=cameraPosition.xz+d.xz*(max(1.,swLevel-cameraPosition.y)/max(.09,d.y));
    vec2 uv=p*vec2(.042,.072);
    vec2 wave=texture2D(swSurface,uv+vec2(.018,-.012)*swTime).rg-.5;
    vec2 cap=texture2D(swSurface,uv.yx*.72+vec2(.008,.015)*swTime+wave*.066).ba-.5;
    vec2 detail=texture2D(swSurface,uv*1.83-wave*.12+vec2(-.023,.014)*swTime).ba-.5;
    vec2 tilt=wave*.59+cap*.4+detail*.155;
    vec3 n=normalize(vec3(tilt.x,1.,tilt.y));
    float incidence=dot(n,d);
    float window=smoothstep(.605,.735,incidence);
    vec3 through=normalize(d+vec3(tilt.x,0.,tilt.y)*.71);
    float spec=max(0.,dot(through,swSun));
    float disk=pow(spec,530.);
    float halo=pow(spec,42.);
    float reflection=smoothstep(.29,.76,d.y);
    float ripple=smoothstep(-.19,.21,tilt.y+.55*tilt.x);
    vec3 underside=swSea*(.39+1.04*ripple)+swSky*.092*ripple;
    vec3 air=swSky*(.33+.32*ripple)+vec3(.44,.67,.73)*(.45+.46*ripple);
    vec3 waterline=mix(underside,air,window);
    float daylight=clamp(swDay,0.,1.);
    col=mix(col,waterline,reflection*daylight*.85);
    col+=swDay*(vec3(1.,.98,.83)*(.37*halo+2.45*disk)+swSky*.12*pow(spec,8.))*reflection;
  }
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`;
