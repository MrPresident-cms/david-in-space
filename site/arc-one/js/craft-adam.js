// David, 1.75 m. A plain, clean figure: smooth shapes blended from simple solids, turned into a mesh once at start-up.
// Own frame: feet at the origin, y up, facing +z. Fictional, not modelled on any real person.
import { THREE, V, S, style, lin, Builder, sphere, torus, pipe, cyl, M, makeLighting, craftMaterial, canvasTexture } from './craft-util.js';
import { SCALE_MAT, ROOM_MAT, craftLamps, roomLamps } from './craft-spots.js';

/* ---------- distance functions ---------- */
const { hypot, min, max, abs } = Math;
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { const X = x - cx, Y = y - cy, Z = z - cz, a = hypot(X / rx, Y / ry, Z / rz), b = hypot(X / rx / rx, Y / ry / ry, Z / rz / rz); return b < 1e-9 ? -min(rx, ry, rz) : a * (a - 1) / b; };
function limb(x, y, z, A, B, ra, rb) { const bx = B[0] - A[0], by = B[1] - A[1], bz = B[2] - A[2], px = x - A[0], py = y - A[1], pz = z - A[2], t = max(0, min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))); return hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t); }

/* ---------- surface nets: distance field to mesh ---------- */
export function polygonise(f, lo, hi, h) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / h) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k), id = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], I = [];
  const BK = 5, far = h * BK * 1.5;       // skip blocks that are clearly all inside or all outside
  for (let K = 0; K < nz; K += BK) for (let J = 0; J < ny; J += BK) for (let Q = 0; Q < nx; Q += BK) { const c = f(lo[0] + (Q + 2) * h, lo[1] + (J + 2) * h, lo[2] + (K + 2) * h), skip = abs(c) > far;
    for (let k = K; k < min(nz, K + BK); k++) for (let j = J; j < min(ny, J + BK); j++) for (let i = Q; i < min(nx, Q + BK); i++) D[at(i, j, k)] = skip ? c : f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h); }
  const C = []; for (let c = 0; c < 8; c++) C.push([c & 1, c >> 1 & 1, c >> 2 & 1]); const E = []; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) if ([1, 2, 4].includes(a ^ b)) E.push([a, b]);
  const d = new Float32Array(8), e = h * .35, gr = (x, y, z) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = at(i, j, k); let s = 0; for (let c = 0; c < 8; c++) { d[c] = D[o + (c & 1) + (c >> 1 & 1) * nx + (c >> 2) * nx * ny]; if (d[c] < 0) s++; } if (!s || s === 8) continue; let x = 0, y = 0, z = 0, m = 0;
    for (const [a, b] of E) if (d[a] < 0 !== d[b] < 0) { const t = d[a] / (d[a] - d[b]); x += C[a][0] + t * (C[b][0] - C[a][0]); y += C[a][1] + t * (C[b][1] - C[a][1]); z += C[a][2] + t * (C[b][2] - C[a][2]); m++; }
    let p = [lo[0] + (i + x / m) * h, lo[1] + (j + y / m) * h, lo[2] + (k + z / m) * h]; const g = gr(...p), d0 = max(-h * .5, min(h * .5, f(...p))); p = p.map((v, q) => v - g[q] * d0); id[o] = P.length / 3; P.push(...p); N.push(...gr(...p)); }
  const quad = (a, b, c, d, s) => { if (min(a, b, c, d) < 0) return; s ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = D[at(i, j, k)] < 0;
    if (a !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], a);
    if (a !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], a);
    if (a !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], a); }
  return { P, N, I };
}
export function netGeometry({ P, N, I }, st) {
  const n = P.length / 3, g = new THREE.BufferGeometry(), C = new Float32Array(n * 3), Q = new Float32Array(n * 4); for (let i = 0; i < n; i++) { C.set(st.color, i * 3); Q.set([st.rough, st.metal, st.emit || 0, st.kind || 0], i * 4); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aSurf', new THREE.BufferAttribute(Q, 4)); g.setIndex(I); return g;
}

/* ---------- the body. Joints per pose; the left side is +x ---------- */
export const POSES = {
  console: { arms: [{ S: [.180, 1.392, -.012], E: [.268, 1.150, .055], W: [.222, 1.092, .305], f: [0, 0, 1], u: [1, 0, 0], b: [0, 1, 0] }, { S: [-.180, 1.392, -.012], E: [-.275, 1.152, .045], W: [-.222, 1.094, .300], f: [0, 0, 1], u: [-1, 0, 0], b: [0, 1, 0] }], leg: { H: [.088, .90, -.002], K: [.098, .50, .012], A: [.106, .16, -.012] } },
  stand: { arms: [{ S: [.180, 1.392, -.012], E: [.246, 1.136, -.030], W: [.262, .892, .040], f: [-.03, -.97, .23], u: [0, -.23, -.97], b: [1, 0, 0] }, { S: [-.180, 1.392, -.012], E: [-.248, 1.136, -.026], W: [-.264, .892, .052], f: [.03, -.96, .27], u: [0, -.27, -.96], b: [-1, 0, 0] }], leg: { H: [.088, .90, -.002], K: [.104, .50, .010], A: [.116, .16, -.012] } },
  seated: { arms: [{ S: [.180, 1.392, -.012], E: [.262, 1.160, .075], W: [.170, 1.140, .320], f: [-.1, 0, 1], u: [1, 0, .1], b: [0, 1, 0] }, { S: [-.180, 1.392, -.012], E: [-.262, 1.160, .075], W: [-.170, 1.140, .320], f: [.1, 0, 1], u: [-1, 0, .1], b: [0, 1, 0] }], leg: { H: [.090, .935, .02], K: [.115, .925, .44], A: [.120, .555, .42] } },
};
export const suitField = P => (x, y, z) => {
  const a = abs(x), { H, K, A } = P.leg; let d = ell(x, y, z, 0, .955, -.008, .160, .125, .112); d = smin(d, ell(x, y, z, 0, 1.085, -.002, .147, .16, .101), .09); d = smin(d, ell(x, y, z, 0, 1.265, -.006, .166, .165, .116), .10);
  d = smin(d, min(limb(a, y, z, [.03, 1.438, -.022], [.150, 1.396, -.014], .050, .052), limb(x, y, z, [0, 1.38, -.016], [0, 1.472, -.024], .058, .0565)), .045); d = smin(d, ell(a, y, z, .072, 1.29, .062, .075, .06, .045), .05); d = smin(d, ell(a, y, z, .07, .925, -.055, .082, .088, .072), .06);
  d = smin(d, limb(a, y, z, H, K, .092, .063), .045); d = smin(d, limb(a, y, z, K, A, .063, .055), .03); d = smin(d, ell(a, y, z, K[0] + (A[0] - K[0]) * .38, K[1] + (A[1] - K[1]) * .38, K[2] + (A[2] - K[2]) * .38 - .034, .058, .11, .058), .04); d = smin(d, limb(a, y, z, [A[0], A[1] + .02, A[2]], A, .060, .060), .02);
  const m = P.arms[x > 0 ? 0 : 1]; d = smin(d, limb(x, y, z, m.S, m.E, .057, .047), .05); d = smin(d, limb(x, y, z, m.E, m.W, .047, .037), .03);
  return smin(d, hypot(hypot(x, z + .023) - .0565, y - 1.476 + .16 * (z + .02)) - .0115, .018);      // collar last
};
export const bootField = ([ax, ay, az]) => (x, y, z) => { const a = abs(x), Y = y - ay + .16, q = ax - .106, w = z - az - .012; let d = limb(a - q, Y, w, [.107, .20, -.014], [.110, .07, -.022], .052, .047); d = smin(d, limb(a - q, Y, w, [.110, .046, -.045], [.126, .040, .125], .043, .041), .035); d = smin(d, ell(a - q, Y, w, .120, .045, .09, .047, .045, .08), .03); return max(d, -Y + .002); };
export function handField(m) {       // relaxed hand: f along the fingers, u across the knuckles away from the thumb, b out of the back of the hand
  const o = m.W, p = (x, y, z) => [0, 1, 2].map(i => o[i] + m.u[i] * x + m.b[i] * y + m.f[i] * z), F = [];
  [[.030, 0], [.011, .006], [-.009, .005], [-.028, -.002]].forEach(([u, l]) => { const k = p(u - .008, .001, .082 + l), m1 = p(u * 1.05 - .010, -.006, .116 + l), t = p(u * 1.0 - .011, -.030, .136 + l * .8); F.push([k, m1, .0098, .0090], [m1, t, .0090, .0078]); });
  F.push([p(-.030, -.006, .028), p(-.046, -.016, .064), .0125, .0105], [p(-.046, -.016, .064), p(-.042, -.030, .088), .0105, .0088]); const a = p(0, -.002, -.03), b = p(-.006, -.004, .045), c = p(-.030, -.003, .056), e = p(.022, -.003, .062);
  return (x, y, z) => { let d = limb(x, y, z, a, b, .0265, .024); d = smin(d, limb(x, y, z, c, e, .0165, .0160), .024); for (const f of F) d = smin(d, limb(x, y, z, ...f), .009); return d; };
}
const HC = [0, 1.555, -.02];          // the head turns about this point
export function headField(x, y, z) {
  const a = abs(x); let d = ell(x, y, z, 0, 1.652, -.014, .0755, .0915, .0945); d = smin(d, ell(x, y, z, 0, 1.592, .022, .0565, .0615, .0640), .045); d = smin(d, ell(x, y, z, 0, 1.553, .060, .026, .020, .022), .035); d = smin(d, ell(a, y, z, .040, 1.612, .048, .025, .022, .026), .03);
  d = smin(d, ell(a, y, z, .026, 1.664, .068, .030, .010, .016), .022); { const q = -ell(a, y, z, .031, 1.641, .096, .019, .012, .017), h = max(.014 - abs(d - q), 0) / .014; d = max(d, q) + h * h * .0035; }
  d = smin(d, limb(x, y, z, [0, 1.655, .078], [0, 1.614, .098], .0065, .0115), .014); d = smin(d, ell(a, y, z, .009, 1.611, .090, .0085, .0075, .010), .008); d = smin(d, ell(x, y, z, 0, 1.5865, .0775, .0225, .0065, .0110), .008); d = smin(d, ell(x, y, z, 0, 1.5770, .0755, .0185, .0065, .0110), .006);
  d = smin(d, ell(a, y, z, .0765, 1.627, -.010, .0095, .030, .0175), .008); return smin(d, limb(x, y, z, [0, 1.468, -.022], [0, 1.575, -.014], .0480, .0485), .03);
}
export function hairField(x, y, z) { let d = ell(x, y, z, 0, 1.659, -.020, .0835, .0915, .1025); d = smin(d, ell(x, y, z, .014, 1.732, .022, .058, .016, .052), .03); const front = 1.697 - 3.2 * x * x - .0025 * Math.sin(x * 160), line = z > .03 ? front : z > -.03 ? 1.640 + (front - 1.640) * (z + .03) / .06 : 1.640 - .062 * min(1, (-.03 - z) / .035); const c = (line - y) * .8, k = .012, h = max(k - abs(d - c), 0) / k; return max(d, c) + h * h * k * .25; }

/** The figure in one go, or part by part with a rest after each part, so that the page does not stand still. */
export function createAdam(_T, o) { const a = setup(o); a.todo.forEach(f => f()); return a.finish(); }
export async function createAdamAsync(_T, o, rest) { const a = setup(o); for (const f of a.todo) { f(); await rest(); } return a.finish(); }
function setup({ quality = 1, pose = 'console' } = {}) {
  const todo = [];
  const P = POSES[pose] || POSES.console, inRoom = pose !== 'stand', root = new THREE.Group(); root.name = 'adam';
  const L = makeLighting({ mode: inRoom ? 2 : 1, pre: inRoom ? ROOM_MAT : SCALE_MAT }); L.root(root); root.userData.lighting = L; if (inRoom) roomLamps(L); else { craftLamps(L); L.uFilmHalf.value = 350; L.uBounce.value = 1; }
  const tag = canvasTexture(256, 64, (c, w, h) => { c.fillStyle = '#fff'; c.font = '700 50px "Helvetica Neue",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('D A V I D', w / 2, h / 2 + 3); }, { srgb: false });
  const q = quality ? 1 : 1.35, mSuit = craftMaterial(L, { body: 1, name: 'suit', extraUniforms: { uTag: { value: tag } } }), mSkin = craftMaterial(L, { body: 2, name: 'skin' }), mHair = craftMaterial(L, { body: 3, name: 'hair' }), mKit = craftMaterial(L, { name: 'kit' });
  const blue = style(lin('#2a4f96'), .82), skin = style(lin('#c08a68'), .52), brown = style(lin('#3a281b'), .6), black = style(lin('#1b1c1f'), .55);
  const top = new THREE.Group(), hd = new THREE.Group(); hd.position.set(...HC); root.add(top); top.add(hd);
  const part = (f, lo, hi, h, st, mat, name, to = top, off = null) => todo.push(() => { const m = new THREE.Mesh(netGeometry(polygonise(f, lo, hi, h * q), st), mat); m.name = name; if (off) m.position.set(-off[0], -off[1], -off[2]); to.add(m); });
  const zs = [-.15, .33], [ax, ay, az] = P.leg.A; part(suitField(P), [-.36, ay - .05, zs[0]], [.36, 1.50, zs[1]], .0125, blue, mSuit, 'suit'); part(bootField(P.leg.A), [-ax - .09, ay - .17, az - .10], [ax + .09, ay + .11, az + .21], .0105, black, mKit, 'boots');
  for (const m of P.arms) { const c = [0, 1, 2].map(i => m.W[i] + m.f[i] * .05); part(handField(m), c.map(v => v - .105), c.map(v => v + .105), .0042, skin, mSkin, 'hand'); }
  part(headField, [-.10, 1.44, -.13], [.10, 1.76, .125], .0050, skin, mSkin, 'head', hd, HC); part(hairField, [-.10, 1.55, -.135], [.10, 1.77, .10], .0055, brown, mHair, 'hair', hd, HC);
  const finish = () => {      // eyes, brows and, at the console, a light headset
  const K = new Builder(M(-HC[0], -HC[1], -HC[2])); for (const s of [-1, 1]) { K.add(sphere(.0120, 18, 12), style(lin('#b9b3ab'), .25), M(s * .031, 1.6405, .0695)); K.add(sphere(.0074, 14, 10), style(lin('#2b1a10'), .12), M(s * .0306, 1.6396, .0752)); K.add(sphere(.0133, 20, 10, .42, Math.PI / 2), skin, M(s * .031, 1.6405, .0693, -Math.PI / 2 + .30)); K.add(pipe([[s * .016, 1.6605, .0835], [s * .031, 1.6655, .0805], [s * .047, 1.6605, .0685]], .0026, 6, 5), brown); }
  if (inRoom) { for (const s of [-1, 1]) { K.add(cyl(.030, .027, -.012, .012, 24, true, .004), black, M(s * .0885, 1.628, -.010, 0, s * Math.PI / 2)); K.add(torus(.021, .008, 0, 24, 8), S.dark, M(s * .079, 1.628, -.010, 0, Math.PI / 2)); }
    const band = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI; band.push([.0935 * Math.cos(t), 1.640 + .117 * Math.sin(t), -.012]); } K.add(pipe(band, .0055, 8, 4), black); K.add(pipe([[.092, 1.615, .0], [.088, 1.590, .045], [.055, 1.572, .088], [.028, 1.572, .098]], .0022, 6, 6), black); K.add(sphere(.006, 10, 8), black, M(.026, 1.572, .098)); }
  hd.add(K.mesh(mKit, 'headset')); L.attach(root);
  const api = { object3D: root, height: 1.75, pose, head: hd, lighting: L,
    update(ctx, { sunDirLocal } = {}) { L.tick(ctx, inRoom ? null : sunDirLocal); const t = ctx?.reduced ? 0 : (ctx?.now || 0), w = Math.sin; hd.rotation.set((inRoom ? .02 : 0) + .022 * w(t * .37), .10 + .13 * w(t * .19) + .05 * w(t * .43 + 1), .012 * w(t * .31)); top.rotation.set(.0022 * w(t * .5), 0, .0030 * w(t * .33)); },
    dispose() { root.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); tag.dispose(); } };
  api.update({ now: 0, height: 900 }); return api; };
  return { todo, finish };
}
