// The panels: a ball of six-sided plates (dual of a divided icosahedron). The same plates are flown from shape to shape:
// 1 shell (uB: how much of it stands), 2 ring, 3 swarm on equal circles, 4 two linked ovals. All motion is in the vertex shader.
import * as THREE from 'three';
export const SW = { R: 1.32, circles: 36 }, OV = { p: 1.12, e: .26, tilt: 52 * Math.PI / 180, turn: 137.5 * Math.PI / 180, rows: 3 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function rng(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Same ball and same openings as hub/objects/dyson.js
function cells(f) {
  const g = new THREE.IcosahedronGeometry(1, f - 1), p = g.attributes.position, key = new Map(), C = [], near = [], v = V(); const id = i => { v.fromBufferAttribute(p, i).normalize(); const k = [v.x, v.y, v.z].map(x => Math.round(x * 2e4)).join(); let n = key.get(k); if (n === undefined) { n = C.length; key.set(k, n); C.push(v.clone()); near.push([]); } return n; };
  for (let i = 0; i < p.count; i += 3) { const a = id(i), b = id(i + 1), c = id(i + 2), m = C[a].clone().add(C[b]).add(C[c]).normalize(); near[a].push(m); near[b].push(m); near[c].push(m); }
  g.dispose(); return C.map((c, i) => { const x = V(.3, 1, .2).cross(c).normalize(), y = c.clone().cross(x); return { c, up: Math.atan2(y.y, x.y), poly: near[i].map(m => { const s = 1 / m.dot(c); return [m.dot(x) * s, m.dot(y) * s]; }).sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])) }; });
}
const HOLES = [[.16, .16, .97, .38], [-.88, .10, .42, .24], [-.74, -.18, -.66, .34], [.30, .26, -.92, .30], [.95, -.10, -.05, .27], [.45, .72, .30, .12], [-.25, -.62, .74, .13], [-.40, .80, -.40, .14], [.60, -.62, .40, .10]].map(h => [V(h[0], h[1], h[2]).normalize(), h[3]]);
const T = .0231, PROF = [[0, .35], [.70, .35], [.75, 1], [.925, 1], [.985, .55], [.985, -1], [0, -1]];   // a plate from the middle out: place, height

export const FORM = `
uniform sampler2D tD;uniform float t,uM,uFa,uFb,uCrack,uB,uDust,uW;uniform vec3 uDrift;
vec4 D(float id,int r){return texelFetch(tD,ivec2(int(id+.5),r),0);}
vec3 oval(float k,float E,out vec3 n,out vec3 nrm){float e=${OV.e.toFixed(3)};float ce=cos(E),se=sin(E),d=1.-e*ce;float cf=(ce-e)/d,sf=sqrt(1.-e*e)*se/d;float r=${OV.p.toFixed(3)}/(1.+e*cf);float O=k*${OV.turn.toFixed(5)}+.35;float ci=${Math.cos(OV.tilt).toFixed(5)},si=${Math.sin(OV.tilt).toFixed(5)};
vec3 u=vec3(cos(O),0.,sin(O)),w=vec3(-sin(O)*ci,si,cos(O)*ci);n=cf*u+sf*w;nrm=normalize(cross(u,w));return n*r;}
void form(float f,float id,vec3 c,vec4 rn,out vec3 p,out vec3 n,out vec3 tt,out float s,out float ro){
 tt=normalize(cross(vec3(.3,1.,.2),c));n=c;s=1.;ro=0.;p=c;vec4 a=D(id,2);
 if(f<1.5){vec4 q=D(id,5);p=c+q.xyz*uCrack*(.03+.20*q.w)+c*uCrack*rn.z*.02;float far=smoothstep(1.,3.2,uCrack);p+=(q.xyz*.75+(rn.yzw-.5)*1.1)*far*(.35+.8*q.w);n=normalize(c+cross(q.xyz,vec3(.3,.8,-.5))*uCrack*.10*q.w+(rn.yzw-.5)*far*.9);p+=uDrift;
  float o=D(id,0).w,b=clamp((uB*1.24-o)/.24,0.,1.);float g=1.-b;g=g*g*g;if(g>0.){p=mix(p,c*(1.45+1.3*rn.x*rn.x)+(rn.yzw-.5)*1.1,g);n=normalize(n+(rn.wyz-.5)*2.6*g);s=mix(1.,.8,g)*smoothstep(0.,.05,b);ro=(rn.z-.5)*4.*g;}}
 else if(f<2.5){float A=a.x+t*.045;n=vec3(cos(A),0.,sin(A));tt=vec3(sin(A),0.,-cos(A));p=n*1.3+vec3(0.,a.y,0.);s=a.z;ro=a.w;}
 else if(f<3.5){vec4 u=D(id,3),v=D(id,4);float A=u.w+t*.07;n=u.xyz*cos(A)+v.xyz*sin(A);tt=normalize(-u.xyz*sin(A)+v.xyz*cos(A));p=n*${SW.R};s=.46;ro=rn.x*6.;}
 else{vec4 q=D(id,6);vec3 m;p=oval(q.x,q.y+t*.05,n,m);tt=normalize(cross(m,n));p+=m*q.z;s=q.w*length(p)/${OV.p.toFixed(3)};ro=a.w;}
}`;

