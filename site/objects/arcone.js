// Arc One: the Sun in ultraviolet light (palette of sim_next/js/sun-shader.js, picture kind 3), loops of hot gas, and an arc of small collectors in front.
import { THREE, GLSL, glow, texture, release, disposeAll, breathe, rng, OUT } from './lib.js';
export const info = { radius: 1 };
const R = .67, PAL = `vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}vec3 pal(float i){i=max(i,0.);return 2.6*lin(vec3(i*1.45,max(i-.36,0.)*1.25+i*.10,max(i-.72,0.)*1.7+i*.03));}`;
const REG = [[.35, .42, .84, 1], [-.52, .30, .80, .7], [.62, -.38, .69, .9], [-.80, -.35, .48, .8], [.90, .30, -.30, .8], [-.30, -.52, -.80, .9], [.1, .45, -.89, .8], [-.93, .28, -.2, .8]].map(a => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l, a[3]]; });
const SUNF = `precision highp float;varying vec3 vN,vO,vP;uniform sampler2D tex,noise;uniform float t,hover;uniform vec4 reg[${REG.length}];
${PAL}${GLSL.tri}
vec3 turn(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
void main(){vec3 n=normalize(vN),v=normalize(vO-vP);float mu=max(dot(n,v),0.);
vec3 w=(tri(noise,n,n,.55).rgb-.5)+.6*(tri(noise,n,n,1.3).rgb-.5).yzx;float I=0.,W=0.,F=0.;
for(int j=0;j<2;j++){float f=t/17.+.5*float(j),id=floor(f),a=f-id,k=1.-abs(2.*a-1.);vec3 p=n+w*.055*(a-.5)+vec3(.31,.17,.43)*id+vec3(0.,.5,0.)*float(j);I+=k*k*(tri(tex,p,n,.80).r-.345);F+=k*k*(tri(tex,p+.3,n,2.1).r-.345);W+=k*k*k*k;}
I=max(I/sqrt(W)+.345,0.);F=max(F/sqrt(W)+.345,0.);float far=tri(noise,n+t*.0011,n,.33).r;
float act=0.,spot=0.;for(int i=0;i<${REG.length};i++){float d=1.-dot(n+w*.05,reg[i].xyz);act+=reg[i].w*exp(-d*95.);spot+=reg[i].w*exp(-d*900.);}
act*=.8+.35*sin(t*.23+far*9.)*.5;
float i=.055+.74*I+.34*(F-.30)*(.4+I)+.20*(far-.5);act=min(act,1.);i+=act*(.10+.52*I+.34*F)*(1.+.25*hover);
i*=1.+.30*pow(1.-mu,3.);i+=.30*pow(1.-mu,7.);
vec3 c=pal(i*(1.+.06*hover));gl_FragColor=vec4(c,1.);${OUT}}`;
const SUNV = `varying vec3 vN,vO,vP;uniform mat4 inv;void main(){vN=normal;vP=position;vO=(inv*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
// thin bright threads: ribbons that always face the camera
const LOOPV = `attribute vec4 a;attribute vec3 A,B,C;attribute vec4 D;uniform float t,px,rise;varying vec4 q;varying float dimm;void main(){float s=a.x,h=D.x*(1.+.05*sin(t*.31+D.y*40.)+rise*(.22+.25*D.y));float an=s*3.14159265;
vec3 up=normalize(A+B),m=.5*(A+B);vec3 p=m+(A-B)*.5*cos(an)*(1.+.30*sin(an))+(up*h+C*h*.35)*sin(an);
float s2=s+.01,an2=s2*3.14159265;vec3 p2=m+(A-B)*.5*cos(an2)*(1.+.30*sin(an2))+(up*h+C*h*.35)*sin(an2);
vec4 c=modelViewMatrix*vec4(p,1.),c2=modelViewMatrix*vec4(p2,1.);vec3 T=normalize(c2.xyz-c.xyz),S=normalize(cross(T,normalize(c.xyz)));float sc=length(modelViewMatrix[0].xyz),w=max(D.z*sc,.75*px*-c.z);dimm=min(1.,D.z*sc/w);c.xyz+=S*a.y*w;q=vec4(s,a.y,D.y,D.w);gl_Position=projectionMatrix*c;}`;
const LOOPF = `precision highp float;varying vec4 q;varying float dimm;uniform float t,hover;${PAL}void main(){float e=1.-q.y*q.y;float s=q.x,run=.62+.38*sin(s*9.-t*(.5+q.z)+q.z*50.)*sin(s*4.+t*.21+q.z*20.);float foot=.55+.75*pow(abs(2.*s-1.),3.);
float i=q.w*(run*foot)*(.80+.35*hover);gl_FragColor=vec4(pal(i*.95)*e*e*.95*dimm,1.);${OUT}}`;
const COLV = `attribute vec3 I;attribute float kind;uniform float t,hover;varying vec3 vN,vP;varying vec2 q;varying float on,vk,vi;uniform vec3 axX,axY;
void main(){float a=I.x+.0;vec3 c=(axX*cos(a)+axY*sin(a))*I.y;vec3 z=normalize(c),nz=normalize(cross(axX,axY)),x=cross(nz,z);c+=nz*I.z;float w=.10*sin(t*.4+a*7.);vec3 zz=normalize(z+nz*w),yy=normalize(nz-zz*dot(nz,zz)),xx=cross(yy,zz);
vec3 p=c+(xx*position.x+yy*position.y+zz*position.z)*.0158;vP=p;vN=xx*normal.x+yy*normal.y+zz*normal.z;q=position.xy;vk=kind;vi=a;
float s=(a+1.25)/2.5;on=smoothstep(0.,.10,hover*1.12-s);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const COLF = `precision highp float;varying vec3 vN,vP;varying vec2 q;varying float on,vk,vi;uniform float t,hover;uniform vec3 eye;
void main(){vec3 n=normalize(vN),v=normalize(eye-vP),l=-normalize(vP);if(dot(n,v)<0.)n=-n;float sunside=dot(n,l),nv=dot(n,v);vec3 h=normalize(l+v);
float grid=max(smoothstep(.94,.99,abs(sin(q.x*9.5))),smoothstep(.94,.99,abs(sin(q.y*9.5))));vec3 film=vec3(1.,.43,.14);
vec3 c;if(vk<.5){float lit=max(sunside,0.),thr=max(-sunside,0.);c=film*(lit*(.55+3.*pow(max(dot(n,h),0.),40.))+thr*.10*(.6+.8*nv))+vec3(.012,.009,.008);c=mix(c,c*2.0+vec3(.05,.03,.02),grid*.5);c+=pow(1.-nv,4.)*film*.5;}
else c=vec3(1.,.74,.50)*(.10+.9*max(sunside,0.)+2.*pow(max(dot(n,h),0.),20.));
float glint=pow(.5+.5*sin(vi*5.-t*.55),60.);c+=film*glint*.6;
float puls=.8+.2*sin(t*2.1-vi*9.);c+=on*vec3(1.,.62,.27)*(vk<.5?(1.1+3.2*grid)*puls:3.);
gl_FragColor=vec4(clamp(c,0.,30.),1.);${OUT}}`;
function collectorGeo() {   // a six-sided film, four thin spars and a small body
  const p = [], n = [], k = [], tri = (a, b, c, m, kk) => { p.push(...a, ...b, ...c); n.push(...m, ...m, ...m); k.push(kk, kk, kk); }, H = i => [Math.cos(i * Math.PI / 3), Math.sin(i * Math.PI / 3), .10];
  for (let i = 0; i < 6; i++) tri([0, 0, -.04], H(i), H(i + 1), [0, 0, 1], 0);
  const box = (x0, y0, x1, y1, w, z0, z1) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), a = -dy / l * w, b = dx / l * w; const A = [x0 + a, y0 + b, z0], B = [x1 + a, y1 + b, z1], C = [x1 - a, y1 - b, z1], D = [x0 - a, y0 - b, z0]; tri(A, B, C, [0, 0, 1], 1); tri(A, C, D, [0, 0, 1], 1); };
  for (let i = 0; i < 6; i++) { const a = H(i), b = H(i + 1); box(0, 0, a[0], a[1], .022, .16, .13); box(a[0], a[1], b[0], b[1], .026, .12, .12); } box(-.13, 0, .13, 0, .13, .22, .22);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(k, 1)); return g;
}
export async function create({ quality = 1 } = {}) {
  const [tex, noise] = await Promise.all([texture('sun.webp'), texture('noise.png')]), group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  const t = { value: 0 }, hover = { value: 0 }, px = { value: .002 }, inv = { value: new THREE.Matrix4() }, reg = { value: REG.map(a => new THREE.Vector4(...a)) };
  const sun = new THREE.Mesh(new THREE.SphereGeometry(R, [64, 96, 128][quality], [40, 64, 96][quality]), new THREE.ShaderMaterial({ uniforms: { t, hover, tex: { value: tex }, noise: { value: noise }, inv, reg }, vertexShader: SUNV, fragmentShader: SUNF })); body.add(sun);
  // loops: bundles of threads that stand on two feet in every active region
  const r = rng(21), NL = [26, 44, 70][quality], SEG = 28, n = REG.length * NL, A = new Float32Array(n * 3), B = new Float32Array(n * 3), C = new Float32Array(n * 3), D = new Float32Array(n * 4), V = (x, y, z) => new THREE.Vector3(x, y, z); let o = 0;
  for (const g of REG) { const up = V(g[0], g[1], g[2]), e = V(r() - .5, r() * .4 - .2, r() - .5).cross(up).normalize(), f = V().crossVectors(up, e);
    for (let i = 0; i < NL; i++, o++) { const big = r() ** 1.7, sp = (.04 + .21 * big) * (g[3] * .6 + .5), off = (r() - .5) * .16, sh = (r() - .5) * .10; const a = up.clone().addScaledVector(e, sp + (r() - .5) * .03).addScaledVector(f, off + sh).normalize().multiplyScalar(R * .998), b = up.clone().addScaledVector(e, -sp + (r() - .5) * .03).addScaledVector(f, off - sh).normalize().multiplyScalar(R * .998), c = f.clone().multiplyScalar(off * 5 + (r() - .5) * .5);
      A.set(a.toArray(), 3 * o); B.set(b.toArray(), 3 * o); C.set(c.toArray(), 3 * o); D.set([sp * R * (.95 + .9 * r()), r(), .0010 + .0013 * r(), .72 + .75 * r() ** 2], 4 * o); } }
  const lg = new THREE.InstancedBufferGeometry(), av = [], idx = []; for (let i = 0; i <= SEG; i++) { av.push(i / SEG, -1, 0, 0, i / SEG, 1, 0, 0); if (i) { const k = 2 * i - 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 6), 3)); lg.setAttribute('a', new THREE.Float32BufferAttribute(av, 4)); lg.setAttribute('A', new THREE.InstancedBufferAttribute(A, 3)); lg.setAttribute('B', new THREE.InstancedBufferAttribute(B, 3)); lg.setAttribute('C', new THREE.InstancedBufferAttribute(C, 3)); lg.setAttribute('D', new THREE.InstancedBufferAttribute(D, 4)); lg.setIndex(idx); lg.instanceCount = n;
  const rise = { value: 0 }, loops = new THREE.Mesh(lg, new THREE.ShaderMaterial({ uniforms: { t, hover, px, rise }, vertexShader: LOOPV, fragmentShader: LOOPF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); loops.frustumCulled = false; loops.renderOrder = 2; body.add(loops);
  // thin hot air above the edge
  const cam = { value: new THREE.Vector3() }, air = glow(1.06, { noise: { value: noise }, t, hover }, `float d=length(cc),k=${R}/sqrt(1.-${R * R}/(d*d)),h=r*1.06/k;if(h<.985)discard;float a=atan(q.y,q.x)*.15915494,z=max(h-1.,0.);
float ray=texture2D(noise,vec2(a*4.,z*.5-t*.004)).g,sp=texture2D(noise,vec2(a*26.,z*2.2-t*.010)).g,big=texture2D(noise,vec2(a*1.,.3+t*.002)).r;
float i=exp(-z/.016)*(.34+.85*sp)*.80+exp(-z/.085)*(.10+.26*ray*big*2.)+.03*exp(-z/.22);c=pal(i*(1.+.15*hover))*(1.-smoothstep(.75,1.,r))*smoothstep(.985,1.,h);`, { order: 1, depthTest: true, head: `uniform sampler2D noise;uniform float t,hover;varying vec3 cc;${PAL}` });
  air.material.vertexShader = air.material.vertexShader.replace('void main(){', 'varying vec3 cc;void main(){').replace('vec3 z=', 'cc=c.xyz/s;vec3 z='); body.add(air);
  // the arc
  const cg = collectorGeo(), rows = 3, per = [46, 62, 62][quality], I = new Float32Array(rows * per * 3); for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < per; i++, k++) I.set([-1.25 + 2.5 * (i + (j % 2) * .5) / per, .955, (j - 1) * .0335], 3 * k);
  cg.setAttribute('I', new THREE.InstancedBufferAttribute(I, 3)); cg.instanceCount = rows * per; const eye = { value: new THREE.Vector3() }, axX = { value: new THREE.Vector3(0, 0, 1) }, axY = { value: new THREE.Vector3(1, 0, 0) };
  const arc = new THREE.Mesh(cg, new THREE.ShaderMaterial({ uniforms: { t, hover, eye, axX, axY }, vertexShader: COLV, fragmentShader: COLF, side: THREE.DoubleSide })), hold = new THREE.Group(); arc.frustumCulled = false; hold.add(arc); group.add(hold);
  const M = new THREE.Matrix4(), sz = new THREE.Vector2();
  sun.onBeforeRender = (Rr, sc, c) => { inv.value.copy(sun.matrixWorld).invert(); const rt = Rr.getRenderTarget(), h = rt ? rt.height : Rr.getDrawingBufferSize(sz).y; px.value = 2 / (h * c.projectionMatrix.elements[5]); };
  arc.onBeforeRender = (Rr, sc, c) => { M.copy(arc.matrixWorld).invert(); eye.value.setFromMatrixPosition(c.matrixWorld).applyMatrix4(M); };
  return { group, update(T, dt, s) { const h = s?.hover || 0; t.value = T; hover.value = h; rise.value = h; body.rotation.set(.12, T * .018 + .15 * h * (s?.px || 0), .10); hold.rotation.set(.36 + .02 * breathe(T, 1) + .06 * h * (s?.py || 0), .10 * breathe(T * .5, 3), .34 + .015 * breathe(T, 4)); },
    dispose() { release('sun.webp'); release('noise.png'); disposeAll(group); } };
}
