// Launch of one Leaf: rocket, pad, plume, steam, trail and the return of the booster. True size throughout.
// The flight itself comes from ascent.js (integrated once here, about 60 ms). This file only draws it.
//
//   const launch = createLaunch(THREE, { earth });  scene.add(launch.object3D);
//   launch.t0 = launch.t0For(theta, afterT);           // sim time of lift-off. The hour is set by the orbit: about 06:20 solar time, just after sunrise
//   each frame: launch.update(ctx, ctx.t - launch.t0, earthWorldPos)
import { C } from './model.js';
import { fly, VEH, OMEGA, height, airVel, air, spin, enu, geodetic, vec } from './ascent.js';
import { eqToWorld, earthAngle, NOISE } from './earth.js';
const { add, mul, dot, len, unit, cross, smooth } = vec;
const rad = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, f) => a + (b - a) * f;
const BL = VEH.boosterLen, SL = VEH.shipLen, RAD = VEH.radius;

// ---------- sunlight after its path through the air, same fits as the Earth shader ----------
const RE = 6378137, cork = (X, c) => { const k = Math.sqrt(Math.PI / 2 * X); return k / ((k - 1) * c + 1); };
const column = (h, c, H) => { const X = (RE + h) / H, d = Math.exp(-h / H) * H; if (c >= 0) return d * cork(X, c); const x0 = Math.sqrt(Math.max(0, 1 - c * c)) * X; return 2 * H * Math.exp(Math.min(60, -h / H + X - x0)) * Math.sqrt(Math.PI / 2 * x0) - d * cork(X, -c); };
export function sunColour(h, c) { h = Math.max(0, h); const R = column(h, c, 8000), M = column(h, c, 1200) * 4.44e-6, r = (RE + h) / (RE + 25000), s = Math.sqrt(Math.max(.004, 1 - r * r * (1 - c * c))), O = 15000 * (h < 25000 ? 1 / s : c > 0 || r * Math.sqrt(1 - c * c) > 1 ? 0 : 2 / s);
  return [[5.802e-6, .65e-6], [13.558e-6, 1.881e-6], [33.1e-6, .085e-6]].map(([b, o]) => Math.exp(-(b * R + M + o * O))); }
const ss = (a, b, x) => smooth(a, b, x);
const skyLight = c => [.075, .115, .19].map(k => k * ss(-.16, .55, c) * (.25 + .75 * ss(-.05, .35, c)));

// ---------- mesh building: every part goes into one buffer per vehicle ----------
// aMat = (metal, roughness, kind, extra). kinds: 0 plain, 1 steel hull, 2 heat-shield tiles, 3 engine bell (extra = ring 0,1,2)
class Parts {
  constructor(THREE) { this.T = THREE; this.list = []; }
  add(geo, col, mat, tf) { this.list.push([geo, col, mat, tf]); return this; }
  at(x, y, z, rx = 0, ry = 0, rz = 0) { const T = this.T; return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(1, 1, 1)); }
  box(w, h, d, x, y, z, col, mat, ry = 0, rx = 0, rz = 0) { return this.add(new this.T.BoxGeometry(w, h, d), col, mat, this.at(x, y, z, rx, ry, rz)); }
  strut(a, b, w, col, mat) { const T = this.T, A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length(); const m = new T.Matrix4().compose(A.add(B).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)); return this.add(new T.BoxGeometry(w, L, w), col, mat, m); }
  lathe(pts, seg, col, mat, a0 = 0, a1 = Math.PI * 2, tf) { return this.add(new this.T.LatheGeometry(pts.map(p => new this.T.Vector2(p[0], p[1])), seg, a0, a1), col, mat, tf); }
  mesh(material) {
    let nv = 0, ni = 0; for (const [g] of this.list) { const c = g.attributes.position.count; nv += c; ni += g.index ? g.index.count : c; }
    const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), c = new Float32Array(nv * 3), m = new Float32Array(nv * 4), ix = new Uint32Array(ni); let v = 0, k = 0;
    for (const [g, col, mat, tf] of this.list) { const P = g.attributes.position.array, N = g.attributes.normal.array, cnt = g.attributes.position.count, e = tf && tf.elements;   // transforms only turn and move, so normals use the same 3x3
      for (let i = 0; i < cnt; i++) { const a = i * 3, o = (v + i) * 3, x = P[a], y = P[a + 1], z = P[a + 2], u = N[a], w = N[a + 1], t = N[a + 2];
        for (let q = 0; q < 3; q++) { p[o + q] = e ? e[q] * x + e[4 + q] * y + e[8 + q] * z + e[12 + q] : P[a + q]; n[o + q] = e ? e[q] * u + e[4 + q] * w + e[8 + q] * t : N[a + q]; c[o + q] = col[q]; } m.set(mat, (v + i) * 4); }
      if (g.index) { const I = g.index.array; for (let i = 0; i < I.length; i++) ix[k++] = v + I[i]; } else for (let i = 0; i < cnt; i++) ix[k++] = v + i; v += cnt; }
    this.list = []; const G = new this.T.BufferGeometry(), B = this.T.BufferAttribute; G.setAttribute('position', new B(p, 3)); G.setAttribute('normal', new B(n, 3)); G.setAttribute('aCol', new B(c, 3)); G.setAttribute('aMat', new B(m, 4)); G.setIndex(new B(ix, 1)); G.computeBoundingSphere(); return new this.T.Mesh(G, material); }
}
const STEEL = [.60, .585, .565], DARK = [.045, .045, .05], WHITE = [.78, .78, .76], GREY = [.30, .31, .32], BLACK = [.034, .034, .038], CONC = [.42, .40, .37], GOLD = [.75, .55, .22];
const bell = (B, x, z, top, re, H, ring, tilt = 0) => { const p = []; for (let i = 0; i <= 14; i++) { const u = i / 14; p.push([re * (.30 + .70 * Math.sqrt(1 - (1 - u) ** 2) * (.55 + .45 * u)), top - H * u]); } // throat to lip
  B.lathe(p, 28, [.36, .33, .31], [1, .34, 3, ring], 0, Math.PI * 2, B.at(x, 0, z)); B.lathe([[re * .30, top], [re * .42, top + .25], [re * .42, top + .9], [re * .2, top + 1.1]], 14, GREY, [1, .5, 0, 0], 0, Math.PI * 2, B.at(x, 0, z)); };

