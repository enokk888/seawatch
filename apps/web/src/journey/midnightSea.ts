import * as T from "three";
import { descent, shadow } from "../../../../packages/science/midnight";
import type { Roam } from "../../../../packages/science/roam";
import { randomStream } from "./marine";
import { angler, comb, vampire, colony, leviathan } from "./nocturnes";

function water(scene: T.Scene) {
  const clock = { value: 0 },
    blue = { value: 1 },
    pulse = { value: 0 },
    torch = { value: 0 };
  const uniforms = { clock, blue, pulse, torch };
  const sky = new T.Mesh(
    new T.SphereGeometry(49, 40, 28),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float clock,blue,pulse,torch;varying vec3 ray;
 void main(){
 vec3 d=normalize(ray);
 float u=d.x/(1.3-d.y);
 float ribbon=sin(21.*u+.45*clock)+.5*sin(53.*u-.33*clock)+.3*sin(92.*u+clock);
 float surface=pow(max(0.,d.y*.56+.48),2.)*(1.+.15*ribbon);
 float halo=exp(-4.*length(d-vec3(.04,.18,-1.)));
 float lamp=pow(max(0.,-normalize((viewMatrix*vec4(d,0.)).xyz).z),21.);
 vec3 col=vec3(.003,.012,.055)+vec3(.01,.13,.22)*(halo+.29*surface)
 +vec3(.04,.71,.83)*surface*blue+vec3(.02,.39,.56)*pulse*(.37+halo+surface)
 +vec3(.04,.12,.17)*torch*lamp;
 gl_FragColor=vec4(col,1.);
 }`,
    }),
  );
  scene.add(sky);
  const rand = randomStream(755),
    dust = new T.BufferGeometry();
  const points = [];
  for (let i = 0; i < 4200; i++)
    points.push(40 * rand() - 20, 24 * rand() - 12, 36 * rand() - 23);
  dust.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  const motes = new T.Points(
    dust,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float clock,blue,torch;varying vec3 tint;
 void main(){
 vec3 p=position;
 float seed=p.x*23.+p.z*6.;
 p.x+=.23*sin(clock*.57+seed);
 p.y=mod(p.y+12.+.125*clock+7.*(1.-blue),24.)-12.;
 vec4 v=modelViewMatrix*vec4(p,1.);
 float wave=pow(.5+.5*sin(clock*2.+seed*.09+p.y),6.);
 float f=smoothstep(0.,2.,-v.z)*(1.-smoothstep(12.,24.,-v.z));
 gl_PointSize=clamp((52.+90.*wave)/max(1.,-v.z),1.,40.);
 gl_Position=projectionMatrix*v;
 tint=mix(vec3(.09,.8,1.),vec3(.6,.32,1.),sin(seed)*.5+.5)*f*(.19+.72*wave+.2*torch);
 }`,
      fragmentShader: `varying vec3 tint;void main(){
 float r=length(gl_PointCoord-.5);
 gl_FragColor=vec4(tint,exp(-r*r*180.)+.18*exp(-r*r*21.));
 }`,
    }),
  );
  scene.add(motes);
  return (t: number, on: boolean, camera: T.Camera) => {
    clock.value = t;
    blue.value = 1 - T.MathUtils.smoothstep(t, 0, 7);
    pulse.value = shadow(t);
    torch.value = on ? 1 : 0;
    sky.position.copy(camera.position);
  };
}

export function midnightSea() {
  const scene = new T.Scene(),
    wash = water(scene);
  scene.fog = new T.FogExp2("#020922", 0.056);
  const rim = new T.DirectionalLight(0x5bcfff, 3.8);
  rim.position.set(-2, 4, -3);
  const lamp = new T.SpotLight(0xffefd9, 110, 18, 0.58, 0.94, 1.65);
  scene.add(
    new T.HemisphereLight(0x9bdcff, 0x6a499f, 0.61),
    rim,
    lamp,
    lamp.target,
  );
  const animals = [
    angler(),
    comb(),
    vampire(),
    colony(),
    leviathan(),
    comb(),
    comb(),
    comb(),
  ];
  for (const a of animals) scene.add(a.group);
  const screen = new T.Vector3();
  function render(
    pose: Roam,
    time: number,
    camera: T.PerspectiveCamera,
    on: boolean,
  ) {
    const t = Math.max(0, time);
    camera.position.set(pose.x, pose.y, pose.z);
    camera.rotation.set(pose.pitch, -pose.yaw, 0, "YXZ");
    camera.clearViewOffset();
    camera.fov = camera.aspect < 1 ? 96 : 57;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    lamp.position.copy(camera.position);
    lamp.target.position
      .set(0, 0, -1)
      .applyQuaternion(camera.quaternion)
      .add(camera.position);
    lamp.intensity = on ? 110 : 0;
    wash(t, on, camera);
    const portrait = camera.aspect < 1;
    let subject: string | undefined;
    for (const [i, { group, animate }] of animals.entries()) {
      const bloom = i >= 5,
        giant = i === 4;
      const step = descent[Math.min(i + 2, 7)];
      const u = t - step.centre;
      group.visible = bloom ? u >= -4 : Math.abs(u) < (giant ? 9 : 6);
      if (!group.visible) continue;
      const y = (portrait ? 1.32 : 0.46) + 0.21 * Math.sin(t * 1.35);
      if (giant) {
        group.position.set(
          2 - 2.65 * u - 0.033 * u ** 3,
          portrait ? 3 : 1.55,
          -13,
        );
      } else if (bloom) {
        const orbit = (t - 60) * 0.28 + (i - 5) * 2.094;
        group.position.set(
          3.2 * Math.sin(orbit),
          y + 0.8 * Math.cos(orbit * 2),
          -9 + 2.6 * Math.cos(orbit),
        );
        group.scale.setScalar(
          T.MathUtils.smoothstep(u, -4, 0) * (i === 5 ? 1 : 0.72),
        );
      } else {
        const approach = (u / 5) ** 3;
        group.position.set(
          (i % 2 ? 1 : -1) * (10 + 5 * approach ** 2) * approach +
            0.27 * Math.sin(t),
          y + 0.4 * approach,
          -6.3 - 4 * approach ** 2,
        );
      }
      animate(t);
      screen.copy(group.position).project(camera);
      if (
        Math.abs(screen.x) < 0.92 &&
        Math.abs(screen.y) < 0.8 &&
        Math.abs(screen.z) < 1 &&
        group.position.distanceTo(camera.position) < (giant ? 22 : 14) &&
        (!bloom || u > -3)
      ) {
        subject = giant
          ? "Unidentified silhouette"
          : bloom
            ? "Comb jelly"
            : step.name;
      }
    }
    return subject;
  }
  return { scene, render };
}