export function makePanels(uni, n) {
  const C = cells(n), N = C.length, R = rng(11), H = rng(8), data = new Float32Array(N * 7 * 4), put = (i, r, a) => data.set(a, (r * N + i) * 4), rnd = C.map(() => [R(), R(), R(), R()]);
  const gone = C.map(c => HOLES.some(([d, w]) => c.c.angleTo(d) < w * (.82 + .36 * H())));
  const w = Math.sqrt(4 * Math.PI / N / .866), open = HOLES[0][0];                                         // w: width of one plate
  const size = C.map(c => c.poly.reduce((a, q) => a + Math.hypot(q[0], q[1]), 0) / c.poly.length), mean = size.reduce((a, b) => a + b, 0) / N, even = i => mean / size[i] * (C[i].poly.length < 6 ? 1.06 : 1);
  const turn = c => { const q = c.poly[0]; return Math.PI / 2 - Math.atan2(q[1], q[0]); };                 // one corner points up
  const plates = Array.from({ length: 13 }, (_, i) => { const y = 1 - 2 * (i + .5) / 13, a = i * 2.39996 + R() * .7, q = Math.sqrt(1 - y * y); return { d: V(q * Math.cos(a), y, q * Math.sin(a)), r: R() }; });
  C.forEach((c, i) => { const o = gone[i] ? .78 + .22 * rnd[i][0] : .74 * (.5 + .5 * c.c.dot(open)) + (rnd[i][0] - .5) * .06; put(i, 0, [c.c.x, c.c.y, c.c.z, Math.max(0, o)]); put(i, 1, rnd[i]);
    let b = null, bd = -9; for (const p of plates) { const d = p.d.dot(c.c) + .05 * Math.sin(c.c.x * 9 + c.c.y * 7) + .05 * Math.sin(c.c.z * 11 - c.c.y * 5); if (d > bd) { bd = d; b = p; } } const lone = rnd[i][3] > .955; put(i, 5, [b.d.x, b.d.y, b.d.z, lone ? 2.6 : b.r]); });
  const byY = [...C.keys()].sort((a, b) => C[b].c.y - C[a].c.y), rows = Math.max(4, Math.round(Math.sqrt(N * .04))), per = Math.floor(N / rows), pitch = 2 * Math.PI * 1.3 / per;
  byY.slice(rows * per).forEach(i => put(i, 2, [0, 0, 0, 0])); for (let r = 0; r < rows; r++) byY.slice(r * per, (r + 1) * per).sort((a, b) => Math.atan2(C[a].c.z, C[a].c.x) - Math.atan2(C[b].c.z, C[b].c.x)).forEach((i, k) => put(i, 2, [-Math.PI + (k + (r % 2) / 2) / per * 2 * Math.PI, ((rows - 1) / 2 - r) * pitch * .866, pitch / w * even(i), turn(C[i])]));
  const mix = [...C.keys()].sort((a, b) => rnd[a][1] - rnd[b][1]), S = SW.circles, k = Math.ceil(N / S);
  mix.forEach((i, j) => { const o = j % S, y = 1 - (o + .5) / S * 1.0, a = o * 2.39996, q = Math.sqrt(1 - y * y), nn = V(q * Math.cos(a), y, q * Math.sin(a)), u = V(nn.z, 0, -nn.x).normalize(), v = nn.clone().cross(u); put(i, 3, [u.x, u.y, u.z, (Math.floor(j / S) + rnd[i][2] * .25) / k * 2 * Math.PI + o]); put(i, 4, [v.x, v.y, v.z, o]); });
  const half = Math.floor(N / 2), L = Math.floor(half / OV.rows), len = 2 * Math.PI * OV.p * (1 + .5 * OV.e ** 2), pw = len / L;
  mix.forEach((i, j) => { const o = j % 2, m = j >> 1, r = m % OV.rows, z = Math.floor(m / OV.rows); put(i, 6, [o, (z + (r % 2) / 2) / L * 2 * Math.PI, (r - (OV.rows - 1) / 2) * pw * .866, z < L ? pw / w * even(i) : 0]); });
  const tex = new THREE.DataTexture(data, N, 7, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true; uni.tD.value = tex; uni.uW.value = w;
  const P = [], E = [], I = [], v = (x, y, z, ex, ey, u, o, e, part, i) => { P.push(x, y, z); E.push(ex * o, ey * o, u, part + e * .5); I.push(i); };
  C.forEach((c, i) => { const m = c.poly.length; for (let a = 0; a < m; a++) { const p = c.poly[a], q = c.poly[(a + 1) % m]; let ex = q[1] - p[1], ey = p[0] - q[0]; const l = Math.hypot(ex, ey); ex /= l; ey /= l;
    for (let k = 0; k + 1 < PROF.length; k++) { const [s0, h0] = PROF[k], [s1, h1] = PROF[k + 1], ds = (s1 - s0) * w * .5, dh = (h1 - h0) * T, d = Math.hypot(ds, dh), u = ds / d, o = -dh / d, z0 = h0 * T, z1 = h1 * T, A = () => v(p[0] * s0, p[1] * s0, z0, ex, ey, u, o, s0, k, i), B = () => v(p[0] * s1, p[1] * s1, z1, ex, ey, u, o, s1, k, i), D = () => v(q[0] * s1, q[1] * s1, z1, ex, ey, u, o, s1, k, i), F = () => v(q[0] * s0, q[1] * s0, z0, ex, ey, u, o, s0, k, i);
      if (s1 > 0) { A(); B(); D(); } if (s0 > 0) { A(); D(); F(); } } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(E, 4)); g.setAttribute('aI', new THREE.Float32BufferAttribute(I, 1));
  const mat = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: `precision highp float;precision highp sampler2D;attribute vec4 aE;attribute float aI;${FORM}
varying vec3 vN,vP;varying vec2 vQ,vS;varying vec3 vE;varying vec4 vR;varying float vK;
void main(){vec4 c0=D(aI,0),rn=D(aI,1);vec3 pa,na,ta,pb,nb,tb;float sa,sb,ra,rb;form(uFa,aI,c0.xyz,rn,pa,na,ta,sa,ra);form(uFb,aI,c0.xyz,rn,pb,nb,tb,sb,rb);
float m=clamp(uM*1.55-rn.y*.55,0.,1.);m=m*m*(3.-2.*m);
vec3 p=mix(pa,pb,m);float L=length(p);p*=mix(length(pa),length(pb),m)/max(L,.05);
vec3 n=normalize(mix(na,nb,m)+vec3(1e-4)),T=mix(ta,tb,m);T=normalize(T-n*dot(T,n)+vec3(1e-5));float s=mix(sa,sb,m),ro=mix(ra,rb,m);float wob=sin(m*3.14159);
ro+=wob*(rn.z-.5)*5.;n=normalize(n+(rn.wzy-.5)*wob*1.6);T=normalize(T-n*dot(T,n));
s*=1.-smoothstep(rn.w-.06,rn.w+.06,uDust*1.12-.06);
vec3 B=cross(n,T);float cr=cos(ro),sr=sin(ro);mat2 M=mat2(cr,sr,-sr,cr);vec2 q=M*position.xy*s,ed=M*aE.xy;float k=min(aE.w-floor(aE.w)<.001&&aE.w>5.4?0.:fract(aE.w)*2.,1.);
vec3 P=p+T*q.x+B*q.y+n*position.z*s;vP=P;vN=T*ed.x+B*ed.y+n*aE.z;vQ=position.xy;vE=vec3(k,floor(aE.w+.001),position.z/${T});vR=rn;vS=vec2(mix(uFa>3.5?1.:0.,uFb>3.5?1.:0.,m),D(aI,6).x);vK=uM*step(2.5,uFb)*step(uFb,3.5)+(1.-uM)*step(2.5,uFa)*step(uFa,3.5);
gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    fragmentShader: `precision highp float;varying vec3 vN,vP;varying vec2 vQ,vS;varying vec3 vE;varying vec4 vR;varying float vK;uniform sampler2D tN;uniform float uStar,uKey,uHeat,uIR,uFill;uniform vec3 uK1,uK2;
float ln(float x,float w){float f=fwidth(x),d=abs(fract(x-.5)-.5);return (1.-smoothstep(w,w+f*1.2,d))*clamp(w*2.5/max(f,1e-5),0.,1.);}
void main(){float part=floor(vE.y+.5),e=vE.x;vec3 n=normalize(vN),v=normalize(cameraPosition-vP),S=-normalize(vP);float d=length(vP),R2=d*d;if(d<.232)discard;
vec4 nz=texture2D(tN,vQ*3.6+vR.x*7.),nf=texture2D(tN,vQ*16.+vR.x*3.);
float al=.030+.040*vR.x*vR.x+.040*(nz.r-.5),ro=.36+.26*nz.b-.10*vR.z;vec3 base=mix(vec3(.96,.96,1.),vec3(1.05,.95,.86),vR.z*.7);float gr=0.;
if(part<.5){vec2 g=vQ*53.;gr=max(ln(g.x*.866+g.y*.5,.03),max(ln(g.x*.866-g.y*.5,.03),ln(g.y,.03)));al*=.62+.25*nf.b;al+=gr*.10;ro+=.1;}else if(part>1.5&&part<2.5)al*=1.25+.5*nf.g;
vec3 tint=mix(vec3(1.,.44,.16),vec3(.36,.24,.98),vS.y);float w=vS.x;bool back=part>4.5;
vec3 body=mix(base*al*1.7,tint*(.30+.5*al),w),col=vec3(0.);
for(int i=0;i<2;i++){vec3 l=i==0?uK1:uK2;float lc=i==0?1.:.30;vec3 h=normalize(l+v);float nl=max(dot(n,l),0.),nh=max(dot(n,h),0.),a2=ro*ro*ro*ro,dd=nh*nh*(a2-1.)+1.,sp=a2/(3.14*dd*dd)*.25,fr=.06+.94*pow(1.-max(dot(n,v),0.),5.);
 col+=uKey*lc*(i==0?vec3(.97,.98,1.04):vec3(1.1,.9,.7))*(body*nl+mix(base,tint*1.5,w)*sp*nl*(.20+fr)*1.55);}
float ls=max(dot(n,S),0.);vec3 warm=vec3(1.,.80,.55);
if(back){float ribs=smoothstep(.90,.97,e),n1=texture2D(tN,vQ*4.6+vR.x*5.).r;vec3 b=mix(vec3(1.,.74,.44),mix(vec3(1.),tint,.75)*1.25,w)*(.58+.30*(vR.x-.5)+.34*(n1-.5))*(1.-.75*ribs)*mix(1.,.45+.95*pow(max(dot(v,S),0.),1.6),(1.-w)*(1.-vK));
 col+=b*uStar*.115*(ls*.85+.15)*mix(1.,1.5,max(vK,w))/(R2);}
else{col+=mix(warm,tint*1.6,w)*uStar*.125*ls*(.62+3.*al)/R2;if(part>3.5&&part<4.5)col+=mix(warm,tint*1.5,w)*uStar*.028*smoothstep(-.4,.2,dot(n,S))*(1.2-vE.z*.5)/R2;}
col+=w*tint*uFill*(.10+.22*max(dot(n,v),0.))*(back?.3:1.)*(part<.5?.8+gr:1.);
float he=smoothstep(.80,.33,d)*uHeat;col=mix(col,vec3(5.,1.15,.20)*(.3+1.1*nz.r)*(.4+.6*vR.y),clamp(he,0.,1.)*.92);
if(uIR>0.)col+=uIR*vec3(1.25,.20,.035)*(.34+.5*vR.y+.5*(nz.r-.5))*(.35+.65*max(dot(n,v),0.))*(part<.5?.8+.9*gr:part<1.5?.5:1.25);
gl_FragColor=vec4(clamp(col,0.,25.),1.);}`, side: THREE.FrontSide });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; return { mesh, N, w };
}