function buildBooster(THREE, mat) {          // y = 0 at the nozzle exits, 72 m at the ship joint
  const B = new Parts(THREE), TAU = Math.PI * 2;
  B.lathe([[RAD, .9], [RAD, 20], [RAD, 45], [RAD, 68.6]], 96, STEEL, [1, .26, 1, 0]);
  B.lathe([[RAD - .06, .9], [RAD - .06, 3.2], [.1, 3.4]], 64, DARK, [.3, .6, 0, 0]);                     // engine bay ceiling
  B.lathe([[RAD, .9], [RAD + .05, .9], [RAD + .05, 1.5], [RAD, 1.5]], 96, GREY, [1, .4, 0, 0]);
  for (let i = 0; i < 3; i++) bell(B, 1.0 * Math.cos(i / 3 * TAU + .5), 1.0 * Math.sin(i / 3 * TAU + .5), 1.95, .65, 1.95, 0);
  for (let i = 0; i < 10; i++) bell(B, 2.45 * Math.cos(i / 10 * TAU), 2.45 * Math.sin(i / 10 * TAU), 1.95, .65, 1.95, 1);
  for (let i = 0; i < 20; i++) bell(B, 3.82 * Math.cos((i + .5) / 20 * TAU), 3.82 * Math.sin((i + .5) / 20 * TAU), 1.95, .62, 1.95, 2);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; B.add(new THREE.CapsuleGeometry(.62, 22, 5, 12), STEEL, [1, .32, 1, .3], B.at((RAD + .12) * Math.cos(a), 14.5, (RAD + .12) * Math.sin(a))); }  // side fairings for tanks and batteries
  B.box(.5, 60, .35, 0, 35, -RAD - .12, GREY, [1, .4, 0, 0]); B.box(.28, 60, .3, .55, 35, -RAD - .08, GREY, [1, .4, 0, 0]);
  B.lathe([[RAD, 68.55], [RAD + .07, 68.6], [RAD + .07, 68.95], [RAD, 69]], 96, GREY, [1, .35, 0, 0]);
  { const d = []; for (let i = 0; i <= 10; i++) { const u = i / 10 * Math.PI / 2; d.push([RAD * Math.cos(u) + .001, 68.7 + 2.0 * Math.sin(u)]); } B.lathe(d, 48, [.5, .48, .46], [1, .45, 0, 0]); }   // top dome, takes the ship's exhaust
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU, r = RAD - .12, P = (q, y) => [r * Math.cos(q), y, r * Math.sin(q)]; B.strut(P(a, 69), P(b, 71.75), .16, STEEL, [1, .35, 0, 0]); B.strut(P(b, 69), P(a, 71.75), .16, STEEL, [1, .35, 0, 0]); B.strut(P(a, 69), P(a, 71.75), .2, STEEL, [1, .35, 0, 0]); }
  B.lathe([[RAD - .3, 71.7], [RAD, 71.7], [RAD, 72], [RAD - .3, 72], [RAD - .3, 71.7]], 96, STEEL, [1, .3, 0, 0]);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4, c = Math.cos(a), s = Math.sin(a);           // grid fins 4.4 x 3.2 m, standing out from the hull
    const tf = (r, y, w) => [c * r - s * w, y, s * r + c * w], y0 = 63.5, d = .85;
    for (let k = 0; k <= 7; k++) { const w = -1.6 + k * 3.2 / 7; B.strut(tf(RAD + .5, y0, w), tf(RAD + 4.9, y0, w), .05, GREY, [1, .45, 0, 0]); B.add(new THREE.BoxGeometry(4.4, d, .05), GREY, [1, .45, 0, 0], B.at(...tf(RAD + 2.7, y0, w), 0, -a, 0)); }
    for (let k = 0; k <= 9; k++) B.add(new THREE.BoxGeometry(.05, d, 3.2), GREY, [1, .45, 0, 0], B.at(...tf(RAD + .5 + k * 4.4 / 9, y0, 0), 0, -a, 0));
    B.add(new THREE.BoxGeometry(1.1, .9, 1.0), GREY, [1, .45, 0, 0], B.at(...tf(RAD + .3, y0, 0), 0, -a, 0)); }
  for (const s of [-1, 1]) B.box(.9, .35, .5, s * (RAD + .4), 61.2, 0, GREY, [1, .4, 0, 0]);                 // catch pins
  return B.mesh(mat);
}
const noseR = y => { const u = clamp((y - 35.5) / (SL - 35.5)); return RAD * Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.15))) * (1 - .06 * u); };
const BAY = [18, 35];                          // payload bay, 17 m long, door on the upper (+z) side
function buildShip(THREE, mat) {               // y = 0 at the engine plane; -z side carries the heat shield, +z the bay door
  const B = new Parts(THREE), body = (y0, y1, n) => Array.from({ length: n + 1 }, (_, i) => { const y = y0 + (y1 - y0) * i / n; return [noseR(y), y]; });
  const H = Math.PI, half = (pts, lee, tile) => B.lathe(pts, 64, tile ? BLACK : STEEL, tile ? [0, .55, 2, 0] : [1, .24, 1, 1], lee ? -H / 2 : H / 2, H);   // lathe angle 0 = +z
  half(body(0, SL, 60), false, true); half(body(0, BAY[0], 8), true); half(body(BAY[1], SL, 24), true);
  B.lathe([[RAD - .07, 0], [RAD - .07, 3.4], [.1, 4.2]], 64, DARK, [.3, .6, 0, 0]); B.lathe([[RAD - .07, 0], [RAD, 0]], 64, GREY, [1, .4, 0, 0]);
  for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * H + .5; bell(B, 1.0 * Math.cos(a), 1.0 * Math.sin(a), 2.0, .65, 1.95, 0); const b = a + H / 3; bell(B, 2.75 * Math.cos(b), 2.75 * Math.sin(b), 3.3, 1.2, 3.25, 1); }
  // bay lining: floor, roof, back wall
  B.lathe([[.01, BAY[0]], [RAD - .05, BAY[0]]], 48, GREY, [.6, .5, 0, 0]); B.lathe([[.01, BAY[1]], [RAD - .05, BAY[1]]], 48, GREY, [.6, .5, 0, 0]); B.lathe([[RAD - .1, BAY[0]], [RAD - .1, BAY[1]]], 48, [.5, .48, .42], [.4, .5, 0, 0], H / 2, H);
  // flaps: aft pair and forward pair, hinged on the tile edge
  const flap = (sx, y0, y1, w0, w1, off) => { const s = new THREE.Shape(); s.moveTo(0, y0); s.lineTo(w0, y0 + .5); s.lineTo(w1, y1 - 1.2); s.lineTo(.0, y1); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 2 }); g.translate(0, 0, -.25); const m = new THREE.Matrix4().makeTranslation(sx * off, 0, -.7).multiply(new THREE.Matrix4().makeRotationY(sx > 0 ? .22 : Math.PI - .22)); B.add(g, BLACK, [0, .55, 0, 0], m); B.add(new THREE.CylinderGeometry(.45, .45, y1 - y0, 12), BLACK, [0, .55, 0, 0], B.at(sx * off, (y0 + y1) / 2, -.7)); };
  for (const s of [-1, 1]) { flap(s, 1.2, 14.5, 5.0, 3.1, RAD - .05); flap(s, 38.2, 45.2, 3.1, 2.0, 3.95); }
  B.box(.3, 16, .25, .0, 9, RAD + .06, GREY, [1, .4, 0, 0]);
  return B.mesh(mat);
}
function buildDoor(THREE, mat) {               // half of the hull over the bay, hinged at its aft edge
  const B = new Parts(THREE), pts = [[RAD, 0], [RAD, 8], [RAD, BAY[1] - BAY[0]]]; B.lathe(pts, 64, STEEL, [1, .24, 1, 1], -Math.PI / 2, Math.PI); B.lathe(pts.map(p => [p[0] - .12, p[1]]), 48, [.5, .48, .42], [.4, .5, 0, 0], -Math.PI / 2, Math.PI); return B.mesh(mat);
}
function buildPackage(THREE, mat) {            // folded Leaf: 8 m octagonal hub, booms and film packed ahead of it
  const B = new Parts(THREE), o = 4 / Math.cos(Math.PI / 8); const hub = new THREE.CylinderGeometry(o, o, 6, 8, 1); hub.rotateY(Math.PI / 8); B.add(hub.toNonIndexed(), GOLD, [.85, .38, 0, 0], B.at(0, 3, 0));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a); B.add(new THREE.CylinderGeometry(.75, .75, 8.4, 18), WHITE, [0, .5, 0, 0], B.at(2.9 * c, 10.2, 2.9 * s)); B.add(new THREE.CylinderGeometry(1.15, 1.15, 7.6, 22), [.05, .07, .16], [.2, .25, 0, 0], B.at(2.55 * Math.cos(a + Math.PI / 4), 9.9, 2.55 * Math.sin(a + Math.PI / 4))); }
  B.add(new THREE.CylinderGeometry(1.0, 1.0, 9, 16), GREY, [.9, .4, 0, 0], B.at(0, 10.4, 0)); B.add(new THREE.CylinderGeometry(3.6, 3.6, .25, 8), WHITE, [.1, .5, 0, 0], B.at(0, 14.9, 0)); return B.mesh(mat);
}
const TOWER = { e: -21, w: 12, h: 146 };
function buildSite(THREE, mat) {               // x east, y up, z south; origin on the ground under the rocket
  const B = new Parts(THREE), TAU = Math.PI * 2, P = [0, .6, 0, 0], M = [.8, .45, 0, 0], tan = [.50, .47, .41], red = [.33, .32, .31];
  // launch mount: ring table on six legs with a flame deflector below
  B.lathe([[5.4, 17.2], [8.4, 17.2], [8.4, 19.6], [7.6, 20.3], [5.4, 20.3], [5.4, 17.2]], 64, red, M); for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU, c = Math.cos(a), s = Math.sin(a); B.strut([8.6 * c, 0, 8.6 * s], [6.9 * c, 17.4, 6.9 * s], 1.7, tan, P); B.box(4.2, 1.6, 4.2, 8.6 * c, .8, 8.6 * s, CONC, P, -a); }
  for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * TAU; B.box(.9, .7, .5, 5.1 * Math.cos(a), 20.3, 5.1 * Math.sin(a), GREY, M, -a); }
  B.lathe([[5.2, .25], [1.5, .7], [.1, 2.6]].reverse(), 48, GREY, [.9, .4, 0, 0]); B.lathe([[13, .02], [13, .35], [5.2, .35]].reverse(), 48, CONC, P);
  // tower: four posts, bracing every 9 m
  const x0 = TOWER.e - 6, x1 = TOWER.e + 6, z0 = -6, z1 = 6, H = TOWER.h, n = 16, h = H / n, col = [.36, .37, .39], cs = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; B.box(17, 3, 17, TOWER.e, 1.5, 0, CONC, P);
  for (const c of cs) B.box(1.15, H, 1.15, c[0], H / 2, c[1], col, M);
  for (let i = 0; i < n; i++) { const y = i * h, Y = y + h; cs.forEach((c, k) => { const d = cs[(k + 1) % 4]; B.strut([c[0], Y, c[1]], [d[0], Y, d[1]], .6, col, M); const m = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2]; B.strut([c[0], y, c[1]], [m[0], Y, m[1]], .38, col, M); B.strut([d[0], y, d[1]], [m[0], Y, m[1]], .38, col, M); }); if (i % 2) B.box(11.4, .15, 11.4, TOWER.e, Y, 0, GREY, M); }
  B.box(3.2, H, 3.2, TOWER.e - 2.5, H / 2, 0, [.24, .25, .27], P); B.box(10, 4, 10, TOWER.e, H + 2, 0, col, M); B.strut([TOWER.e, H + 4, 0], [TOWER.e, H + 16, 0], .35, WHITE, P); for (const z of [-4.2, -3.2, 3.6]) B.box(.5, H - 6, .5, x1 + .5, H / 2, z, WHITE, P);
  // tank farm
  const F = [-182, -118]; for (let i = 0; i < 8; i++) { const x = F[0] - 42 + (i % 4) * 27, z = F[1] - 14 + (i / 4 | 0) * 30, big = i < 4, r = 5.5, L = big ? 30 : 24; B.lathe([[r, 0], [r, L], [r * .86, L + 1.7], [r * .5, L + 2.8], [.01, L + 3.2]], 40, i % 3 ? WHITE : STEEL, i % 3 ? P : [1, .3, 1, 1], 0, TAU, B.at(x, .5, z)); B.box(1, L, .5, x + r + .3, L / 2, z, GREY, M); }
  for (let k = 0; k < 4; k++) { B.strut([F[0] + 40, 1.2 + k * .8, F[1] + 20], [-32, 1.2 + k * .8, -14], .45, WHITE, P); B.strut([-32, 1.2 + k * .8, -14], [TOWER.e, 1.2 + k * .8, -7], .45, WHITE, P); }
  B.box(26, 9, 14, -150, 4.5, 52, [.55, .54, .5], P); B.box(14, 6, 10, -112, 3, 60, [.50, .5, .48], P); for (const [x, z] of [[70, -70], [70, 74], [-90, 82], [-95, -72]]) { B.strut([x, 0, z], [x, 34, z], .5, GREY, M); B.box(3.2, 1.6, .5, x, 34, z, WHITE, P, Math.atan2(-x, -z)); }
  return B.mesh(mat);
}
function buildArm(THREE, mat, side) {          // one catch arm; pivot at the tower face, reaches past the rocket
  const B = new Parts(THREE), c = [.30, .31, .33], M = [.8, .45, 0, 0], L = 25; const P = (x, y, z) => [x, y, z * side]; const zs = [0, 1.7], ys = [-1.7, 1.7];
  for (const y of ys) for (const z of zs) B.strut(P(0, y, z), P(L, y * .75, z), .42, c, M); for (let i = 0; i < 9; i++) { const x = i * L / 9, X = x + L / 9; B.strut(P(x, -1.7, 0), P(X, 1.6, 0), .22, c, M); B.strut(P(x, 1.7, 1.7), P(X, -1.6, 1.7), .22, c, M); B.strut(P(x, 1.7, 0), P(X, 1.6, 1.7), .2, c, M); B.strut(P(X, -1.5, 0), P(X, 1.5, 0), .2, c, M); }
  B.add(new THREE.BoxGeometry(L - 6, .35, .9), [.5, .5, .5], M, B.at(6 + (L - 6) / 2, 1.75, .1 * side)); return B.mesh(mat);
}

