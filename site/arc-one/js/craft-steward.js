// The Steward: uncrewed servicing vehicle. Same frame as the Leaf it is docked to (origin at the hub centre, vehicle along -Z).
import { THREE, V, S, style, lin, Builder, box, lathe, cyl, torus, sphere, tube, pipe, poly, M, mul, makeLighting, craftMaterial, decals, canvasTexture, clamp01, ease, shareLamps } from './craft-util.js';
import { thrusterUnit, SWAP } from './craft-leaf.js';
import { SCALE_POS, SCALE_QUAT, craftLamps } from './craft-spots.js';

const D2R = Math.PI / 180, H = 1.6, Z0 = -5.95, Z1 = -11.6, BAYS = 4, BL = (Z0 - Z1) / BAYS, bz = i => Z0 - i * BL;   // half width, frame ends, bay length
const SLOT = { x: 1.18, z: bz(1.5), a: -.42, b: .42 };             // tool rack on the +X side: a = empty slot, b = new unit
const LB = [3.4, 1.75, -13.6], LD = [-.42, -.50, .76], LM = new THREE.Matrix4().compose(V(...LB), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(...LD).normalize()), V(1, 1, 1));
const SPAR = style(lin('#cfd2d4'), .42, .35), JOINT = style(lin('#e4e3de'), .45), BAND = style(lin('#2f343a'), .5, .3);
const side = i => M(0, 0, 0, 0, 0, i * 90 * D2R);                    // side 0 faces +X, 1 +Y, 2 -X, 3 -Y

