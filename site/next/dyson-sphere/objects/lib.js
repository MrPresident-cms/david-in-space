// Shared helpers of the five objects of the hub. No renderer state is touched here.
import * as THREE from 'three';
export { THREE };
export const PI = Math.PI, TAU = 2 * Math.PI, GOLD = PI * (3 - Math.sqrt(5));
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Slow breathing that never repeats in a visible way: three waves whose periods have no common multiple. Result -1..1 */
export const breathe = (t, k = 0) => .5 * Math.sin(t * .31 + k) + .3 * Math.sin(t * .31 * 1.6180339 + k * 2.1 + 1) + .2 * Math.sin(t * .31 * 2.7182818 + k * .7 + 2);

const cache = new Map(), waiting = new Map();
/** Loads a picture of tex/ once for all objects. release() frees it when the last user is gone. */
export function texture(name, { srgb = false, wrapT = true } = {}) {
  let e = cache.get(name);
  if (!e) { e = { n: 0 }; cache.set(name, e); e.p = new THREE.TextureLoader().loadAsync(new URL('./tex/' + name, import.meta.url).href).then(t => { t.wrapS = THREE.RepeatWrapping; t.wrapT = wrapT ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; e.t = t; return t; }); }
  e.n++; return e.p;
}
export function release(name) { const e = cache.get(name); if (e && --e.n <= 0) { cache.delete(name); e.p.then(t => t.dispose()); } }

export const OUT = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
export const GLSL = {
  hash: `float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`,
  // Planck's law at 610, 550 and 465 nm, white at 6500 K, brightness 1 at 6500 K. T in kelvin
  planck: `vec3 planck(float T){vec3 x=vec3(23.587,26.160,30.942)*1000./max(T,300.);return vec3(36.67,54.96,115.7)/(exp(min(x,vec3(60.)))-1.);}`,
  equirect: `vec2 eqUv(vec3 d){return vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);}`,
  // the sky behind a lens: whole map, plus (if given) a sharp flat picture straight ahead: d.xy/-d.z inside +-plateSize
  behind: `uniform sampler2D sky,plate;uniform vec2 plateSize;uniform float skyGain;
vec3 behind(vec3 d,float f){float l=log2(max(1e-6,f*float(textureSize(sky,0).x)*.15915494));vec3 c=textureLod(sky,eqUv(d),clamp(l-.4,0.,9.)).rgb;
if(plateSize.x>0.&&d.z<-.05){vec2 q=d.xy/(-d.z*plateSize),a=1.-smoothstep(vec2(.84),vec2(1.),abs(q));if(a.x*a.y>0.){float lp=log2(max(1e-6,f*float(textureSize(plate,0).x)*.5/plateSize.x));c=mix(c,textureLod(plate,q*.5+.5,clamp(lp-.4,0.,9.)).rgb,a.x*a.y);}}return c*skyGain;}`,
  tri: `vec4 tri(sampler2D s,vec3 p,vec3 n,float k){vec3 a=pow(abs(n),vec3(6.));a/=a.x+a.y+a.z;return texture2D(s,p.yz*k)*a.x+texture2D(s,p.zx*k+.37)*a.y+texture2D(s,p.xy*k+.71)*a.z;}`,
};
/** Uniforms and vertex shader for objects that are drawn as rays through a ball (back faces, so the camera may come inside). */
export const BALL_VERT = `varying vec3 vP;varying vec3 vO;uniform mat4 inv;void main(){vP=position;vO=(inv*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export function ball(R, uniforms, fragmentShader, { segs = 48, defines = {}, order = 0, blending = THREE.NormalBlending, side = THREE.BackSide, depthTest = true } = {}) {
  uniforms.inv = { value: new THREE.Matrix4() };
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, segs, segs / 2 | 0), new THREE.ShaderMaterial({ uniforms, defines, vertexShader: BALL_VERT, fragmentShader, side, transparent: true, depthWrite: false, depthTest, blending }));
  m.renderOrder = order; m.onBeforeRender = () => { uniforms.inv.value.copy(m.matrixWorld).invert(); }; return m;
}
/** Flat glow that always looks at the camera. body: GLSL that sets vec3 c from vec2 q (-1..1) and float r=length(q) */
export function glow(size, uniforms, body, { order = 5, depthTest = false, head = '' } = {}) {
  uniforms.size = { value: size };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, depthTest, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float size;varying vec2 q;void main(){q=position.xy;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);
vec3 z=normalize(-c.xyz),x=normalize(vec3(z.z,0.,-z.x)),y=cross(z,x);c.xyz+=(x*q.x+y*q.y)*size*s;gl_Position=projectionMatrix*c;}`,
    fragmentShader: `precision highp float;varying vec2 q;${head}void main(){float r=length(q);if(r>1.)discard;vec3 c=vec3(0.);${body}gl_FragColor=vec4(c,1.);${OUT}}` }));
  m.renderOrder = order; m.frustumCulled = false; return m;
}
/** A plain fallback star map for the lenses when the hub hands over none. */
let fallback;
export function starFallback() {
  if (fallback) return fallback; const W = 1024, H = 512, d = new Uint8Array(W * H * 4), r = rng(5); for (let i = 3; i < d.length; i += 4) d[i] = 255;
  for (let i = 0; i < 2600; i++) { const y = Math.acos(2 * r() - 1) / PI * H | 0, x = r() * W | 0, b = 40 + 215 * r() ** 5, w = r(), o = 4 * (y * W + x); d[o] = b * (.85 + .15 * w); d[o + 1] = b * .92; d[o + 2] = b * (1 - .2 * w); }
  fallback = new THREE.DataTexture(d, W, H); fallback.colorSpace = THREE.SRGBColorSpace; fallback.wrapS = THREE.RepeatWrapping; fallback.magFilter = THREE.LinearFilter; fallback.minFilter = THREE.LinearMipmapLinearFilter; fallback.generateMipmaps = true; fallback.needsUpdate = true; return fallback;
}
export function skyUniforms(sky, skyGain, plate, plateSize) { return { sky: { value: sky || starFallback() }, skyGain: { value: skyGain }, plate: { value: plate || sky || starFallback() }, plateSize: { value: plate ? new THREE.Vector2(...plateSize) : new THREE.Vector2(0, 0) } }; }
/** World direction of the key light as a unit vector. */
const L0 = new THREE.Vector3(-.62, .55, .56).normalize();
export function keyLight(s, out) { return s && s.light && s.light.lengthSq() > 0 ? out.copy(s.light).normalize() : out.copy(L0); }
export function disposeAll(group) { group.traverse(o => { o.geometry?.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); }); group.removeFromParent(); }
