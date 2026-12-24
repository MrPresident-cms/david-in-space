// Shared tools for the spacecraft models: small geometry kit, one "uber" material, local lighting.
//
// Everything in a craft lives in the craft's own frame (metres). The material knows that frame, so it can
// work out things three.js does not: the shadow of the 700 m film (with the Sun's real angular size),
// the work lights bolted to the hardware, and a faint local environment to reflect.
import * as THREE from '../vendor/three.module.min.js';

export const SUN_ANG = 0.00465;            // Sun's angular radius at 1 AU, rad
export const MAX_LAMPS = 7;

/* ---------- colours (linear) ---------- */
export const lin = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
export const PAL = {
  white: lin('#e9e8e3'), offwhite: lin('#d6d4cc'), grey: lin('#8d9196'), dark: lin('#2a2d31'), black: lin('#0e0f11'),
  steel: lin('#b9bcc0'), alu: lin('#cfd2d6'), gold: lin('#e0a83a'), carbon: lin('#1b1d20'), red: lin('#b3201c'),
  yellow: lin('#e0a713'), blue: lin('#23406e'), orange: lin('#d9691e'), film: lin('#0a1026'),
};
export const style = (color, rough = 0.6, metal = 0, kind = 0, emit = 0) => ({ color, rough, metal, kind, emit });
export const S = {
  white: style(PAL.white, .55), hull: style(PAL.white, .5, 0, 2), mli: style(PAL.offwhite, .42, .15, 1), gold: style(PAL.gold, .3, .95, 1),
  steel: style(PAL.steel, .32, .95, 4), alu: style(PAL.alu, .4, .9, 4), dark: style(PAL.dark, .6, .2), black: style(PAL.black, .75),
  carbon: style(PAL.carbon, .45, .1), rad: style(PAL.white, .35, 0, 3), yellow: style(PAL.yellow, .5), red: style(PAL.red, .5),
  grey: style(PAL.grey, .55, .3), titan: style(lin('#77736c'), .38, .9, 4),
};
// surface kinds: 0 plain, 1 crinkled insulation blanket, 2 hull panels, 3 radiator, 4 brushed metal,
// 5 cloth / padded lining, 6 lit window, 7 Hall thruster face, 8 stack of folded film

