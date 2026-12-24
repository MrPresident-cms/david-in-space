// Copy of hub/objects/dyson.js, made by tools/sync.py (adds burst)
// The old idea: a closed shell of plates round a star. Plates are the faces of a Goldberg solid (six-sided, twelve with five sides). Some are missing, some drift, light gets out.
import { THREE, GLSL, glow, ball, texture, release, disposeAll, breathe, rng, keyLight, OUT } from './lib.js';
export const info = { radius: 1 };
const RS = .865, STAR = .20, FREQ = [6, 8, 9];
function goldberg(f) {
  const g = new THREE.IcosahedronGeometry(1, f - 1), p = g.attributes.position, key = new Map(), C = [], near = [], v = new THREE.Vector3(); const id = i => { v.fromBufferAttribute(p, i).normalize(); const k = [v.x, v.y, v.z].map(x => Math.round(x * 2e4)).join(); let n = key.get(k); if (n === undefined) { n = C.length; key.set(k, n); C.push(v.clone()); near.push([]); } return n; };
  for (let i = 0; i < p.count; i += 3) { const a = id(i), b = id(i + 1), c = id(i + 2), m = C[a].clone().add(C[b]).add(C[c]).normalize(); near[a].push([m, b, c]); near[b].push([m, c, a]); near[c].push([m, a, b]); }
  g.dispose(); return C.map((c, i) => { const x = new THREE.Vector3(.3, 1, .2).cross(c).normalize(), y = new THREE.Vector3().crossVectors(c, x), corners = near[i].map(([m]) => { const s = 1 / m.dot(c); return [m.dot(x) * s, m.dot(y) * s]; }).sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])), nb = [...new Set(near[i].flatMap(e => [e[1], e[2]]))]; return { c, x, corners, nb }; });
}
// profile of a plate from the middle out: [inset, height, slope of the normal (up, out)]
const T = .020, PROF = [[0, .35], [.70, .35], [.75, 1], [.900, 1], [.955, .55], [.955, -1], [0, -1]];
function plateGeo() {
  const a = [], n = [], face = (i, s, h, m) => { a.push(i % 6, 0, s, h * T); n.push(...m); };
  for (let k = 0; k + 1 < PROF.length; k++) { const [s0, h0] = PROF[k], [s1, h1] = PROF[k + 1], ds = (s1 - s0) * .07, dh = (h1 - h0) * T, l = Math.hypot(ds, dh), up = ds / l, out = -dh / l;
    for (let e = 0; e < 6; e++) { const N = [up, out, e, k]; face(e, s0, h0, N); face(e, s1, h1, N); face(e + 1, s1, h1, N); if (s0 > 0 || k === PROF.length - 2) { if (s0 > 0) { face(e, s0, h0, N); face(e + 1, s1, h1, N); face(e + 1, s0, h0, N); } } } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a.length / 4 * 3), 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(a, 4)); g.setAttribute('n', new THREE.Float32BufferAttribute(n, 4)); return g;
}
const PLACE = `attribute vec4 a,n;attribute vec3 X;attribute vec4 C,c0,c1,c2,E;   // C centre+random, E: drift, open side, random, crack
uniform float t,hover,burst;varying vec3 vP,vN;varying vec2 q;varying vec4 e;varying float part,rim;
mat3 rot(vec3 u,float a){float c=cos(a),s=sin(a),k=1.-c;return mat3(c+u.x*u.x*k,u.x*u.y*k+u.z*s,u.x*u.z*k-u.y*s,u.x*u.y*k-u.z*s,c+u.y*u.y*k,u.y*u.z*k+u.x*s,u.x*u.z*k+u.y*s,u.y*u.z*k-u.x*s,c+u.z*u.z*k);}`;
const PV = PLACE + `varying float hgt;void main(){hgt=clamp((a.w/.020+1.)/1.55,0.,1.);vec2 k[6];k[0]=c0.xy;k[1]=c0.zw;k[2]=c1.xy;k[3]=c1.zw;k[4]=c2.xy;k[5]=c2.zw;int i=int(a.x+.5),j=int(n.z+.5);vec2 co=k[i]*a.z,A=k[j],B=k[(j+1)%6],ed=B-A,o=length(ed)>1e-4?normalize(vec2(ed.y,-ed.x)):normalize(A);
vec3 U=C.xyz,Y=cross(U,X);vec3 p=X*co.x+Y*co.y+U*a.w/${RS},nn=U*n.x+(X*o.x+Y*o.y)*n.y;
float drift=E.x,br=.5+.5*sin(t*.23+C.w*31.)*sin(t*.137+C.w*17.);float lift=.0035*sin(t*.4+C.w*40.)+hover*(.018+.040*C.w*C.w);
if(drift>0.){vec3 ax=normalize(vec3(sin(C.w*91.),cos(C.w*57.),sin(C.w*33.)+.2));mat3 m=rot(ax,(t*.11+.4*br)*(.5+C.w)*(C.w>.5?1.:-1.)+C.w*6.);p=m*p;nn=m*nn;lift=drift*(.75+.5*br)+.02*hover;}
else{vec3 ax=normalize(cross(U,vec3(sin(C.w*50.),cos(C.w*70.),.3)));mat3 m=rot(ax,.03*(C.w-.5)+hover*.10*(C.w-.4));p=m*p;nn=m*nn;}
vP=(U*(1.+lift)+p)*${RS};vN=nn;q=co;e=vec4(E.xyz,C.w);part=n.w;rim=a.z;{float bk=smoothstep(C.w*.35,.62+C.w*.38,burst);vec3 bc=normalize(C.xyz)*.865;vP=mix(bc,vP,1.-bk*bk)+normalize(C.xyz+.5*vec3(sin(C.w*61.),cos(C.w*83.),sin(C.w*37.)))*bk*(.5+1.5*C.w);}gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
const PF = `precision highp float;varying vec3 vP,vN;varying vec2 q;varying vec4 e;varying float part,rim,hgt;uniform sampler2D noise;uniform float t,hover;uniform vec3 eye,key;
float ln(float x,float w){float f=fwidth(x),d=abs(fract(x-.5)-.5);return (1.-smoothstep(w,w+f*1.2,d))*clamp(w*2.5/max(f,1e-5),0.,1.);}
void main(){vec3 n=normalize(vN),v=normalize(eye-vP),up=normalize(vP);float R2=dot(vP,vP);vec4 nz=texture2D(noise,q*3.1+e.w*7.),nf=texture2D(noise,q*14.+e.w*3.);
float al=.030+.040*e.w*e.w+.040*(nz.r-.5),ro=.36+.26*nz.b-.10*e.z;vec3 base=mix(vec3(.96,.96,1.),vec3(1.05,.95,.86),e.z*.7);float gr=0.,lamp=0.;
if(part<.5){vec2 g=q*46.;float a=ln(g.x*.866+g.y*.5,.03),b=ln(g.x*.866-g.y*.5,.03),c=ln(g.y,.03);gr=max(a,max(b,c));float cellv=fract(sin(dot(floor(vec2(g.x*.866+g.y*.5,g.y)),vec2(12.99,78.23))+e.w*9.)*4375.5);al*=.50+.35*nf.b+.34*cellv;al+=gr*.085+a*b*.35;ro+=.12-.16*cellv;
 float s2=max(ln(q.x*230.,.10),ln(q.y*230.,.10));al*=1.-.30*s2*(1.-gr);}
else if(part>1.5&&part<2.5){al*=1.15+.6*nf.g;float an=atan(q.y,q.x)*.95493,k1=ln(an*5.+.5,.025),bolt=1.-smoothstep(.10,.16,length(vec2((fract(an*10.)-.5)*.85,(rim-.79)*16.)));al*=(1.-.75*k1)*(1.+1.4*bolt*step(fwidth(an),.03));ro-=.06*bolt;
 lamp=step(.93,fract(e.w*17.3+floor(an*1.)*.37))*(1.-smoothstep(.10,.30,length(vec2((fract(an)-.5)*2.6,(rim-.86)*30.))));}
else if(part>.5&&part<1.5)al*=.8;
vec3 l=key;if(part<2.5)n=normalize(n+.10*(nf.rgb-.5)*(part<.5?1.:.5));vec3 h=normalize(l+v);float nl=max(dot(n,l),0.),nh=max(dot(n,h),0.),a2=ro*ro*ro*ro,dd=nh*nh*(a2-1.)+1.,sp=a2/(3.14*dd*dd)*.25,fr=.06+.94*pow(1.-max(dot(n,v),0.),5.);
vec3 c=base*vec3(.97,.98,1.04)*(al*nl*1.7+sp*nl*(.20+fr)*1.55);
c+=base*vec3(.5,.6,.8)*fr*.018+base*al*.055*(.5+.5*dot(n,vec3(0.,1.,0.)));                                                    // faint sky
float ls=dot(n,-up),free=e.x>0.?1.:e.y;                                          // light of the star itself
c+=vec3(1.,.80,.55)*free*(max(ls,0.)*(.62+3.0*al)*(.8+.4*nz.r)+.22*(part>3.5&&part<4.5?1.:0.)*smoothstep(-.4,.2,ls))*(.75/R2)*smoothstep(1.35,.8,R2);
if(part>3.5&&part<4.5){float dn=clamp(1.-hgt,0.,1.);c+=mix(vec3(1.,.34,.08),vec3(1.,.72,.40),dn*dn)*dn*dn*(hover*2.6+.05)*(.75+.5*e.z);}
c+=vec3(1.,.42,.14)*lamp*(1.6+1.4*sin(t*.9+e.w*60.));gl_FragColor=vec4(clamp(c,0.,30.),1.);${OUT}}`;
const WV = PLACE + `varying float edge;void main(){vec2 k[6];k[0]=c0.xy;k[1]=c0.zw;k[2]=c1.xy;k[3]=c1.zw;k[4]=c2.xy;k[5]=c2.zw;int i=int(a.x+.5);vec2 co=k[i]*a.z;vec3 U=C.xyz,Y=cross(U,X);vP=normalize(U+X*co.x+Y*co.y)*${(RS * .972).toFixed(5)};vN=U;q=co;e=vec4(E.xyz,C.w);part=0.;rim=a.z;edge=a.z;{float bk=smoothstep(C.w*.35,.62+C.w*.38,burst);vec3 bc=normalize(C.xyz)*.865;vP=mix(bc,vP,1.-bk*bk)+normalize(C.xyz+.5*vec3(sin(C.w*61.),cos(C.w*83.),sin(C.w*37.)))*bk*(.5+1.5*C.w);}gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
const WF = `precision highp float;varying vec3 vP,vN;varying vec2 q;varying vec4 e;varying float part,rim,edge;uniform sampler2D noise;uniform float t,hover;uniform vec3 eye,key;
${GLSL.tri}
void main(){vec3 up=normalize(vP),v=normalize(eye-vP);float ed=clamp(edge,0.,1.);if(dot(v,up)>0.){   // seen from outside: the joint between two plates
 float cr=tri(noise,up+t*.0021,up,.36).g,c2=tri(noise,up.zxy,up,1.4).r,on=smoothstep(.60,.72,cr*.62+c2*.38)*(.75+.25*sin(t*.5+c2*20.))*1.5+hover*(.35+.65*c2);
 float s=smoothstep(.80,1.,ed);vec3 c=mix(vec3(1.,.42,.12),vec3(1.,.86,.62),s)*(s*s*8.+.5*smoothstep(.3,1.,ed))*on;gl_FragColor=vec4(c+vec3(.004),1.);}
else{float n1=texture2D(noise,q*4.+e.w*5.).r,ribs=smoothstep(.90,.96,edge),g=step(.93,abs(fract(q.x*22.)-.5)*2.)*.2;float ndl=1.;vec3 c=vec3(1.,.70,.38)*(.40+.26*(e.w-.5)+.34*(n1-.5))*(1.-.80*ribs)*(1.-g)*(1.-.45*smoothstep(.70,.72,edge)*(1.-smoothstep(.74,.80,edge)))*(.28+1.5*pow(max(dot(v,-up),0.),1.8+7.*e.z));gl_FragColor=vec4(clamp(c,0.,25.),1.);}
${OUT}}`;
const SHAFT = `precision highp float;varying vec3 vP,vO;uniform sampler2D holes,noise;uniform float t,hover;${GLSL.hash}${GLSL.equirect}
void main(){vec3 rd=normalize(vP-vO),ro=vO;float b=dot(ro,rd),c1=dot(ro,ro),d1=b*b-c1+1.5625;if(d1<0.)discard;float t0=max(-b-sqrt(d1),0.),t1=-b+sqrt(d1),d2=b*b-c1+${(RS * RS * .97).toFixed(4)};if(d2>0.&&-b-sqrt(d2)>0.)t1=-b-sqrt(d2);
float dt=(t1-t0)/float(STEPS),s=0.,j=.5+.55*(ign(gl_FragCoord.xy)-.5);for(int i=0;i<STEPS;i++){vec3 p=ro+rd*(t0+(float(i)+j)*dt);float r=length(p);vec3 d=p/r;float m=textureLod(holes,eqUv(d),0.).r;if(m>.01)m*=.25+1.5*smoothstep(.35,.85,textureLod(noise,eqUv(d)*vec2(6.,3.)+t*.002,1.).r);s+=m*exp(-max(r-${RS},0.)*6.)*(1.-smoothstep(1.05,1.25,r));}
vec3 c=vec3(1.,.66,.34)*s*dt*(.80+.6*hover);gl_FragColor=vec4(clamp(c,0.,25.),1.);${OUT}}`;
export async function create({ quality = 1 } = {}) {
  const noise = await texture('noise.png'), group = new THREE.Group(), spin = new THREE.Group(), r = rng(8); group.add(spin);
  const F = goldberg(FREQ[quality]), holes = [[.16, .16, .97, .38], [-.88, .10, .42, .24], [-.74, -.18, -.66, .34], [.30, .26, -.92, .30], [.95, -.10, -.05, .27], [.45, .72, .30, .12], [-.25, -.62, .74, .13], [-.40, .80, -.40, .14], [.60, -.62, .40, .10]].map(h => { const l = Math.hypot(h[0], h[1], h[2]); return [new THREE.Vector3(h[0] / l, h[1] / l, h[2] / l), h[3]]; });
  const gone = F.map(p => holes.some(([d, w]) => p.c.angleTo(d) < w * (.82 + .36 * r()))), wall = [], plate = [];
  F.forEach((p, i) => { if (!gone[i]) { wall.push([p, 0]); plate.push([p, 0, p.nb.some(j => gone[j]) ? 1 : 0]); } else if (r() < .46) plate.push([p, .03 + .075 * r(), 1]); });
  const fill = (g, L) => { const n = L.length, X = new Float32Array(n * 3), C = new Float32Array(n * 4), c = [0, 1, 2].map(() => new Float32Array(n * 4)), E = new Float32Array(n * 4); L.forEach(([p, d, o], i) => { X.set(p.x.toArray(), 3 * i); C.set([...p.c.toArray(), r()], 4 * i); const k = p.corners; for (let j = 0; j < 6; j++) { const q = k[Math.min(j, k.length - 1)]; c[j >> 1].set(q, 4 * i + 2 * (j & 1)); } E.set([d, o || 0, r(), 0], 4 * i); });
    g.setAttribute('X', new THREE.InstancedBufferAttribute(X, 3)); g.setAttribute('C', new THREE.InstancedBufferAttribute(C, 4)); c.forEach((a, i) => g.setAttribute('c' + i, new THREE.InstancedBufferAttribute(a, 4))); g.setAttribute('E', new THREE.InstancedBufferAttribute(E, 4)); g.instanceCount = n; return g; };
  const wg = new THREE.InstancedBufferGeometry(), wa = [], wn = []; for (let e = 0; e < 6; e++) { wa.push(0, 0, 0, 0, e, 0, 1, 0, (e + 1) % 6, 0, 1, 0); wn.push(0, 0, e, 0, 0, 0, e, 0, 0, 0, e, 0); } wg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(54), 3)); wg.setAttribute('a', new THREE.Float32BufferAttribute(wa, 4)); wg.setAttribute('n', new THREE.Float32BufferAttribute(wn, 4));
  const u = { burst: { value: 0 }, t: { value: 0 }, hover: { value: 0 }, noise: { value: noise }, eye: { value: new THREE.Vector3() }, key: { value: new THREE.Vector3() } };
  const mesh = (g, V, f) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: f, side: THREE.DoubleSide })); m.frustumCulled = false; spin.add(m); return m; };
  const W = mesh(fill(wg, wall), WV, WF); mesh(fill(plateGeo(), plate), PV, PF);
  const star = new THREE.Mesh(new THREE.SphereGeometry(STAR, 48, 32), new THREE.ShaderMaterial({ uniforms: u, vertexShader: `varying vec3 n,p;void main(){p=normal;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `precision highp float;varying vec3 n,p;uniform sampler2D noise;uniform float t;${GLSL.tri}void main(){float m=max(n.z,0.);float g=.6*tri(noise,p+t*.004,p,1.5).b+.5*tri(noise,p-t*.003,p,3.7).g;gl_FragColor=vec4(mix(vec3(1.,.55,.20),vec3(1.,.84,.60),pow(m,.6))*(1.6+3.4*pow(m,.8))*(.45+1.0*g),1.);${OUT}}` })); group.add(star);
  const halo = glow(.80, { }, `c=(vec3(1.,.78,.48)*exp(-r*7.)*1.6+vec3(1.,.6,.3)*exp(-r*2.8)*.25)*(1.-smoothstep(.6,1.,r));`, { depthTest: true, order: 1 }); group.add(halo);
  // map of the openings, for the light that streams out of them
  const w = 256, h = 128, d = new Uint8Array(w * h * 4), v = new THREE.Vector3(), dirs = F.filter((p, i) => gone[i]).map(p => p.c); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const ph = ((x + .5) / w - .5) * 2 * Math.PI, th = ((y + .5) / h - .5) * Math.PI; v.set(Math.cos(th) * Math.cos(ph), Math.sin(th), Math.cos(th) * Math.sin(ph)); let m = 9; for (const q of dirs) m = Math.min(m, v.angleTo(q)); const e = .072 * 8 / FREQ[quality]; d[4 * (y * w + x)] = 255 * Math.min(1, Math.max(0, 1 - (m - e * .7) / (e * .6))); }
  const ht = new THREE.DataTexture(d, w, h); ht.wrapS = THREE.RepeatWrapping; ht.magFilter = ht.minFilter = THREE.LinearFilter; ht.needsUpdate = true;
  const sh = ball(1.25, { holes: { value: ht }, noise: u.noise, t: u.t, hover: u.hover }, SHAFT, { defines: { STEPS: [8, 12, 20][quality] }, blending: THREE.AdditiveBlending, order: 3, depthTest: false }); spin.add(sh);
  const M = new THREE.Matrix4(), kl = new THREE.Vector3(); W.onBeforeRender = (R, sc, cam) => { M.copy(W.matrixWorld).invert(); u.eye.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(M); u.key.value.copy(kl).transformDirection(M); };
  return { star, group, update(t, dt, s) { const h = s?.hover || 0; u.t.value = t; u.burst.value = s?.burst || 0; sh.visible = halo.visible = !(s?.burst > .02); u.hover.value = h; keyLight(s, kl); spin.rotation.set(.10 + .05 * breathe(t, 1) + .10 * h * (s?.py || 0), t * .028 + .16 * h * (s?.px || 0), .16 + .03 * breathe(t, 5)); },
    dispose() { release('noise.png'); ht.dispose(); disposeAll(group); } };
}
