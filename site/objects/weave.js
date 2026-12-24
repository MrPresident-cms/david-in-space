// The Weave: linked rings round a star. Rule of the paper drawing (site_two/story/weave3d.js): ring k of n has sin(tilt) = sin(tmax) sqrt((k+.5)/n), node turned by the golden angle,
// and a distance r = 1 / (1 + e cos u) with e growing as sin(tilt/2); u is counted from the climb through the middle plane. So no two rings ever cross.
import { THREE, GLSL, GOLD, glow, texture, release, disposeAll, breathe, keyLight, rng } from './lib.js';
export const info = { radius: 1 };
const COUNT = [110, 190, 260], STEPS = [120, 176, 256], TILT = 76 * Math.PI / 180, EM = .18, S = .985 / (1 / (1 - EM * .97));
export function rings(n) { const st = Math.sin(TILT), sh = Math.sin(TILT / 2), O = []; for (let k = 0; k < n; k++) { const s = st * Math.sqrt((k + .5) / n), i = Math.asin(s), a = k * GOLD; O.push({ n: [s * Math.cos(a), Math.cos(i), -s * Math.sin(a)], a, e: EM * Math.sin(i / 2) / sh }); } return O; }
const VERT = `attribute vec2 uvw;attribute vec4 A,B;attribute float C;uniform float t,px,wide,hover,breath;varying vec3 vP,vN,vT;varying vec4 q;varying vec2 cell;varying float vw,sm;
void main(){float u=uvw.x*6.28318531-3.14159265,s=uvw.y;vec3 n=A.xyz,x=vec3(-sin(B.x),0.,-cos(B.x)),y=cross(n,x);float e=A.w,r=1./(1.+e*cos(u));vec3 P=(x*cos(u)+y*sin(u))*r,T=normalize(-x*sin(u)+y*(cos(u)+e)),N=cross(T,n);if(dot(N,P)<0.)N=-N;
float E=2.*atan(sqrt((1.-e)/(1.+e))*sin(u*.5),cos(u*.5)),M=(E-e*sin(E))/6.28318531;
vec4 mv=modelViewMatrix*vec4(P*${S.toFixed(5)},1.);float turn=clamp(hover*(.62+.38*sin(u*3.+B.x*2.-t*.9))+.10*breath,0.,1.),w=B.y*wide*(1.-.50*turn),pix=px*-mv.z/length(modelViewMatrix[0].xyz);float small=smoothstep(.0010,.0050,pix);w=B.w>1.5?w*(1.-small):mix(w,C,small)*(1.-.5*turn*small);sm=small;float least=1.3*px*-mv.z/length(modelViewMatrix[0].xyz);vw=min(1.,w/least);float ww=w<1e-4?0.:max(w,least);
P=P*${S.toFixed(5)}+n*s*ww*.5;q=vec4(s,M,B.z,B.w);vP=P;vN=N;vT=T;cell=vec2(6.28318531*${S.toFixed(5)}/B.y,1.-.50*turn);gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);}`;
const FRAG = `precision highp float;varying vec3 vP,vN,vT;varying vec4 q;varying vec2 cell;varying float vw,sm;uniform vec3 eye,key;uniform float t,hover,breath;
${GLSL.hash}
void main(){vec3 nm=normalize(vN),v=normalize(eye-vP),d=normalize(vP);float c=dot(nm,v),ac=abs(c),irr=.60/dot(vP,vP),tone=q.z;
// wheels in a row: a cell is as long as it is wide
float rows=mod(q.w,2.)>.5?2.:1.,x=q.y*cell.x*rows+t*(.05+.05*tone)*rows,yy=(q.x*.5+.5)*rows;float id=floor(x)+floor(yy)*917.+tone*7919.;vec2 z=vec2(fract(x)-.5,fract(yy)-.5);float fw=max(length(vec2(dFdx(x),dFdy(x))),length(vec2(dFdx(yy),dFdy(yy)))),near=(1.-smoothstep(.10,.30,fw))*(1.-sm);
float r=length(z)*2.,h=h11(id),h2=h11(id+3.7);
float open=clamp(hover*(1.05-.35*h)+.10*breath,0.,1.);
float disc=1.-smoothstep(.93-fw*2.,.93+fw*2.,r),cover=mix(.80,disc,near);
// strips that turn like blinds
float strip=z.y*18.,sf=fwidth(strip),sl=abs(fract(strip)-.5)*2.,gap=smoothstep(1.-open*.80-sf,1.-open*.80+sf,sl),blind=mix(open*.62,gap,near*(1.-smoothstep(.4,1.,sf)))*step(.02,open);
vec3 k;float spark;
if(c<0.){float l=pow(ac,4.),f=pow(1.-ac,3.);vec3 vi=mix(mix(vec3(.20,.080,1.05),vec3(.42,.095,1.0),tone),vec3(.62,.30,.26),f*.8);k=vi*irr*(.16+1.15*ac*ac)+vec3(1.,.80,.62)*irr*l*.42;spark=irr*(.10+l);}
else{float w=max(dot(d,v),0.),f4=pow(w,6.);vec3 am=mix(vec3(1.15,.43,.10),vec3(1.10,.30,.09),tone);float kl=max(0.,dot(nm,key)),sp=pow(max(0.,dot(nm,normalize(v+key))),26.);
k=am*irr*(.085+.62*f4)+mix(vec3(.95,.36,.10),vec3(.90,.27,.10),tone)*(.020+.30*kl*kl+.80*sp)+vec3(1.,.46,.20)*irr*.36*pow(1.-ac,4.);spark=irr*(.05+.55*f4)+.16*sp;}
// wheel drawing: rim, hub, rings
float rim=smoothstep(.10+fw*2.,.02,abs(r-.88)),hub=smoothstep(.17+fw*2.,.12,r),ri=.5+.5*cos(r*31.);vec3 kk=k*(.72+.30*ri*(1.-smoothstep(.2,.6,fw*10.)))+(k*1.4+spark*vec3(.5,.32,.18))*rim+k*1.6*hub;
float edge=smoothstep(.55,1.,abs(q.x));float aw=max(fwidth(q.x),1e-3),line=smoothstep(1.-2.2*aw,1.-.9*aw,abs(q.x));vec3 kr=k*(.80+.30*sin(q.y*6.283*(5.+floor(tone*7.))+tone*40.))*(1.+.55*smoothstep(.45,.8,abs(q.x)));kr*=1.-.72*line;
k=mix(mix(k*(.72+.75*edge),kr,sm),kk,near);
// light that gets out between the strips
vec3 th=vec3(1.,.74,.42)*irr*(c>0.?2.1*(.25+.75*pow(max(dot(d,v),0.),3.)):.25);
float tw=.5+.5*sin(t*(.7+2.1*h2)+h*6.283),fl=pow(h,14.+16.*sm)*tw*tw*tw;
k+=spark*fl*mix(mix(26.,9.,sm),15.,near)*smoothstep(.9,.1,r)*vec3(1.,.84,.66)*(1.+hover);
if(near>.5){if(cover<.5)discard;}
if(blind>.01){if(near>.6&&gap>.5&&sf<.5)discard;k=k*(1.+.25*blind)+th*(c>0.?vec3(1.,.44,.15):vec3(.62,.30,1.35))*blind*.30;}
gl_FragColor=vec4(clamp(k*mix(.55,1.,vw),0.,30.),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export async function create({ quality = 1 } = {}) {
  const noise = await texture('noise.png'), group = new THREE.Group(), spin = new THREE.Group(); group.add(spin);
  const n = COUNT[quality], N = STEPS[quality], O = rings(n), r = rng(11), g = new THREE.InstancedBufferGeometry(), uv = new Float32Array((N + 1) * 4), idx = [];
  for (let i = 0; i <= N; i++) { uv.set([i / N, -1, i / N, 1], i * 4); if (i) { const a = 2 * i - 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const A = new Float32Array(n * 4), B = new Float32Array(n * 4), base = 1.16 / n, C = new Float32Array(n), keep = [2, 3, 4][quality];
  O.forEach((o, k) => { A.set([...o.n, o.e], 4 * k); const w = k % 13 === 5 ? base * (2.0 + 1.1 * r()) : base * (.55 + .75 * r()); C[k] = .0155 + .030 * r() ** 1.8; B.set([o.a, w, r(), (w > base * 1.5 ? 1 : 0) + (k % keep ? 2 : 0)], 4 * k); });
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 6), 3)); g.setAttribute('uvw', new THREE.BufferAttribute(uv, 2)); g.setAttribute('A', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('B', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('C', new THREE.InstancedBufferAttribute(C, 1)); g.setIndex(idx); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.05);
  const u = { t: { value: 0 }, px: { value: .002 }, wide: { value: 1 }, eye: { value: new THREE.Vector3() }, key: { value: new THREE.Vector3() }, hover: { value: 0 }, breath: { value: 0 } };
  const net = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide })); net.renderOrder = 1; spin.add(net);
  const su = { t: u.t }, sun = new THREE.Mesh(new THREE.SphereGeometry(.046, 40, 24), new THREE.ShaderMaterial({ uniforms: su, vertexShader: `varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 n;void main(){float m=max(n.z,0.);gl_FragColor=vec4(vec3(1.,.90,.74)*(9.+16.*m),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); group.add(sun);
  const gu = { noise: { value: noise }, t: u.t, k: { value: 1 } }, halo = glow(1.25, gu, `float f=1.-smoothstep(.35,1.,r);float a=atan(q.y,q.x)*.15915494;float ray=texture2D(noise,vec2(a*3.,t*.006)).g*texture2D(noise,vec2(a*7.,.4-t*.009)).g;
c=(vec3(1.,.90,.74)*exp(-r*r*620.)*1.5+vec3(1.,.72,.42)*exp(-r*15.)*(.36+.8*ray)+vec3(1.,.50,.22)*exp(-r*4.2)*.085)*f*k;`, { head: 'uniform sampler2D noise;uniform float t,k;' }); group.add(halo);
  const M = new THREE.Matrix4(), v = new THREE.Vector3(), sz = new THREE.Vector2();
  net.onBeforeRender = (R, sc, cam) => { M.copy(net.matrixWorld).invert(); u.eye.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(M); u.key.value.copy(v).transformDirection(M); const rt = R.getRenderTarget(), h = rt ? rt.height : R.getDrawingBufferSize(sz).y; u.px.value = 2 / (h * cam.projectionMatrix.elements[5]); };
  return { group, update(t, dt, s) { const h = s?.hover || 0; u.t.value = t; u.hover.value = h; u.breath.value = .5 + .5 * breathe(t * 1.4, 2); keyLight(s, v); gu.k.value = 1 + .10 * breathe(t * 1.2, 6) + .8 * h;
      spin.rotation.set(.42 + .05 * breathe(t, 1) + .10 * h * (s?.py || 0), t * .045 + .12 * h * (s?.px || 0), .20 + .04 * breathe(t, 4)); },
    dispose() { release('noise.png'); disposeAll(group); } };
}