function buildBus() {
  const B = new Builder(), h = H - .06, P = (x, y, z) => [x * h, y * h, z];
  // active capture ring: closes on the hub's passive ring; three latches and guide petals
  B.add(lathe([[1.12, -6.12], [1.12, -6.0], [.78, -5.86], [.68, -5.76], [.68, -5.64], [.66, -5.62], [.5, -5.62], [.48, -5.64], [.48, -6.0]].reverse().reverse(), 56), S.steel);
  for (let i = 0; i < 3; i++) { const f = (90 + i * 120) * D2R, m = M(.67 * Math.cos(f), .67 * Math.sin(f), -5.6, 0, 0, f); B.add(box(.05, .26, .34, .012), S.alu, mul(m, M(0, 0, .0))); B.add(box(.12, .16, .14, .015), S.titan, mul(m, M(.03, 0, -.16))); B.add(tube([.06, 0, -.2], [.32, 0, -.42], .022, 8), S.steel, m); }
  for (let i = 0; i < 6; i++) { const f = i * 60 * D2R; B.add(tube([.72 * Math.cos(f), .72 * Math.sin(f), -5.78], [1.08 * Math.cos(f + .3), 1.08 * Math.sin(f + .3), -6.02], .028, 8), S.titan); } B.add(cyl(.48, .48, -6.02, -5.98, 36), S.black).add(cyl(.12, .16, -5.98, -5.62, 20, true, .01), S.titan);
  // box truss
  for (const x of [-1, 1]) for (const y of [-1, 1]) B.add(tube(P(x, y, Z0), P(x, y, Z1), .055, 10), S.alu);
  for (let i = 0; i <= BAYS; i++) for (let s = 0; s < 4; s++) { const z = bz(i); B.add(tube([h, -h, z], [h, h, z], .04, 8), S.alu, side(s)); for (const y of [-1, 1]) if (!s || s === 2) B.add(sphere(.085, 12, 8), S.titan, mul(side(s), M(h, y * h, z))); }
  const open = [1, 2, 1, 2];                                        // the bay left open on each side
  for (let i = 0; i < BAYS; i++) for (let s = 0; s < 4; s++) { if (i === open[s]) { for (const y of [-1, 1]) for (const e of [0, 1]) B.add(tube([h - .03, y * h, bz(i + e) + (e ? .3 : -.3)], [h - .03, y * (h - .3), bz(i + e)], .02, 6), S.alu, side(s)); continue; } const a = (i + s) & 1 ? 1 : -1; B.add(tube([h - .03, a * h, bz(i)], [h - .03, -a * h, bz(i + 1)], .024, 6), S.alu, side(s)); }
  // decks fore and aft, inner equipment spine and argon tank
  B.add(box(2 * h, 2 * h, .06, .01), S.alu, M(0, 0, Z0 - .02)); B.add(box(2 * h, 2 * h, .06, .01), S.alu, M(0, 0, Z1 + .03)); for (const i of [1, 2, 3]) B.add(box(2 * h - .12, 2 * h - .12, .03, .005), S.dark, M(0, 0, bz(i)));
  B.add(box(1.5, 1.5, BL - .1, .04), S.gold, M(0, 0, bz(.5))); B.add(box(1.7, 1.7, BL - .12, .04), S.dark, M(0, 0, bz(1.5))); B.add(sphere(.64, 32, 20), S.gold, M(0, 0, bz(2.5))); B.add(torus(.645, .02, 0, 40, 6), S.titan, M(0, 0, bz(2.5))); for (let i = 0; i < 4; i++) { const f = (45 + 90 * i) * D2R; B.add(tube([.45 * Math.cos(f), .45 * Math.sin(f), bz(2.5) - .4], [1.9 * Math.cos(f), 1.9 * Math.sin(f), bz(3) + .06], .025, 6), S.alu); } B.add(box(1.9, 1.9, BL - .14, .04), S.mli, M(0, 0, bz(3.5)));
  // blanket panels; one bay on each side stays open to show its replacement units
  for (let s = 0; s < 4; s++) for (let i = 0; i < BAYS; i++) { if (i === open[s]) continue; const m = mul(side(s), M(H, 0, bz(i + .5))); B.add(box(.04, 2 * h - .2, BL - .14, .012), i === 3 ? S.gold : S.mli, m); for (const y of [-1, 1]) for (const z of [-1, 1]) B.add(cyl(.022, .022, .018, .03, 8), S.titan, mul(m, M(0, y * (h - .16), z * (BL / 2 - .13), 0, Math.PI / 2, 0))); }
  // +X bay: thruster rack
  const rk = (x, y, z) => M(x, y, z); B.add(box(.06, 2.6, BL - .2, .01), S.alu, M(SLOT.x - .06, 0, SLOT.z)); for (const y of [SLOT.a, SLOT.b]) { B.add(box(.05, .62, .62, .01), S.dark, rk(SLOT.x - .02, y, SLOT.z)); for (const e of [-1, 1]) B.add(box(.12, .04, .14, .01), S.yellow, rk(SLOT.x + .04, y + e * .3, SLOT.z)); } for (const y of [-1.12, 1.12]) thrusterUnit(B, M(SLOT.x - .03, y, SLOT.z, 0, Math.PI / 2, 0));
  // +Y bay: rolls of film patch
  for (let k = 0; k < 4; k++) { const x = -.99 + k * .66; B.add(cyl(.26, .26, -.55, .55, 28), k & 1 ? style(lin('#141d3c'), .28, .1) : style(lin('#1a2146'), .25, .1), M(x, 1.2, bz(2.5))); for (const e of [-1, 1]) B.add(cyl(.29, .29, e * .57 - .015, e * .57 + .015, 28), S.alu, M(x, 1.2, bz(2.5))); }
  // -X bay: folded lattice sections
  for (let k = 0; k < 5; k++) { const y = -1.04 + k * .52; for (const [a, b] of [[-.16, -.1], [.16, -.1], [0, .18]]) B.add(tube([-1.28 - b, y + a, bz(1) - .12], [-1.28 - b, y + a, bz(2) + .12], .02, 6), style(lin('#c3c0b6'), .5, .1)); for (let j = 0; j < 6; j++) { const z = bz(1) - .14 - j * .225; B.add(tube([-1.18, y - .16, z], [-1.18, y + .16, z], .01, 5), S.alu); B.add(tube([-1.18, y - .16, z], [-1.46, y, z], .01, 5), S.alu); B.add(tube([-1.18, y + .16, z], [-1.46, y, z], .01, 5), S.alu); } }
  // -Y bay: power processing units
  for (let k = 0; k < 3; k++) { const x = -.94 + k * .94; B.add(box(.8, .42, 1.05, .03), k === 1 ? S.white : S.grey, M(x, -1.2, bz(2.5))); for (let j = 0; j < 7; j++) B.add(box(.7, .05, .03, .006), S.alu, M(x, -1.42, bz(2.5) - .42 + j * .14)); B.add(box(.2, .06, .1, .01), S.yellow, M(x, -1.44, bz(2.5) + .47)); }
  // manipulator pedestals
  for (const s of [-1, 1]) B.add(cyl(.34, .30, 1.55, 1.70, 28, true, .02), S.alu, mul(s > 0 ? M(0, 0, 0) : side(2), M(0, 0, -6.5, 0, Math.PI / 2, 0)));
  // sensor mast
  B.add(tube([0, 1.55, -6.5], [0, 3.55, -6.5], .07, 14), JOINT); B.add(cyl(.16, .13, 1.55, 1.75, 20), S.titan, M(0, 0, -6.5, -Math.PI / 2, 0, 0)); for (const x of [-1, 1]) B.add(tube([x * .55, 1.55, -6.5], [0, 2.5, -6.5], .022, 6), S.alu); B.add(pipe([[.08, 1.6, -6.44], [.085, 2.4, -6.43], [.08, 3.4, -6.44]], .016, 6, 4), S.dark);
  // radiators, 4 x 2 m, on the 45 and 225 degree corners
  for (const a of [45, 225]) { const m = side(0).clone().makeRotationZ(a * D2R), z = -8.7; B.add(tube([2.15, 0, z + .5], [2.72, 0, z + .5], .04, 8), S.alu, m).add(tube([2.15, 0, z - .5], [2.72, 0, z - .5], .04, 8), S.alu, m); for (let k = 0; k < 2; k++) B.add(box(1.97, .04, 1.92, .008), S.rad, mul(m, M(3.7 + k * 2, 0, z))); for (const e of [-1, 1]) B.add(box(4.0, .07, .06, .01), S.alu, mul(m, M(4.7, 0, z + e * .97))); for (let k = 0; k < 3; k++) B.add(box(.05, .06, 1.95, .01), S.alu, mul(m, M(2.725 + k * 1.975, 0, z))); }
  // own solar wings, 6 x 2.5 m
  const cell = style(lin('#0f1836'), .22, .15, 2); for (const s of [-1, 1]) { const z = -10.9; B.add(tube([0, s * 1.55, z], [0, s * 2.25, z], .06, 12), S.alu); B.add(cyl(.13, .13, -.12, .12, 18, true, .015), S.titan, M(0, s * 1.85, z, Math.PI / 2)); for (const e of [-1, 1]) B.add(tube([0, s * 1.95, z], [e * 1.1, s * 2.25, z], .025, 6), S.alu);
    for (let k = 0; k < 4; k++) { const y = s * (3.0 + k * 1.5); B.add(box(2.44, 1.46, .025, .005), S.white, M(0, y, z - .008)); for (const q of [-1, 0, 1]) for (const r of [-1, 1]) B.add(box(.76, .68, .02, .003), cell, M(q * .8, y + r * .355, z + .004)); } for (const e of [-1, 1]) B.add(box(.05, 6, .06, .01), S.alu, M(e * 1.24, s * 5.25, z)); for (let k = 0; k <= 4; k++) B.add(box(2.5, .035, .05, .008), S.alu, M(0, s * (2.2675 + k * 1.4912), z)); }
  // far end: small Hall thrusters, attitude clusters, antenna, optical terminal
  for (const x of [-1, 1]) for (const y of [-1, 1]) { for (const k of [0, 1]) { const m = M(x * (1.32 - k * .36), y * (1.32 - (1 - k) * .0), Z1 - .02, Math.PI + y * .12, -x * .12, 0); B.add(cyl(.14, .13, 0, .1, 22, true, .01), S.dark, m).add(torus(.085, .022, .1, 24, 8), S.offwhite || S.white, m); }
    const c = M(x * (H + .06), y * (H + .06), Z1 + .3); B.add(box(.3, .3, .34, .03), S.white, c); for (const [rx, ry, ox, oy] of [[0, x * 90, x * .15, 0], [-y * 90, 0, 0, y * .15]]) B.add(lathe([[.03, 0], [.04, .04], [.065, .1], [.078, .15], [.07, .15], [.03, .03]], 16), S.titan, mul(c, M(ox, oy, 0, rx * D2R, ry * D2R, 0))); B.add(lathe([[.03, 0], [.04, .04], [.065, .1], [.078, .15], [.07, .15], [.03, .03]], 16), S.titan, mul(c, M(0, 0, -.17, Math.PI))); }
  B.add(tube([-1.5, -1.5, Z1 + .05], [-2.35, -2.35, -12.1], .05, 10), S.alu).add(sphere(.11, 16, 10), S.titan, M(-2.35, -2.35, -12.1)); const dm = M(-2.42, -2.42, -12.2, 0, Math.PI - .45, 0), pr = []; for (let i = 0; i <= 12; i++) { const r = .75 * i / 12; pr.push([r, .12 + r * r * .45]); } B.add(lathe([...pr.map(([r, z]) => [r, z - .02]), ...pr.slice().reverse()], 48, { smooth: true }), S.white, dm).add(cyl(.12, .08, 0, .13, 18), S.alu, dm).add(cyl(.05, .07, .66, .76, 16), S.dark, dm); for (let i = 0; i < 3; i++) { const f = i * 120 * D2R; B.add(tube([.58 * Math.cos(f), .58 * Math.sin(f), .27], [.03 * Math.cos(f), .03 * Math.sin(f), .7], .009, 6), S.steel, dm); }
  B.add(tube([1.55, 1.55, Z1 + .06], [...LB], .035, 10), JOINT).add(tube([1.55, 1.1, Z1 + .04], [2.4, 1.62, -12.5], .018, 6), S.alu).add(cyl(.13, .17, -.16, .06, 22, true, .01), S.black, LM).add(cyl(.15, .15, .06, .066, 22), style([1, .96, .9], .4, 0, 0, 2.0), LM);      // inspection lamp on a boom
  const om = M(1.25, .7, Z1 - .0, Math.PI); B.add(cyl(.2, .2, 0, .14, 26, true, .015), S.titan, mul(om, M(0, 0, .1))).add(box(.12, .34, .3, .03), S.white, mul(om, M(-.2, 0, .4))).add(box(.12, .34, .3, .03), S.white, mul(om, M(.2, 0, .4))).add(cyl(.15, .15, -.17, .24, 28, true, .015), S.white, mul(om, M(0, 0, .45, 0, .5, 0))).add(cyl(.12, .12, .24, .245, 26), style(lin('#1a1430'), .06), mul(om, M(0, 0, .45, 0, .5, 0)));
  return B;
}