/* ---------- geometry kit: plain arrays {p,n,u,i} ---------- */
const G = () => ({ p: [], n: [], u: [], i: [] });
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function quad(g, a, b, c, d, n) {            // a,b,c,d around the face; flips itself to agree with n
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const s = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] >= 0, k = g.p.length / 3;
  const w = Math.hypot(...e1), h = Math.hypot(...e2);
  g.p.push(...a, ...b, ...c, ...d); g.n.push(...n, ...n, ...n, ...n);
  g.u.push(-w / 2, -h / 2, w / 2, -h / 2, w / 2, h / 2, -w / 2, h / 2);
  s ? g.i.push(k, k + 1, k + 2, k, k + 2, k + 3) : g.i.push(k, k + 2, k + 1, k, k + 3, k + 2);
}
export function box(w, h, d, b = Math.min(w, h, d) * .06) {   // box with small chamfers so edges catch light
  const g = G(), H = [w / 2, h / 2, d / 2]; b = Math.min(b, H[0] * .9, H[1] * .9, H[2] * .9);
  const at = (ax, s) => s.map((v, k) => v * (k === ax ? H[k] : H[k] - b));
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
    const o = [(ax + 1) % 3, (ax + 2) % 3], c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => { const v = [0, 0, 0]; v[ax] = s; v[o[0]] = p; v[o[1]] = q; return at(ax, v); });
    const n = [0, 0, 0]; n[ax] = s; quad(g, ...c, n);
  }
  const r = Math.SQRT1_2;
  for (let ax = 0; ax < 3; ax++) { const a = (ax + 1) % 3, c = (ax + 2) % 3;
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      const v = e => { const q = [0, 0, 0]; q[ax] = e; q[a] = s; q[c] = t; return q; }, n = [0, 0, 0]; n[a] = s * r; n[c] = t * r;
      quad(g, at(a, v(-1)), at(a, v(1)), at(c, v(1)), at(c, v(-1)), n);
    } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    const s = [x, y, z], n = s.map(v => v * .57735), k = g.p.length / 3;
    g.p.push(...at(0, s), ...at(1, s), ...at(2, s)); g.n.push(...n, ...n, ...n); g.u.push(0, 0, 0, 0, 0, 0);
    x * y * z > 0 ? g.i.push(k, k + 1, k + 2) : g.i.push(k, k + 2, k + 1);
  }
  return g;
}
// Surface of revolution about Z. profile = [[r,z],...] with z rising along an outer wall. smooth: round normals.
export function lathe(profile, seg = 32, { smooth = false, a0 = 0, a1 = Math.PI * 2, flat = false } = {}) {
  const g = G(); let arc = 0;
  const nn = []; for (let j = 0; j < profile.length - 1; j++) { const dr = profile[j + 1][0] - profile[j][0], dz = profile[j + 1][1] - profile[j][1], l = Math.hypot(dr, dz) || 1; nn.push([dz / l, -dr / l]); }
  const rm = Math.max(...profile.map(p => p[0]));
  for (let j = 0; j < profile.length - 1; j++) {
    const [r0, z0] = profile[j], [r1, z1] = profile[j + 1], len = Math.hypot(r1 - r0, z1 - z0);
    const avg = (a, b) => { if (!smooth || !a || !b) return b || a; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    const na = avg(nn[j - 1], nn[j]), nb = smooth ? avg(nn[j + 1], nn[j]) : nn[j], n0 = smooth ? na : nn[j];
    for (let s = 0; s < seg; s++) {
      const f0 = a0 + (a1 - a0) * s / seg, f1 = a0 + (a1 - a0) * (s + 1) / seg, fm = (f0 + f1) / 2, k = g.p.length / 3;
      const P = (r, f, z) => g.p.push(r * Math.cos(f), r * Math.sin(f), z), N = (n, f) => g.n.push(n[0] * Math.cos(f), n[0] * Math.sin(f), n[1]);
      P(r0, f0, z0); P(r0, f1, z0); P(r1, f1, z1); P(r1, f0, z1);
      N(n0, flat ? fm : f0); N(n0, flat ? fm : f1); N(nb, flat ? fm : f1); N(nb, flat ? fm : f0);
      g.u.push(f0 * rm, arc, f1 * rm, arc, f1 * rm, arc + len, f0 * rm, arc + len);
      if (r0 > 1e-6) g.i.push(k, k + 1, k + 2); if (r1 > 1e-6) g.i.push(k, k + 2, k + 3);
    }
    arc += len;
  }
  return g;
}
export const cyl = (r0, r1, z0, z1, seg = 24, caps = true, bev = 0) => {
  const b = bev, p = [];
  if (caps) p.push([0, z0]); if (b) p.push([r0 - b, z0], [r0, z0 + b], [r1, z1 - b], [r1 - b, z1]); else p.push([r0, z0], [r1, z1]); if (caps) p.push([0, z1]);
  return lathe(p, seg);
};
export const torus = (R, r, z = 0, seg = 40, sides = 8) => { const p = []; for (let i = 0; i <= sides; i++) { const a = -i / sides * Math.PI * 2; p.push([R + r * Math.cos(-a), z + r * Math.sin(-a)]); } return lathe(p, seg, { smooth: true }); };
export const sphere = (r, seg = 20, rows = 12, t0 = -Math.PI / 2, t1 = Math.PI / 2) => { const p = []; for (let i = 0; i <= rows; i++) { const t = t0 + (t1 - t0) * i / rows; p.push([Math.max(0, r * Math.cos(t)), r * Math.sin(t)]); } return lathe(p, seg, { smooth: true }); };
export function tube(A, B, r, seg = 6, r2 = r) {
  const a = V(...A), b = V(...B), L = a.distanceTo(b), g = lathe([[r, 0], [r2, L]], seg, { smooth: true });
  return xf(g, new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), b.sub(a).normalize()), V(1, 1, 1)));
}
export function pipe(pts, r, seg = 6, bend = 6) {        // round tube along a smoothed path
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), n = (pts.length - 1) * bend, q = c.getPoints(n), g = G();
  const fr = c.computeFrenetFrames(n, false);
  q.forEach((o, i) => { for (let s = 0; s <= seg; s++) { const a = s / seg * Math.PI * 2, d = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a));
    g.p.push(o.x + d.x * r, o.y + d.y * r, o.z + d.z * r); g.n.push(d.x, d.y, d.z); g.u.push(s / seg * r * 6.28, i * .1); } });
  for (let i = 0; i < n; i++) for (let s = 0; s < seg; s++) { const k = i * (seg + 1) + s, m = k + seg + 1; g.i.push(k, k + 1, m + 1, k, m + 1, m); }
  return g;
}
export function poly(pts, n) {                            // flat convex polygon, uv in metres in its own plane
  const g = G(), N = V(...n), X = V(...pts[1]).sub(V(...pts[0])).normalize(), Y = N.clone().cross(X), c = V(0, 0, 0); pts.forEach(p => c.add(V(...p))); c.multiplyScalar(1 / pts.length);
  pts.forEach(p => { const d = V(...p).sub(c); g.p.push(...p); g.n.push(...n); g.u.push(d.dot(X), d.dot(Y)); });
  const cr = V(...pts[1]).sub(V(...pts[0])).cross(V(...pts[2]).sub(V(...pts[0]))), s = cr.dot(N) > 0;
  for (let i = 1; i < pts.length - 1; i++) s ? g.i.push(0, i, i + 1) : g.i.push(0, i + 1, i); return g;
}
export function prism(pts, z0, z1) {                      // straight extrusion of a convex outline [[x,y],...] (counter-clockwise)
  const g = G(), n = pts.length;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); quad(g, [...a, z0], [...b, z0], [...b, z1], [...a, z1], [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0]); }
  for (const [z, s] of [[z0, -1], [z1, 1]]) { const c = poly(pts.map(p => [...p, z]), [0, 0, s]), k = g.p.length / 3; g.p.push(...c.p); g.n.push(...c.n); g.u.push(...c.u); g.i.push(...c.i.map(v => v + k)); }
  return g;
}
export function xf(g, m) {
  const nm = new THREE.Matrix3().getNormalMatrix(m), v = V(0, 0, 0), fl = m.determinant() < 0, o = { p: [], n: [], u: g.u.slice(), i: g.i.slice() };
  for (let k = 0; k < g.p.length; k += 3) { v.set(g.p[k], g.p[k + 1], g.p[k + 2]).applyMatrix4(m); o.p.push(v.x, v.y, v.z); v.set(g.n[k], g.n[k + 1], g.n[k + 2]).applyMatrix3(nm).normalize(); o.n.push(v.x, v.y, v.z); }
  if (fl) for (let k = 0; k < o.i.length; k += 3) { const t = o.i[k]; o.i[k] = o.i[k + 1]; o.i[k + 1] = t; }
  return o;
}
export const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'ZYX')), Array.isArray(s) ? V(...s) : V(s, s, s));
export const basis = (o, x, y, z) => new THREE.Matrix4().makeBasis(V(...x), V(...y), V(...z)).setPosition(...o);
export const mul = (...ms) => ms.reduce((a, b) => a.clone().multiply(b));

