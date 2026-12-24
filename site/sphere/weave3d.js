// The woven sphere. Every wheel is one instance; its place comes from Kepler's equation in the vertex shader. au, years, plain gravity.
import * as THREE from '../vendor/three.module.min.js';
const { PI, hypot } = Math;
// one ring from the file: normal, oval vector (points to the place closest to the Sun), size p, number of wheels, start angle, wheel width
export function ring(q) { const n = q.slice(0, 3), ev = q.slice(3, 6), e = hypot(...ev), x = e > 1e-9 ? ev.map(v => v / e) : [1, 0, 0], y = [n[1] * x[2] - n[2] * x[1], n[2] * x[0] - n[0] * x[2], n[0] * x[1] - n[1] * x[0]]; return { n, x, y, e, a: q[6] / (1 - e * e), m: q[7], ph: q[8], D: q[9] }; }
const Y = v => [v[0], v[2], -v[1]];      // z up in the sums, y up on the screen
export function makeWeave() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3);
  const U = { t: { value: 0 }, px: { value: 800 }, pick: { value: -1 }, one: { value: 0 }, ln: { value: .8660254 }, rot: { value: 0 }, cut: { value: 1.5 }, cd: { value: new THREE.Vector3(0, 0, 1) } };
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: `attribute vec4 A;attribute vec4 B;attribute vec3 C;uniform float t,px,pick,one,cut,ln;uniform vec3 cd;varying float rr;varying vec2 q;varying vec3 w,nn;varying float k,big;
void main(){float e=A.w,a=C.y,M=B.w+6.2831853*t/(a*sqrt(a)),E=M+e*sin(M);for(int i=0;i<4;i++)E-=(E-e*sin(E)-M)/(1.-e*cos(E));vec3 X=A.xyz,Y=B.xyz,N=cross(X,Y);vec3 c=a*((cos(E)-e)*X+sqrt(1.-e*e)*sin(E)*Y);
vec3 d=normalize(c),l=cross(N,d);float lo=sqrt(max(0.,1.-ln*ln));vec3 n=lo*N+ln*d,f=-ln*N+lo*d;q=position.xy;k=C.x;vec3 p=c+C.z*(position.x*l+position.y*f);w=p;nn=n;vec4 v=modelViewMatrix*vec4(p,1.);big=C.z*px/max(-v.z,.0001);gl_Position=projectionMatrix*v;rr=length(c);if(dot(c,cd)>cut)gl_Position=vec4(2.,2.,2.,1.);if(pick>-.5&&abs(pick-C.x)>.5&&one>.5)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: `precision highp float;varying vec2 q;varying vec3 w,nn;varying float k,big,rr;uniform float pick,rot;
float line(float x){float f=fwidth(x),d=abs(fract(x-.5)-.5);return (1.-smoothstep(0.,1.3,d/max(f,1e-5)))*clamp(1.4-f*2.,0.,1.);}
void main(){float r=length(q);if(r>1.)discard;vec3 v=normalize(cameraPosition-w),l=normalize(-w);bool sunny=dot(nn,l)*dot(nn,v)>0.;float th=.5+.5*sin(k*2.399);
vec3 tone=.5+.5*cos(6.2832*(th*.42+vec3(.02,.20,.42)));vec3 cell=mix(vec3(.05,.10,.42),vec3(.24,.08,.46),th);
vec3 key=normalize(vec3(-.45,.75,.55));float f=abs(dot(nn,v)),kl=.5+.5*dot(faceforward(nn,-v,nn),key),dep=smoothstep(.80,1.12,rr);vec3 h=normalize(l+v);float sp=pow(abs(dot(nn,h)),90.)*smoothstep(4.,30.,big);
vec3 back=mix(vec3(.40,.17,.13),vec3(.86,.56,.38),kl)*mix(vec3(.62,.55,.75),vec3(1.05),dep);back=mix(back,back*(.55+tone),.55);
vec3 c=sunny?cell*(.75+.7*f)+vec3(1.,.80,.62)*sp*.6+vec3(.10,.06,.05):back*(.42+.62*kl)+vec3(1.,.55,.35)*pow(1.-f,3.)*.22;float an=(atan(q.y,q.x)+rot)/6.2831853;float g=max(line(r*12.),line(an*24.));float rim=smoothstep(.93,.97,r);if(big>14.)c=mix(c,sunny?vec3(.80,.84,1.):vec3(1.,.88,.76),max(g*.55,rim*.9)*smoothstep(14.,40.,big));else c+=rim*.06;
if(pick>-.5&&abs(pick-k)<.5)c=mix(c,vec3(1.,.45,.3),.75);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; let info = {};
  // K orbits, wheel width D (au); cap: at most this many wheels are drawn
  // O: rings to draw; tint: fixed colour number for all, or null
  mesh.userData.set = (O, tint = null) => { let N = 0; for (const o of O) N += o.m; const A = new Float32Array(N * 4), B = new Float32Array(N * 4), C = new Float32Array(N * 3); let i = 0; O.forEach((o, k) => { const x = Y(o.x), y = Y(o.y); for (let j = 0; j < o.m; j++, i++) { A.set(x, 4 * i); A[4 * i + 3] = o.e; B.set(y, 4 * i); B[4 * i + 3] = o.ph + 2 * PI * j / o.m; C[3 * i] = tint ? tint[k] : k; C[3 * i + 1] = o.a; C[3 * i + 2] = o.D / 2; } });
    for (const n of ['A', 'B', 'C']) g.deleteAttribute(n); g.setAttribute('A', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('B', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('C', new THREE.InstancedBufferAttribute(C, 3)); g._maxInstanceCount = undefined; g.instanceCount = N; info = { N, O }; return info; };
  mesh.userData.uni = U; Object.defineProperty(mesh.userData, 'info', { get: () => info }); return mesh;
}
export { THREE };
