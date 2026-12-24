// The weave: every ring is one flat band on its own Kepler oval. Rule: 1/r = (1 + F climb)/p. Nothing is faked: the bands pass each other with the real gaps.
import * as THREE from '../vendor/three.module.min.js';
const { PI, sin, cos, sqrt, asin } = Math, G = PI * (3 - sqrt(5));
export function rings(K, T, em = .18) { const O = [], st = sin(T * PI / 180), sh = sin(T * PI / 360); for (let k = 0; k < K; k++) { const s = st * sqrt((k + .5) / K), t = asin(s), a = k * G, e = em * sin(t / 2) / sh, n = [s * cos(a), s * sin(a), cos(t)], x = [-sin(a), cos(a), 0], y = [n[1] * x[2] - n[2] * x[1], n[2] * x[0] - n[0] * x[2], n[0] * x[1] - n[1] * x[0]]; O.push({ n, x, y, e, a: 1 / (1 - e * e) }); } return O; }
export function makeStrands() {
  const g = new THREE.BufferGeometry(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3); const U = { cut: { value: 1.6 }, cd: { value: new THREE.Vector3(0, 0, 1) }, t: { value: 0 }, fine: { value: 0 }, px: { value: 800 }, wid: { value: .05 }, mo: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: `attribute float k,s,M;attribute vec3 Q;uniform float cut,mo;uniform vec3 cd;varying vec3 w;varying float kk,ss,mm,cc;void main(){vec3 p=mix(position,Q,mo);w=p;kk=k;ss=s;mm=M;cc=dot(p,cd)-cut;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `precision highp float;varying vec3 w;varying float kk,ss,mm,cc;uniform float t,fine,wid,px,mo;
void main(){if(cc>0.)discard;float ak=abs(kk);if(fine>.5&&kk>=0.){float hs=fract(sin(dot(gl_FragCoord.xy+kk*7.3,vec2(12.9898,78.233)))*43758.5453);if(hs>.63)discard;}
vec3 nn=normalize(mix(w,vec3(w.x,0.,w.z)+1e-4,mo)),v=normalize(cameraPosition-w);bool inside=dot(-nn,v)>0.;float r=mix(length(w),1.02,mo),th=.5+.5*sin(ak*2.399),f=abs(dot(nn,v)),dep=smoothstep(.86,1.16,r),x=abs(ss);
float big=wid*px/max(length(cameraPosition-w),.01);
vec3 key=normalize(vec3(-.45,.75,.55));float kl=.5+.5*dot(nn,key);vec3 h=normalize(v+key);float sp=pow(max(0.,dot(nn,h)),42.);
vec3 cop=mix(vec3(.52,.20,.13),vec3(.95,.60,.38),kl)*mix(vec3(.42,.32,.52),vec3(1.08),dep)*(.80+.34*th);vec3 vio=mix(vec3(.17,.13,.52),vec3(.40,.17,.62),th)*(.62+.75*f)+vec3(.14,.07,.05);
vec3 c=inside?vio+vec3(1.,.78,.55)*pow(f,14.)*.30:cop*(.40+.72*kl)+vec3(1.,.80,.62)*sp*.55+vec3(1.,.5,.32)*pow(1.-f,3.)*.30;
float rib=.5+.5*cos(ss*18.85);float show=smoothstep(6.,22.,big);c*=mix(1.,.84+.24*rib,show);c+=(inside?vec3(.42,.34,.62):vec3(.62,.38,.24))*smoothstep(.86,.97,x)*show*.75;
float u=fract(mm*9.-t);float bead=exp(-pow((u-.5)*46.,2.))*(1.-smoothstep(.2,.75,x));c+=bead*show*(inside?vec3(.9,.82,1.):vec3(1.,.9,.74))*.95;
if(kk<0.)c=mix(c*1.5,inside?vec3(.86,.78,1.):vec3(1.,.86,.62),.55);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.userData.uni = U; let per = 1, N = 1;
  // O rings, D width, S pieces of each ring, lit: a few rings drawn brighter and wider
  m.userData.set = (O, D, S = 160, lit = false) => { N = O.length; const n1 = (S + 1) * 2, P = new Float32Array(N * n1 * 3), Qq = new Float32Array(N * n1 * 3), kk = new Float32Array(N * n1), ss = new Float32Array(N * n1), mm = new Float32Array(N * n1), I = new Uint32Array(N * S * 6); let p = 0, q = 0, i = 0; U.wid.value = D; O.forEach((o, k) => { const base = q, L = lit && k % 97 === 11, wide = L ? .0075 : D, b = sqrt((1 - o.e) / (1 + o.e)); for (let j = 0; j <= S; j++) { const u = 2 * PI * j / S - PI, r = 1 / (1 + o.e * cos(u)), E = 2 * Math.atan2(b * sin(u / 2), cos(u / 2)), M = (E - o.e * sin(E)) / 2 / PI; for (const s of [-1, 1]) { const v = [0, 1, 2].map(c => r * (o.x[c] * cos(u) + o.y[c] * sin(u)) + s * wide / 2 * o.n[c]); const l = [0, 1, 2].map(c => 3.5 * o.e * o.x[c] + 1.35 * u / PI * o.n[c] + s * wide / 2 * o.y[c]); Qq[p] = l[0]; P[p++] = v[0]; Qq[p] = l[2]; P[p++] = v[2]; Qq[p] = -l[1]; P[p++] = -v[1]; ss[q] = s; mm[q] = M + k * .618; kk[q++] = L ? -1 - k : k; } if (j) { const a = base + 2 * j; I[i++] = a - 2; I[i++] = a - 1; I[i++] = a; I[i++] = a - 1; I[i++] = a + 1; I[i++] = a; } } });
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('Q', new THREE.BufferAttribute(Qq, 3)); g.setAttribute('k', new THREE.BufferAttribute(kk, 1)); g.setAttribute('s', new THREE.BufferAttribute(ss, 1)); g.setAttribute('M', new THREE.BufferAttribute(mm, 1)); g.setIndex(new THREE.BufferAttribute(I, 1)); per = S * 6; };
  m.userData.grow = x => g.setDrawRange(0, Math.round(per * N * Math.min(1, Math.max(0, x)) / 6) * 6); return m;
}
export { THREE };