// Collects parts and turns them into ONE mesh with per-vertex surface data.
export class Builder {
  constructor(base = new THREE.Matrix4()) { this.base = base; this.P = []; this.N = []; this.U = []; this.C = []; this.Q = []; this.I = []; }
  add(g, st, m = null) {
    const f = m ? mul(this.base, m) : this.base, o = xf(g, f), k = this.P.length / 3, c = st.color;
    for (const a of o.p) this.P.push(a); for (const a of o.n) this.N.push(a); for (const a of o.u) this.U.push(a);
    for (let i = 0; i < o.p.length / 3; i++) { this.C.push(c[0], c[1], c[2]); this.Q.push(st.rough, st.metal, st.emit || 0, st.kind || 0); }
    for (const a of o.i) this.I.push(a + k); return this;
  }
  rail(A, B, up, st = S.yellow, r = .016, h = .075) {       // hand rail with two standoffs
    const a = V(...A), b = V(...B), u = V(...up).normalize().multiplyScalar(h), d = b.clone().sub(a).normalize(), e = a.clone().addScaledVector(d, .04), f = b.clone().addScaledVector(d, -.04);
    const t = v => v.toArray();
    this.add(tube(t(a.clone().add(u)), t(b.clone().add(u)), r, 8), st); this.add(tube(t(e), t(e.clone().add(u)), r * .8, 6), S.alu); this.add(tube(t(f), t(f.clone().add(u)), r * .8, 6), S.alu);
    return this.add(sphere(r, 8, 6), st, M(...t(a.add(u)))).add(sphere(r, 8, 6), st, M(...t(b.add(u))));
  }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s));
    f('position', this.P, 3); f('normal', this.N, 3); f('uv', this.U, 2); f('color', this.C, 3); f('aSurf', this.Q, 4);
    g.setIndex(this.P.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.I), 1) : new THREE.BufferAttribute(new Uint16Array(this.I), 1));
    return g;
  }
  mesh(mat, name = '') { const m = new THREE.Mesh(this.geometry(), mat); m.name = name; return m; }
}

/* ---------- lighting state shared by every material of one craft ---------- */
export function makeLighting({ mode = 0, pre = null, share = {} } = {}) {
  const v3 = () => new THREE.Vector3();
  const L = {
    uRootInv: { value: new THREE.Matrix4() }, uL2V: { value: new THREE.Matrix3() }, uSunL: { value: V(0, 0, 1) },
    uMode: { value: mode },                       // 0 open space, 1 behind a film, 2 inside the control room
    uFilmHalf: { value: 0 },                      // how far the film reaches from the centre, m (0 = none)
    uLampPos: { value: Array.from({ length: MAX_LAMPS }, v3) }, uLampDir: { value: Array.from({ length: MAX_LAMPS }, v3) },
    uLampCol: { value: Array.from({ length: MAX_LAMPS }, v3) }, uLampCone: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector2(-2, -1.5)) },
    uGain: { value: 1 }, uFillUp: { value: V(.014, .015, .018) }, uFillDn: { value: V(.009, .010, .013) },
    uPx: { value: 1e-3 }, uTime: { value: 0 }, uThrust: { value: 0 }, uBounce: { value: 0 }, ...share,
  };
  const preInv = pre ? pre.clone().invert() : null;    // pre: maps the object's own frame into the frame the lamps are given in
  const wi = new THREE.Matrix4(), mv = new THREE.Matrix4(); let root = null, last = -1;
  L.root = r => { root = r; };
  // Called by each mesh just before it is drawn: keeps the craft frame in step with wherever the engine put it.
  L.hook = (renderer, scene, camera) => {
    const f = renderer.info.render.frame + camera.id * 1e-4; if (!root) return; if (f === last && L._cam === camera) return; last = f; L._cam = camera;
    wi.copy(root.matrixWorld).invert(); if (pre) wi.premultiply(pre); L.uRootInv.value.copy(wi); mv.multiplyMatrices(camera.matrixWorldInverse, root.matrixWorld); if (pre) mv.multiply(preInv); L.uL2V.value.setFromMatrix4(mv);
  };
  L.lamp = (i, pos, dir, col, power, inner = -2, outer = -1.5) => { L.uLampPos.value[i].set(...pos); L.uLampDir.value[i].set(...dir).normalize(); L.uLampCol.value[i].set(col[0] * power, col[1] * power, col[2] * power); L.uLampCone.value[i].set(inner, outer); };
  L.attach = obj => obj.traverse(o => { if (o.isMesh) { o.onBeforeRender = L.hook; } });
  L.tick = (ctx, sun) => { if (ctx) { const p = ctx.camera?.projectionMatrix?.elements?.[5] || 2; L.uPx.value = 2 / (p * (ctx.height || 900)); L.uTime.value = (ctx.now || 0) % 3600; } if (sun) { const s = sun.isVector3 ? sun : V(...sun); if (s.lengthSq() > 0) L.uSunL.value.copy(s).normalize(); } };
  return L;
}
const U_NAMES = ['uRootInv', 'uL2V', 'uSunL', 'uMode', 'uFilmHalf', 'uLampPos', 'uLampDir', 'uLampCol', 'uLampCone', 'uGain', 'uFillUp', 'uFillDn', 'uPx', 'uTime', 'uThrust', 'uBounce'];
// Hands one craft's moving lamps (slots from..to) to every neighbour drawn in the same frame, so a lamp on one lights the other.
export function shareLamps(L, root, from, to) { for (const c of root.parent?.children || []) { const o = c.userData.lighting; if (!o || o === L || o.uMode.value !== 1) continue; o.uSunL.value.copy(L.uSunL.value); for (let i = from; i <= to; i++) { o.uLampPos.value[i].copy(L.uLampPos.value[i]); o.uLampDir.value[i].copy(L.uLampDir.value[i]); o.uLampCol.value[i].copy(L.uLampCol.value[i]).multiplyScalar(root.visible ? 1 : 0); o.uLampCone.value[i].copy(L.uLampCone.value[i]); } } }
export const lightUniforms = L => Object.fromEntries(U_NAMES.map(n => [n, L[n]]));

