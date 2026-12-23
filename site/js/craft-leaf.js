// The Leaf: one 700 m collector. Frame: hub centre at the origin, +Z is the film's sunward normal, capture ring on -Z (HARDWARE.md).
import { THREE, V, S, style, lin, Builder, box, lathe, cyl, torus, sphere, tube, pipe, prism, poly, M, mul, makeLighting, craftMaterial, lightUniforms, decals, canvasTexture, clamp01, ease, GLSL_NOISE, GLSL_LOCAL } from './craft-util.js';
import { createFilm, filmHalf } from './craft-film.js';

export const BOOM = { len: 494.97, root: 3.75, z: -0.8, side: 1.2, bay: 1.2 };
export const HUB = { flats: 7.0, z0: -5.0, z1: 1.0 };
const A = HUB.flats / 2, D2R = Math.PI / 180, RC = A / Math.cos(22.5 * D2R), HW = A * Math.tan(22.5 * D2R);
const coat = style(lin('#c3c0b6'), .5, .1);

/* ---------- lattice boom ---------- */
export function wireGeometry(list) {   // list of [A, B, radius, sides]; the shader gets the real radius and never lets a member drop under a pixel
  const P = [], N = [], U = [], C = [], Q = [], R = [], I = [];
  for (const [p0, p1, r, sides, st = coat] of list) {
    const a = V(...p0), b = V(...p1), d = b.clone().sub(a), l = d.length(); d.normalize(); const x = Math.abs(d.z) < .9 ? V(0, 0, 1).cross(d).normalize() : V(1, 0, 0).cross(d).normalize(), y = d.clone().cross(x), k = P.length / 3;
    for (let s = 0; s < sides; s++) { const f = s / sides * Math.PI * 2, n = x.clone().multiplyScalar(Math.cos(f)).addScaledVector(y, Math.sin(f));
      for (const [e, w] of [[a, 0], [b, l]]) { P.push(e.x, e.y, e.z); N.push(n.x, n.y, n.z); U.push(f * r, w); C.push(...st.color); Q.push(st.rough, st.metal, 0, 0); R.push(r); } }
    for (let s = 0; s < sides; s++) { const p = k + s * 2, q = k + (s + 1) % sides * 2; I.push(p, q, q + 1, p, q + 1, p + 1); }
  }
  const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
  f('position', P, 3); f('normal', N, 3); f('uv', U, 2); f('color', C, 3); f('aSurf', Q, 4); f('aRad', R, 1); g.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : I); return g;
}
function boomLattice(quality) {
  const L = BOOM.len, n = Math.round((L - 1) / BOOM.bay), rc = BOOM.side / Math.sqrt(3), list = [];
  const c = [0, 1, 2].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 3; return [rc * Math.cos(a), rc * Math.sin(a)]; });
  const at = (i, k) => [L - .5 - i * BOOM.bay, c[k][0], c[k][1]], sides = quality > 1 ? 5 : 4;
  for (let i = 0; i < n; i += 6) for (let k = 0; k < 3; k++) list.push([at(Math.min(n, i + 6), k), at(i, k), .034, quality ? 6 : 4]);
  for (let i = 0; i <= n; i++) for (let k = 0; k < 3; k++) { list.push([at(i, k), at(i, (k + 1) % 3), .017, sides]); if (i < n) list.push((i & 1) ? [at(i, k), at(i + 1, (k + 1) % 3), .013, sides] : [at(i + 1, k), at(i, (k + 1) % 3), .013, sides]); }
  return wireGeometry(list);
}
const boomMat4 = i => new THREE.Matrix4().makeRotationZ((45 + 90 * i) * D2R).setPosition(0, 0, BOOM.z);

