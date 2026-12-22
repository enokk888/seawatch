import { retire } from "./rendering";
import type { Camera, frame } from "../../../../packages/science/orbit";
import { picture } from "../life/load";
import type { Manifest } from "../../../../packages/contracts/life";
import { relief } from "../terrain";
import type { Pack } from "../../../../packages/contracts";

// The full-screen triangle samples a north-up orthographic Earth. DOM pins
// use the forward transform of this same projection in science/orbit.
const vertex = `#version 300 es
void main(){
 vec2 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
uniform vec2 centre,origin;
uniform float radius,zoom;
uniform sampler2D earth,basin,gulf,canyon;
uniform highp sampler2D methods,records;
uniform bool showMethods,showRecords;
out vec4 color;
float noise(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
#ifdef CINEMA
float valueAt(vec2 p){
 vec2 a=floor(p), b=fract(p); b=b*b*(3.-2.*b);
 return mix(mix(noise(a),noise(a+vec2(1,0)),b.x),mix(noise(a+vec2(0,1)),noise(a+vec2(1)),b.x),b.y);
}
float weather(vec2 p){
 mat2 spin=mat2(1.69,1.22,-1.22,1.69);
 p+=vec2(valueAt(p*.56),valueAt(p*.63+7.))*2.1;
 float f=0., a=.47;
 for(int k=0;k<6;k++){f+=a*valueAt(p);p=spin*p+vec2(7.7,2.1);a*=.54;}
 return smoothstep(.49,.78,f);
}
#endif
vec3 layer(vec3 base,sampler2D tex,vec2 uv,float amount){
 vec2 edge=min(uv,1.-uv);
 return mix(base,texture(tex,uv).rgb,amount*smoothstep(0.,.1,min(edge.x,edge.y)));
}
void main(){
 vec2 p=(gl_FragCoord.xy-centre)/radius;
 float r=length(p);
 vec2 light=vec2(.52,.855);
 #ifdef CINEMA
 light=vec2(-.712,.702);
 #endif
 float dawn=length(p-light);
 if(r>1.){
   float stars=noise(floor(gl_FragCoord.xy/1.6));
   float sparkle=smoothstep(.997,1.,stars);
   vec3 space=vec3(.003,.018,.042)+sparkle*vec3(.44,.55,.72);
   space+=vec3(.04,.31,.52)*exp(-17.*(r-1.));
   space+=vec3(.44,.85,1.)*exp(-190.*(r-1.));
   space+=vec3(1.,.52,.23)*(.35*exp(-6.*dawn)+2.*exp(-48.*dawn));
   #ifdef CINEMA
   space+=vec3(.09,.31,.52)*exp(-6.*dawn);
   space+=vec3(1.,.79,.54)*exp(-25.*dawn);
   #endif
   color=vec4(space,1.);return;
 }
 float z=sqrt(max(0.,1.-dot(p,p)));
 float lat=radians(origin.y);
 float c=cos(lat),s=sin(lat);
 float lon=atan(p.x,z*c-p.y*s);
 float north=asin(clamp(p.y*c+z*s,-1.,1.));
 // Avoid loss of angular precision in mobile inverse trig near the target.
 if(r<.04 && abs(origin.y)<75.){
   float e=p.x/(z*c-p.y*s);
   lon=e-e*e*e/3.;
   float n=p.y-s*c*e*e*.5;
   north=lat+n+n*n*n/6.;
 }
 vec2 ll=vec2(origin.x+degrees(lon),degrees(north));
 ll.x=mod(ll.x+180.,360.)-180.;
 vec3 rgb=texture(earth,vec2(.5+ll.x/360.,.5-ll.y/180.)).rgb;
 #ifndef CINEMA
 rgb=layer(rgb,basin,(ll-vec2(-10.,50.))/vec2(28.,-16.),smoothstep(1.7,3.8,zoom));
 rgb=layer(rgb,gulf,(ll-vec2(1.5,43.7))/vec2(4.,-2.4),smoothstep(4.4,6.6,zoom));
 #endif
 float ocean=smoothstep(-.05,.17,rgb.b-rgb.r);
 vec3 land=pow(rgb,vec3(1.72,1.72,1.72))*vec3(1.03,.96,.8);
 vec3 sea=pow(rgb,vec3(2.4,2.,1.85))*vec3(.3,1.,1.11);
 vec3 base=mix(land,sea,ocean);
 base=mix(vec3(dot(base,vec3(.21,.72,.07))),base,.76);
 vec3 normal=vec3(p,z);
 float sun=max(0.,dot(normal,normalize(vec3(.44,.69,.66))));
 base*=.28+1.04*sun;
 float atmosphere=pow(1.-z,3.);
 base+=atmosphere*vec3(.12,.57,.95);
 base+=vec3(.96,.57,.31)*(.27*exp(-6.*dawn)+1.4*exp(-48.*dawn));
 #ifndef CINEMA
 base=layer(base,canyon,(ll-vec2(3.,42.8))/vec2(1.,-.6),smoothstep(6.6,8.5,zoom));
 #endif
 vec2 uv=vec2(.5+ll.x/360.,.5+ll.y/180.);
 #ifdef CINEMA
 vec3 solar=normalize(vec3(light,.31));
 float incidence=dot(normal,solar);
 float day=smoothstep(-.16,.52,incidence);
 vec2 angles=radians(ll);
 vec2 belt=vec2(angles.x*5.8,angles.y*10.);
 vec2 polar=vec2(sin(angles.x),cos(angles.x))*cos(angles.y)*9.;
 float cloud=weather(mix(belt,polar,smoothstep(56.,84.,abs(ll.y))))*(1.-smoothstep(68.,87.,abs(ll.y)));
 vec3 ground=mix(vec3(.35,.38,.27)*(.5+rgb.g),vec3(.015,.12,.23)+vec3(.03,.34,.46)*pow(rgb.g,1.5),ocean);
 ground+=vec3(.73,.83,.88)*smoothstep(.76,1.,min(rgb.r,rgb.b));
 vec3 globe=mix(ground,vec3(.86,.95,1.),cloud*.92);
 globe*=vec3(.03,.064,.125)+vec3(1.04,1.,.93)*day*(.53+.68*max(0.,incidence));
 globe+=vec3(.28,.65,.95)*pow(1.-z,2.)*(.22+.83*day);
 globe+=vec3(.67,.89,1.)*pow(1.-z,7.)*(.12+day);
 globe+=vec3(1.,.82,.58)*exp(-8.*dawn)+vec3(.07,.22,.38)*exp(-3.*dawn);
 globe+=vec3(.96,.91,.72)*pow(max(0.,dot(normal,normalize(solar+vec3(0,0,1)))),56.)*.48*ocean*(1.-cloud);
 base=mix(globe,base,smoothstep(.72,1.75,zoom));
 #endif
 if(showMethods){
   // First sample is 30.5 native cells from the southwest corner.
   float m=texture(methods,uv-vec2(.5/86400.,.5/43200.)).r*255.;
   vec3 tint=m<1.5 ? vec3(.16,.91,.79) : m<2.5 ? vec3(.29,.44,.88) : vec3(.70,.51,.78);
   float lum=dot(base,vec3(.21,.72,.07));
   base=m<.5 ? mix(base,vec3(lum),.76)*.68 : mix(base,tint*(.48+.38*sun+.52*lum),.84);
 }
 if(showRecords && texture(records,uv).r>.5){
   vec2 edge=abs(fract(uv*vec2(256.,128.))-.5);
   base=mix(vec3(1.,.79,.31),vec3(1.,.93,.74),smoothstep(.42,.49,max(edge.x,edge.y)));
 }
 color=vec4(base,1.);
}`;

