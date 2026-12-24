// Physics of the single scenes. No graphics here, so the same file runs in the page and in test/lsim_check.mjs. SI units.
const { PI, sin, cos, min, max, sqrt, hypot, exp } = Math, G = 9.80665, D2R = PI / 180, cl = (x, a = 0, b = 1) => min(b, max(a, x)), sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
import { late as lateTrip, PLACE } from './trip.js';
/* one collector: 15.0 t with argon. EI and weight of a boom, film with lasers and wires per m2: book 5.4, 5.5, 6.1 with 15% spare weight */
export const K = { EI: 1.018e6, boomKgM: 1.175, tip: 5, film: .1016, body: 10.0e3, pack: 14.96e3, zeta: .005, clutch: 40, L: 145, soft: .4583 /* the pull of 35 N on the film makes a long boom softer, fitted to book 5.5 */ };
/* 1. Nose cone: two stiff half shells, pushed sideways and turned, while the rocket keeps accelerating away from them. Inside width 7.9 m, our guess */
const PP = (3.95 ** 2 + 8.9 ** 2) / 2 / 3.95, prof = y => y < 9.4 ? 3.95 : max(0, sqrt(max(0, PP * PP - (y - 9.4) ** 2)) + 3.95 - PP);
export function lid({ v = 1.8, w = 7, a = 1.1, stay = 0, n = 300, coarse = false }) {
  const T = coarse ? 4 : 9, yc = 9.6, gap = [], pose = [], pk = 3.1, pts = []; for (let y = 0; y <= 18.2; y += coarse ? 1.8 : .6) for (let f = -80; f <= 80; f += coarse ? 20 : 10) { const r = prof(y); pts.push([r * cos(f * D2R), y - yc, r * sin(f * D2R)]); }
  let worst = 9, tw = 0, clear = null; for (let i = 0; i <= n; i++) { const t = i / n * T, d = v * t, th = w * D2R * t, s = .5 * a * G * t * t; let g = 99, near = false; for (const [x, y, z] of pts) { const X = d + x * cos(th) + y * sin(th), Y = yc + y * cos(th) - x * sin(th) - s; if (Y > .8 && Y < 5.7) { near = true; g = min(g, X < 0 && Math.abs(z) < pk ? X - sqrt(pk * pk - z * z) : hypot(X, z) - pk); } } if (!near && clear == null) clear = t; g = near ? g : NaN; gap.push(g); pose.push([d, th, s]); if (g < worst) { worst = g; tw = t; } }
  return { T, n, pose, stay, chart: { name: 'Smallest gap between nose cone and collector, m', y: gap, zero: true, max: 3 }, worst, tw, clear, ok: worst > .05 && !stay };
}
/* 2. Twelve springs push the collector off the rocket. A dead spring makes it turn (book 4.4: one dead spring gives 0.32 degrees a second) */
export function push({ v = .15, dead = 1 }) {
  const T = 90, n = 300, m = K.pack, J = 14.74e3 * v, I = 65.88e3, arm = [0, 2, 3.86, 5.46, 6.69][dead], w = arm * J / 12 / I; const y = []; for (let i = 0; i <= n; i++) y.push(w / D2R * i / n * T);
  return { T, n, v, w, chart: { name: 'Collector has turned by, degrees', y, max: max(1, y[n]) }, energy: .5 * J * v, ok: w / D2R < .25 ? true : w / D2R < .5 ? 'mid' : false };
}
/* 3. Battery: 15 kWh. No Sun power while the film is rolled up (book 6.5) */
export function battery({ start = 24, pan = 1.15, jam = 0, heat = 0 }) {
  const T = 80, n = 800, y = []; let e = 15, low = 99, dead = null, open = 0; const load = h => (h < .9 ? .8 : h < 2 ? 1.6 : h < start ? 1.2 : h < start + 1.6 ? 2.5 : jam ? 1.2 : 2.5) + (heat && h > 6 ? 1.2 : 0), sun = h => (h > 1.3 ? pan : 0) + (!jam && h > start + 1.6 ? 9 : 0);
  for (let i = 0; i <= n; i++) { const h = i / n * T; y.push(max(0, e)); if (e <= 0 && dead == null) dead = h; if (dead == null) { e = min(15, e + (sun(h) - load(h)) * T / n); low = min(low, e); if (h > start && !jam) open = cl((h - start) / 1.6); } }
  return { T: T * 3600, n, hours: T, start, jam, dead, low, open: h => jam || dead != null && h > dead ? cl((min(h, dead ?? 99) - start) / 1.6) * .06 * (h > start) : cl((h - start) / 1.6), y, chart: { name: 'Battery, kWh. Below the line at 4.5 it wears out fast', y, max: 15.5, line: 4.5 }, ok: dead != null ? false : low >= 4.45 ? true : 'mid' };
}
/* 4. Booms roll out and pull the film. Each boom bends in its first mode; the turning rate follows from angular momentum */
export const mTip = L => .24 * K.boomKgM * L + .25 * K.film * (L * sqrt(2)) ** 2 / 4 + K.tip, freq = L => sqrt(3 * K.EI / L ** 3 / mTip(L) * (1 - K.soft * (L / K.L) ** 2)) / 2 / PI;
export const buckle = L => PI ** 2 * K.EI / 4 / L ** 2;
export const inertia = L => { const s = L * sqrt(2); return K.body * (3 * 2.6 ** 2 + 4.9 ** 2) / 12 + K.film * s ** 4 / 12 + 4 * K.boomKgM * L ** 3 / 3 * .5 + 4 * K.tip * L * L * .5; };
/* m2 of film in the light and kW, when the booms are L long: a star of eight triangles until the rolls are empty at 104 m, then a square (book 4.7) */
export const area = L => { const a = L / sqrt(2); if (a < 3) return 0; const m = max(2.39, a - sqrt(max(0, 102.5 ** 2 - a * a))); return max(0, 4 * a * m - 144 * cl((a - 90) / 12.5)); }, power = L => area(L) * 1361 * .95 * .2 / 1e3 * (L > 140 ? .974 : 1);
export function open({ L0 = 2.6, L1 = 144.96, speed = 25, tumble = .05, jam = false, settle = 300 }) {
  const v0 = speed / 1e3, run = (L1 - L0) / v0, jt = jam ? run * .55 : 1e9, wait = 25, back = min(2, (L1 - L0) * .1), jd = jam ? wait + 2 * back / v0 : 0, T = run + jd + settle, dt = min(.05, T / 4000), N = Math.ceil(T / dt), n = 1500, ev = Math.max(1, Math.floor(N / n)); const H = tumble * D2R * inertia(L0); let L = L0, w = [0, 0, 0, 0], u = [0, 0, 0, 0], wr = H / inertia(L0), mx = 0; const S = { t: [], L: [], w: [], rate: [], ang: [], pull: [] }; let ang = 0;
  for (let i = 0; i <= N; i++) { const t = i * dt; let v = 0, pull = 12;
    const q = t < jt ? t : t < jt + jd ? jt : t - jd; if (jam && t >= jt && t < jt + jd) { const s = t - jt; if (s < wait) { v = 0; pull = s < 6 ? 12 + (K.clutch - 12) * s / 6 : K.clutch; } else if (s < wait + back / v0) v = -v0; else v = v0; } else if (q < run) v = v0 * cl(q / 5) * 1 / 1; L = cl(L + v * dt, L0, L1); if (jam && i && t >= jt && t - dt < jt) u[0] += .03;
    const I = inertia(L), nw = H / I, al = (nw - wr) / dt; wr = nw; ang += wr * dt; const a = L / sqrt(2), om = 2 * PI * freq(L), m = mTip(L), F = .0272 * (a / 102.5) ** 2;
    for (let k = 0; k < 4; k++) { const side = k < 2 ? 1 : -1, drive = -side * (al * a + 2 * wr * v / sqrt(2)) + F / m; if (om * dt > .35) { w[k] = drive / om / om; u[k] = 0; continue; } const acc = -om * om * w[k] - 2 * K.zeta * om * u[k] + drive; u[k] += acc * dt; w[k] += u[k] * dt; mx = max(mx, Math.abs(w[k])); }
    if (i % ev === 0) { S.t.push(t); S.L.push(L); S.w.push([...w]); S.rate.push(wr / D2R); S.ang.push(ang); S.pull.push(pull); } }
  const big = Math.max(...S.w.map(x => Math.abs(x[0]))) || .1; return { T, S, run, jt, jd, wait, mx, f: freq(L1), bk: buckle(L1), end: S.rate.at(-1), start: tumble, chart: { name: 'Bending of one boom tip, m', y: S.w.map(x => x[0]), t: S.t, sym: true, max: big * 1.1 }, ok: mx < L1 * .02 };
}
/* 5. The engines start behind an open film: the core gets slower, the film wants to fly on. One swing of a boom, book 5.7: at rest 0.66 m and 96 N m with 44 engines, the tube wrinkles at about 340 N m */
export function fire({ n = 44, ramp = 0 }) {
  const om = 2 * PI * freq(K.L), st = .66 * n / 44, T = 1500, dt = .25, N = T / dt, w = [], ev = 4; let x = 0, v = 0, mx = 0; const on = t => ramp < 1 ? (t > 20 ? 1 : 0) : cl((t - 20) / ramp); for (let i = 0; i <= N; i++) { const t = i * dt, a = om * om * (st * on(t) - x) - 2 * K.zeta * om * v; v += a * dt; x += v * dt; mx = max(mx, x); if (i % ev === 0) w.push(-x); }
  const M = mx / .66 * 96; return { T, n: w.length - 1, w, on, mx, M, N: n * .2039, chart: { name: 'Tip of a boom, m (down = towards the Sun)', y: w, sym: true, max: 1.5 }, ok: M < 170 ? true : M < 300 ? 'mid' : false };
}
/* 6. First push too late, or too few engines. The way is calculated in trip.js; how to push was found by a search */
const seen = {}; export function lateStart({ day = 3, eng = 3 }) { const n = [11, 22, 33, 44][eng], P = seen[day + '/' + n] ??= lateTrip(day, n), T = P.at(-1)[0], m = 300, y = []; let i = 0; for (let k = 0; k <= m; k++) { while (i < P.length - 2 && P[i + 1][0] < k / m * T) i++; y.push(P[i][1] / 1e6); } const far = max(...P.map(q => q[1])) / 1e6; return { T: T * DAY, days: T, P, dv: P.dv, argon: P.argon, reach: P.ok, far, push: P.reduce((s, q, i) => i ? s + q[3] * (q[0] - P[i - 1][0]) : 0, 0), chart: { name: 'Distance from the Earth, million km', y, max: max(2, far), line: PLACE / 1e6 }, ok: !P.ok ? false : P.dv > .72 ? 'mid' : true }; }
const DAY = 86400;
/* 7. Cooling wings: one cable for each wing, let out at a steady speed */
export function wings({ v = .1 }) { const Lw = 55, T = Lw / v + 20, n = 300, at = t => Math.acos(cl(v * t / Lw, .0, .9962)), y = []; for (let i = 0; i <= n; i++) y.push(Lw * cos(at(i / n * T))); return { T, n, at, chart: { name: 'Length of each wing, m', y, max: 58 }, area: 880, ok: v <= .3 }; }
/* 8. Cover, then the search for the relay. Light needs 5 s each way */
export function cover({ rate = 1.75 }) { const ang = 112, a = ang / rate, look = 30, T = a + look + 10 + 15, n = 300, at = t => sm(t / a), y = []; for (let i = 0; i <= n; i++) y.push(ang * at(i / n * T)); return { T, n, at, open: a, ask: a + look, yes: a + look + 10, chart: { name: 'Cover open, degrees', y, max: 125 }, ok: rate <= 4 }; }
/* 9. Release ring: 24 hooks, joined by one ring, and 12 springs between the collector of 15.0 t and the heavy upper stage. A hook that opens late is a hinge for a moment, and the springs turn the collector around it */
export const LATCH = (() => { const mu = 14.74e3, v = .15, x = .06, F = mu * v * v / x; return { F, E: F * x / 2, al: .5 * D2R / .166 /* design book 4.4: 0.166 s late gives half a degree per second */, v, x, tp: PI / 2 * x / v }; })();
export function latch({ late = 0, link = 1, mot = 4 }) { const dt = 8 / mot, t0 = 1.5, lag = link ? 0 : late, t1 = t0 + dt, t2 = t1 + lag, T = t2 + 9, n = 300, w = LATCH.al * lag / D2R, y = []; const at = t => { const o = [0, 1, 2, 3].map(i => sm((t - t0 - (i === 2 ? lag : 0)) / dt)), s = cl((t - t2) / LATCH.tp), st = LATCH.x * sin(s * PI / 2), gap = t < t2 ? 0 : s < 1 ? LATCH.x * (1 - cos(s * PI / 2)) : LATCH.x + LATCH.v * (t - t2 - LATCH.tp), tilt = t < t1 ? 0 : t < t2 ? .5 * LATCH.al * (t - t1) ** 2 : .5 * LATCH.al * lag * lag + LATCH.al * lag * (t - t2); return { o, st: s < 1 ? gap : LATCH.x, gap, tilt }; }; for (let i = 0; i <= n; i++) y.push(at(i / n * T).gap * 100); return { T, n, at, w, lag, t1, t2, limit: .5 / (LATCH.al / D2R), chart: { name: 'Gap between rocket and collector, cm', y, max: 140 }, ok: w < .5 }; }