/* ---------- hub ---------- */
const oct = (ap, z0, z1, hole = 0) => { const r = ap / Math.cos(22.5 * D2R), p = hole ? [[hole, z1], [hole, z0], [r, z0], [r, z1], [hole, z1]] : [[0, z0], [r, z0], [r, z1], [0, z1]]; return lathe(p, 8, { a0: 22.5 * D2R, a1: 382.5 * D2R, flat: true }); };
function buildHub() {
  const B = new Builder();
  // upper body: closed equipment section with a slot in each +-X, +-Y face for the stowed thruster arm
  B.add(oct(2.6, -1.84, .84), S.dark);
  for (let i = 0; i < 4; i++) {
    const rz = M(0, 0, 0, 0, 0, i * 90 * D2R), rd = M(0, 0, 0, 0, 0, (45 + i * 90) * D2R), w0 = 2.45 * Math.tan(22.5 * D2R), out = V(1, 0, 0).applyMatrix4(rz).toArray(), at = p => V(...p).applyMatrix4(rz).toArray();
    for (const s of [-1, 1]) { const q = [[2.45, .42], [A, .42], [A, HW], [2.45, w0]]; B.add(prism(s > 0 ? q : q.map(p => [p[0], -p[1]]).reverse(), -2.78, .84), S.mli, rz); }
    B.add(prism([[2.45, -w0], [A, -HW], [A, HW], [2.45, w0]], -1.84, .84), S.gold, rd);
    for (const s of [-1, 1]) { const q = [[2.45, .24], [A, .24], [A, HW], [2.45, w0]]; B.add(prism(s > 0 ? q : q.map(p => [p[0], -p[1]]).reverse(), -2.78, -1.84), S.gold, rd); }      // slot for the stowed radiator wing
    B.add(prism([[2.5, -.42], [A - .12, -.42], [A - .12, .42], [2.5, .42]], -2.78, -2.46), S.dark, rz);
    for (const f of [(22.5 + i * 90) * D2R, (67.5 + i * 90) * D2R]) B.add(box(.11, .11, 3.72, .02), S.alu, M((RC - .05) * Math.cos(f), (RC - .05) * Math.sin(f), -.97, 0, 0, f));
    // boom deployer mouth on the diagonal faces
    const dm = mul(rd, M(A, 0, BOOM.z, 0, Math.PI / 2, 0));
    B.add(lathe([[.76, -.05], [.92, -.05], [.92, .16], [.86, .22], [.78, .22], [.74, .16], [.74, -.4]], 6, { flat: true }), S.steel, dm); B.add(cyl(.74, .74, -.42, -.38, 6), S.black, dm);
    for (let k = 0; k < 6; k++) { const f = (30 + k * 60) * D2R; B.add(box(.14, .2, .2, .02), S.titan, mul(dm, M(.84 * Math.cos(f), .84 * Math.sin(f), .06, 0, 0, f))); }
    // equipment on the white faces: louvred thermal panels, avionics boxes, handrails, cable runs
    for (const s of [-1, 1]) {
      B.add(box(.05, .72, .55, .02), S.alu, mul(rz, M(A + .02, s * .93, .3))); for (let k = 0; k < 6; k++) B.add(box(.05, .62, .055, .012), S.black, mul(rz, M(A + .035, s * .93, .1 + k * .08, 0, .5)));
      B.add(box(.10, .5, .34, .03), S.grey, mul(rz, M(A + .04, s * .9, -2.35))); B.rail(at([A, s * .56, -1.95]), at([A, s * .56, -.75]), out);
      B.add(tube([A + .02, s * 1.36, -2.6], [A + .02, s * 1.36, .75], .02, 6), S.dark, rz); B.add(tube([A + .02, s * 1.30, -2.1], [A + .02, s * 1.30, .75], .014, 6), S.gold, rz);
    }
  }
  // decks and open lower ring
  B.add(oct(A, .84, 1.0), S.alu).add(oct(A, -2.92, -2.78), S.alu).add(oct(A, -5.0, -4.84, 1.1), S.alu);
  B.add(cyl(1.0, 1.0, -4.95, -2.9, 28, false), S.gold);
  for (let i = 0; i < 8; i++) {
    const g = M(0, 0, 0, 0, 0, 45 * i * D2R), w = i & 1 ? .3 : .42;                    // posts sit mid-face, between the tanks; on the diagonals they guide the radiator wing
    for (const s of [-1, 1]) B.add(tube([A - .1, s * w, -4.9], [A - .1, s * w, -2.85], .05, 8), S.alu, g);
    if (!(i & 1)) { B.add(tube([A - .1, -w, -4.8], [A - .1, w, -3.9], .028, 6), S.alu, g); B.add(tube([A - .1, w, -3.85], [A - .1, -w, -2.95], .028, 6), S.alu, g); B.add(tube([A - .1, -w, -3.88], [A - .1, w, -3.88], .028, 6), S.alu, g); }
    // argon tank, 1.75 m, held by two straps
    const t = (22.5 + 45 * i) * D2R, c = [2.95 * Math.cos(t), 2.95 * Math.sin(t), -3.88]; B.add(sphere(.875, 32, 20), style(lin('#cfcac0'), .34, .55, 1), M(...c));
    B.add(torus(.88, .02, 0, 40, 6), S.titan, M(...c, Math.PI / 2, 0, t)); B.add(torus(.88, .02, 0, 40, 6), S.titan, M(...c)); B.add(cyl(.09, .07, .86, .97, 10), S.steel, M(...c)); B.add(cyl(.09, .07, .86, .96, 10), S.steel, M(...c, Math.PI));
    B.add(pipe([[c[0] * .9, c[1] * .9, -4.79], [c[0] * .66, c[1] * .66, -4.77], [c[0] * .5, c[1] * .5, -4.68], [1.0 * Math.cos(t), 1.0 * Math.sin(t), -4.6]], .025, 6, 5), S.steel);
  }
  // passive capture ring, 1.2 m, with a grapple fixture in the middle and visual fiducials around it. No passage: nobody goes through here
  B.add(lathe([[.5, -5.02], [.5, -5.57], [.52, -5.6], [.58, -5.6], [.6, -5.58], [.6, -5.46], [.56, -5.42], [.56, -5.2], [.84, -5.04], [.84, -5.0]], 56), S.steel);
  for (let i = 0; i < 3; i++) { const f = (30 + i * 120) * D2R; B.add(box(.07, .2, .16, .015), S.titan, M(.585 * Math.cos(f), .585 * Math.sin(f), -5.33, 0, 0, f)); B.add(box(.05, .1, .05, .008), S.yellow, M(.61 * Math.cos(f), .61 * Math.sin(f), -5.38, 0, 0, f)); }
  B.add(cyl(.27, .27, -5.06, -5.0, 36, true, .008), S.white).add(cyl(.05, .035, -5.42, -5.06, 16), S.steel).add(sphere(.045, 16, 10), S.steel, M(0, 0, -5.43)); for (let i = 0; i < 3; i++) { const f = i * 120 * D2R; B.add(box(.2, .03, .09, .008), S.alu, M(.15 * Math.cos(f), .15 * Math.sin(f), -5.09, 0, 0, f)); } B.add(tube([.14, .14, -5.05], [.14, .14, -5.24], .01, 6), S.dark).add(cyl(.045, .045, -5.25, -5.24, 16), S.white, M(.14, .14, 0));
  for (let i = 0; i < 4; i++) { const f = i * 90 * D2R; B.add(box(.5, .5, .03, .006), S.white, M(1.55 * Math.cos(f), 1.55 * Math.sin(f), -5.012)); }
  for (let i = 0; i < 4; i++) { const f = (22.5 + 90 * i) * D2R, x = 2.2 * Math.cos(f), y = 2.2 * Math.sin(f); B.add(cyl(.09, .11, -5.12, -5.0, 14), S.black, M(x, y, 0)); B.add(cyl(.08, .08, -5.125, -5.12, 14), style([1, .97, .9], .4, 0, 0, 1.1), M(x, y, 0)); }
  for (const s of [-1, 1]) { B.add(tube([3.0 * s, 1.7 * s, -5], [3.0 * s, 1.7 * s, -5.55], .02, 6), S.steel); B.add(cyl(.11, .02, -5.6, -5.54, 14), S.white, M(3.0 * s, 1.7 * s, 0)); }
  return B;
}
function decalAtlas() {
  return canvasTexture(1024, 512, (c, w, h) => {
    const F = (wt, px) => { c.font = `${wt} ${px}px "Helvetica Neue",Arial,sans-serif`; };
    c.clearRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#16181b'; F(700, 190); c.fillText('LEAF 1', 512, 132);
    const tag = (x, seed) => { c.fillStyle = '#0c0d0f'; c.fillRect(x, 280, 200, 200); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((seed >> (i * 5 + j)) & 1) { c.fillStyle = '#f4f3ee'; c.fillRect(x + 30 + i * 28, 310 + j * 28, 28.5, 28.5); } }; tag(400, 0x15a6e93); tag(640, 0x0e5b2d6); c.fillStyle = '#16181b';
    F(700, 60); c.fillText('LEAF 1', 160, 320); F(400, 34); c.fillText('Collector, 700 m', 160, 380);
  });
}