/* ---------- arms: two equal links with offset joints, so they fold flat past each other ---------- */
function armParts(len, r, tool) {
  const off = r * 1.55, up = new Builder(), lo = new Builder(), wr = new Builder(), drum = (B, x, w, s) => { const m = M(x, 0, 0, Math.PI / 2); B.add(cyl(r * 1.35, r * 1.35, -w, w, 28, true, r * .12), JOINT, m).add(cyl(r * 1.38, r * 1.38, -r * .10, r * .10, 28), BAND, m).add(cyl(r * .8, r * .8, s * w - r * .06, s * w + r * .06, 20), S.titan, m); };
  // link frame: x along the link, y = joint axis
  const spar = (B, s) => { B.add(tube([r * 1.2, s * off, 0], [len - r * 1.2, s * off, 0], r * .78, 20), SPAR); for (const f of [.12, .5, .88]) B.add(cyl(r * .86, r * .86, -r * .2, r * .2, 20), BAND, M(len * f, s * off, 0, 0, Math.PI / 2)); B.add(pipe([[len * .06, s * off, r * .92], [len * .3, s * off, r * .96], [len * .7, s * off, r * .96], [len * .94, s * off, r * .92]], r * .13, 6, 4), S.gold); };
  up.add(cyl(r * 1.35, r * 1.35, -r * .6, r * 2.6, 28, true, r * .12), JOINT, M(0, 0, 0, Math.PI / 2)); up.add(cyl(r * 1.38, r * 1.38, r * .1, r * .4, 28), BAND, M(0, 0, 0, Math.PI / 2)); spar(up, -1);
  up.add(cyl(r * 1.35, r * 1.35, 0, r * 2.5, 28, true, r * .12), JOINT, M(len, 0, 0, Math.PI / 2)); lo.add(cyl(r * 1.35, r * 1.35, -r * 2.5, -r * .06, 28, true, r * .12), JOINT, M(0, 0, 0, Math.PI / 2)); lo.add(cyl(r * 1.38, r * 1.38, -r * 1.6, -r * 1.3, 28), BAND, M(0, 0, 0, Math.PI / 2)); spar(lo, 1);
  lo.add(cyl(r * 1.2, r * 1.2, -r * 2.5, -r * .2, 24, true, r * .12), JOINT, M(len, 0, 0, Math.PI / 2));
  // wrist and tool changer: z = pointing direction, finger tips at z = tool
  const k = tool; wr.add(sphere(r * 1.12, 24, 14), S.titan).add(cyl(r * .95, r * .95, r * .3, k * .42, 24, true, r * .1), JOINT).add(cyl(r * 1.02, r * 1.02, k * .26, k * .31, 24), BAND).add(cyl(r * 1.15, r * 1.15, k * .42, k * .52, 24, true, r * .06), S.titan);
  const g = Math.max(.27, 0) * (tool / .8), n = tool > .5 ? 3 : 2; for (let i = 0; i < n; i++) { const f = i * 2 * Math.PI / n + .5, m = M(0, 0, 0, 0, 0, f); wr.add(box(g + r * .5, r * .42, r * .36, .006), S.alu, mul(m, M(g / 2 + r * .1, 0, k * .55))).add(box(r * .3, r * .5, k * .44, .006), S.steel, mul(m, M(g + r * .12, 0, k * .78))).add(box(r * .16, r * .42, r * .5, .004), S.black, mul(m, M(g - r * .04, 0, k * .95))); }
  wr.add(box(r * .8, r * .55, r * .7, .008), S.black, M(-r * 1.25, 0, k * .36)).add(cyl(r * .2, r * .2, k * .36 + r * .35, k * .36 + r * .42, 14), style([.9, .95, 1], .3, 0, 0, 1.2), M(-r * 1.25, r * .0, 0));
  return { up: up.geometry(), lo: lo.geometry(), wr: wr.geometry(), len, r };
}
class Arm {
  constructor(parts, mat, base, name) { this.p = parts; this.S = V(...base); this.g = new THREE.Group(); this.g.name = name; [this.up, this.lo, this.wr] = [parts.up, parts.lo, parts.wr].map(g => { const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.frustumCulled = false; this.g.add(m); return m; }); this.W = V(0, 0, 0); this.D = V(0, 0, 1); this.reachOk = true; }
  // w = wrist centre, dir = where the tool points, hint = which way the elbow goes
  solve(w, dir, hint) {
    const l = this.p.len, d = V(0, 0, 0).subVectors(w, this.S), L = d.length(), Lc = Math.min(L, 2 * l * .9995); this.reachOk = L <= 2 * l; d.normalize(); const pr = hint.clone().addScaledVector(d, -hint.dot(d)).normalize(), h = Math.sqrt(Math.max(0, l * l - Lc * Lc / 4)), E = this.S.clone().addScaledVector(d, Lc / 2).addScaledVector(pr, h), n = V(0, 0, 0).crossVectors(d, pr).normalize();
    const fr = (m, o, a) => { const x = a.clone().normalize(), z = V(0, 0, 0).crossVectors(x, n); m.matrix.makeBasis(x, n, z).setPosition(o); m.matrixWorldNeedsUpdate = true; }; const W = this.S.clone().addScaledVector(d, Lc);
    fr(this.up, this.S, V(0, 0, 0).subVectors(E, this.S)); fr(this.lo, E, V(0, 0, 0).subVectors(W, E)); const z = dir.clone().normalize(), x = V(0, 1, 0).addScaledVector(z, -z.y).normalize(), y = V(0, 0, 0).crossVectors(z, x); this.wr.matrix.makeBasis(x, y, z).setPosition(W); this.wr.matrixWorldNeedsUpdate = true; this.W.copy(W); this.D.copy(z); this.E = E;
  }
}