export const GLSL_NOISE = /* glsl */`
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec4 noised(vec3 x){ vec3 i=floor(x),f=fract(x),u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);
  float a=h31(i),b=h31(i+vec3(1,0,0)),c=h31(i+vec3(0,1,0)),d=h31(i+vec3(1,1,0)),e=h31(i+vec3(0,0,1)),g=h31(i+vec3(1,0,1)),h=h31(i+vec3(0,1,1)),k=h31(i+vec3(1,1,1));
  float k0=a,k1=b-a,k2=c-a,k3=e-a,k4=a-b-c+d,k5=a-c-e+h,k6=a-b-e+g,k7=-a+b+c-d+e-g-h+k;
  return vec4(-1.+2.*(k0+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z),
   2.*du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y)); }
// Exact box-filtered coverage of lines (width w, spacing p) under a pixel of width dx. Tends to w/p far away: no moire.
float lineI(float t,float p,float w){ float n=floor(t/p+.5); return n*w+clamp(t-n*p,-.5*w,.5*w); }
float lineAA(float x,float dx,float p,float w){ dx=max(dx,1e-4); if(dx>p*.75) return w/p; return mix(clamp((lineI(x+.5*dx,p,w)-lineI(x-.5*dx,p,w))/dx,0.,1.),w/p,smoothstep(.28*p,.7*p,dx)); }
`;
export const GLSL_LOCAL = /* glsl */`
uniform mat3 uL2V; uniform vec3 uSunL; uniform int uMode; uniform float uFilmHalf,uGain,uPx,uTime,uThrust,uBounce;
uniform vec3 uFillUp,uFillDn; uniform vec3 uLampPos[${MAX_LAMPS}],uLampDir[${MAX_LAMPS}],uLampCol[${MAX_LAMPS}]; uniform vec2 uLampCone[${MAX_LAMPS}];
// Share of the Sun's disc seen from p (craft frame). The film is a 700 m square with 2 m gaps along the booms and around the hub.
float filmVis(vec3 p){
  if(uFilmHalf<=5.6) return (p.z<-2.9&&uSunL.z>.2&&length(p.xy-uSunL.xy*p.z/uSunL.z)<3.6)?0.:1.;
  if(uSunL.z<=1e-3||p.z>=0.) return 1.; float t=-p.z/uSunL.z; vec2 q=abs(p.xy+uSunL.xy*t); float a=max(q.x,q.y),b=min(q.x,q.y),s=${SUN_ANG}*t+.006;
  float c=smoothstep(-s,s,uFilmHalf-a)*smoothstep(-s,s,(a-b)*.70711-1.)*smoothstep(-s,s,a-5.5);
  if(p.z<-2.9){ float o=max(a,(a+b)*.70711); c=max(c,1.-smoothstep(3.5-s,3.5+s,o)); }
  return 1.-c; }
float sunVis(vec3 p){ return uMode==0?1.:uMode==1?filmVis(p):0.; }      // mode 2 is a closed room on Earth
// What the craft can see around itself: dark space, the film's back (above) and its glow, faint light from below.
vec3 localEnv(vec3 p,vec3 d,float r){
  if(uMode==2){ // room: dim warm ceiling, dark floor, blue light from the wall display on the -Z side
    vec3 c=mix(vec3(.022,.021,.024),vec3(.115,.090,.068),smoothstep(-.6,1.,d.y)); float w=smoothstep(.25-r*.5,.75+r*.25,-d.z)*smoothstep(-.45,.15,d.y+r*.3)*smoothstep(.75+r*.3,.35,d.y); c+=vec3(.045,.078,.125)*w*(1.4-.8*r);
    c+=vec3(.5,.38,.25)*(1.-r)*smoothstep(.03+r*.2,0.,abs(fract(d.x/max(d.y,.05)*1.1)-.5)-.44+r*.1)*smoothstep(.35,.7,d.y)*.35; return c*uGain; }
  float k=smoothstep(-.25-r*.6,.25+r*.6,d.z); vec3 c=mix(uFillDn,uFillUp,k);
  if(uMode==1){ c+=uGain*uBounce*vec3(.05,.052,.055)*smoothstep(.1,1.,d.z)*step(p.z,0.); c+=uGain*uBounce*vec3(.02,.021,.024)*smoothstep(.2+r,0.,abs(d.z+.15)); }
  return c; }
`;

