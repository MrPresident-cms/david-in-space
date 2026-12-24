// Two-stage launch to orbit, integrated for real: 4th-order Runge-Kutta, rotating oblate Earth, drag, throttle limits.
// No graphics in here, so the same file runs in the page and in test/launch/check.mjs.
//
// Frame Q (equatorial, inertial, Earth centred): z = north pole, right-handed, metres and seconds.
// At T = 0 the launch meridian sits at azimuth 0, so the result can be turned about z to any launch time.
//
// Where the numbers come from
//  [S] SpaceX, "Introducing Starship V3", 12 May 2026, quoted by Wikipedia "SpaceX Raptor" (read Dec 2026)
//  [W] Wikipedia "SpaceX Starship", "SpaceX Super Heavy", "SpaceX Raptor" (read Dec 2026)
//  [E] own estimate, no published figure found
import { C } from './model.js';

const TF = 1000 * C.g0;                 // one tonne-force in newtons
export const VEH = {
  radius: 4.5, boosterLen: 72, shipLen: 52,
  booster: { dry: 275e3, prop: 3650e3, n: 33, thrustSL: 250 * TF, ispSL: 327, ispVac: 350 }, // dry [W, blocks 1/2], prop [W], thrust [S], Isp [W]
  ship: { dry: 120e3, prop: 1600e3, nSL: 3, nVac: 3, thrustVac: 275 * TF, ispVac: 380 },      // prop, RVac thrust and Isp [W]; dry mass [E]: 85 t is the published block 2 figure, 120 t is used to be careful
  payload: 107.8e3,                     // stowed Leaf, argon, adapter and margin (review board, December 2026)
  shipReserve: 30e3,                    // kept for coming home: about 130 m/s to deorbit plus a landing burn [E]
  minThrottle: 0.4,                     // [W]
  maxG: 3, qLimit: 32e3,                // crew-style 3 g limit and max-Q throttle target [E]
  site: { lat: 34.6, lon: -120.6 },     // generic Pacific coast pad: open ocean to the south, needed for a polar orbit
  mount: 20,                            // height of the engine plane above the ground on the launch mount
  catchBase: 26,                        // height of the engine plane when the tower arms hold the booster
  boosterCom: 27,                       // centre of mass above the engine plane, nearly empty booster [E]
  target: { alt: 350e3, aim: 354.6e3, insertion: 160e3, inc: 96.85, trim: -3 },   // dawn-dusk Sun-synchronous. aim: apogee asked of the ship, trim: m/s off the local circular speed. Both tuned so that the flattened Earth's pull leaves the roundest orbit
};
// mass flow and vacuum thrust follow from sea-level thrust and the two Isp values
VEH.booster.mdot = VEH.booster.thrustSL / (VEH.booster.ispSL * C.g0);
VEH.booster.thrustVac = VEH.booster.mdot * VEH.booster.ispVac * C.g0;
VEH.booster.pA = VEH.booster.thrustVac - VEH.booster.thrustSL;   // thrust lost to one atmosphere of back pressure, per engine
VEH.ship.mdotVac = VEH.ship.thrustVac / (VEH.ship.ispVac * C.g0);

// Guidance constants, solved off line by test/launch/solve.mjs and pasted here. The flight itself is integrated on load.
export const GUIDE = {
  azimuth: 199.21983585549745, kick: 2.2, reserve: 325000, A: 0.4698682267226519, B: 0.0010835256717618854, bbPitch: 3, bbYaw: -0.2487510247011037, bbTime: 62.33745514412989, landH: 2500,
};