export function renderer(canvas: HTMLCanvasElement, cinematic = false) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 2880)
    throw Error("GPU unavailable");
  const program = gl.createProgram();
  if (!program) throw Error("No program");
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [
      gl.FRAGMENT_SHADER,
      cinematic
        ? fragment.replace("#version 300 es", "#version 300 es\n#define CINEMA")
        : fragment,
    ],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw Error("No shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) ?? "No shader");
  gl.useProgram(program);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    centre: uniform("centre"),
    origin: uniform("origin"),
    radius: uniform("radius"),
    zoom: uniform("zoom"),
    showMethods: uniform("showMethods"),
    showRecords: uniform("showRecords"),
  };
  const textures: WebGLTexture[] = [];
  function upload(name: string, source: TexImageSource) {
    const tex = gl?.createTexture();
    if (!gl || !tex) throw Error("No texture");
    gl.activeTexture(gl.TEXTURE0 + textures.length);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_WRAP_S,
      name === "earth" ? gl.REPEAT : gl.CLAMP_TO_EDGE,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.uniform1i(uniform(name), textures.length);
    textures.push(tex);
    if (gl.getError() !== gl.NO_ERROR) throw Error("Texture upload");
  }
  function mask(name: string, unit: number, width: number, height: number) {
    const tex = gl?.createTexture();
    if (!gl || !tex) throw Error("No mask texture");
    textures.push(tex);
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.uniform1i(uniform(name), unit);
    let last: Uint8Array | undefined;
    return (pixels: Uint8Array | undefined) => {
      if (!pixels || pixels === last) return;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.R8,
        width,
        height,
        0,
        gl.RED,
        gl.UNSIGNED_BYTE,
        pixels,
      );
      if (gl.getError() !== gl.NO_ERROR)
        throw Error("Coverage texture unavailable");
      last = pixels;
    };
  }
  let methods: ReturnType<typeof mask>, records: ReturnType<typeof mask>;
  return {
    async load(images: Manifest["images"], pack: Pack, signal: AbortSignal) {
      async function texture(name: string, file: string) {
        const image = await picture(file, signal);
        try {
          if (!signal.aborted) upload(name, image);
        } finally {
          image.close();
        }
      }
      // The film flies to the Maldives. Only the interactive globe can
      // zoom into the Mediterranean, Gulf of Lion and canyon.
      if (cinematic) return texture("earth", images.world);
      if (!images.basin || !images.gulf) throw Error("No approach imagery");
      await Promise.all([
        texture("earth", images.world),
        texture("basin", images.basin),
        texture("gulf", images.gulf),
      ]);
      if (!signal.aborted) upload("canyon", relief(pack, false));
    },
    draw(
      w: number,
      h: number,
      f: ReturnType<typeof frame>,
      camera: Camera,
      moving: boolean,
      layers?: { methods?: Uint8Array; records?: Uint8Array },
    ) {
      const dpi = Math.min(
        devicePixelRatio,
        Math.sqrt((moving ? 680000 : 2400000) / (w * h)),
      );
      const width = Math.round(w * dpi),
        height = Math.round(h * dpi);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);

      gl.uniform2f(u.centre, f.x * dpi, height - f.y * dpi);
      gl.uniform2f(u.origin, camera.lon, camera.lat);
      gl.uniform1f(u.radius, f.radius * dpi);
      gl.uniform1f(u.zoom, camera.zoom);
      if (layers?.methods) {
        methods ??= mask("methods", 4, 1440, 720);
        methods(layers.methods);
      }
      if (layers?.records) {
        records ??= mask("records", 5, 256, 128);
        records(layers.records);
      }
      gl.uniform1i(u.showMethods, layers?.methods ? 1 : 0);
      gl.uniform1i(u.showRecords, layers?.records ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      for (const tex of textures) gl.deleteTexture(tex);
      gl.deleteProgram(program);
      retire(canvas, gl);
    },
  };
}