/* ---------- thruster arm and pod ---------- */
// One 100 kW Hall thruster: base at the origin of m, firing along its +z
export function thrusterUnit(B, m) {
  B.add(cyl(.13, .13, 0, .08, 12), S.titan, m); B.add(lathe([[.13, .05], [.235, .05], [.25, .07], [.25, .17], [.24, .18]], 28), S.dark, m);
  const g = poly(Array.from({ length: 28 }, (_, i) => [.242 * Math.cos(i / 28 * 6.28318), .242 * Math.sin(i / 28 * 6.28318), .18]), [0, 0, 1]); for (let q = 0; q < 28; q++) { g.u[q * 2] = g.p[q * 3]; g.u[q * 2 + 1] = g.p[q * 3 + 1]; }
  B.add(g, style(lin('#8b8880'), .5, .5, 7), m); B.add(tube([.2, .2, .09], [.17, .17, .215], .018, 6), S.steel, m); return B;
}
const PIV = 3.1, REACH = A + 6 - PIV;    // hinge line, and length to the pod centre (6 m clear of the hub face)
function buildArm(skip = false) {
  const B = new Builder(), h = .15;
  for (const [y, z] of [[h, h], [-h, h], [-h, -h], [h, -h]]) B.add(tube([.05, y, z], [REACH - .7, y, z], .022, 6), S.alu);
  const n = 11, st = (REACH - .8) / n; for (let i = 0; i < n; i++) { const x = .1 + i * st, x2 = x + st, s = i & 1 ? 1 : -1;
    for (const e of [-1, 1]) { B.add(tube([x, e * h, -s * h], [x2, e * h, s * h], .011, 5), S.alu); B.add(tube([x, -s * h, e * h], [x2, s * h, e * h], .011, 5), S.alu); } B.add(tube([x, h, -h], [x, h, h], .011, 5), S.alu); B.add(tube([x, -h, -h], [x, -h, h], .011, 5), S.alu); }
  B.add(cyl(.17, .17, -.3, .3, 20, true, .02), S.titan, M(0, 0, 0, Math.PI / 2)); B.add(box(.3, .34, .34, .03), S.dark, M(.2, 0, 0));
  B.add(pipe([[.2, .05, .2], [1.5, .06, .2], [3.5, .04, .19], [REACH - .7, .05, .2]], .028, 6, 4), S.gold).add(pipe([[.2, -.05, .2], [2, -.07, .2], [4, -.04, .19], [REACH - .7, -.05, .2]], .02, 6, 4), S.steel);
  // pod: 1.4 x 3.2 m, ten 0.5 m Hall thrusters in two rows of five, firing along -Z
  const x0 = REACH; B.add(box(1.36, 3.12, .22, .04), S.mli, M(x0, 0, .1)); B.add(box(1.42, 3.2, .05, .015), S.alu, M(x0, 0, -.03)); B.add(box(.5, .7, .2, .03), S.titan, M(x0 - .65, 0, .02));
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const x = x0 + s * .33, y = (k - 2) * .62, m = M(x, y, -.05, Math.PI);
    if (skip && s < 0 && k === 2) B.add(cyl(.15, .15, 0, .012, 20), S.black, m); else thrusterUnit(B, m); }      // the +X pod leaves one socket empty: its unit is a separate, replaceable part
  // work lamp under the arm end, aimed at the docking side
  B.add(tube([REACH - 1.1, 0, -.14], [REACH - 1.1, 0, -.24], .03, 6), S.titan); const lm = M(REACH - 1.1, 0, -.3, 0, Math.PI + .72, 0); B.add(cyl(.09, .13, -.08, .1, 16), S.black, lm); B.add(cyl(.115, .115, .1, .105, 16), style([1, .96, .88], .4, 0, 0, 2.2), lm);
  return B;
}
function plumeMesh(L) {
  const B = new Builder(), prof = []; for (let i = 0; i <= 14; i++) { const t = i / 14; prof.push([.16 + 2.0 * Math.pow(t, 1.15), .2 + 7 * t]); }
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const g = lathe(prof, 18, { smooth: true }); for (let i = 0; i < g.p.length / 3; i++) g.u[i * 2 + 1] = (g.p[i * 3 + 2] - .2) / 7; B.add(g, S.white, M(REACH + s * .33, (k - 2) * .62, -.05, Math.PI, 0)); }
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uThrust: L.uThrust, uGain: L.uGain, uTime: L.uTime },
    vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 vN,vE; varying float vT; void main(){ vT=uv.y; vN=normalMatrix*normal; vec4 mvPosition=modelViewMatrix*vec4(position,1.); vE=-mvPosition.xyz; gl_Position=projectionMatrix*mvPosition;
      #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <logdepthbuf_pars_fragment>
      uniform float uThrust,uGain,uTime; varying vec3 vN,vE; varying float vT; void main(){
      #include <logdepthbuf_fragment>
      float c=abs(dot(normalize(vN),normalize(vE))); float a=pow(c,1.7)*(exp(-vT*7.)*.9+exp(-vT*2.2)*.16)*smoothstep(1.,.55,vT); vec3 k=mix(vec3(.50,.48,1.),vec3(.26,.20,.95),smoothstep(0.,.35,vT));
      gl_FragColor=vec4(k*a*uThrust*uGain*.03*(1.+.03*sin(uTime*31.)),1.); }` });
  const m = B.mesh(mat, 'plume'); m.renderOrder = 5; return m;
}

/* ---------- booms seen from far away: a strip of the right brightness, never thinner than a pixel ---------- */
function ribbon(L, uBoom) {
  const n = 80, P = [], U = [], I = []; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { P.push(i / n, 0, 0); U.push(s, 0); } for (let i = 0; i < n; i++) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const r0 = BOOM.root.toFixed(2);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, lights: true, toneMapped: false, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...lightUniforms(L), uBoom },
    vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      uniform float uBoom,uPx; varying float vA; varying vec3 vP; void main(){ vec3 p=vec3(mix(${r0},max(uBoom,${r0}),position.x),0.,0.); vec4 q=instanceMatrix*vec4(p,1.); vP=q.xyz; vec4 mvPosition=modelViewMatrix*q;
      vec3 ax=normalize((modelViewMatrix*instanceMatrix*vec4(1.,0.,0.,0.)).xyz); vec3 sd=normalize(cross(ax,normalize(-mvPosition.xyz))+vec3(0.,1e-5,0.)); float d=length(mvPosition.xyz); float w=max(.6,.8*uPx*d); mvPosition.xyz+=sd*uv.x*w;
      vA=.6/w*.30*smoothstep(.09,.22,d*uPx)*step(${(BOOM.root + .5).toFixed(2)},uBoom); gl_Position=projectionMatrix*mvPosition;
      #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <lights_pars_begin>
      #include <logdepthbuf_pars_fragment>
      ${GLSL_NOISE}${GLSL_LOCAL}
      varying float vA; varying vec3 vP; void main(){
      #include <logdepthbuf_fragment>
      vec3 E=vec3(0.);
      #if NUM_DIR_LIGHTS > 0
        E=directionalLights[0].color;
      #endif
      vec3 c=vec3(.52,.50,.45)*(E/3.14159*.42*sunVis(vP)+localEnv(vP,vec3(0.,0.,-1.),1.)); gl_FragColor=vec4(c,vA); }` });
  const m = new THREE.InstancedMesh(g, mat, 4); m.frustumCulled = false; m.renderOrder = 1; m.name = 'boom-far'; for (let i = 0; i < 4; i++) m.setMatrixAt(i, boomMat4(i)); return m;
}