// ---------- small vector helpers ----------
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(a[0], a[1], a[2]);
const unit = a => mul(a, 1 / (len(a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const vec = { add, mul, dot, len, unit, cross, smooth };

// ---------- Earth ----------
export const WGS = { a: 6378137, f: 1 / 298.257223563 };
WGS.b = WGS.a * (1 - WGS.f);
export const OMEGA = 2 * Math.PI / C.earth.day;
const rad = Math.PI / 180;

export function geodetic(latDeg, lonDeg, h = 0) {
  const la = latDeg * rad, lo = lonDeg * rad, e2 = WGS.f * (2 - WGS.f), s = Math.sin(la), c = Math.cos(la);
  const N = WGS.a / Math.sqrt(1 - e2 * s * s);
  return [(N + h) * c * Math.cos(lo), (N + h) * c * Math.sin(lo), (N * (1 - e2) + h) * s];
}
export function enu(latDeg, lonDeg) {
  const la = latDeg * rad, lo = lonDeg * rad, s = Math.sin(la), c = Math.cos(la), S = Math.sin(lo), K = Math.cos(lo);
  return { east: [-S, K, 0], north: [-s * K, -s * S, c], up: [c * K, c * S, s] };
}
export function height(p) {                 // height above the ellipsoid, good to a few centimetres below 1000 km
  const r = len(p), sl = p[2] / r, cl2 = 1 - sl * sl;
  return r - WGS.a * WGS.b / Math.sqrt(WGS.b * WGS.b * cl2 + WGS.a * WGS.a * sl * sl);
}
export const airVel = (p, v) => [v[0] + OMEGA * p[1], v[1] - OMEGA * p[0], v[2]];   // velocity relative to the turning air
export const spin = (p, ang) => { const c = Math.cos(ang), s = Math.sin(ang); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; };

function gravity(p) {                       // point mass plus J2
  const r2 = dot(p, p), r = Math.sqrt(r2), k = -C.earth.GM / (r2 * r), q = 1.5 * C.earth.J2 * C.earth.Req ** 2 / r2, z2 = 5 * p[2] * p[2] / r2;
  return [k * p[0] * (1 + q * (1 - z2)), k * p[1] * (1 + q * (1 - z2)), k * p[2] * (1 + q * (3 - z2))];
}

// US Standard Atmosphere 1976: layers to 86 km, then log-linear between tabulated densities.
const LAY = [[0, 288.15, -6.5e-3], [11e3, 216.65, 0], [20e3, 216.65, 1e-3], [32e3, 228.65, 2.8e-3], [47e3, 270.65, 0], [51e3, 270.65, -2.8e-3], [71e3, 214.65, -2e-3]];
const Rair = 287.053;
{ let P = 101325; LAY.forEach((l, i) => { l[3] = P; const n = LAY[i + 1]; if (n) P = l[2] ? P * ((l[1] + l[2] * (n[0] - l[0])) / l[1]) ** (-C.g0 / (Rair * l[2])) : P * Math.exp(-C.g0 * (n[0] - l[0]) / (Rair * l[1])); }); }
const HI = [[86e3, 6.958e-6], [100e3, 5.604e-7], [120e3, 2.222e-8], [150e3, 2.076e-9], [200e3, 2.541e-10], [300e3, 1.916e-11], [400e3, 2.803e-12], [500e3, 5.215e-13], [700e3, 3.07e-14]];
export function air(h) {
  h = Math.max(0, h);
  if (h < 86e3) {
    const z = 6356766 * h / (6356766 + h); let l = LAY[0]; for (const k of LAY) if (z >= k[0]) l = k;
    const T = l[1] + l[2] * (z - l[0]), p = l[2] ? l[3] * (T / l[1]) ** (-C.g0 / (Rair * l[2])) : l[3] * Math.exp(-C.g0 * (z - l[0]) / (Rair * l[1]));
    return { rho: p / (Rair * T), p, a: Math.sqrt(1.4 * Rair * T) };
  }
  let i = 0; while (i < HI.length - 2 && h > HI[i + 1][0]) i++;
  const f = (h - HI[i][0]) / (HI[i + 1][0] - HI[i][0]), rho = Math.exp(Math.log(HI[i][1]) * (1 - f) + Math.log(HI[i + 1][1]) * f);
  return { rho, p: rho * Rair * 190, a: 280 };
}
// Drag coefficient on the 9 m circle. Slender body nose first, blunt body engines first. Generic curves [E].
const lerpT = (t, x) => { let i = 0; while (i < t.length - 2 && x > t[i + 1][0]) i++; const f = Math.min(1, Math.max(0, (x - t[i][0]) / (t[i + 1][0] - t[i][0]))); return t[i][1] + (t[i + 1][1] - t[i][1]) * f; };
const CD_UP = [[0, .32], [.8, .34], [1.05, .55], [1.3, .52], [2, .40], [3, .32], [5, .26], [10, .22]];
const CD_DOWN = [[0, 1.2], [.8, 1.4], [1.2, 2.0], [2, 2.0], [4, 1.8], [8, 1.7]];   // includes grid fins and a few degrees of lean
const AREA = Math.PI * VEH.radius ** 2;

// ---------- one powered body ----------
// s = {t, p, v, m, axis}. ctl(s) returns {cmd: wanted nose direction, nB/nS: sea-level engines, nV: vacuum engines, thr, down: engines first}
function deriv(p, v, m, axis, c) {
  const h = height(p), at = air(h), va = airVel(p, v), sp = len(va), q = .5 * at.rho * sp * sp;
  let F = 0, md = 0;
  if (c.thr > 0) {
    const B = VEH.booster, S = VEH.ship, pr = at.p / 101325, nr = (c.nB || 0) + (c.nS || 0);
    F = nr * (c.thr * B.thrustVac - pr * B.pA) + (c.nV || 0) * c.thr * S.thrustVac;
    md = nr * c.thr * B.mdot + (c.nV || 0) * c.thr * S.mdotVac;
  }
  const cd = lerpT(c.down ? CD_DOWN : CD_UP, sp / at.a), D = q * cd * AREA, g = gravity(p);
  const f = add(mul(axis, F / m), mul(va, sp > 0 ? -D / (sp * m) : 0));      // everything you can feel
  if (c.lat) { f[0] += c.lat[0]; f[1] += c.lat[1]; f[2] += c.lat[2]; }       // grid-fin side force, m/s2
  return { a: add(g, f), f, md, F, D, q, h, sp, mach: sp / at.a, g };
}
function slew(axis, cmd, max) {
  const c = Math.min(1, Math.max(-1, dot(axis, cmd))), ang = Math.acos(c); if (ang < 1e-9) return cmd;
  const k = Math.min(1, max / ang); if (k === 1) return cmd;
  let w = add(cmd, axis, -c); if (len(w) < 1e-6) w = cross(axis, [0, 0, 1]); w = unit(w);
  return unit(add(mul(axis, Math.cos(k * ang)), w, Math.sin(k * ang)));
}
function step(s, dt, ctl) {
  // guidance looks at the state half a step ahead, so steering has no lag that depends on the step size
  const c = ctl({ ...s, p: add(s.p, s.v, dt / 2), v: s.a ? add(s.v, s.a, dt / 2) : s.v, t: s.t + dt / 2 }); s.axis = slew(s.axis, c.cmd, (c.rate ?? 3) * rad * dt);
  const { p, v, m, axis } = s;
  const d1 = deriv(p, v, m, axis, c), v2 = add(v, d1.a, dt / 2), d2 = deriv(add(p, v, dt / 2), v2, m - d1.md * dt / 2, axis, c);
  const v3 = add(v, d2.a, dt / 2), d3 = deriv(add(p, v2, dt / 2), v3, m - d2.md * dt / 2, axis, c), v4 = add(v, d3.a, dt), d4 = deriv(add(p, v3, dt), v4, m - d3.md * dt, axis, c);
  const w = (a, b, e, f) => [0, 1, 2].map(i => (a[i] + 2 * b[i] + 2 * e[i] + f[i]) / 6);
  s.p = add(p, w(v, v2, v3, v4), dt); s.v = add(v, w(d1.a, d2.a, d3.a, d4.a), dt);
  s.m = m - (d1.md + 2 * d2.md + 2 * d3.md + d4.md) / 6 * dt; s.t += dt; s.a = d4.a;
  return { ...d1, c };
}
// thrust setting that respects the 3 g limit, given what is lit
function limitG(s, nB, nS, nV, h) {
  const B = VEH.booster, S = VEH.ship, pr = air(h).p / 101325, full = (nB + nS) * B.thrustVac + nV * S.thrustVac, lost = (nB + nS) * pr * B.pA;
  return Math.min(1, (VEH.maxG * C.g0 * s.m + lost) / full);
}
function conic(p, v) {
  const mu = C.earth.GM, r = len(p), E = dot(v, v) / 2 - mu / r, hh = len(cross(p, v)), a = -mu / (2 * E), e = Math.sqrt(Math.max(0, 1 - hh * hh / (mu * a)));
  return { a, e, rp: a * (1 - e), ra: a * (1 + e), E, inc: Math.acos(cross(p, v)[2] / hh) / rad };
}

// ---------- the whole flight ----------
// Options (used by the solver and the checks): any GUIDE value, payload, shipDry, dt, fast (no log), shipOnly, noBooster.
export function fly(over = {}) {
  const G = { ...GUIDE, ...over }, V = { ...VEH, payload: over.payload ?? VEH.payload, ship: { ...VEH.ship, dry: over.shipDry ?? VEH.ship.dry } }, B = V.booster, S = V.ship;
  const dt = over.dt ?? 0.2, log = !over.fast, phi = V.site.lat, mu = C.earth.GM;
  const site = enu(phi, 0), pad = geodetic(phi, 0, 0), padUp = site.up;
  const row = (s, d, phase, stage, prop, off) => { const on = d && !off; return { t: s.t, p: s.p.slice(), v: s.v.slice(), m: s.m, axis: s.axis.slice(), h: height(s.p), q: d ? d.q : 0, g: on ? len(d.f) / C.g0 : 0, mach: d ? d.mach : 0,
    thr: on && d.c.thr || 0, nB: on && d.c.nB || 0, nS: on && d.c.nS || 0, nV: on && d.c.nV || 0, F: on ? d.F : 0, phase, stage, prop }; };
  const stack = [], boost = [];
  const led = { ideal1: 0, ideal2: 0, gravity: 0, drag: 0, steering: 0, backPressure: 0 };
  const audit = (pre, d, h, k) => {           // where the delta-v goes, measured along the velocity relative to the turning Earth
    if (!log) return; const vr = airVel(pre.p, pre.v), F = d.F, m = pre.m, ax = d.ax, vh = len(vr) > .01 ? unit(vr) : ax, w2 = OMEGA * OMEGA;
    const vacF = ((d.c.nB || 0) + (d.c.nS || 0)) * d.c.thr * B.thrustVac + (d.c.nV || 0) * d.c.thr * S.thrustVac;
    const dv = d.md > 0 ? vacF / d.md * Math.log(pre.m / d.after) : 0, kv = vacF > 0 ? dv / vacF : 0;   // exact rocket equation over the step
    led[k] += dv; led.backPressure += (vacF - F) * kv; led.steering += F * kv * (1 - dot(ax, vh));
    led.gravity += -(dot(d.g, vh) + w2 * (pre.p[0] * vh[0] + pre.p[1] * vh[1])) * h; led.drag += d.D / m * h;
  };
  const go = (s, h, ctl, k) => { const pre = { p: s.p, v: s.v, m: s.m, t: s.t }; const d = step(s, h, ctl); d.ax = s.axis; d.after = s.m; pre.axis = s.axis; if (k) audit(pre, d, h, k); d.pre = pre; return d; };

  // --- first stage. Tracked point = joint between booster and ship.
  const s = { t: 0, p: add(pad, padUp, V.mount + V.boosterLen), axis: padUp.slice(), m: B.dry + B.prop + S.dry + S.prop + V.payload };
  s.v = [-OMEGA * s.p[1], OMEGA * s.p[0], 0]; 
  const m0 = s.m, burnout = m0 - (B.prop - G.reserve), empty1 = burnout - G.reserve;
  const azv = add(mul(site.east, Math.sin(G.azimuth * rad)), site.north, Math.cos(G.azimuth * rad)), tilt = k => unit(add(mul(padUp, Math.cos(k * rad)), azv, Math.sin(k * rad)));
  let qmax = 0, tq = 0, maxG = 0, turning = false, d = null, k = 0;
  const ascent = st => {
    const h = height(st.p), va = airVel(st.p, st.v), sp = len(va), q = .5 * air(h).rho * sp * sp, up = spin(padUp, OMEGA * st.t), kd = spin(tilt(G.kick * smooth(9, 14, st.t)), OMEGA * st.t);
    let cmd = up; if (st.t > 9) { cmd = kd; if (turning || (st.t > 14 && dot(unit(va), up) < dot(kd, up))) { turning = true; cmd = unit(va); } }   // then a gravity turn: nose follows the airflow
    const thr = Math.min(1 - .35 * smooth(.70, 1.0, q / V.qLimit), limitG(st, 33, 0, 0, h));
    return { cmd, thr: Math.max(V.minThrottle, thr), nB: 33, rate: 2 };
  };
  while (s.m > burnout + 1 && s.t < 400) {
    const left = s.m - burnout, flow = d ? d.md : 33 * B.mdot;
    d = go(s, Math.min(dt, Math.max(1e-4, left / flow)), ascent, 'ideal1');
    if (log && k++ % 3 === 0) stack.push(row(d.pre, d, 'Ascent', 1, (d.pre.m - empty1) / B.prop));
    if (d.q > qmax) { qmax = d.q; tq = d.pre.t; } maxG = Math.max(maxG, len(d.f) / C.g0);
  }
  const meco = { t: s.t, h: height(s.p), v: len(s.v), va: len(airVel(s.p, s.v)), q: d.q };
  if (log) stack.push(row(s, d, 'Staging', 1, G.reserve / B.prop, true));
  // --- two seconds of coasting while the ship lights its engines in the vented ring, then they part
  const tSep = s.t + 2;
  while (s.t < tSep - 1e-9) d = go(s, Math.min(dt, tSep - s.t), st => ({ cmd: unit(airVel(st.p, st.v)), thr: 0, rate: 2 }), 'ideal1');
  const sep = { t: s.t, h: height(s.p), v: len(s.v), va: len(airVel(s.p, s.v)), q: d.q };
  const bst = { t: s.t, p: add(s.p, s.axis, -(V.boosterLen - V.boosterCom)), v: add(s.v, s.axis, -1.5), axis: s.axis.slice(), m: B.dry + G.reserve };
  s.m = S.dry + S.prop + V.payload; s.v = add(s.v, s.axis, 1.0);

  if (over.skipShip) { const o = { G, V, boost, m0, meco, sep }; flyBooster(bst, o, over, row, dt, pad, padUp); return o; }
  // --- ship to a 160 x 350 km transfer orbit with linear-tangent steering
  const ra = C.earth.Req + (over.aim ?? V.target.aim), t0 = s.t, dryShip = S.dry + V.payload, frac = m => (m - dryShip) / S.prop;
  let nS = S.nSL, slOff = 0, slMass = 0; k = 0;
  const shipCtl = st => {
    const up = unit(st.p), hz = unit(add(st.v, up, -dot(st.v, up))), h = height(st.p);
    let thr = limitG(st, 0, nS, 3, h); if (nS && thr < .55) { nS = 0; slOff = st.t; slMass = st.m; thr = limitG(st, 0, 0, 3, h); }   // sea-level engines off when 3 g needs under 55 % throttle
    return { cmd: unit(add(hz, up, G.A - G.B * (st.t - t0))), thr: Math.max(V.minThrottle, thr), nS, nV: 3, rate: 2 };
  };
  const wantV = r => Math.sqrt(2 * mu * (1 / r - 1 / (r + ra)));    // speed at perigee r that reaches ra
  let dry = false; d = null;
  while (s.t < t0 + 900) {
    const gap = wantV(len(s.p)) - len(s.v), acc = d ? d.F / s.m : 10;
    if (gap <= 1e-3) break; if (s.m <= dryShip) { dry = true; break; }
    d = go(s, gap < acc * dt * 1.2 ? Math.max(1e-4, gap / acc) : dt, shipCtl, 'ideal2');
    if (log && k++ % 3 === 0) stack.push(row(d.pre, d, 'Ship burn', 2, frac(d.pre.m))); maxG = Math.max(maxG, len(d.f) / C.g0);
  }
  if (log) stack.push(row(s, d, 'Coast', 2, frac(s.m), true));
  const seco = { t: s.t, h: height(s.p), r: len(s.p), v: len(s.v), vr: dot(s.v, unit(s.p)), left: s.m - dryShip, dry, ...conic(s.p, s.v) };
  const out = { G, V, m0, meco, sep, seco, slOff, slMass, qmax, tq, maxG, led, stack, boost };
  if (over.shipOnly) return out;

  // --- coast to the top of the transfer orbit, one sea-level engine at half thrust circularises there
  const level = st => { const up = unit(st.p); return { cmd: unit(add(st.v, up, -dot(st.v, up))), thr: 0, rate: 1 }; };
  const F1 = .5 * B.thrustVac; k = 0;
  while (s.t < seco.t + 4000) {
    const o = conic(s.p, s.v), vr = dot(s.v, unit(s.p)), dv = Math.sqrt(mu / o.ra) - Math.sqrt(mu * (2 / o.ra - 1 / o.a)), tb = dv * s.m / F1, gEff = mu / o.ra ** 2 * (1 - o.rp / o.a);
    if (s.t > seco.t + 600 && vr < gEff * tb / 2) break;            // half the burn before the top
    d = go(s, 4, level, 'ideal2'); if (log && k++ % 3 === 0) stack.push(row(s, d, 'Coast', 2, frac(s.m)));
  }
  const tIgn = s.t, mc = s.m; k = 0; if (log) stack.push(row(s, d, 'Coast', 2, frac(s.m)));
  while (s.t < tIgn + 120) {
    const u0 = unit(s.p), vr = dot(s.v, u0), need = Math.sqrt(-dot(gravity(s.p), s.p)) + (over.trim ?? V.target.trim) - Math.sqrt(Math.max(0, dot(s.v, s.v) - vr * vr)); if (need < .005) break;
    d = go(s, Math.min(dt, Math.max(1e-3, need / (F1 / s.m))), st => { const up = unit(st.p), hz = unit(add(st.v, up, -dot(st.v, up))), w = dot(st.v, up); return { cmd: unit(add(hz, up, Math.max(-.3, Math.min(.3, -w / 40)))), thr: .5, nS: 1, rate: 2 }; }, 'ideal2');
    if (log && k++ % 3 === 0) stack.push(row(d.pre, d, 'Circularise', 2, frac(d.pre.m)));
  }
  out.circ = { tIgn, t: s.t, h: height(s.p), ...conic(s.p, s.v), left: s.m - dryShip, used: mc - s.m };
  if (log) stack.push(row(s, d, 'Orbit', 2, frac(s.m), true));
  led.endGround = len(airVel(s.p, s.v)); led.endInertial = len(s.v); led.ideal = led.ideal1 + led.ideal2;
  out.release = s.t + 240; const tEnd = s.t + (over.after ?? 900); let lo = 1e12, hi = 0;
  while (s.t < tEnd) { d = go(s, 5, level); const r = len(s.p) - C.earth.Req; lo = Math.min(lo, r); hi = Math.max(hi, r); if (log) stack.push(row(s, d, 'Orbit', 2, frac(s.m))); }
  out.end = { t: s.t, lo, hi };
  if (over.keepBooster) out.finishBooster = () => flyBooster(bst, out, over, row, dt, pad, padUp); else if (!over.noBooster) flyBooster(bst, out, over, row, dt, pad, padUp);
  return out;
}

// ---------- the booster's way home: flip, boostback burn, fall, landing burn into the tower arms ----------
export function flyBooster(s, out, over, row, dt, pad, padUp) {
  const { G, V, boost } = out, B = V.booster, tS = s.t, log = !over.fast, home = add(pad, padUp, V.catchBase + V.boosterCom);
  const homeAt = t => spin(home, OMEGA * t), upAt = t => spin(padUp, OMEGA * t);
  // boostback direction: level, back toward the pad, tipped up by bbPitch and sideways by bbYaw
  const u0 = unit(s.p), back = add(homeAt(tS), s.p, -1), hz = unit(add(back, u0, -dot(back, u0))), side = cross(u0, hz);
  const bb = unit(add(add(mul(hz, Math.cos(G.bbPitch * rad)), u0, Math.sin(G.bbPitch * rad)), side, G.bbYaw * rad));
  const tB = tS + 9, tE = tB + G.bbTime; let d, k = 0, phase = 'Flip', land = 0, touch = null, peak = 0, mLand = 0, maxG = 0, few = false, tFew = 0, vLand = 0;
  const ctl = st => {
    const h = height(st.p), va = airVel(st.p, st.v), sp = len(va), up = upAt(st.t);
    if (st.t < tE - 1e-6) {
      const n = st.t < tB ? 3 : 13; phase = st.t < tB ? 'Flip' : 'Boostback';
      return { cmd: bb, thr: st.t < tB ? .5 : limitG(st, n, 0, 0, h), nB: n, rate: 15, down: true };
    }
    const dn = unit(mul(va, -1)), miss = add(homeAt(st.t), st.p, -1), dh = -dot(miss, up), ml = add(miss, up, dh), vz = -dot(va, up), vl = add(va, up, vz), q = .5 * air(h).rho * sp * sp;
    if (!land) {
      phase = 'Descent'; if (dh < G.landH && vz > 0) { land = st.t; mLand = st.m; vLand = sp; }
      // grid fins: steer the miss distance to zero, side force limited by dynamic pressure
      const tgo = Math.max(4, dh / Math.max(30, vz)), lim = q * AREA * .30 / st.m; let a = add(mul(ml, 6 / (tgo * tgo)), vl, -4 / tgo); if (over.noFins || h > 45e3 || vz < 0) a = [0, 0, 0];
      const al = len(a); if (al > lim) a = mul(a, lim / al);
      if (!land) return { cmd: vz > 0 && h < 75e3 ? dn : up, thr: 0, rate: 6, down: true, lat: a };
    }
    phase = 'Landing burn';
    // 13 engines brake to 50 m/s at 150 m, then 3 engines finish at walking pace
    const vT = 1.2, vS = 50, hS = 150, g = 9.79; if (!few && (vz < vS || dh < hS * .8)) { few = true; tFew = st.t; }
    const n = few ? 3 : 13, lost = n * air(h).p / 101325 * B.pA, to = few ? Math.max(.05, dh) : Math.max(1, dh - hS), v1 = few ? vT : vS;
    const need = few && vz < vT ? g + (vz - vT) : (vz * vz - v1 * v1) / (2 * to) + g;
    const tgo = Math.max(1.2, .65 * (few ? 2 * dh / (vz + vT) : 2 * to / (vz + vS) + 2 * hS / (vS + vT)))   /* sideways error gone well before touchdown */, lim = few ? .4 + 3.6 * Math.min(1, dh / 25) : 9;   // almost upright for the last metres
    let al = add(mul(ml, 6 / (tgo * tgo)), vl, -4 / tgo); const m = len(al); if (m > lim) al = mul(al, lim / m);
    const want = add(mul(up, Math.max(.3 * g, need - q * lerpT(CD_DOWN, sp / 340) * AREA / st.m)), al);
    return { cmd: unit(want), thr: Math.min(1, Math.max(V.minThrottle, (len(want) * st.m + lost) / (n * B.thrustVac))), nB: n, rate: 12, down: true };
  };
  while (s.t < tS + 700) {
    const pre = { p: s.p, v: s.v, m: s.m, t: s.t }, h = land ? Math.min(dt, .05) : s.t < tE ? Math.min(dt, tE - s.t + 1e-9) : dt;
    d = step(s, h, ctl); pre.axis = s.axis; peak = Math.max(peak, height(s.p)); maxG = Math.max(maxG, len(d.f) / C.g0);
    if (log && k++ % (land ? 4 : 3) === 0) boost.push(row(pre, d, phase, 1, (pre.m - B.dry) / B.prop));
    if (s.m <= B.dry) { s.empty = true; break; }
    const up = upAt(s.t), miss = add(s.p, homeAt(s.t), -1), dh = dot(miss, up);
    if (dh <= .02) { touch = { miss: len(add(miss, up, -dh)), vz: -dot(airVel(s.p, s.v), up), left: s.m - B.dry, tilt: Math.acos(Math.min(1, dot(s.axis, up))) / rad }; break; }
    if (over.toLanding && land) break;
  }
  const m = add(s.p, homeAt(s.t), -1), up = upAt(s.t), e = spin([0, 1, 0], OMEGA * s.t);
  out.booster = { tB, tE, land, vLand, tFew, t: s.t, touch, peak, left: s.m - B.dry, landUsed: mLand - s.m, empty: !!s.empty, missE: dot(m, e), missN: dot(m, cross(up, e)), h: height(s.p), va: len(airVel(s.p, s.v)), maxG };
  if (log) { const r = row(s, d, 'Caught', 1, (s.m - B.dry) / B.prop, true); r.g = 1; r.q = 0; boost.push(r); }
}
