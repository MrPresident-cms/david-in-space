// far away one wheel is smaller than a pixel. So each ring is drawn as a thin band, as wide as its wheels. 
import * as THREE from '../vendor/three.module.min.js';
const { PI, sin, cos, sqrt, asin } = Math, G = PI * (3 - sqrt(5));
export function sunflower(K, T, em = .2) { const O = [], st = sin(T * PI / 180), sh = sin(T * PI / 360); for (let k = 0; k < K; k++) { const s = st * sqrt((k + .5) / K), t = asin(s), a = k * G, e = em * sin(t / 2) / sh, n = [s * cos(a), s * sin(a), cos(t)], x = [-sin(a), cos(a), 0], y = [n[1] * x[2] - n[2] * x[1], n[2] * x[0] - n[0] * x[2], n[0] * x[1] - n[1] * x[0]]; O.push({ n, x, y, e, a: 1 / (1 - e * e), ph: (k * .618) % 1 * 2 * PI }); } return O; }
export const trainSize = (o, D) => Math.floor(2 * PI * (1 - o.e) / ((1 - o.e * o.e) ** 1.5 * D) * .8);
export function makeRibbons() {
  const g = new THREE.BufferGeometry(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3); const U = { cut: { value: 1.5 }, cd: { value: new THREE.Vector3(0, 0, 1) }, fill: { value: .785 } };
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: `attribute float k;uniform float cut;uniform vec3 cd;varying vec3 w;varying float kk,rr,cc;void main(){w=position;kk=k;rr=length(position);cc=dot(position,cd)-cut;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `precision highp float;varying vec3 w;varying float kk,rr,cc;uniform float fill;
void main(){if(cc>0.)discard;float hs=fract(sin(dot(gl_FragCoord.xy+kk*7.3,vec2(12.9898,78.233)))*43758.5453);if(kk>=0.&&hs>fill)discard;vec3 nn=normalize(w),v=normalize(cameraPosition-w);bool sunny=dot(-nn,v)>0.;float th=.5+.5*sin(kk*2.399);vec3 tone=.5+.5*cos(6.2832*(th*.42+vec3(.02,.20,.42)));
vec3 cell=mix(vec3(.05,.10,.42),vec3(.24,.08,.46),th);vec3 key=normalize(vec3(-.45,.75,.55));float f=abs(dot(nn,v)),kl=.5+.5*dot(nn,key),dep=smoothstep(.80,1.12,rr);vec3 h=normalize(v-nn);float sp=pow(abs(dot(nn,h)),40.);
vec3 back=mix(vec3(.40,.17,.13),vec3(.86,.56,.38),kl)*mix(vec3(.55,.50,.72),vec3(1.05),dep);back=mix(back,back*(.55+tone),.55);vec3 c=sunny?cell*(.75+.7*f)+vec3(.10,.06,.05):back*(.42+.62*kl)+vec3(1.,.55,.35)*pow(1.-f,3.)*.22;gl_FragColor=vec4(kk<0.?mix(c*1.5,sunny?vec3(.86,.78,1.):vec3(1.,.86,.62),.55):c,1.);
#include <colorspace_fragment>
}` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.userData.uni = U;
  m.userData.set = (O, D, S = 128) => { const N = O.length, P = new Float32Array(N * (S + 1) * 6), kk = new Float32Array(N * (S + 1) * 2), I = new Uint32Array(N * S * 6); let p = 0, q = 0, i = 0; O.forEach((o, k) => { const base = q, lit = N > 900 && k % 97 === 11, wide = lit ? .0075 : D; for (let j = 0; j <= S; j++) { const u = 2 * PI * j / S, r = 1 / (1 + o.e * cos(u)); for (const s of [-1, 1]) { const v = [0, 1, 2].map(c => r * (o.x[c] * cos(u) + o.y[c] * sin(u)) + s * wide / 2 * o.n[c]); P[p++] = v[0]; P[p++] = v[2]; P[p++] = -v[1]; kk[q++] = lit ? -1 - k : k; } if (j) { const a = base + 2 * j; I[i++] = a - 2; I[i++] = a - 1; I[i++] = a; I[i++] = a - 1; I[i++] = a + 1; I[i++] = a; } } }); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('k', new THREE.BufferAttribute(kk, 1)); g.setIndex(new THREE.BufferAttribute(I, 1)); };
  return m;
}