// ---------- shaders ----------
const RAY_VERT = `#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec4 vClip; void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); vClip=gl_Position;\n#include <logdepthbuf_vertex>\n}`;
const RAY_FRAG = `precision highp float; precision highp int; precision highp sampler3D;\n#include <common>\n#include <logdepthbuf_pars_fragment>
varying vec4 vClip; uniform vec4 uProj; uniform mat3 uCamRot; vec3 rayWorld(out float fwd){ vec2 n=vClip.xy/vClip.w; vec3 v=normalize(vec3((n.x+uProj.z)/uProj.x,(n.y+uProj.w)/uProj.y,-1.)); fwd=-v.z; return uCamRot*v; }
void writeDepth(float t,float fwd){\n#ifdef USE_LOGARITHMIC_DEPTH_BUFFER\n gl_FragDepth=log2(1.+max(0.,t*fwd))*logDepthBufFC*.5;\n#endif\n}
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec2 boxHit(vec3 o,vec3 d,vec3 a,vec3 b){ vec3 i=1./(d+vec3(1e-9)), x=(a-o)*i, y=(b-o)*i, l=min(x,y), h=max(x,y); return vec2(max(max(l.x,l.y),max(l.z,0.)),min(h.x,min(h.y,h.z))); }`;

const HULL_V = `#include <common>\n#include <logdepthbuf_pars_vertex>
attribute vec3 aCol; attribute vec4 aMat; varying vec3 vN,vL,vP,vC,vAx; varying vec4 vM;
void main(){ vL=position; vAx=mat3(modelMatrix)*vec3(0.,1.,0.); vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vC=aCol; vM=aMat; gl_Position=projectionMatrix*viewMatrix*w;\n#include <logdepthbuf_vertex>\n}`;
const HULL_F = `precision highp float; precision highp int;\n#include <common>\n#include <logdepthbuf_pars_fragment>
varying vec3 vN,vL,vP,vC,vAx; varying vec4 vM; uniform vec3 uUp,uSun,uSunCol,uSky,uGroundCol,uGlowPos,uGlowCol,uFire; uniform float uAir,uHor,uFrost,uSoot,uShip;
${NOISE}
// what a mirror would see: sky, haze at the horizon, lit ground, or black space higher up
vec3 env(vec3 d,float r){ float e=dot(d,uUp)-uHor, w=.015+r*.9; vec3 zen=uSky*vec3(.8,1.,1.35)*.9, hor=uSky*vec3(2.3,2.0,1.6); float k=clamp(e,0.,1.); vec3 sky=mix(hor,zen,pow(k,.35))*uAir; float s=max(0.,dot(d,uSun)); sky+=uSunCol*(.10*pow(s,24.)+.05*pow(s,4.))*uAir; vec3 limb=uSky*vec3(.6,1.2,2.6)*exp(-abs(e)*38.)*(1.-uAir);
  return mix(uGroundCol*(.75+.25*clamp(-e*3.,0.,1.)),sky,smoothstep(-w,w,e))+limb; }
void main(){
#include <logdepthbuf_fragment>
  vec3 N=normalize(vN)*(gl_FrontFacing?1.:-1.), V=normalize(-vP), alb=vC; float metal=vM.x, rough=vM.y, kind=vM.z, dist=length(vP); vec3 emis=vec3(0.); float px=length(fwidth(vL)), ao=1.;
  if(kind>.5&&kind<1.5){ // stainless rings 1.83 m tall, slightly wavy between welds
    float y=vL.y/1.83, f=fract(y), id=floor(y), an=atan(vL.x,vL.z), d=min(f,1.-f)*1.83, far=smoothstep(.45,.05,px);
    float seam=(1.-smoothstep(.012,.05+px,d))*mix(.25,1.,far); vec3 q=vec3(an*4.5*.55,vL.y*.55,uShip*9.+3.);
    float a1=gnoise(q*vec3(1.6,1.3,1.)), a2=gnoise(q*vec3(1.6,1.3,1.)+vec3(31.,7.,2.)), a3=gnoise(vec3(an*9.,id*3.1,5.)); vec3 up=normalize(vAx), tn=normalize(cross(up,N)); float amp=.022*far+.006;
    N=normalize(N+up*(a1*amp*1.5+(f-.5)*.018*far)+tn*(a2+a3*.6)*amp); float vs=abs(fract(an*1.2732+id*.37)-.5)*3.53; seam=max(seam,(1.-smoothstep(.01,.03+px*.5,vs))*.35*far);
    alb*=1.-.30*seam; alb*=.95+.07*sin(id*2.4+uShip)+.05*a3; rough=clamp(rough+.10*a3+.12*seam+.05*sin(id*5.1),.14,.7); rough=max(rough,min(.4,px*.12+.14));
    float n=fbm(vec3(vL.x*.35,vL.y*.22,vL.z*.35),4), st=gnoise(vec3(an*16.,vL.y*.10,2.));
    float tank=uShip>.5? smoothstep(4.,5.,vL.y)*smoothstep(17.6,17.,vL.y) : max(smoothstep(5.,6.,vL.y)*smoothstep(27.5,26.8,vL.y),smoothstep(29.,29.7,vL.y)*smoothstep(66.,65.2,vL.y)); // cold tank walls
    float fr=uFrost*tank*smoothstep(-.28,.22,n+.4*st+.08+.12*a1); fr*=vM.w>.2&&uShip<.5?.25:1.; alb=mix(alb,vec3(.80,.83,.87)*(.92+.12*n),fr*.9); metal=mix(metal,0.,fr*.88); rough=mix(rough,.75,fr);
    float so=uSoot*(1.-uShip)*smoothstep(40.,2.,vL.y+9.*n+6.*st)*.85; so=max(so,uSoot*(1.-uShip)*smoothstep(62.,69.,vL.y+5.*n)*.6); alb*=1.-so*.85; metal*=1.-so*.7; rough=mix(rough,.8,so);
  } else if(kind>1.5&&kind<2.5){ // hexagonal tiles, about 0.3 m
    vec2 p=vec2(atan(vL.x,-vL.z)*max(.4,length(vL.xz)),vL.y)/.30; vec2 s=vec2(1.,1.7320508), a=mod(p,s)-s*.5, b=mod(p-s*.5,s)-s*.5, g=dot(a,a)<dot(b,b)?a:b, id=p-g; g=abs(g); float hx=max(dot(g,s*.5),g.x), k=smoothstep(.40,.05,px*4.);
    vec3 h=h33(ivec3(floor(id*2.+.5),7)); alb*=1.+k*(h.x-.5)*.7+.25*gnoise(vec3(p*.06,1.)); alb=mix(alb,vec3(.16),step(.988,h.y)*k*.7); alb*=1.-.7*k*smoothstep(.44,.49,hx); rough=.5+.2*h.z; N=normalize(N+k*(h-.5)*.05);
  } else if(kind>2.5){ float f=vM.w<.5?uFire.x:vM.w<1.5?uFire.y:uFire.z; float in1=gl_FrontFacing?0.:1.; float up1=clamp(vL.y/2.,0.,1.); emis=f*mix(vec3(.35,.10,.03)*.25,vec3(9.,6.2,4.2)*(.4+up1),in1); alb*=mix(1.,.7,in1); ao=mix(1.,.55,in1); alb=mix(alb,alb*vec3(1.1,.85,.7),.5+.5*sin(vL.y*5.)); }
  if(kind<.5||kind>2.5) alb*=.9+.18*gnoise(vL*1.7);
  float nl=max(0.,dot(N,uSun)), nv=max(.04,dot(N,V)); vec3 H=normalize(V+uSun); float nh=max(0.,dot(N,H)), vh=max(0.,dot(V,H)), al=max(.03,rough*rough), D=al*al/(3.14159*pow(nh*nh*(al*al-1.)+1.,2.)), k=al*.5+.04, G=1./(4.*(nv*(1.-k)+k)*(max(nl,.01)*(1.-k)+k));
  vec3 F0=mix(vec3(.04),alb,metal), F=F0+(1.-F0)*pow(1.-vh,5.), Fe=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.), dif=alb*(1.-metal);
  float below=.5-.5*dot(N,uUp); vec3 amb=mix(uSky*(uAir*1.2)+.0008,uGroundCol,below);
  vec3 col=(dif*nl+min(3.14159*D*G*F*nl,vec3(18.)))*uSunCol + dif*amb*ao + env(reflect(-V,N),rough)*Fe*ao;
  vec3 gl=uGlowPos-vP; float g2=dot(gl,gl); gl/=sqrt(g2); vec3 gc=uGlowCol/(g2+400.); col+=gc*(dif*max(0.,dot(N,gl)*.7+.3)+F0*pow(max(0.,dot(reflect(-V,N),gl)),6./(rough+.1))*2.5);
  gl_FragColor=vec4(col+emis,1.); }`;