/* ---------- the material ---------- */
export function craftMaterial(L, { side = THREE.FrontSide, wire = false, transparent = false, map = null, cut = null, name = '' , extraVertex = null, extraUniforms = null, body = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, vertexColors: !map, side, transparent: transparent || wire, map, dithering: false });
  if (map) { m.roughness = .55; m.metalness = 0; m.depthWrite = false; }
  m.toneMapped = false; m.name = name;
  m.onBeforeCompile = sh => {
    for (const n of U_NAMES) sh.uniforms[n] = L[n];
    if (extraUniforms) Object.assign(sh.uniforms, extraUniforms);
    const surf = !map;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      uniform mat4 uRootInv; ${wire ? 'uniform float uPx; attribute float aRad; varying float vCov;' : ''} varying vec3 vLoc; varying vec3 vPart; varying vec2 vM; ${surf ? 'attribute vec4 aSurf; varying vec4 vSurf;' : ''} ${body ? 'uniform float uTime;' : ''} ${extraVertex?.head || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${body ? `transformed += objectNormal * .0035 * sin(uTime*1.45) * smoothstep(1.02,1.24,position.y)*smoothstep(1.46,1.34,position.y)*smoothstep(.2,.1,abs(position.x));` : ''}
      ${extraVertex?.body || ''}
      ${wire ? `{ vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          q=instanceMatrix*q;
        #endif
        float d=-(modelViewMatrix*q).z, r=max(aRad,.62*uPx*max(d,.01)); vCov=aRad/r; transformed+=objectNormal*r; ${extraVertex?.wire || ''} }` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          q=instanceMatrix*q;
        #endif
        vLoc=(uRootInv*modelMatrix*q).xyz; } vPart=position; vM=uv; ${surf ? 'vSurf=aSurf;' : ''}`);
    let f = sh.fragmentShader;
    f = f.replace('#include <common>', `#include <common>
      uniform mat3 normalMatrix; uniform mat4 uRootInv; varying vec3 vLoc; varying vec3 vPart; varying vec2 vM; ${surf ? 'varying vec4 vSurf;' : ''} ${wire ? 'varying float vCov;' : ''} vec3 gPat; float gAlpha=1.; float gRough, gMetal; vec3 gBump; vec3 gEmit;
      ${body === 1 ? 'uniform sampler2D uTag;' : ''}
      ${GLSL_NOISE}${GLSL_LOCAL}
      ${surf ? PATTERN : ''}`);
    f = f.replace('#include <color_fragment>', `#include <color_fragment>
      ${cut || ''}
      gBump=vec3(0.); gEmit=vec3(0.); gPat=vec3(1.); gRough=${surf ? 'vSurf.x' : 'roughness'}; gMetal=${surf ? 'vSurf.y' : 'metalness'};
      ${surf ? 'surfPattern(diffuseColor.rgb);' : ''} ${body ? BODY[body] : ''} diffuseColor.rgb*=gPat; diffuseColor.a*=gAlpha; ${wire ? 'diffuseColor.a*=vCov;' : ''}`);
    f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;');
    f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal=normalize(normal-normalMatrix*(gBump-dot(gBump,transpose(normalMatrix)*normal)*(transpose(normalMatrix)*normal))*${side === THREE.BackSide ? '1.' : '1.'});`);
    f = f.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gEmit;');
    f = f.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=sunVis(vLoc);') + `
      { vec3 nL=normalize(transpose(uL2V)*normal), vL=normalize(transpose(uL2V)*geometryViewDir);
        for(int i=0;i<${MAX_LAMPS};i++){ vec3 c=uLampCol[i]; if(c.x+c.y+c.z<=0.) continue; vec3 d=uLampPos[i]-vLoc; float r2=dot(d,d); d/=sqrt(r2); float cs=dot(-d,uLampDir[i]);
          float k=smoothstep(uLampCone[i].y,uLampCone[i].x,cs)/max(r2,.02); if(k<=0.) continue;
          directLight.direction=normalize(uL2V*d); directLight.color=c*k*uGain; directLight.visible=true;
          RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); }
        vec3 rL=reflect(-vL,nL); float nv=clamp(dot(nL,vL),0.,1.); float ro=material.roughness;
        reflectedLight.indirectDiffuse+=material.diffuseColor*localEnv(vLoc,nL,1.);
        vec3 F=material.specularColor+(max(vec3(1.-ro),material.specularColor)-material.specularColor)*pow(1.-nv,5.);
        reflectedLight.indirectSpecular+=F*localEnv(vLoc,rL,ro); }`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => `craft|${wire}|${!!map}|${cut || ''}|${side}|${extraVertex?.key || ''}|${body}`;
  return m;
}

// Fine surface detail. vM is in metres. Every pattern is filtered by pixel size.
const PATTERN = /* glsl */`
void surfPattern(vec3 base){
  int k=int(vSurf.w+.5); vec2 fw=max(fwidth(vM),vec2(1e-5)); float px=max(length(dFdx(vPart)),length(dFdy(vPart)))+1e-5;
  gEmit=base*vSurf.z*uGain;
  if(k==1){ // insulation blanket: crinkles plus stitched seams
    float a1=1.-smoothstep(.05,.22,px),a2=1.-smoothstep(.015,.07,px); vec3 g=vec3(0.);
    if(a1>0.){ vec4 n=noised(vPart*2.6+vec3(3.1,7.7,1.3)); vec4 m=noised(vPart*6.3+n.yzw*.25); g+=a1*(n.yzw*.055*sign(n.x)+m.yzw*.06*sign(m.x)); }
    if(a2>0.){ vec4 n=noised(vPart*19.); g+=a2*n.yzw*.035; }
    gBump=g; float s=max(lineAA(vM.x,fw.x,1.25,.022),lineAA(vM.y,fw.y,1.25,.022)); gPat*=1.-.35*s; gRough=clamp(gRough+.12*(1.-a1)+.2*s,0.,1.);
  } else if(k==2){ // hull: staggered panels, thin gaps, fasteners
    vec2 P=vec2(1.5708,1.0); vec2 q=vM; float row=floor(q.y/P.y+.5); q.x+=mod(row,2.)*P.x*.5; float w=.012;
    float l=max(lineAA(q.x,fw.x,P.x,w),lineAA(q.y+P.y*.5,fw.y,P.y,w)); vec2 id=vec2(floor(q.x/P.x+.5),row); float far=smoothstep(.15,.8,max(fw.x,fw.y));
    float t=mix(h21(id+17.),.5,far); gPat*=.93+.1*t; gPat*=1.-.72*l; gRough+=(t-.5)*.16;
    float rv=1.-smoothstep(.004,.012,max(fw.x,fw.y)); if(rv>0.){ vec2 e=abs(fract(q/P)-.5)*P; vec2 c=vec2(P.x*.5-(abs(fract(q.x/P.x)-.5)*P.x),0.); vec2 r=vec2(abs(abs(fract(q.x/P.x+.5)-.5)*P.x-P.x*.5+.045),abs(fract(q.y/.125)-.5)*.125); float d=length(r); gPat*=1.-.45*rv*(1.-smoothstep(.006,.010,d)); }
    vec4 n=noised(vPart*vec3(1.7)); gPat*=1.+.035*n.x; gBump=n.yzw*.006;
  } else if(k==3){ // radiator: coolant tubes under white paint
    float l=lineAA(vM.x,fw.x,.25,.02),b=lineAA(vM.y,fw.y,1.5,.03); gPat*=1.-.22*l-.4*b;
  } else if(k==4){ float a=1.-smoothstep(.002,.02,px); vec4 n=noised(vPart*vec3(2.3)),m=noised(vPart*vec3(5.1)+4.); gRough=clamp(gRough+.05*n.x+.03*m.x,.08,1.); gPat*=1.+.025*n.x+.015*m.x; 
  } else if(k==5){ // padded cloth lining
    float s=max(lineAA(vM.x,fw.x,.62,.012),lineAA(vM.y,fw.y,.62,.012)); float a=1.-smoothstep(.01,.06,max(fw.x,fw.y)); vec2 c=abs(fract(vM/.62)-.5)*2.; 
    gPat*=(1.-.45*s)*mix(.95,1.-.22*pow(max(1.-c.x,1.-c.y),6.),a); vec4 n=noised(vPart*vec3(5.)); gPat*=1.+.04*n.x; gBump=n.yzw*.012;
  } else if(k==6){ // window: look a little way into a lit room
    vec3 v=normalize(vLoc-(uRootInv*vec4(cameraPosition,1.)).xyz); vec2 q=vM+vec2(v.x*v.y,v.z)*.55; float s=smoothstep(.02,.0,abs(fract(q.y*1.7)-.5)-.38); float r=length(vM);
    float lamp=smoothstep(.10,.0,abs(q.y-.14)); vec3 room=mix(vec3(.55,.32,.15),vec3(1.,.72,.42),smoothstep(-.3,.35,q.y))*(.55+.45*h21(floor(q*vec2(3.1,5.)))*s)+lamp*vec3(1.6,1.35,1.);
    gEmit=room*vSurf.z*uGain*(1.-.35*smoothstep(.0,.35,r)); gPat*=0.02; gRough=.06; gMetal=0.;
  } else if(k==7){ // Hall thruster: ceramic ring channel round a magnet core, uv centred on the unit
    float r=length(vM),e=max(fw.x,fw.y)*.7+.002; float ch=smoothstep(.118-e,.118+e,r)*(1.-smoothstep(.186-e,.186+e,r)); float core=1.-smoothstep(.030-e,.030+e,r);
    gPat*=mix(1.,.25,ch); gPat*=1.-.4*core; gRough=mix(gRough,.9,ch); gMetal*=1.-ch; float ring=exp(-pow((r-.152)/.030,2.));
    gEmit+=uThrust*uGain*(vec3(.42,.40,1.)*ring*1.1+vec3(1.,.72,.55)*core*.7+vec3(.18,.17,.6)*exp(-r*r*30.)*.12);
  } else if(k==8){ // folded film, edge on: blue-black and silver layers
    float l=lineAA(vM.x,fw.x,.05,.012),c=lineAA(vM.x+.013,fw.x,.21,.05); gPat*=mix(1.,.35,l); gPat+=c*vec3(1.6,1.5,1.35); vec4 n=noised(vec3(vM.x*24.,vM.y*.7,3.)); gPat*=1.+.35*n.x*(1.-smoothstep(.01,.06,fw.x)); gBump=vec3(0.,0.,0.);
  } else if(k==9){ // relay receiver: laser converter cells in 50 m sectors
    float a=lineAA(vM.x,fw.x,50.,1.2),b=lineAA(vM.y,fw.y,50.,1.2),c=max(lineAA(vM.x,fw.x,10.,.16),lineAA(vM.y,fw.y,10.,.16)); vec2 id=floor(vM/50.); float t=mix(h21(id+5.),.5,smoothstep(8.,40.,max(fw.x,fw.y))); gPat*=.75+.5*t; gPat=mix(gPat,vec3(9.,6.,1.6),max(a,b)*.8*step(base.r,.1)); gPat*=1.-.4*c;
  } else if(k==10){ // microwave phased array: subarray panels with patch elements
    float a=max(lineAA(vM.x,fw.x,25.,.5),lineAA(vM.y,fw.y,25.,.5)),c=max(lineAA(vM.x,fw.x,2.5,.12),lineAA(vM.y,fw.y,2.5,.12)); vec2 id=floor(vM/25.); float t=mix(h21(id+11.),.5,smoothstep(5.,20.,max(fw.x,fw.y))); gPat*=.88+.24*t; gPat*=(1.-.6*a)*(1.-.35*c); float e=lineAA(vM.x,fw.x,.5,.25)*lineAA(vM.y,fw.y,.5,.25); gPat=mix(gPat,gPat*vec3(1.25,.95,.55),e);
  } else if(k==11){ // crop rows under the receiving mesh
    float r=lineAA(vM.x,fw.x,.75,.46); vec2 id=floor(vM/vec2(160.,240.)); float t=mix(h21(id+2.),.5,smoothstep(60.,200.,max(fw.x,fw.y))); vec4 n=noised(vec3(vM*.021,2.)),m=noised(vec3(vM*1.9,1.)); vec3 soil=vec3(.115,.078,.048),crop=mix(vec3(.045,.125,.022),vec3(.115,.150,.030),t); float road=max(lineAA(vM.x,fw.x,160.,4.),lineAA(vM.y,fw.y,240.,4.));
    gPat=mix(soil,crop,r*.92)*(1.+.25*n.x)*(1.+.25*m.x*(1.-smoothstep(.15,.5,max(fw.x,fw.y)))); gPat=mix(gPat,vec3(.19,.165,.13),road); gRough=.95;
  } else if(k==12){ // receiving mesh: wires every 5 cm on support cables every 4 m
    float w=max(lineAA(vM.x,fw.x,.05,.004),lineAA(vM.y,fw.y,.05,.004)),c=max(lineAA(vM.x,fw.x,4.,.035),lineAA(vM.y,fw.y,4.,.035)),q=lineAA(vM.x,fw.x,.10,.02)*lineAA(vM.y,fw.y,.05,.012); gAlpha=clamp(1.-(1.-w)*(1.-w)*(1.-c)*(1.-q),0.,1.);
  }
  gRough=clamp(gRough,.05,1.);
}`;

const BODY = {
  // Adam's flight suit: seams, zip, pockets and soft cloth folds. vPart is in his own frame (y up, z forward).
  1: /* glsl */`{ vec3 p=vPart; float px=max(length(dFdx(p)),length(dFdy(p)))+1e-5; float a=1.-smoothstep(.004,.02,px); float ax=abs(p.x);
     vec4 n=noised(p*vec3(7.,11.,8.)+2.); vec4 m=noised(p*vec3(17.,9.,17.)); float limb=smoothstep(.20,.04,abs(p.y-1.14))*smoothstep(.12,.22,ax)+smoothstep(.14,.03,abs(p.y-.50))+smoothstep(.10,.02,abs(p.y-.13))+smoothstep(.08,.02,abs(p.y-1.02))*.6+.18;
     gBump=n.yzw*.022*limb*vec3(.6,1.6,.6)+a*m.yzw*.007*limb; gPat*=1.+.10*n.x*limb; gRough=.82; gMetal=0.;
     float e=px*.8+.0012; 
     float zip=(1.-smoothstep(.0045,.0045+e,ax))*step(.02,p.z)*step(.86,p.y)*step(p.y,1.47); float zs=(1.-smoothstep(.002,.002+e,abs(ax-.012)))*step(.02,p.z)*step(.86,p.y)*step(p.y,1.47);
     float belt=1.-smoothstep(.017,.017+e,abs(p.y-1.035)); belt*=step(ax,.19); float yoke=(1.-smoothstep(.0018,.0018+e,abs(p.y-1.375-.06*ax)))*step(ax,.19);
     float side=(1.-smoothstep(.0016,.0016+e,abs(p.z+.005)))*step(p.y,1.0); float knee=(1.-smoothstep(.002,.002+e,abs(abs(p.y-.49)-.085)))*step(.0,p.z)*step(p.y,.7);
     vec2 q=vec2(ax-.083,p.y-1.27); float pk=max(abs(q.x)-.042,abs(q.y)-.034); float pocket=(1.-smoothstep(.0016,.0016+e,abs(pk)))*step(.05,p.z);
     vec2 t=vec2(ax-.115,p.y-.70); float tk=max(abs(t.x)-.05,abs(t.y)-.075); pocket=max(pocket,(1.-smoothstep(.0016,.0016+e,abs(tk)))*step(.03,p.z));
     gPat*=1.-.55*clamp(yoke+side+knee+pocket+zs,0.,1.); gPat=mix(gPat,vec3(1.8,1.7,1.5),zip*.55); gPat*=1.-.45*belt;
     if(p.z<0.&&ax<.11&&abs(p.y-1.305)<.0275){ vec4 t2=texture2D(uTag,vec2(.5-p.x/.22,(p.y-1.2775)/.055)); gPat=mix(gPat,vec3(9.,6.,3.4),t2.a*.9); }
     vec2 tp=vec2(p.x-.083,p.y-1.328); float tr=max(abs(tp.x)-.045,abs(tp.y)-.0115); if(p.z>.03){ gPat=mix(gPat,vec3(.35),(1.-smoothstep(0.,e,tr))); vec4 t3=texture2D(uTag,vec2(.5+tp.x/.092,.5+tp.y/.023)); gPat=mix(gPat,vec3(9.,6.,3.4),t3.a*(1.-smoothstep(0.,e,tr))*.9); }
     float sp=length(vec2(p.y-1.335,p.z+.012)); if(ax>.19){ gPat=mix(gPat,vec3(.5,.45,.4),1.-smoothstep(.034,.034+e,sp)); gPat=mix(gPat,vec3(16.,6.,.8),(1.-smoothstep(.0025,.0025+e,abs(sp-.031)))*.8+(1.-smoothstep(.011,.011+e,sp))*.8); } }`,
  // skin
  2: /* glsl */`{ vec4 n=noised(vPart*vec3(60.)); float a=1.-smoothstep(.002,.008,max(length(dFdx(vPart)),length(dFdy(vPart)))); gBump=n.yzw*.0009*a; gRough=.5; gMetal=0.; vec3 p=vPart; float lip=(1.-smoothstep(.6,1.1,length((p-vec3(0.,1.5815,.084))/vec3(.0235,.0085,.02)))); gPat=mix(gPat,vec3(.86,.58,.56),lip*.7); float ch=1.-smoothstep(.3,1.,length((vec3(abs(p.x),p.yz)-vec3(.045,1.612,.065))/vec3(.03,.024,.04))); gPat=mix(gPat,vec3(1.06,.86,.82),ch*.35); gPat*=1.-.25*smoothstep(1.485,1.45,p.y); }`,
  // hair: fine strands swept back
  3: /* glsl */`{ vec3 p=vPart; float px=max(length(dFdx(p)),length(dFdy(p))); float a=1.-smoothstep(.0008,.005,px); vec4 n=noised(vec3(p.x*330.,p.y*46.+p.z*30.,p.z*120.)); vec4 m=noised(vec3(p.x*85.,p.y*20.,p.z*34.)); gBump=(n.yzw*.0026*a+m.yzw*.0032)*vec3(1.,.4,.4); gPat*=1.+.35*n.x*a+.28*m.x; gRough=.62; gMetal=0.; }`,
};

/* ---------- painted markings ---------- */
// list: { m: Matrix4 (picture faces +Z, up +Y), w, h, r: [u0,v0,u1,v1] in the atlas, bend: radius to wrap round (axis along up), or 0 }
export function decals(L, tex, list, opts = {}) {
  const P = [], N = [], U = [], I = [], v = V(0, 0, 0), q = V(0, 0, 0);
  for (const d of list) { const n = d.bend ? 16 : 1, k = P.length / 3, nm = new THREE.Matrix3().getNormalMatrix(d.m);
    for (let i = 0; i <= n; i++) for (const j of [0, 1]) { const x = (i / n - .5) * d.w, y = (j - .5) * d.h, a = d.bend ? x / d.bend : 0;
      d.bend ? v.set(d.bend * Math.sin(a), y, d.bend * (Math.cos(a) - 1)) : v.set(x, y, 0); v.applyMatrix4(d.m); q.set(Math.sin(a), 0, Math.cos(a)).applyMatrix3(nm).normalize();
      P.push(v.x, v.y, v.z); N.push(q.x, q.y, q.z); U.push(d.r[0] + (d.r[2] - d.r[0]) * i / n, d.r[1] + (d.r[3] - d.r[1]) * j); }
    for (let i = 0; i < n; i++) { const o = k + i * 2; I.push(o, o + 2, o + 3, o, o + 3, o + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, craftMaterial(L, { map: tex, transparent: true, name: 'decal', ...opts })); m.name = 'decals'; m.renderOrder = 2; return m;
}

/* ---------- small helpers ---------- */
export function canvasTexture(w, h, draw, { srgb = true, aniso = 8 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
export const clamp01 = x => Math.max(0, Math.min(1, x));
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
export function countTris(o) { let n = 0, d = 0; o.traverse(m => { if (m.isMesh && m.visible) { d++; const g = m.geometry, k = (g.index ? g.index.count : g.attributes.position.count) / 3; n += k * (m.isInstancedMesh ? m.count : g.isInstancedBufferGeometry ? Math.min(g.instanceCount, 1e9) : 1); } }); return { tris: Math.round(n), draws: d }; }
export { THREE, V };