/* ---------- the servicing task: take the worn thruster off the +X pod, rack it, fit the new one ---------- */
const TOOL = .8, GRIP = .10, pod = SWAP.base, atPod = dz => [pod[0], pod[1], pod[2] - GRIP - TOOL - dz], atRack = (y, dx) => [SLOT.x + GRIP + TOOL + dx, y, SLOT.z];
const UP = [0, 0, 1], IN = [-1, 0, 0], HOME = [[5.3, .9, -6.2], [.55, 0, .84]], MID = [[5.6, .5, -7.0], [-.35, 0, .94]];
// [duration, wrist, tool direction, old unit held by, new unit held by]
const PLAN = [[0, ...HOME, 'pod', 'rack'], [2.4, atPod(.9), UP, 'pod', 'rack'], [.7, atPod(0), UP, 'pod', 'rack'], [.35, atPod(0), UP, 'tool', 'rack'], [.7, atPod(.9), UP, 'tool', 'rack'], [2.4, ...MID, 'tool', 'rack'], [2.0, atRack(SLOT.a, .9), IN, 'tool', 'rack'], [.7, atRack(SLOT.a, 0), IN, 'tool', 'rack'], [.35, atRack(SLOT.a, 0), IN, 'racked', 'rack'],
  [.6, atRack(SLOT.a, .7), IN, 'racked', 'rack'], [.6, atRack(SLOT.b, .7), IN, 'racked', 'rack'], [.6, atRack(SLOT.b, 0), IN, 'racked', 'rack'], [.35, atRack(SLOT.b, 0), IN, 'racked', 'tool'], [.7, atRack(SLOT.b, .9), IN, 'racked', 'tool'], [2.4, ...MID, 'racked', 'tool'], [2.4, atPod(.9), UP, 'racked', 'tool'], [.8, atPod(0), UP, 'racked', 'tool'], [.4, atPod(0), UP, 'racked', 'pod'], [.7, atPod(.9), UP, 'racked', 'pod'], [2.4, ...MID, 'racked', 'pod'],
  // the worn unit moves on to the return position, which leaves the rack as it was at the start: the cycle can repeat without a jump
  [2.0, atRack(SLOT.a, .7), IN, 'racked', 'pod'], [.6, atRack(SLOT.a, 0), IN, 'racked', 'pod'], [.35, atRack(SLOT.a, 0), IN, 'tool', 'pod'], [.6, atRack(SLOT.a, .7), IN, 'tool', 'pod'], [.6, atRack(SLOT.b, .7), IN, 'tool', 'pod'], [.6, atRack(SLOT.b, 0), IN, 'tool', 'pod'], [.35, atRack(SLOT.b, 0), IN, 'back', 'pod'], [.6, atRack(SLOT.b, .9), IN, 'back', 'pod'], [2.4, ...HOME, 'back', 'pod']];