// exhaust: local frame with +y up the rocket, nozzle plane at y = 0, x and z across
const PLUME_F = RAY_FRAG + NOISE + `
uniform vec3 uO; uniform mat3 uR; uniform vec4 uPl; uniform vec3 uBox; uniform float uT,uExp,uGround,uSunK,uDia; uniform vec3 uSunL,uSunCol;   // uPl: nozzle radius, throttle 0..1, visible length, vacuum 0..1
uniform sampler3D uN3; uniform vec4 uCapA,uCapB; // a cylinder that blocks the view: base + length, axis + radius
float cyl(vec3 o,vec3 d,vec3 a,vec3 u,float L,float r){ vec3 w=o-a; float du=dot(d,u), wu=dot(w,u); vec3 dp=d-u*du, wp=w-u*wu; float A=dot(dp,dp), B=dot(wp,dp), q=B*B-A*(dot(wp,wp)-r*r), best=1e30; if(q>0.){ float t=(-B-sqrt(q))/A, y=wu+du*t; if(t>0.&&y>0.&&y<L) best=t; } for(int i=0;i<2;i++){ float t=((i==0?0.:L)-wu)/du; if(t>0.&&length(wp+dp*t)<r) best=min(best,t); } return best; }
void main(){ float fwd; vec3 dW=rayWorld(fwd), d=uR*dW, o=uO; float R0=uPl.x, thr=uPl.y, Lv=uPl.z, vac=uPl.w; vec2 h=boxHit(o,d,vec3(-uBox.x,-uBox.y,-uBox.x),vec3(uBox.x,.0,uBox.x)); if(uCapB.w>0.) h.y=min(h.y,cyl(o,d,uCapA.xyz,uCapB.xyz,uCapA.w,uCapB.w)); if(h.y<=h.x) discard;
  float n=float(PSTEPS), dt=(h.y-h.x)/n; 
  // step evenly in distance, start jittered to hide the bands
  float jit=dt*(ign(gl_FragCoord.xy)-.5), s=h.x+dt*.5+jit; vec3 E=vec3(0.); float A=0., wd=0., wt=0.;
  for(int i=0;i<PSTEPS;i++){ vec3 p=o+d*s; s+=dt; float x=-p.y; if(x<0.) continue; float r=length(p.xz);
    float open=R0+x*uExp/(1.+x*uExp/(uBox.x*.86));
    if(uGround>0.&&x>uGround*.55){ float g=(x-uGround*.55)/(uGround*.45); open*=1.+1.6*g*g; }
    float q=r/open; if(q>1.25) continue;
    vec3 nc=vec3(p.x,p.y+uT*mix(150.,900.,vac),p.z)/(open*mix(1.25,2.4,vac)+1.); float tn=texture(uN3,nc*.22).r*.65+texture(uN3,nc*.61+.3).r*.35; float edge=1.-smoothstep(mix(.55,.25,vac),1.,q+(tn-.5)*mix(.75,.55,vac)*min(1.,x/(R0*3.)+.12));
    float ex=x/Lv; float core=exp(-q*q*4.5), dens=edge*exp(-ex*2.6)*(R0*R0)/(open*open)*thr;
    // sea level: hot white throat, orange afterburning skirt; shock cells while the jet is over-expanded
    float cell=R0*2.15, sh=pow(.5+.5*cos(6.28318*(x/cell-.12)),6.)*exp(-x/(cell*2.6))*exp(-q*q*7.)*uDia*1.5;
    vec3 hot=mix(vec3(1.,.42,.13),vec3(1.,.80,.60),core*exp(-ex*2.2)); hot=mix(hot,vec3(.72,.72,1.),exp(-x/(R0*1.6))*.75);
    vec3 low=hot*dens*(.55+1.5*core)*(.45+1.25*tn)+vec3(.85,.85,1.)*sh*2.2*thr;
    vec3 thin=mix(vec3(.50,.58,1.),vec3(.85,.80,1.),core)*dens*(.35+1.3*tn);
    float shell=smoothstep(.45,.95,q)*edge*thr*exp(-ex*1.5)*(R0/open);                          // thin outer shell catches the sunlight
    E+=mix(low*(1.7/R0),thin*(1.1/R0)*3.0,vac)*dt*mix(1.,.55,vac); E+=uSunCol*shell*vac*(.0009+.0020*tn)*dt*uSunK;
    float a=dens*(1.-vac)*.09*dt; A+=a; wd+=(dens+shell*.02)*(s-jit-dt); wt+=dens+shell*.02; }
  if(wt<=1e-6) discard; writeDepth(wd/wt,fwd); float al=1.-exp(-A); E*=PBRIGHT; gl_FragColor=vec4(E,al*.65); }`;

