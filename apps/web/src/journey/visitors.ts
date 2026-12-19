import * as T from "three";
import { moments, type Passage } from "../../../../packages/science/moments";
import { randomStream } from "./marine";

// The passage is placed once in the water ahead of the diver. All three
// effects use depth testing, so foreground animals and terrain can hide them.
export function visitors() {
  const group = new T.Group();
  const time = { value: 0 },
    fade = { value: 0 },
    dark = { value: 0 },
    variant = { value: 0 };
  const uniforms = { time, fade, dark, variant };
  const ray = new T.Group();
  const body = new T.Mesh(
    new T.SphereGeometry(1, 36, 22),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
       uniform float time;
       varying float tip,back;
       void main(){
         float s=abs(position.z);
         tip=s;
         back=position.y;
         vec3 p=vec3(position.x*(1.-.8*s)-.38*s,position.y*(.22-.16*s),position.z*2.72);
         float phase=time*2.15-2.7*s+.55*position.x;
         p.y+=s*s*(.16+.75*sin(phase));
         p.x+=.12*s*sin(phase);
         gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       }`,
      fragmentShader: `
       varying float tip,back;uniform float dark,fade;
       void main(){
         float rim=pow(1.-abs(back),3.);
         vec3 c=mix(vec3(.006,.057,.092),vec3(.009,.027,.072),dark);
         c+=vec3(.024,.27,.32)*(rim*.62+tip*.28+max(0.,back)*.18);
         gl_FragColor=vec4(c,fade);
       }`,
    }),
  );
  ray.scale.setScalar(0.57);
  ray.add(body);
  const ink = new T.MeshBasicMaterial({
    color: 0x021024,
    transparent: true,
    depthWrite: false,
  });
  // Bend tapered rings along the tail and paired head fins. Reuse the
  // cylinder geometry already used to batch the coral branches.
  for (const side of [0, -1, 1]) {
    const shape =
      side === 0
        ? new T.CylinderGeometry(0.006, 0.026, 1, 7, 24)
        : new T.CylinderGeometry(0.028, 0.095, 1, 9, 14);
    const pos = shape.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getY(i) + 0.5;
      const y = pos.getX(i),
        z = pos.getZ(i);
      if (side === 0)
        pos.setXYZ(
          i,
          -0.72 - 2.38 * u,
          y + 0.105 * Math.sin(Math.PI * u) - 0.28 * u * u,
          z + 0.25 * u,
        );
      else
        pos.setXYZ(
          i,
          0.65 + 0.54 * u,
          y - 0.12 * u * u,
          z + side * (0.4 - 0.16 * u * u),
        );
    }
    ray.add(new T.Mesh(shape, ink));
  }
  group.add(ray);

  // A softly pleated double-sided bell with radial canals and streaming arms.
  const bells = new T.Group();
  const shell = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `
    varying vec2 v;uniform float time;
    void main(){
      v=uv;
      float angle=uv.x*6.2831853;
      float h=uv.y*1.83;
      float breathe=sin(time*2.7+uv.y+modelMatrix[3].z);
      float r=sin(h)*(.86+.105*breathe+.034*cos(16.*angle));
      vec3 p=vec3(r*cos(angle),cos(h)*(.9-.09*breathe)+.056*sin(angle*16.)*uv.y,r*sin(angle));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `
    varying vec2 v;uniform float fade,time;
    void main(){
     float edge=exp(-38.*(1.-v.y));
     float vein=pow(.5+.5*cos(v.x*50.2655),12.);
     float ring=exp(-24.*abs(v.y-.51-.12*cos(v.x*25.1327)));
     float spark=pow(.5+.5*cos(v.x*100.531+time*1.4),5.);
     vec3 c=mix(vec3(.1,.76,1.),vec3(.64,.36,1.),v.y);
     gl_FragColor=vec4(c,fade*(.075+.13*ring+.15*vein+edge*(.38+.28*spark)+.19*exp(-6.*v.y)));
    }`,
  });
  const random = randomStream(2011);
  function dust(count: number, bloom: boolean) {
    const geo = new T.BufferGeometry();
    const data = new Float32Array(count * 3);
    for (let i = 0; i < data.length; i++) data[i] = random();
    geo.setAttribute("position", new T.BufferAttribute(data, 3));
    const points = new T.Points(
      geo,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms,
        vertexShader: `
     uniform float time,fade,variant;
     varying float energy,hue;
     void main(){
       float a=position.x;
       float b=position.y;
       float s=position.z;
       float shimmer=.58+.42*sin(26.*a+57.*s+time*2.3);
       ${
         bloom
           ? `
       float x=(a-.5)*8.;
       float wave=time*1.22-5.;
       float phase=x*1.75-time*1.45+variant*6.;
       float plume=exp(-.51*pow(abs(x-wave),2.));
       float strand=floor(b*6.)*.87;
       float r=.38+.25*cos(phase*.6)+s*s*.68;
       float angle=phase+strand+fract(6.*b)*(.3+s*s);
       vec3 p=vec3(x,r*sin(angle)+.48*cos(x*1.28+time*.55),r*cos(angle));
       energy=fade*(.085+plume*1.55)*(.22+shimmer)*sin(a*3.14159);
       hue=.5+.5*cos(strand+x*.56);
       gl_PointSize=(2.+14.*pow(s,5.))*(.75+plume);
       `
           : `
       float angle=floor(a*14.)*.4488;
       float l=b*(1.35+1.6*fract(angle*7.7));
       float r=.56+.16*cos(angle*4.)+.06*sin(time*2.7+1.);
       vec3 p=vec3(r*cos(angle)+.21*l*sin(l*2.-time*1.4+angle*.6),-.06-l,r*sin(angle)+.15*l*cos(time+l));
       energy=fade*(1.-b)*(.2+shimmer*.66);
       hue=.27+.46*b;
       gl_PointSize=1.8+2.7*s;
       `
       }
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
        fragmentShader: `
     varying float energy,hue;
     void main(){
       vec2 p=gl_PointCoord-.5;
       float r=dot(p,p);
       vec3 c=mix(vec3(.36,.14,1.),vec3(.03,1.,.79),hue);
       gl_FragColor=vec4(c*(.32*exp(-15.*r)+exp(-124.*r)),energy);
     }`,
      }),
    );
    points.frustumCulled = false;
    return points;
  }
  const dome = new T.PlaneGeometry(2, 2, 80, 24);
  const arms = dust(2550, false);
  for (let i = 0; i < 5; i++) {
    const jelly = new T.Group();
    const cap = new T.Mesh(dome, shell);
    cap.frustumCulled = false;
    jelly.add(cap, arms.clone());
    jelly.scale.setScalar([0.58, 0.27, 0.39, 0.2, 0.16][i]);
    bells.add(jelly);
  }
  const bloom = dust(7600, true);
  group.add(bells, bloom);
  group.visible = false;
  let last: Passage | undefined;
  function draw(
    event: Passage | undefined,
    camera: T.PerspectiveCamera,
    night: number,
    swim: boolean,
  ) {
    group.visible = !!event;
    if (!event) {
      last = undefined;
      return;
    }
    const { kind, progress: u, direction, variant: v } = event;
    if (last !== event) {
      last = event;
      const portrait = camera.aspect < 0.9;
      const distance = swim ? 9 : portrait ? 17 : 11;
      const anchor = new T.Vector3(
        portrait ? -0.04 : 0.18,
        portrait ? (swim ? 0.34 : 0.53) : 0.39,
        0.5,
      ).unproject(camera);
      const dir = anchor.sub(camera.position);
      const forward = camera.getWorldDirection(new T.Vector3());
      group.position
        .copy(camera.position)
        .addScaledVector(dir, distance / dir.dot(forward));
      group.quaternion.copy(camera.quaternion);
      group.scale.setScalar(
        (distance / camera.projectionMatrix.elements[5]) *
          Math.min(1, camera.aspect * 1.24) *
          0.49,
      );
    }
    const t = u * moments[kind].seconds;
    time.value = t;
    fade.value = Math.min(1, Math.sin(Math.PI * u) * 2.65);
    dark.value = night;
    variant.value = v;
    ray.visible = kind === "shadow";
    bells.visible = kind === "bells";
    bloom.visible = kind === "bloom";
    if (ray.visible) {
      ink.opacity = fade.value;
      ray.position.set(
        direction * (u - 0.5) * 9,
        0.22 + 0.21 * Math.sin(u * 6.28),
        0.58 * Math.cos(t * 0.53),
      );
      ray.rotation.set(
        -0.75 + 0.15 * Math.cos(t * 0.47 + v * 5),
        direction === 1 ? -0.61 : Math.PI + 0.61,
        0.04 * Math.sin(t),
      );
    }
    if (bells.visible)
      bells.children.forEach((j, i) => {
        j.position.set(
          [0.25, -2, 1.64, -0.96, 2.4][i] +
            direction * 0.48 * Math.sin(t * 0.47 + i + v * 6),
          (u - 0.5) * 3.2 +
            [0, 0.63, -0.52, -0.65, 0.91][i] -
            0.09 * Math.sin(t * 2.7),
          -i * 0.45,
        );
        j.rotation.z = 0.14 * Math.sin(t * 0.65 + i);
      });
    bloom.rotation.y = direction === 1 ? 0 : Math.PI;
  }
  return { group, draw };
}
