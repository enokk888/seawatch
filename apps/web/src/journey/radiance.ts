import * as T from "three";
import { randomStream } from "./marine";

// A dark-adapted eye still picks up the rim of a swimmer. The lamp and
// ambient light adapt separately so the wake emerges as the lamp fades.
export function adapt(
  current: number,
  torch: boolean,
  dt: number,
  instant: boolean,
) {
  const target = torch ? 0 : 1;
  return instant
    ? target
    : target + (current - target) * Math.exp(-dt * (torch ? 5 : 2.1));
}

// Ease the subjects into the observation plane from beyond the lamp's reach.
// Keep the free swim positions and discovery radii independent of this shot.
export function approach(seconds: number) {
  const t = Math.min(1, Math.max(0, seconds / 3.6));
  return 1 - t * t * (3 - 2 * t);
}

// Each row of points is a filament of suspended particles in the current.
// The coordinates are local to the water, so the trail has parallax, can
// disappear behind terrain and is occluded by animals crossing in front.
export function currents(count: number) {
  const random = randomStream(724);
  const points = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    points[3 * i] = random() * 2 - 1;
    points[3 * i + 1] = random() + random() + random() - 1.5;
    points[3 * i + 2] = random();
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(points, 3));
  const time = { value: 0 },
    power = { value: 0 },
    wake = { value: 0 };
  const visitor = { value: new T.Vector3(0, 100, 0) };
  const swim = { value: 0 };
  const cloud = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { time, power, wake, visitor, swim },
      vertexShader: `
    uniform float time,power,wake,swim;
    uniform vec3 visitor;
    varying float energy,blue;
    void main(){
      float seed=position.z;
      float branch=floor(seed*4.);
      float spark=fract(seed*4.);
      float x=position.x*9.;
      float phase=x*.71+time*.34+branch*1.62;
      float drift=sin(phase)+.36*cos(phase*1.6+time*.28);
      float spread=position.y*(.14+spark*.85);
      float y=(branch-1.5)*1.32+drift*.63+spread;
      float z=-2.2+1.12*branch+sin(phase*.82)*1.35+position.y;
      y+=swim*(floor(fract(seed*375.)*3.)-1.)*6.8;
      vec3 offset=vec3(x,y,z)-visitor;
      float plume=exp(-dot(offset*vec3(.48,1.,.72),offset*vec3(.48,1.,.72)));
      y+=plume*.27*sin(phase*3.+time);
      vec4 v=modelViewMatrix*vec4(x,y,z,1.);
      gl_Position=projectionMatrix*v;
      float pulse=.5+.5*cos(x*.99+time*.78+branch*2.7);
      float twinkle=.55+.45*sin(seed*1848.+time*(.8+spark));
      float flash=pow(twinkle,3.)*(.25+1.4*pulse*pulse);
      energy=power*(.08+flash+plume*(.28+twinkle))*(1.+wake*2.*(1.-smoothstep(2.,9.,length(v.xyz))))
       *smoothstep(.6,3.,-v.z)*(1.-smoothstep(18.,42.,-v.z))
       *(1.-smoothstep(.76,1.,abs(position.x)));
      blue=.5+.5*sin(phase*.71+seed*3.);
      gl_PointSize=clamp((46.+192.*pow(spark,5.))*(.8+flash*.52)/clamp(-v.z,1.,14.),2.,58.);
    }`,
      fragmentShader: `
    varying float energy,blue;
    void main(){
      vec2 uv=gl_PointCoord-.5;
      float d=dot(uv,uv);
      vec3 tint=mix(vec3(.015,.94,.75),vec3(.09,.39,1.),blue);
      vec3 glow=tint*(.27*exp(-19.*d)+.62*exp(-104.*d))
        +vec3(.72,1.,1.)*exp(-680.*d);
      gl_FragColor=vec4(glow,energy);
    }`,
    }),
  );
  cloud.frustumCulled = false;
  return { cloud, time, power, wake, visitor, swim };
}