// steam and dust at the pad: x east, y up, z south, metres
const STEAM_F = RAY_FRAG + `
uniform vec3 uO; uniform mat3 uR; uniform vec3 uSunL,uSunCol,uSky; uniform float uTau,uAmt,uFlame,uT,uFlameY; uniform sampler3D uN3; uniform vec3 uBox,uClip;
float dens(vec3 p,bool fine){ float r=length(p.xz-vec2(-.35,-.15)*uTau*1.6*step(0.,uTau)), a=atan(p.z,p.x); float Rf=min(uBox.x*.86,20.+240.*(1.-exp(-max(uTau,0.)/9.))+2.2*max(uTau,0.)); 
  float lobes=.80+.20*sin(a*3.+1.3)+.12*sin(a*7.+4.); Rf*=lobes; float H=6.+(uBox.y*.74-6.)*(1.-exp(-max(uTau,0.)/16.)); float u=r/Rf; 
  float top=H*(.30+.95*u*u*exp(-2.*(u-.75)*(u-.75)*3.)+.16*sin(a*5.+uTau*.15))*smoothstep(1.12,.62,u); float hole=smoothstep(3.,30.,r+uTau*3.);
  vec3 q=vec3(p.x,p.y-uTau*3.2,p.z)-vec3(p.x,0.,p.z)/max(r,1.)*uTau*7.*exp(-uTau/25.); float n=texture(uN3,q/210.).r*.62; n+=texture(uN3,q/74.+.37).r*.38; if(fine) n+=(texture(uN3,q/24.+.7).r-.5)*.24+(texture(uN3,q/9.5+.2).r-.5)*.09;
  float k=smoothstep(0.,top*.75+2.,top*1.30-p.y+ (n-.52)*(26.+H*1.0))*hole*smoothstep(1.2,.8,u); return clamp((k*1.5-.35+(n-.5)*1.5),0.,1.)*smoothstep(0.,.25,k); }
void main(){ float fwd; vec3 dW=rayWorld(fwd), d=uR*dW, o=uO; vec2 h=boxHit(o,d,vec3(-uClip.x,0.,-uClip.x),vec3(uClip.x,uClip.y,uClip.x)); if(h.y<=h.x||uAmt<=0.) discard;
  float n=float(SSTEPS), dt=(h.y-h.x)/n, jit=dt*.8*(ign(gl_FragCoord.xy)-.5), s=h.x+dt*.5+jit, T=1., wd=0.; vec3 S=vec3(0.); float mu=dot(d,uSunL), ph=.55+.9*pow(max(0.,mu),5.);
  for(int i=0;i<SSTEPS;i++){ vec3 p=o+d*s; float k=dens(p,true); if(k>.01){ float sg=k*.075*uAmt, od=0.; for(int j=1;j<=3;j++){ float l=float(j*j)*5.; od+=dens(p+uSunL*l,false)*(5.+float(j)*5.); }
      float li=exp(-od*.05*uAmt)*.75+exp(-od*.012*uAmt)*.25; vec3 c=uSunCol*li*ph*.86+uSky*(.8+.7*clamp(p.y/90.,0.,1.)); vec3 fl=p-vec3(0.,uFlameY*.55,0.); c+=vec3(1.,.44,.15)*uFlame*2600./(dot(fl,fl)+900.)*.6; float a=1.-exp(-sg*dt); S+=T*a*c; wd+=T*a*(s-jit); T*=1.-a; if(T<.01) break; } s+=dt; }
  float A=1.-T; if(A<.004) discard; writeDepth(wd/A,fwd); gl_FragColor=vec4(S,A); }`;

const TRAIL_V = `#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec4 aT; attribute vec3 aD; varying vec4 vT; varying vec3 vD,vW; void main(){ vT=aT; vD=aD; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`;
const TRAIL_F = `precision highp float; precision highp int; precision highp sampler3D;\n#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying vec4 vT; varying vec3 vD,vW; uniform sampler3D uN3; uniform vec3 uSun,uSunCol,uSky; // aT: across -1..1, metres along, width, opacity
void main(){\n#include <logdepthbuf_fragment>\n float x=vT.x, w=max(vT.z,1.); vec3 q=vec3(x*w,vT.y,w*.7); float n=texture(uN3,q/(w*3.1+8.)).r*.6+texture(uN3,q/(w*1.1+3.)+.4).r*.4+(texture(uN3,q/(w*.35+1.)+.1).r-.5)*.22; float e=(1.-smoothstep(.30,1.,abs(x)+(n-.5)*1.5))*(1.-smoothstep(.6,1.,abs(x))); float a=e*vT.w*smoothstep(.12,.55,n+.18); if(a<.003) discard;
 vec3 V=normalize(-vW), ax=normalize(vD), sd=normalize(cross(ax,V)), N=normalize(sd*x*.9+cross(sd,ax)*sqrt(max(0.,1.-x*x*.8))); float l=clamp(dot(N,uSun)*.55+.45+(n-.5)*.7,0.,1.), f=pow(max(0.,dot(-V,uSun)),8.); vec3 c=uSunCol*(.12+.80*l+f*1.2*(1.-a))+uSky*1.1; gl_FragColor=vec4(c*a,a); }`;

function noise3(THREE, n = 48) {              // tiling fractal noise, 0..1
  const out = new Uint8Array(n ** 3), layers = [[4, .5], [8, .28], [16, .15], [24, .07]].map(([f, a], k) => { const g = new Float32Array(f ** 3); let s = 12345 + k * 977; for (let i = 0; i < g.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; g[i] = ((s >> 8) & 0xffff) / 65535; } return { f, a, g }; });
  let i = 0; const W = layers.map(({ f }) => Array.from({ length: n }, (_, x) => { const u = x / n * f, a = Math.floor(u), t = u - a, w = t * t * (3 - 2 * t); return [a % f, (a + 1) % f, w]; }));
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (let k = 0; k < 4; k++) { const { f, a, g } = layers[k], X = W[k][x], Y = W[k][y], Z = W[k][z], G = (p, q, r) => g[p + f * (q + f * r)]; const r0 = (G(X[0], Y[0], Z[0]) * (1 - X[2]) + G(X[1], Y[0], Z[0]) * X[2]) * (1 - Y[2]) + (G(X[0], Y[1], Z[0]) * (1 - X[2]) + G(X[1], Y[1], Z[0]) * X[2]) * Y[2], r1 = (G(X[0], Y[0], Z[1]) * (1 - X[2]) + G(X[1], Y[0], Z[1]) * X[2]) * (1 - Y[2]) + (G(X[0], Y[1], Z[1]) * (1 - X[2]) + G(X[1], Y[1], Z[1]) * X[2]) * Y[2]; v += a * (r0 * (1 - Z[2]) + r1 * Z[2]); } out[i++] = clamp((v - .5) * 1.9 + .5) * 255; }
  const t = new THREE.Data3DTexture(out, n, n, n); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------------------------------------------------------------