const TOTAL = PLAN.reduce((a, p) => a + p[0], 0);

function markAtlas() { return canvasTexture(1024, 256, (c, w, h) => { const F = (wt, px) => { c.font = `${wt} ${px}px "Helvetica Neue",Arial,sans-serif`; }; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#17233d'; F(700, 150); c.fillText('STEWARD 1', 512, 92); F(400, 42); c.fillText('Uncrewed servicing vehicle', 512, 208); }); }

export function createSteward(_T, { quality = 1 } = {}) {
  const root = new THREE.Group(); root.name = 'steward'; const L = makeLighting({ mode: 1 }); L.root(root); root.userData.lighting = L; craftLamps(L); L.uFilmHalf.value = 350; L.uBounce.value = 1;
  const mat = craftMaterial(L, { name: 'steward' }); root.add(buildBus().mesh(mat, 'bus'));
  const big = armParts(4.1, .13, TOOL), small = armParts(1.1, .055, .3);
  const shoulder = 1.88, A = new Arm(big, mat, [shoulder, 0, -6.5], 'manipulator +X'), B = new Arm(big, mat, [-shoulder, 0, -6.5], 'manipulator -X'); root.add(A.g, B.g);
  // turret with the two dexterous arms on the far end
  const tb = new Builder(); tb.add(cyl(.42, .38, 0, .22, 32, true, .02), S.titan).add(cyl(.34, .34, .22, .5, 32, true, .03), JOINT).add(cyl(.345, .345, .3, .34, 32), BAND).add(box(1.0, .26, .22, .03), JOINT, M(0, 0, .46)); for (const s of [-1, 1]) tb.add(cyl(.08, .08, -.14, .14, 20, true, .01), S.titan, M(s * .5, 0, .46, Math.PI / 2)); tb.add(box(.2, .16, .12, .015), S.black, M(0, -.2, .5)).add(cyl(.03, .03, .56, .575, 14), style([.9, .95, 1], .3, 0, 0, 1.2), M(-.05, -.2, 0)).add(cyl(.03, .03, .56, .575, 14), style(lin('#10131c'), .06), M(.05, -.2, 0));
  const turret = tb.mesh(mat, 'turret'); turret.position.set(0, 0, Z1); turret.rotation.x = Math.PI; root.add(turret); const dex = [-1, 1].map(s => { const a = new Arm(small, mat, [s * .62, 0, .46], 'dexterous arm'); turret.add(a.g); return a; });
  // sensor head: stereo cameras, lidar, lamps
  const hb = new Builder(); hb.add(cyl(.09, .09, -.18, .04, 18, true, .01), S.titan, M(0, -.0, 0, Math.PI / 2)).add(box(.62, .24, .26, .03), S.white, M(0, .16, 0)).add(box(.66, .03, .32, .01), S.alu, M(0, .295, .02)); for (const s of [-1, 1]) hb.add(cyl(.062, .062, .12, .19, 22), S.black, M(s * .21, .18, 0)).add(cyl(.045, .045, .19, .192, 20), style(lin('#0c1020'), .05), M(s * .21, .18, 0)).add(cyl(.028, .028, .13, .15, 14), style([1, .97, .9], .3, 0, 0, 2), M(s * .29, .08, 0)); hb.add(cyl(.075, .075, 0, .13, 24, true, .01), S.black, M(0, .31, .0, -Math.PI / 2)).add(cyl(.076, .076, .04, .09, 24), style(lin('#28304a'), .08, .3), M(0, .31, 0, -Math.PI / 2)).add(cyl(.04, .04, .12, .15, 18), S.dark, M(0, .16, 0)); hb.add(tube([.28, .3, 0], [.28, .62, -.03], .006, 6), S.steel);
  const head = hb.mesh(mat, 'sensor head'); head.position.set(0, 3.58, -6.5); root.add(head);
  const uG = thrusterUnit(new Builder(), M(0, 0, 0)).geometry(), worn = new THREE.Mesh(uG, mat), fresh = new THREE.Mesh(uG, mat); worn.name = 'thruster, worn'; fresh.name = 'thruster, new'; for (const m of [worn, fresh]) { m.matrixAutoUpdate = false; root.add(m); }
  const mk = markAtlas(), dl = []; for (const [s, i] of [[0, 2], [2, 2], [1, 1], [3, 1]]) dl.push({ m: mul(side(s), new THREE.Matrix4().makeBasis(V(0, 0, s < 2 ? -1 : 1), V(0, s < 2 ? 1 : -1, 0), V(1, 0, 0)).setPosition(H + .024, 0, bz(i + .5))), w: 1.2, h: .3, r: [0, 0, 1, 1] }); root.add(decals(L, mk, dl)); L.attach(root);

  const podM = new THREE.Matrix4().makeRotationX(Math.PI).setPosition(...pod), rackM = y => new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(SLOT.x, y, SLOT.z), rA = rackM(SLOT.a), rB = rackM(SLOT.b), 
    elbow = w => { const d = w.clone().sub(A.S).normalize(), c = .75 * Math.max(0, -d.z); return V(-d.z * c, -Math.sqrt(1 - c * c), d.x * c); },      // elbow swings below the bus, outboard at the rack: clear of radiators, hub and scale figure
    qa = new THREE.Quaternion(), hold = new THREE.Matrix4().makeRotationX(Math.PI).setPosition(0, 0, TOOL + GRIP), tmp = new THREE.Matrix4();
  const t3 = V(0, 0, 0), look = V(0, 0, 0), qh = new THREE.Quaternion(), zA = V(0, 0, 1); let task = -1; const wp = V(0, 0, 0), cp = V(0, 0, 0), Bw = V(0, 0, 0), dW = V(0, 0, 0), dD = V(0, 0, 0), dh = V(0, 0, 0);
  function setTask(v) {
    v = clamp01(v); if (v === task) return api; task = v; let t = v * TOTAL, i = 1; while (i < PLAN.length - 1 && t > PLAN[i][0]) { t -= PLAN[i][0]; i++; } const a = PLAN[i - 1], b = PLAN[i], k = ease(t / b[0]);
    const w = V(...a[1]).lerp(V(...b[1]), k), da = V(...a[2]).normalize(), db = V(...b[2]).normalize(); qa.setFromUnitVectors(da, db); const dir = da.clone().applyQuaternion(qh.identity().slerp(qa, k)); A.solve(w, dir, elbow(w));
    const put = (m, st, rack) => { m.matrix.copy(st === 'pod' ? podM : st === 'tool' ? tmp.copy(A.wr.matrix).multiply(hold) : rack); m.matrixWorldNeedsUpdate = true; }; const old = b[3], nw = b[4]; put(worn, old === 'racked' || old === 'back' ? 'x' : old, old === 'back' ? rB : rA); put(fresh, nw === 'rack' ? 'x' : nw, rB);
    look.copy(A.W).addScaledVector(A.D, TOOL); return api;
  }
  const api = { object3D: root, setTask, scaleSpot: { pos: SCALE_POS.slice(), quat: SCALE_QUAT.clone(), up: [0, 1, 0] }, lighting: L, arms: { A, B, dex }, task: () => task, up: [0, 1, 0],
    views: { overview: { pos: [15.5, 3.6, -19.5], target: [2.6, .2, -7.4], fov: 46 }, scale: { pos: [8.6, -.3, -15.2], target: [2.6, -.5, -9.0], fov: 42 }, work: { pos: [12.6, 1.7, -5.6], target: [8.4, 0, -2.7], fov: 45 } },
    setWorkLights(g) { L.uGain.value = g; return api; },
    update(ctx, { sunDirLocal } = {}) { L.tick(ctx, sunDirLocal); const t = ctx?.reduced ? 0 : (ctx?.now || 0), s = Math.sin;
      // -X arm holds a lamp and camera over the hub; dexterous arms make small tending moves; the mast follows the work
      B.solve(Bw.set(-5.5 + .25 * s(t * .11), 1.4 + .3 * s(t * .083 + 1), -4.4 + .2 * s(t * .097)), t3.set(.62, -.2, .55), dh.set(-.5, 1, -.35));
      dex.forEach((a, i) => { const q = i ? 1 : -1; a.solve(dW.set(q * (.95 + .10 * s(t * .13 + i)), -.62 + .12 * s(t * .17 + i * 2), 1.02 + .14 * s(t * .11 + i * 3)), dD.set(-q * .55, -.5, .55), dh.set(q, .9, .1)); });
      turret.rotation.z = .12 * s(t * .07); t3.copy(look).sub(head.position).normalize(); head.quaternion.setFromRotationMatrix(tmp.lookAt(t3, V(0, 0, 0), V(0, 1, 0)));
      L.lamp(4, [head.position.x, head.position.y + .1, head.position.z], t3.toArray(), [1, .97, .9], 30, .98, .90);
      L.lamp(5, [-3.4, 3.2, -11.2], [.35, -.32, .82], [1, .96, .9], 26, .9, .55); L.lamp(6, LB, LD, [1, .96, .9], 20, .92, .55); shareLamps(L, root, 4, 6);          // second lamp: above the -X corner, washing over the hub
      },
    dispose() { root.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); mk.dispose(); } };
  setTask(0); api.update({ now: 0, height: 900 }); return api;
}