/* ---------- the Leaf ---------- */
export function createLeaf(_T, { quality = 1 } = {}) {
  const root = new THREE.Group(); root.name = 'leaf'; const L = makeLighting({ mode: 1 }); L.root(root); root.userData.lighting = L;
  const mat = craftMaterial(L, { name: 'leaf-hull' });
  root.add(buildHub().mesh(mat, 'hub'));
  // film magazine: four stacks of folded film round a mast, sinking as the film leaves
  const dr = new Builder(), stack = style(lin('#3a3d47'), .4, .3, 8);
  for (let i = 0; i < 4; i++) { const a0 = (i * 90 - 39) * D2R, a1 = (i * 90 + 39) * D2R; dr.add(lathe([[.7, 0], [2.5, 0], [2.5, 1], [.7, 1]], 14, { a0, a1 }), stack);
    for (const a of [a0, a1]) { const c = Math.cos(a), s = Math.sin(a), n = a === a0 ? [s, -c, 0] : [-s, c, 0]; dr.add(poly([[.7 * c, .7 * s, 0], [2.5 * c, 2.5 * s, 0], [2.5 * c, 2.5 * s, 1], [.7 * c, .7 * s, 1]], n), stack); }
    const g = (i * 90 + 45) * D2R; dr.add(box(.16, .16, 1, .02), S.alu, M(2.45 * Math.cos(g), 2.45 * Math.sin(g), .5, 0, 0, g)); } dr.add(cyl(.5, .5, 0, 1, 20), S.dark);
  const drum = dr.mesh(mat, 'magazine'); root.add(drum);
  const lb = new Builder(); lb.add(cyl(2.62, 2.62, 0, .1, 48, true, .02), S.alu).add(cyl(2.3, 2.3, .1, .2, 48), S.dark).add(lathe([[0, .2], [3.86, .2], [3.88, .22], [3.88, .24], [3.86, .26], [0, .26]], 72), S.mli); for (let i = 0; i < 8; i++) { const f = (22.5 + 45 * i) * D2R; lb.add(tube([2.3 * Math.cos(f), 2.3 * Math.sin(f), .1], [3.6 * Math.cos(f), 3.6 * Math.sin(f), .2], .03, 6), S.alu); }
  lb.add(cyl(.32, .28, .26, .42, 24, true, .02), S.gold).add(cyl(.2, .2, .42, .425, 20), S.black);
  const lid = lb.mesh(mat, 'sunshade'); root.add(lid);
  // arms
  const armG = buildArm().geometry(), armX = buildArm(true).geometry(), unit = thrusterUnit(new Builder(), M(REACH - .33, 0, -.05, Math.PI)).mesh(mat, 'swap-unit'), arms = [], plumes = [], P0 = plumeMesh(L);
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(), p = new THREE.Group(); g.rotation.z = i * 90 * D2R; p.position.set(PIV, 0, -2); g.add(p); const am = new THREE.Mesh(i ? armG : armX, mat); am.name = 'arm'; p.add(am); if (!i) p.add(unit); const pl = i ? new THREE.Mesh(P0.geometry, P0.material) : P0; pl.name = 'plume'; pl.renderOrder = 5; p.add(pl); plumes.push(pl); root.add(g); arms.push(p); }
  // radiators: 4 wings, each of 5 hinged panels 2.4 x 3 m
  const PN = 5, PW = 12 / PN, rb = new Builder(); rb.add(box(PW - .02, .035, 2.9, .008), S.rad); for (const s of [-1, 1]) rb.add(box(.05, .052, 3.0, .01), S.alu, M(s * (PW / 2 - .03), 0, 0)).add(box(PW, .05, .05, .01), S.steel, M(0, 0, s * 1.47));
  const rad = new THREE.InstancedMesh(rb.geometry(), craftMaterial(L, { name: 'radiator' }), 4 * PN); rad.frustumCulled = false; rad.name = 'radiators'; root.add(rad);
  // booms
  const uBoom = { value: BOOM.len };
  const wm = craftMaterial(L, { wire: true, name: 'lattice', extraUniforms: { uBoom }, extraVertex: { key: 'boom', head: 'uniform float uBoom;', body: `transformed.x=max(transformed.x+uBoom-${BOOM.len.toFixed(2)},${BOOM.root.toFixed(2)}); bool inHub=transformed.x<=${(BOOM.root + .001).toFixed(3)};`, wire: 'float fd=smoothstep(.09,.22,d*uPx); vCov*=1.-fd; if(fd>=1.) transformed=vec3(0.); if(inHub) transformed=vec3(3.6,0.,0.);' } });
  const boom = new THREE.InstancedMesh(boomLattice(quality), wm, 4); boom.frustumCulled = false; boom.name = 'booms'; boom.renderOrder = 1.5; for (let i = 0; i < 4; i++) boom.setMatrixAt(i, boomMat4(i)); root.add(boom);
  const rib = ribbon(L, uBoom); root.add(rib);
  // tip fittings (pulley, corner clamp, beacon) and the halyards that draw the film corners out
  const tb = new Builder(), rc = BOOM.side / Math.sqrt(3); tb.add(prism([0, 1, 2].map(k => { const a = -Math.PI / 2 + k * 2 * Math.PI / 3; return [(rc + .06) * Math.cos(a), (rc + .06) * Math.sin(a)]; }), 0, .12), S.alu, new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)).setPosition(-.5, 0, 0));
  tb.add(cyl(.18, .18, -.05, .05, 20, true, .015), S.titan, M(-.2, 0, .5, Math.PI / 2)).add(box(.3, .06, .5, .02), S.steel, M(-.24, .1, .3)).add(box(.3, .06, .5, .02), S.steel, M(-.24, -.1, .3)).add(cyl(.05, .05, -.45, -.1, 10), S.dark, M(-.3, 0, 0)).add(box(.2, .14, .14, .02), S.dark, M(-.3, 0, -.12)).add(sphere(.06, 12, 8), style([1, .25, .12], .4, 0, 0, 2.5), M(-.3, 0, -.5));
  const tip = new THREE.InstancedMesh(tb.geometry(), craftMaterial(L, { name: 'tip' }), 4); tip.frustumCulled = false; tip.name = 'tips'; root.add(tip);
  const line = new THREE.InstancedMesh(wireGeometry([[[0, 0, 0], [1, 0, 0], .01, 4, S.steel]]), craftMaterial(L, { wire: true, name: 'line' }), 4); line.frustumCulled = false; line.name = 'halyards'; root.add(line);
  const film = createFilm(L, { quality }); root.add(film.mesh);
  // markings
  const atlas = decalAtlas(), dl = [], face = (x, y, z) => new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)).setPosition(x, y, z);
  for (let i = 0; i < 4; i++) dl.push({ m: mul(M(0, 0, 0, 0, 0, i * 90 * D2R), face(A + .012, .95, -.55)), w: .72, h: .36, r: [0, .2, .32, .45] });
  for (let i = 0; i < 4; i++) { const f = i * 90 * D2R, u = (i & 1 ? 640 : 400) / 1024; dl.push({ m: M(1.55 * Math.cos(f), 1.55 * Math.sin(f), -5.031, 0, Math.PI, f), w: .4, h: .4, r: [u, 1 - 480 / 512, u + 200 / 1024, 1 - 280 / 512] }); }
  const dec = decals(L, atlas, dl), name = decals(L, atlas, [{ m: M(0, -1.7, .268), w: 4.4, h: 1.1, r: [0, .5, 1, 1] }]); root.add(dec); lid.add(name);
  L.attach(root);

  let k = -1, thrust = 0, serviced = false; const m4 = new THREE.Matrix4(), wp = V(0, 0, 0), cp = V(0, 0, 0), lampPow = [30, 11, 17, 8];
  function setDeploy(v) {
    v = clamp01(v); if (v === k) return api; k = v; const arm = ease(k / .1), rd = ease((k - .02) / .1), b = clamp01((k - .12) / .43), f = k <= .55 ? 0 : clamp01((k - .55) / .45);
    arms.forEach(a => { a.rotation.y = -Math.PI / 2 * (1 - arm); });
    // radiators: the folded wing slides out of its slot between two tanks, then opens like a concertina; every panel keeps the hub axis in its plane
    const sl = ease(rd / .4), th = (1 - ease((rd - .35) / .65)) * Math.PI; for (let i = 0; i < 4; i++) { let r = 3.56 - 2.46 * (1 - sl), t = -.114 * th / Math.PI; for (let j = 0; j < PN; j++) { const a = j & 1 ? th : 0, dx = Math.cos(a), dy = Math.sin(a);
      m4.makeRotationZ((45 + 90 * i) * D2R).multiply(M(r + dx * PW / 2, t + dy * PW / 2, -3.42, 0, 0, a)); rad.setMatrixAt(i * PN + j, m4); r += dx * PW; t += dy * PW + .057 * th / Math.PI; } } rad.instanceMatrix.needsUpdate = true;
    // booms extrude tip first at a steady rate with a soft start and stop
    const e = b < .06 ? b * b / .12 : b > .94 ? .94 - (1 - b) * (1 - b) / .12 : b - .03, r1 = BOOM.root + .56, bl = r1 + (BOOM.len - r1) * e / .94; uBoom.value = bl;
    for (let i = 0; i < 4; i++) tip.setMatrixAt(i, m4.copy(boomMat4(i)).multiply(M(b > 0 ? bl : A + .3, 0, 0, 0, 0, 0, b > 0 ? 1 : .001))); tip.instanceMatrix.needsUpdate = true;
    // film follows; the stacks in the magazine shrink with it
    const ff = f <= 0 ? 0 : .004 + .996 * (f < .8 ? f * 1.11111 : 1 - (1 - f) * (1 - f) * 2.77778); film.set(Math.min(1, ff)); const h = 4.98 * (1 - Math.min(1, ff)) + .02; drum.scale.z = h; drum.position.z = 1.0; lid.position.z = 1.0 + h;
    const c0 = f > 0 ? filmHalf(ff) * Math.SQRT2 - .5 : A, c1 = bl - .3; line.visible = b > 0 && f < .999; for (let i = 0; i < 4; i++) line.setMatrixAt(i, m4.copy(boomMat4(i)).multiply(M(c0, 0, .72, 0, 0, 0, [Math.max(.01, c1 - c0), 1, 1]))); line.instanceMatrix.needsUpdate = true;
    const on = arm > .95 ? 1 : 0, lx = PIV + REACH - 1.1; for (let i = 0; i < 4; i++) { const a = i * 90 * D2R; L.lamp(i, [lx * Math.cos(a), lx * Math.sin(a), -2.35], [-lx * Math.cos(a), -lx * Math.sin(a), -9.5], [1, .955, .88], lampPow[i] * 5 * on, .86, .5); } L.uBounce.value = on;
    return api;
  }
  function setThrust(t) { thrust = clamp01(t); L.uThrust.value = thrust; plumes.forEach((p, i) => { p.visible = thrust > .002 && !(serviced && (i & 1)); }); return api; }
  const api = { object3D: root, setDeploy, setThrust, lighting: L, film,
    setServicing(v) { serviced = !!v; return setThrust(thrust); },            // the +-Y pods stay off so their exhaust never reaches the Steward's solar wings
    setWorkLights(g) { L.uGain.value = g; return api; }, setSeamGlow(g) { film.uniforms.uSeam.value = g; return api; },
    lodRadii: { lattice: 250, detail: 3000, sprite: 60000 },
    update(ctx, { sunDirLocal } = {}) { L.tick(ctx, sunDirLocal);
      const st = !!root.parent?.children.find(c => c.name === 'steward' && c.visible); unit.visible = !st; if (st !== serviced) { api.setServicing(st); if (!st) for (let i = 4; i < 7; i++) L.uLampCol.value[i].set(0, 0, 0); }      // a docked Steward handles that thruster itself and brings its own lamps
      if (!ctx?.camera) return; root.getWorldPosition(wp); const d = wp.distanceTo(ctx.camera.getWorldPosition(cp)), px = 1 / (L.uPx.value * Math.max(d, 1));   // pixels per metre at the hub
      const out = uBoom.value > BOOM.root + .6; boom.visible = out && Math.max(0, d - 500) * L.uPx.value < .22; rib.visible = out && (d + 500) * L.uPx.value > .09; dec.visible = name.visible = px > 1; for (const a of arms) a.parent.visible = px > .15; tip.visible = Math.max(1, d - 500) * L.uPx.value < 2; },
    dispose() { root.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); atlas.dispose(); } };
  setDeploy(1); setThrust(0); return api;
}
export const SWAP = { base: [PIV + REACH - .33, 0, -2.05] };      // mounting face of the replaceable thruster, firing along -Z
export const LAMP_RING = { r: PIV + REACH - 1.1, z: -2.35, power: [30, 11, 17, 8] };