export function createLaunch(THREE, { earth, quality = 2, flight, noise, meshes = {} } = {}) { // quality 0..2 sets the number of steps through plume and steam
  const F = flight || fly(), S = F.stack, K = F.boost, bo = F.booster, lon = VEH.site.lon * rad, tIgn = -3, tEnd = S.at(-1).t;
  // ---------- flight data ----------
  const find = (R, t) => { let a = 0, b = R.length - 1; while (b - a > 1) { const m = (a + b) >> 1; R[m].t <= t ? a = m : b = m; } return a; };
  function sample(R, t) {                      // cubic Hermite in position and velocity between stored rows
    if (t <= R[0].t) return R[0]; const i = find(R, t), A = R[i], B = R[i + 1], h = B.t - A.t; if (h < 1e-9) return B; const u = Math.min(1, (t - A.t) / h), u2 = u * u, u3 = u2 * u;
    const p = A.p.map((_, k) => (2 * u3 - 3 * u2 + 1) * A.p[k] + (u3 - 2 * u2 + u) * h * A.v[k] + (-2 * u3 + 3 * u2) * B.p[k] + (u3 - u2) * h * B.v[k]);
    const v = A.v.map((_, k) => (6 * u2 - 6 * u) / h * A.p[k] + (3 * u2 - 4 * u + 1) * A.v[k] + (6 * u - 6 * u2) / h * B.p[k] + (3 * u2 - 2 * u) * B.v[k]);
    const L = k => mix(A[k], B[k], u); return { t, p, v, axis: unit(add(mul(A.axis, 1 - u), B.axis, u)), m: L('m'), h: L('h'), q: L('q'), g: (A.F > 0) !== (B.F > 0) ? A.g : L("g"), mach: L('mach'), thr: A.thr, nB: A.nB, nS: A.nS, nV: A.nV, F: A.F, phase: A.phase, stage: A.stage, prop: L('prop') };
  }
  const api = { t0: 0 };
  const turn = () => lon + earthAngle(api.t0);                    // frame Q -> equatorial at the chosen launch time
  const padQ = geodetic(VEH.site.lat, 0, 0), upQ = enu(VEH.site.lat, 0).up;
  const groundH = { ship: height(S[0].p), booster: height(S[0].p) - BL };                         // both read 0 m at lift-off
  function pack(r, T, who) {
    const w = turn(), p = r.p, v = r.v, va = airVel(p, v), r0 = unit(spin(padQ, OMEGA * T));
    return { T, posECI: eqToWorld(spin(p, w)), velECI: eqToWorld(spin(v, w)), axis: eqToWorld(spin(r.axis, w)), altitude: height(p) - groundH[who], heightMSL: height(p), inclination: Math.acos(cross(p, v)[2] / len(cross(p, v))) / rad, speedInertial: len(v), speedGround: len(va), downrange: Math.acos(clamp(dot(unit(p), r0), -1, 1)) * 6371e3,
      mass: r.m, accelG: r.g, q: r.q, mach: r.mach, stage: r.stage, phase: r.phase, throttle: r.thr, engines: r.nB + r.nS + r.nV, thrust: r.F, propFrac: clamp(r.prop) };
  }
  const held = (T, base) => { const a = OMEGA * T, p = spin(base, a); return { p, v: [-OMEGA * p[1], OMEGA * p[0], 0], axis: spin(upQ, a) }; };
  function rawStack(T) {
    if (T < 0) { const lit = T > tIgn; return { ...S[0], ...held(T, S[0].p), g: 1, q: 0, thr: lit ? .5 + .5 * clamp((T - tIgn) / 2.5) : 0, nB: lit ? 33 : 0, F: 0, phase: 'On the pad', prop: 1 }; }
    if (T >= tEnd) { const E = S.at(-1), W = unit(cross(E.p, E.v)), a = (T - tEnd) * len(E.v) / len(E.p), c = Math.cos(a), s = Math.sin(a), R = q => add(add(mul(q, c), cross(W, q), s), W, dot(W, q) * (1 - c)); return { ...E, p: R(E.p), v: R(E.v), axis: R(E.axis) }; }
    return sample(S, T);
  }
  function rawBooster(T) {
    if (T <= K[0].t) { const r = rawStack(T); return { ...r, p: add(r.p, r.axis, -BL) }; }                    // still attached
    if (T >= bo.t) { const E = K.at(-1), p0 = spin(add(E.p, E.axis, -VEH.boosterCom), -OMEGA * bo.t); return { ...E, ...held(T, p0), g: 1, q: 0, phase: 'Caught' }; }
    const r = sample(K, T); return { ...r, p: add(r.p, r.axis, -VEH.boosterCom) };
  }
  // stack / ship: position of the ship's engine plane (72 m above the booster's)
  const stateAt = T => pack(rawStack(T), T, 'ship'), boosterStateAt = T => pack(rawBooster(T), T, 'booster');
  const tRel = F.release, tDoor = F.circ.t + 60, leafOut = T => T < tRel ? 0 : .30 * (T - tRel);                 // spring release at 0.3 m/s
  const first = (f, R = S) => R.find(f)?.t, km = x => (x / 1e3).toFixed(0), vG = r => len(airVel(r.p, r.v)), at = t => rawStack(t), tKar = first(r => r.h > 100e3), tM1 = first(r => r.mach > 1), tPeak = K.reduce((a, b) => b.h > a.h ? b : a).t;
  const events = [
    { t: tIgn, name: 'Engine start', text: '33 methane engines light under the booster.' },
    { t: 0, name: 'Lift-off', text: `${(F.m0 / 1e3).toFixed(0)} tonnes leave the pad on ${(33 * VEH.booster.thrustSL / 1e6).toFixed(0)} MN of thrust.` },
    { t: tM1, name: 'Speed of sound', text: `Passed at ${(at(tM1).h / 1e3).toFixed(1)} km.` },
    { t: F.tq, name: 'Maximum air pressure', text: `${(F.qmax / 1e3).toFixed(0)} kPa on the nose. The engines throttle back.` },
    { t: F.meco.t, name: 'Booster cut-off', text: `${km(F.meco.h)} km up at ${(F.meco.va).toFixed(0)} m/s over the ground.` },
    { t: F.sep.t, name: 'Staging', text: 'The ship lights its six engines and pulls away.' },
    { t: bo.tB, name: 'Booster turns back', text: '13 engines cancel its forward speed and send it back north to the coast.' },
    { t: tKar, name: 'Edge of space', text: 'The ship passes 100 km.' },
    { t: bo.tE, name: 'Boostback ends', text: 'The booster coasts home, engines first.' },
    { t: tPeak, name: 'Booster at its highest', text: `${km(bo.peak)} km.` },
    { t: bo.land, name: 'Landing burn', text: `13 engines, then 3, brake from ${bo.vLand.toFixed(0)} m/s.` },
    { t: bo.t, name: 'Booster caught', text: 'The tower arms close on it at walking pace.' },
    ...(F.slOff ? [{ t: F.slOff, name: 'Three engines off', text: 'The ship is light now. The three sea-level engines stop to stay under 3 g.' }] : []),
    { t: F.seco.t, name: 'Ship engines off', text: `${(F.seco.v).toFixed(0)} m/s at ${km(F.seco.h)} km. It now coasts for ${((F.circ.tIgn - F.seco.t) / 60).toFixed(0)} minutes.` },
    { t: F.circ.tIgn, name: 'Orbit burn', text: `One engine for ${(F.circ.t - F.circ.tIgn).toFixed(0)} seconds rounds the orbit out at 350 km.` },
    { t: tDoor, name: 'Bay door opens', text: 'The orbit follows the line between day and night, so the Leaf is lit for most of the year.' },
    { t: tRel, name: 'Leaf released', text: `Springs push ${(VEH.payload / 1e3).toFixed(1)} tonnes away at 0.3 m/s.` },
  ].sort((a, b) => a.t - b.t);

  // ---------- scene ----------
  const object3D = new THREE.Group(); object3D.name = 'launch'; const N3 = { value: noise || noise3(THREE) }, v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
  const lightU = () => ({ uUp: v3(0, 1, 0), uSun: v3(1, 0, 0), uSunCol: v3(1, 1, 1), uSky: v3(), uGroundCol: v3(), uGlowPos: v3(0, -1e6, 0), uGlowCol: v3(), uFire: v3(), uAir: { value: 1 }, uHor: { value: 0 }, uFrost: { value: 0 }, uSoot: { value: 0 }, uShip: { value: 0 } });
  const hullMat = () => new THREE.ShaderMaterial({ uniforms: lightU(), vertexShader: HULL_V, fragmentShader: HULL_F, side: THREE.DoubleSide, toneMapped: false });
  const mB = hullMat(), mS = hullMat(), mG = hullMat(), mL = hullMat(); mS.uniforms.uShip.value = 1; mL.uniforms.uShip.value = 1;
  const booster = new THREE.Group(), ship = new THREE.Group(), site = new THREE.Group(), leaf = new THREE.Group(); const made = (k, build, mat) => { const m = meshes[k] || build(THREE, mat); m.material = mat; return m; };
  booster.add(made('booster', buildBooster, mB)); ship.add(made('ship', buildShip, mS)); const door = buildDoor(THREE, mS), hinge = new THREE.Group(); hinge.position.set(0, BAY[0], RAD); door.position.set(0, 0, -RAD); hinge.add(door); ship.add(hinge); leaf.add(buildPackage(THREE, mL));
  site.add(made('site', buildSite, mG)); const arms = [-1, 1].map(s => { const a = buildArm(THREE, mG, s); site.add(a); return a; }); const qd = (() => { const B = new Parts(THREE); for (const z of [-1.1, 1.1]) { B.strut([0, 0, z], [13, 0, z], .4, GREY, [.8, .45, 0, 0]); B.strut([0, 3, z], [13, 1.4, z], .35, GREY, [.8, .45, 0, 0]); for (let i = 0; i < 5; i++) B.strut([i * 2.6, 0, z], [i * 2.6 + 2.6, 2.6 - i * .2, z], .2, GREY, [.8, .45, 0, 0]); } B.box(1.4, 3, 2.8, 13, .8, 0, WHITE, [0, .6, 0, 0]); return B.mesh(mG); })(); qd.position.set(TOWER.e + 6, 95, 0); site.add(qd);
  object3D.add(booster, ship, site, leaf);
  const cube = new THREE.BoxGeometry(2, 2, 2), rayU = () => ({ uProj: { value: new THREE.Vector4() }, uCamRot: { value: new THREE.Matrix3() }, uO: v3(), uR: { value: new THREE.Matrix3() }, uN3: N3, uBox: v3(10, 10, 10), uT: { value: 0 }, uSunL: v3(), uSunCol: v3() });
  const vol = (frag, u, defs, order) => { const m = new THREE.Mesh(cube, new THREE.ShaderMaterial({ uniforms: { ...rayU(), ...u }, vertexShader: RAY_VERT, fragmentShader: frag, defines: defs, transparent: true, depthWrite: false, side: THREE.BackSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; m.renderOrder = order; object3D.add(m); return m; };
  const plU = () => ({ uPl: { value: new THREE.Vector4(4, 1, 100, 0) }, uExp: { value: .05 }, uGround: { value: 0 }, uSunK: { value: 1 }, uDia: { value: 1 }, uCapA: { value: new THREE.Vector4() }, uCapB: { value: new THREE.Vector4() } });
  const plB = vol(PLUME_F, plU(), { PSTEPS: [20, 32, 44][quality], PBRIGHT: '1.5' }, 62), plS = vol(PLUME_F, plU(), { PSTEPS: [20, 32, 44][quality], PBRIGHT: '1.5' }, 63), steam = vol(STEAM_F, { uTau: { value: 0 }, uAmt: { value: 0 }, uFlame: { value: 0 }, uFlameY: { value: 10 }, uSky: v3(), uClip: v3() }, { SSTEPS: [24, 38, 56][quality] }, 61);
  // trail ribbon: one cross-section every half second of flight, kept in the Earth-fixed frame
  const NT = 260, tg = new THREE.BufferGeometry(), tP = new Float32Array(NT * 6), tT = new Float32Array(NT * 8), tD = new Float32Array(NT * 6), idx = []; for (let i = 0; i < NT - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const dyn = (a, n) => { const b = new THREE.BufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); return b; }; tg.setAttribute('position', dyn(tP, 3)); tg.setAttribute('aT', dyn(tT, 4)); tg.setAttribute('aD', dyn(tD, 3)); tg.setIndex(idx);
  const trail = new THREE.Mesh(tg, new THREE.ShaderMaterial({ uniforms: { uN3: N3, uSun: v3(), uSunCol: v3(), uSky: v3() }, vertexShader: TRAIL_V, fragmentShader: TRAIL_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); trail.frustumCulled = false; trail.renderOrder = 60; object3D.add(trail);
  const pathDt = .5, path = []; { let s = 0, last = null; for (let t = 0; t <= F.meco.t; t += pathDt) { const r = rawStack(t), p = spin(add(r.p, r.axis, -BL - 6), -OMEGA * t); if (last) s += len(add(p, last, -1)); last = p; path.push({ t, p, s, h: r.h - BL }); } }

  const m4 = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  const set3 = (u, a) => u.value.set(a[0], a[1], a[2]);
  // turning normal of the flight plane: keeps the heat shield facing down and the bay door up
  const azQ = (() => { const f = enu(VEH.site.lat, 0), a = F.G.azimuth * rad; return add(mul(f.east, Math.sin(a)), f.north, Math.cos(a)); })(), Wq = unit(cross(azQ, upQ));
  function basis(axisW) { const W = eqToWorld(spin(Wq, turn())), x = unit(add(W, axisW, -dot(W, axisW))); return [x, axisW, cross(x, axisW)]; }
  const place = (o, b, pos) => { m4.makeBasis(X.set(...b[0]), Y.set(...b[1]), Z.set(...b[2])); o.quaternion.setFromRotationMatrix(m4); o.position.set(pos[0], pos[1], pos[2]); };
  const setMat3 = (m, a, b, c) => m.set(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  function lights(mat, pos, sun, glow) { // pos: Earth-centred, world axes
    const r = len(pos), up = mul(pos, 1 / r), c = dot(up, sun), U = mat.uniforms, sc = sunColour(Math.max(0, glow.h), c), sk = skyLight(c), airK = Math.exp(-glow.h / 9000), g0 = sunColour(0, c), day = Math.max(0, c);
    set3(U.uUp, up); set3(U.uSun, sun); set3(U.uSunCol, sc); set3(U.uSky, sk); const land = glow.h < 3000 ? [.24, .21, .16] : [.17, .20, .25]; set3(U.uGroundCol, land.map((a, i) => a * (g0[i] * day + sk[i]) + (1 - airK) * sk[i] * .5)); U.uAir.value = airK; U.uHor.value = -Math.sqrt(Math.max(0, 1 - (RE / (RE + glow.h)) ** 2)); set3(U.uGlowPos, glow.pos || [0, -1e7, 0]); set3(U.uGlowCol, glow.col || [0, 0, 0]); return { sc, sk };
  }
  function plume(m, on, base, b, cam, ctx, sunW, o) { // base: nozzle plane relative to the camera
    m.visible = on; if (!on) return; const U = m.material.uniforms, pr = air(o.h).p / 101325, vac = clamp(-Math.log10(Math.max(pr, 1e-9)) / 3.2), v = vac ** 1.6, R0 = o.r;
    const Lv = o.len * mix(1, 5.5, v) * (.45 + .55 * o.thr), ex = mix(.045, .95, v ** 1.3), half = mix(R0 * 3.2 + Lv * .10, R0 * 5 + Lv * .62, v); let boxL = Lv * mix(1.5, 1.9, v); if (o.ground) boxL = Math.min(boxL, Math.max(1, o.ground));
    U.uPl.value.set(R0, o.thr, Lv, v); U.uExp.value = ex; U.uBox.value.set(half, boxL, half); U.uGround.value = o.ground && o.ground < Lv * 1.5 ? o.ground : 0; U.uDia.value = clamp(1.15 - v * 2.6); U.uT.value = o.T % 1000; U.uSunK.value = 1;
    setMat3(U.uR.value, b[0], b[1], b[2]); const c = mul(base, -1); U.uO.value.set(dot(c, b[0]), dot(c, b[1]), dot(c, b[2])); set3(U.uSunL, [dot(sunW, b[0]), dot(sunW, b[1]), dot(sunW, b[2])]); set3(U.uSunCol, o.sun); if (o.cap) { const w = add(o.cap.pos, base, -1), L = q => [dot(q, b[0]), dot(q, b[1]), dot(q, b[2])]; U.uCapA.value.set(...L(w), o.cap.len); U.uCapB.value.set(...L(o.cap.axis), 4.52); } else U.uCapB.value.w = 0;
    place(m, b, add(base, b[1], -boxL / 2)); m.scale.set(half, boxL / 2, half); view(U, ctx);
  }
  function view(U, ctx) { const P = ctx.camera.projectionMatrix.elements; U.uProj.value.set(P[0], P[5], P[8], P[9]); U.uCamRot.value.setFromMatrix4(m4.extractRotation(ctx.camera.matrixWorld)); }

  function update(ctx, T, earthPos) {
    const cam = add(ctx.cam, earthPos, -1), sun = unit(mul(earthPos, -1)), rel = p => add(p, cam, -1), t = api.t0 + T; ctx.camera.updateMatrixWorld();
    const st = stateAt(T), bs = boosterStateAt(T), sB = basis(st.axis), bB = basis(bs.axis), far = len(rel(st.posECI)), farB = len(rel(bs.posECI)), sf = earth ? earth.siteFrame(VEH.site.lat, VEH.site.lon, t) : null;
    const hB = bs.heightMSL, hS = st.heightMSL, bOn = bs.throttle > 0, sOn = T >= F.sep.t && st.throttle > 0, hot = T >= F.meco.t + .4 && T < F.sep.t;       // hot staging: ship engines start in the vented ring
    ship.visible = far < 4e6; booster.visible = farB < 4e6;
    // exhaust as a light source for the hull and the ground
    const nB = rawBooster(T).nB, fB = bOn ? bs.throttle * nB / 33 : 0, fS = sOn ? st.throttle : hot ? .5 : 0, fl = .93 + .07 * Math.sin(T * 47) * Math.sin(T * 31), pB = rel(add(bs.posECI, bs.axis, -14)), pS = rel(add(st.posECI, st.axis, -10)), prB = air(hB).p / 101325, glB = Math.sqrt(fB) * fl * 5200 * (.05 + .95 * prB), glS = Math.sqrt(fS) * fl * 500;
    const LB = lights(mB, bs.posECI, sun, { h: hB, pos: pB, col: [glB, glB * .55, glB * .25] }), LS = lights(mS, st.posECI, sun, glB > glS ? { h: hS, pos: pB, col: [glB, glB * .55, glB * .25] } : { h: hS, pos: pS, col: [glS * .8, glS * .8, glS] }); const lamp = T > tDoor && T < tRel + 600, lampO = { h: hS, pos: rel(add(add(st.posECI, sB[1], 27), sB[2], 17)), col: [300, 290, 270] }; if (lamp && !sOn) lights(mS, st.posECI, sun, lampO); lights(mL, st.posECI, sun, lamp ? lampO : { h: hS });   // work lights in the bay, so the release can be seen at night
    place(ship, sB, rel(st.posECI)); place(booster, bB, rel(bs.posECI));
    const ring = nB === 33 ? [1, 1, 1] : nB === 13 ? [1, 1, 0] : nB === 3 ? [1, 0, 0] : [0, 0, 0]; set3(mB.uniforms.uFire, ring.map(x => bOn ? x * bs.throttle : 0)); const nS = st.engines; set3(mS.uniforms.uFire, sOn ? [nS > 3 ? st.throttle : nS === 1 ? .6 : 0, nS >= 3 ? st.throttle : 0, 0] : hot ? [.6, .6, 0] : [0, 0, 0]);
    mB.uniforms.uFrost.value = clamp(1 - T / 75) * .95; mS.uniforms.uFrost.value = clamp(1 - T / 160) * .95; mB.uniforms.uSoot.value = clamp((T - 30) / 420);
    // bay door and folded Leaf
    hinge.rotation.x = 1.75 * smooth(tDoor, tDoor + 45, T); const lo = leafOut(T); leaf.visible = T > tDoor - 1 && far < 4e6; if (leaf.visible) place(leaf, sB, rel(add(add(st.posECI, sB[1], BAY[0] + 1.0), sB[2], lo)));
    // plumes
    const gB = sf ? dot(add(bs.posECI, sf.pos, -1), sf.up) : 1e9;
    plume(plB, (bOn) && farB < 5e6, rel(bs.posECI), bB, cam, ctx, sun, { h: hB, r: nB === 33 ? 4.2 : nB === 13 ? 2.9 : 1.6, thr: bs.throttle, len: nB === 33 ? 125 : nB === 13 ? 85 : 48, T, ground: gB < 400 && T < 600 ? gB : 0, sun: LB.sc });
    plume(plS, (sOn || hot) && far < 5e6, rel(st.posECI), sB, cam, ctx, sun, { h: hS, r: nS === 1 ? .8 : 3.2, cap: T > F.sep.t && T < F.sep.t + 60 ? { pos: rel(bs.posECI), axis: bs.axis, len: BL } : null, thr: hot ? .6 * smooth(F.meco.t + .4, F.sep.t, T) : nS === 1 ? .5 : st.throttle, len: hot ? 5 : nS === 1 ? 12 : 62, T, sun: LS.sc });
    // launch site
    const near = sf && len(rel(sf.pos)) < 4e5; site.visible = !!near; steam.visible = false; trail.visible = false;
    if (near) {
      const E = sf.east, Uu = sf.up, So = mul(sf.north, -1), b = [E, Uu, So], p0 = rel(sf.pos); place(site, b, p0); const L = lights(mG, sf.pos, sun, { h: 10, pos: rel(add(bs.posECI, bs.axis, -30)), col: [glB * 2, glB * 1.1, glB * .5] });
      const closing = smooth(bo.t - 5, bo.t + 2.5, T), open = T < 30 ? .16 + .5 * smooth(-1, 6, T) : mix(.66, .0, closing); arms.forEach((a, i) => { const s = i ? 1 : -1; a.position.set(TOWER.e + 6, VEH.catchBase + 61.2 - 2.0, s * 5.0); a.rotation.y = -s * open; }); qd.rotation.y = 1.35 * smooth(-1.5, 3, T);
      const enuOf = p => { const d = add(p, sf.pos, -1); return [dot(d, E), dot(d, sf.north), dot(d, Uu)]; }, dirOf = d => [dot(d, E), dot(d, sf.north), dot(d, Uu)];
      const sh = [{ base: [TOWER.e, 0, 0], axis: [0, 0, 1], length: TOWER.h, radius: 5.2 }, { base: [0, 0, 6], axis: [0, 0, 1], length: 10, radius: 7.6 }]; if (gB < 6000) sh.push({ base: enuOf(bs.posECI), axis: dirOf(bs.axis), length: T < F.sep.t ? BL + SL - 4 : BL - 4, radius: 4.5 }); sh.push({ base: [-222, 104, 0], axis: [0, 0, 1], length: 32, radius: 5.5 }); earth.setSiteShadows(sh);
      const gl = fB > 0 && gB < 2500 ? Math.sqrt(fB) : 0; earth.setSiteGlow(gl ? enuOf(add(bs.posECI, bs.axis, -Math.min(35, gB * .7))) : null, gl ? 22 : 0, [gl * 9000, gl * 4600, gl * 1900]);
      // steam: lift-off cloud, then a smaller one under the landing burn
      const second = T > bo.land && T < bo.t + 60, tau = second ? Math.max(0, T - (bo.t - 5)) * .5 : T - tIgn, amt = second ? .55 * clamp(tau * .4) * clamp((bo.t + 60 - T) / 40) : clamp(tau * .7) * clamp((130 - T) / 90);
      if (amt > 0 && tau > 0) { const U = steam.material.uniforms, hx = 440, hy = 150; steam.visible = true; U.uTau.value = tau; U.uAmt.value = amt; U.uFlame.value = gl * clamp((420 - gB) / 300) * fl; U.uFlameY.value = Math.min(gB, 60); U.uBox.value.set(hx, hy, hx); const cx = Math.min(hx, 1.45 * (20 + 240 * (1 - Math.exp(-tau / 9)) + 2.2 * tau) + tau), cy = Math.min(hy, 22 + 2.1 * (6 + 105 * (1 - Math.exp(-tau / 16)))); U.uClip.value.set(cx, cy, cx); setMat3(U.uR.value, ...b); const c = mul(p0, -1); U.uO.value.set(dot(c, E), dot(c, Uu), dot(c, So)); set3(U.uSunL, [dot(sun, E), dot(sun, Uu), dot(sun, So)]); set3(U.uSunCol, L.sc); set3(U.uSky, L.sk); place(steam, b, add(p0, Uu, cy / 2)); steam.scale.set(cx, cy / 2, cx); view(U, ctx); }
      if (T > 1 && T < 420) drawTrail(T, t, rel, sun);
    } else if (earth) { earth.setSiteGlow(null, 0); }
    if (!near && T > 1 && T < 420 && earth) drawTrail(T, t, rel, sun);
  }
  function drawTrail(T, t, rel, sun) {
    const n = Math.min(NT - 1, Math.floor(Math.min(T, F.meco.t) / pathDt) + 1), U = trail.material.uniforms, w = turn() + OMEGA * T, W = p => eqToWorld(spin(p, w)); if (n < 2) return; trail.visible = true; const up = unit(W(path[0].p));
    const live = T < F.meco.t, r = live ? rawStack(T) : null, tip = live ? { t: T, p: spin(add(r.p, r.axis, -BL - 6), -OMEGA * T), h: r.h - BL } : path.at(-1); if (live) { const q = path[n - 1]; tip.s = q.s + len(add(tip.p, q.p, -1)); }
    const east = W([0, 1, 0]); let prev = null; for (let i = 0; i < NT; i++) { const q = i < n ? path[i] : tip, a = Math.max(0, T - q.t), h = q.h, thin = clamp(-Math.log10(air(h).p / 101325) / 3.2);
      const wind = (4 + 26 * Math.exp(-(((h - 11000) / 6000) ** 2)) + 5 * Math.sin(h / 1700)) * a, p = add(rel(W(q.p)), east, wind), nx = i < n - 1 ? path[i + 1] : tip, dir = q === tip ? prev || up : unit(add(W(nx.p), W(q.p), -1).map(x => x + 1e-6)); prev = dir;
      const view = unit(mul(p, -1)), sd = unit(cross(dir, view)), wd = (4.5 + 2.6 * a ** .75) * (1 + 14 * thin ** 2 * clamp(a / 4)) + Math.min(40, a * 1.2);
      // water vapour freezes into a lasting trail between about 7 and 14 km; elsewhere it thins out fast
      const ice = Math.exp(-(((h - 10500) / 3600) ** 2)), life = 14 + 260 * ice, op = clamp((a - .12) * (h < 2000 ? .35 : .9)) * Math.exp(-a / life) * (.30 + .62 * ice + .12 * Math.exp(-h / 900)) * (1 - thin * .93) * clamp(1.15 - h / 52000);
      for (const s of [0, 1]) { const k = i * 2 + s, e = s ? 1 : -1; tP.set([p[0] + sd[0] * wd * e, p[1] + sd[1] * wd * e, p[2] + sd[2] * wd * e], k * 3); tT.set([e, (q.s || 0) % 60000, wd, op], k * 4); tD.set(dir, k * 3); } }
    for (const k of ['position', 'aT', 'aD']) tg.attributes[k].needsUpdate = true; const c = dot(up, sun); set3(U.uSun, sun); set3(U.uSunCol, sunColour(4000, c)); set3(U.uSky, skyLight(c));
  }
  // sim time of the first lift-off after `after` with the pad at `hour` local solar time, Earth at AU*[cos th, 0, -sin th]
  // Default hour: the one that puts the orbit plane on the day-night line, dawn side.
  const planeHour = (() => { const n = cross(S.at(-1).p, S.at(-1).v), h = 12 - Math.atan2(n[1], n[0]) / rad / 15; return ((h % 12) + 12) % 12; })();
  function t0For(theta = 0, after = 0, hour = planeHour) { const e = [C.AU * Math.cos(theta), 0, -C.AU * Math.sin(theta)], h = earth.solarHour(VEH.site.lon, after, e); return after + (((hour - h) % 24 + 24) % 24) / 24 * C.earth.day; }
  // Low sun is dim: exposure that shows the rocket well at this moment, about 2.4 on the pad at dawn and 1 in space
  const exposureAt = T => { const s = stateAt(T), e = earth?.sunDir || [-1, 0, 0], c = sunColour(s.heightMSL, dot(unit(s.posECI), e)), L = .3 * c[0] + .6 * c[1] + .1 * c[2]; return clamp(1 / (.12 + .88 * L), 1, 2.6); };
  Object.assign(api, { exposureAt, object3D, events, duration: tEnd, tStart: -20, stateAt, boosterStateAt, update, t0For, solarHour: planeHour, boosterLength: BL, shipLength: SL, site: VEH.site, release: tRel, flight: F, booster, ship, leaf, siteGroup: site,
    leafStateAt: T => { const s = stateAt(T), b = basis(s.axis); return { posECI: add(add(s.posECI, b[1], BAY[0] + 4), b[2], leafOut(T)), velECI: T < tRel ? s.velECI : add(s.velECI, b[2], .30), axis: b[1], out: leafOut(T) }; } });
  if (earth) api.t0 = t0For();
  return api;
}

// Same result in slices of a few tens of milliseconds, so a loading screen keeps moving.
export async function createLaunchAsync(THREE, opts = {}) {
  const breathe = () => new Promise(r => setTimeout(r, 0)), flight = fly({ noBooster: true, keepBooster: true }); await breathe(); flight.finishBooster(); await breathe(); const noise = noise3(THREE); await breathe();
  const meshes = {}; for (const [k, build] of [['booster', buildBooster], ['ship', buildShip], ['site', buildSite]]) { meshes[k] = build(THREE); await breathe(); }
  return createLaunch(THREE, { ...opts, flight, noise, meshes });
}
