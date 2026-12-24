// Poses in simple words -> targets for the muscles.
// Directions are written as [out, up, front]: out = away from the middle of his body, so left and right read the same.
import { P, JT, nrm, crs, dt3, sub, add, qm, qc, qr, qa, frame, mq, slerp } from './body.js';
const R = Math.PI / 180, { acos, min, max, abs, sin, cos, hypot } = Math;
const rx = a => [sin(a / 2), 0, 0, cos(a / 2)];
export const eul = (x, y, z) => qm(qa([0, 1, 0], y * R), qm(qa([1, 0, 0], x * R), qa([0, 0, 1], z * R)));
/** arm: u upper arm, f forearm, hz fingers, hb back of the hand (all seen from the chest) */
function arm(b, S, a, out) {
  const q = b.side[S], m = v => [q * v[0], v[1], v[2]], u = nrm(m(a[0])), f = nrm(m(a[1])), an = acos(max(-1, min(1, dt3(u, f)))), k = min(1, an / .35), d = crs(u, abs(u[2]) > .85 ? [0, 1, 0] : [0, 0, 1]), x = crs(u, f), lx = hypot(...x) || 1, ld = hypot(...d) || 1; const h = [0, 1, 2].map(i => x[i] / lx * k + d[i] / ld * (1 - k) * .4), up = frame(u, h); out['ua' + S] = up; out['fa' + S] = rx(an); const fr = qm(up, rx(an));
  if (a[2]) { const z = nrm(m(a[2])); let y = m(a[3] || [0, 1, 0]); y = nrm(sub(y, [z[0] * dt3(y, z), z[1] * dt3(y, z), z[2] * dt3(y, z)])); out['ha' + S] = qm(qc(fr), mq(crs(z, y), z, y)); } else out['ha' + S] = b.j['ha' + S].rest;
}
/** leg: direction of the thigh, bend of the knee, toes down (degrees), knees out */
function leg(b, S, a, out) { const q = b.side[S]; out['th' + S] = frame([q * a[0][0], a[0][1], a[0][2]], [1, 0, -q * (a[3] ?? .12)]); out['sh' + S] = rx((a[1] || 3) * R); out['ft' + S] = qm(b.j['ft' + S].rest, rx(-(a[2] ?? 20) * R)); }
export function solve(b, s) { const o = {}; o.chest = eul(...(s.sp || [6, 0, 0])); const h = s.hd || [0, 0, 0]; o.head = eul(max(-16, min(18, h[0])), max(-48, min(48, h[1])), max(-13, min(13, h[2]))); arm(b, 'R', s.R, o); arm(b, 'L', s.L, o); leg(b, 'R', s.r, o); leg(b, 'L', s.l, o); return o; }
export const blend = (a, b, k) => { if (k <= 0) return a; if (k >= 1) return b; const o = {}; for (const n of JT) o[n] = slerp(a[n], b[n], k); return o; };
/** two bones to a place in the world: for grabbing the finger, touching the tie, leaning on a wall. el: where the elbow points */
export function reach(b, S, p, el = [.5, -1, -.2]) { const q = b.q(1), J = b.hd.J, s0 = sub(J[S + 's'], b.c0[1]), t = sub(qr(qc(q), sub(p, [b.X[3], b.X[4], b.X[5]])), s0), d = min(.52, max(.12, hypot(...t))), n = nrm(t), A = .284, B = .252 + .06, sd = b.side[S]; const c = max(-1, min(1, (A * A + d * d - B * B) / (2 * A * d))), e0 = nrm([el[0] * sd, el[1], el[2]]), e = nrm(sub(e0, [n[0] * dt3(e0, n), n[1] * dt3(e0, n), n[2] * dt3(e0, n)])), s = Math.sqrt(1 - c * c), u = [0, 1, 2].map(i => n[i] * c + e[i] * s), w = [0, 1, 2].map(i => n[i] * d - u[i] * A); const o = v => [v[0] * sd, v[1], v[2]]; return [o(u), o(nrm(w))]; }
// the resting posture of people without weight: arms float up in front, knees a little bent
export const FLOAT = { R: [[.60, -.62, .30], [.18, -.12, .90]], L: [[.66, -.55, .22], [.05, .15, .90]], r: [[.15, -.84, .46], 52, 28], l: [[.12, -.93, .22], 60, 32], sp: [8, 0, 0], hd: [-3, 0, 0] };
const D = { ...FLOAT };
export const POSE = {
  float: FLOAT,
  open: { ...D, R: [[.85, .05, .25], [.80, .35, .35]], L: [[.85, .0, .25], [.80, .30, .40]], r: [[.38, -.80, .40], 45, 30], l: [[.38, -.88, .15], 40, 30], sp: [-4, 0, 0] },
  star: { ...D, R: [[.80, .55, .05], [.80, .60, .10]], L: [[.80, .55, .05], [.80, .60, .10]], r: [[.60, -.80, .05], 6, 38], l: [[.60, -.80, .05], 6, 38], sp: [-12, 0, 0], hd: [-10, 0, 0] },
  tuck: { R: [[.40, -.45, .75], [-.42, -.55, .50]], L: [[.40, -.45, .75], [-.42, -.55, .50]], r: [[.14, .42, .90], 128, 20], l: [[.14, .42, .90], 128, 20], sp: [34, 0, 0], hd: [18, 0, 0] },
  super: { R: [[.18, .97, .12], [.02, .98, .16], [0, 1, .08], [.3, .1, -1]], L: [[.45, -.88, -.05], [.30, -.94, .10]], r: [[.05, -1, -.06], 5, 48], l: [[.06, -1, -.16], 12, 48], sp: [-12, 0, 0], hd: [-16, 0, 0] },
  super2: { R: [[.16, .97, .14], [.0, .98, .16], [0, 1, .08], [.3, .1, -1]], L: [[.16, .97, .14], [.0, .98, .16], [0, 1, .08], [.3, .1, -1]], r: [[.06, -1, -.10], 4, 50], l: [[.08, -1, -.14], 10, 50], sp: [-14, 0, 0], hd: [-16, 0, 0] },
  stand: { R: [[.30, -.94, .02], [.10, -.94, .22]], L: [[.30, -.94, .02], [.10, -.94, .22]], r: [[.10, -1, .06], 8, 4], l: [[.10, -1, .02], 8, 4], sp: [0, 0, 0], hd: [0, 0, 0] },
  limp: { ...D, R: [[.62, -.35, .45], [.35, -.10, .85]], L: [[.62, -.30, .45], [.35, -.05, .85]], r: [[.14, -.80, .55], 62, 36], l: [[.14, -.86, .42], 70, 36], sp: [14, 0, 0], hd: [12, 0, 6] },
};
