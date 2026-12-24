// Where the craft is, relative to the middle of the Earth, in km. The way up is our own flight path; everything after it is calculated here, step by step:
// Earth, Sun and the push of sunlight on the film, 15 t, 44 engines. The same sum as research/night/direct/direct.c. The Moon is left out. The aim and the push of the engines were found by a search (late.js).
export const RE = 6371, MU = 398600.4418;
import FP from './path.js';
import { PLAN, LATE } from './late.js';
const { PI, sin, cos, min, max, sqrt, hypot } = Math, cl = (x, a = 0, b = 1) => min(b, max(a, x)), sm = x => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
export const pathAt = t => { let i = 0; const n = FP.length; let a = 0, b = n - 1; while (b - a > 1) { i = a + b >> 1; if (FP[i][0] > t) b = i; else a = i; } const u = cl((t - FP[a][0]) / (FP[b][0] - FP[a][0])); return FP[a].map((x, k) => x + (FP[b][k] - x) * u); };
/* ---------- the trip: flat picture, x points to the Sun, the picture turns once a year with the Earth. SI units inside ---------- */
const GE = 3.986004418e14, GS = 1.32712440018e20, AU = 1.495978707e11, NN = sqrt((GS + GE) / AU ** 3), XC = AU * GS / (GS + GE), VE = 2500 * 9.80665, LIGHT = 1361 / 299792458 * 1.10, REm = 6378137, DAY = 86400;
export const KG = 15000, AREA = 41900, ONE = .2039;   // weight, film in the light, push of one engine in N
const LEAN = 65 * PI / 180;
/* u = list of [push away from the Sun, push sideways] for equal pieces of time from day tb to day T; or 'against' = push flat out against the flight */
export function fly({ th = PLAN.th, c3 = -.3, tb = PLAN.tb, T = PLAN.T, u = PLAN.u, n = 44, end = T }) {
  const r0 = REm + 2e5, v0 = sqrt(c3 * 1e6 + 2 * GE / r0), s = [r0 * cos(th), r0 * sin(th), -v0 * sin(th) + NN * r0 * sin(th), v0 * cos(th) - NN * r0 * cos(th), KG], F = n * ONE, out = []; let t = 0, dv = 0, fell = false, wind = th, last = th;
  const against = s => { const v = hypot(s[2], s[3]) || 1, a = Math.atan2(-s[3] / v, s[2] / v), b = cl(a, -LEAN, LEAN); return Math.abs(a) > 2.2 ? [0, 0] : [-cos(b), sin(b)]; };
  const f = (s, p, open) => { const [x, y] = s, r2 = x * x + y * y, r3 = r2 * sqrt(r2), dx = AU - x, q2 = dx * dx + y * y, q = sqrt(q2), q3 = q2 * q, w = (open ? AREA : 26) * LIGHT / s[4] * AU * AU / q2; return [s[2], s[3], -GE * x / r3 + GS * dx / q3 + 2 * NN * s[3] + NN * NN * (x - XC) - w * dx / q + F / s[4] * p[0], -GE * y / r3 - GS * y / q3 - 2 * NN * s[2] + NN * NN * y + w * y / q + F / s[4] * p[1], -F * hypot(p[0], p[1]) / VE]; };
  const marks = [tb * DAY]; if (Array.isArray(u)) for (let i = 1; i <= u.length; i++) marks.push((tb + (T - tb) * i / u.length) * DAY); marks.push(end * DAY); let g = 0;
  const put = p => { const a = Math.atan2(s[1], s[0]); let d = a - last; d -= 2 * PI * Math.round(d / 2 / PI); wind += d; last = a; out.push([t / DAY, hypot(s[0], s[1]) / 1e3, wind, hypot(p[0], p[1]), p[0], p[1], hypot(s[2], s[3]) / 1e3, dv]); }; put([0, 0]);
  while (t < end * DAY - 1) { while (g < marks.length - 1 && marks[g] <= t + 1e-3) g++; const open = t >= tb * DAY - 1e-3, k = Array.isArray(u) ? Math.floor((t / DAY - tb + 1e-7) / (T - tb) * u.length) : 0, p = !open || KG - s[4] > 625 ? [0, 0] : u === 'against' ? against(s) : u?.[k] ?? [0, 0]; const r = hypot(s[0], s[1]); let h = min(.03 * sqrt(r ** 3 / GE), 20000, marks[g] - t); if (h <= 0) h = min(20000, end * DAY - t);
    const k1 = f(s, p, open), z = (k, c) => s.map((x, i) => x + c * h * k[i]), k2 = f(z(k1, .5), p, open), k3 = f(z(k2, .5), p, open), k4 = f(z(k3, 1), p, open); dv += F / s[4] * hypot(p[0], p[1]) * h / 1e3; for (let i = 0; i < 5; i++) s[i] += h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]); t += h; put(p); if (hypot(s[0], s[1]) < REm + 1.2e5 && t > 7200) { fell = true; break; } }
  out.fell = fell; out.dv = dv; out.argon = (KG - s[4]) / 1e3; return out;
}
/* late start of the engines, or fewer engines. The rocket has already aimed for day 3 */
export const late = (tb, n) => { const s = LATE[n]?.[tb]; if (s) { const o = fly({ tb, n, T: s.T, u: s.u }); o.ok = true; o.end = s.T; return o; } const o = fly({ tb, n, u: 'against', end: 120 }); o.ok = false; return o; };
/* where it wants to go: a slow loop round the balance point. Sunlight on the film moves this point a little towards the Sun */
export const PLACE = (() => { const b = AREA * LIGHT / (KG * .97) * AU * AU; let a = 1.2e9, c = 2.6e9; const g = x => (GS - b) / (AU - x) ** 2 - GE / x ** 2 + NN * NN * (x - XC); for (let i = 0; i < 60; i++) { const m = (a + c) / 2; g(a) * g(m) <= 0 ? c = m : a = m; } return a / 1e3; })();
export const SPI = fly({}), DAYS = SPI.at(-1)[0], TURNS = (SPI.at(-1)[2] - SPI[0][2]) / 2 / PI, OFF = PLAN.tb + (PLAN.T - PLAN.tb) * 13 / 14;   // OFF: end of the last strong push
export const spiAt = (d, P = SPI) => { let a = 0, b = P.length - 1; while (b - a > 1) { const i = a + b >> 1; if (P[i][0] > d) b = i; else a = i; } const u = cl((d - P[a][0]) / (P[b][0] - P[a][0])); return [mix(P[a][1], P[b][1], u), mix(P[a][2], P[b][2], u), a]; };
export const pushAt = (d, P = SPI) => { const i = min(P.length - 1, spiAt(d, P)[2] + 1); return P[i].slice(4, 6); }, speedAt = (d, P = SPI) => { const [, , i] = spiAt(d, P), A = P[i], B = P[min(P.length - 1, i + 1)], u = cl((d - A[0]) / (B[0] - A[0] || 1)); return mix(A[6], B[6], u); };
/* ---------- clock. p = place on the bar, -3 to 12 ---------- */
export const secAt = p => p < -2 ? -12 + 12 * cl(p + 3) : p < -1 ? 30 * (p + 2) ** 1.25 : p < 0 ? 30 + 75 * (p + 1) : p < 1 ? 105 + 100 * p : 205 + 60 * (p - 1);
const PHI1 = -.6166, LOWR = REm / 1e3 + 200, PER = 2 * PI * sqrt(LOWR ** 3 / MU);   // PHI1: where the climb ends, as an angle from the direction of the Sun
export const TOPUSH = (511 + (PLAN.th - PHI1) / 2 / PI * PER) / 3600;   // hours from lift-off to the push away from the Earth
/* days after the push */
export const dayAt = p => p < 3 ? 0 : p < 4 ? .021 * sm((p - 3.36) / .6) : p < 5 ? .021 + .004 * (p - 4) : p < 6 ? 1 + .17 * (p - 5) : p < 7 ? (p < 6.32 ? 3 + .6 * (p - 6) : mix(3.192, 9.006, cl((p - 6.32) / .68))) : p < 8 ? mix(9.006, 33, p - 7) : p < 9 ? (p < 8.09 ? mix(33, 36.05, (p - 8) / .09) : p < 8.4 ? 36.05 + (p - 8.09) : mix(36.36, DAYS, cl((p - 8.4) / .5))) : DAYS;
export const hoursAt = p => p < 2 ? max(0, secAt(p)) / 3600 : p < 3 ? mix(265 / 3600, TOPUSH, sm((p - 2.05) / .9)) : TOPUSH + 24 * dayAt(p) + (p > 9 ? min(3, p - 9) : 0);
/* pull = how far the camera has gone back to show the path, 0 to 1 */
export const pullAt = p => p > 2 && p < 3 ? sm((p - 2.08) / .2) * (1 - sm((p - 2.8) / .19)) : p > 3 && p < 4 ? sm((p - 3.4) / .16) * (1 - sm((p - 3.84) / .15)) : p > 6 && p < 8.09 ? sm((p - 6.32) / .14) * (1 - sm((p - 8) / .09)) : p >= 8.09 && p < 9 ? sm((p - 8.36) / .12) * (1 - sm((p - 8.88) / .11)) : 0;
export function makeTrip(T, SUN) {
  const up0 = new T.Vector3(0, 1, 0), up1 = new T.Vector3(-.28, .86, .42).normalize(), q = new T.Vector3();
  /* the flat picture of the sum lies in the plane of the Sun and the place where the climb ends. The craft goes round in the direction of growing angle */
  const X = SUN.clone(), c1 = SUN.dot(up1), Y = up1.clone().addScaledVector(X, -c1).normalize().negate(), Z = new T.Vector3().crossVectors(X, Y), phi1 = -Math.acos(c1), th0 = PLAN.th;
  const at2 = (r, th) => q.copy(X).multiplyScalar(r * cos(th)).addScaledVector(Y, r * sin(th)).clone(), dir2 = (x, y) => new T.Vector3().addScaledVector(X, x).addScaledVector(Y, y).normalize();
  const orbit = u => { const s = sm((u - .05) / .9); return [mix(phi1, th0, s), mix(152, 207, sm(s * 4))]; };
  const from = (P, d) => { const [r, th, i] = spiAt(d, P), V = at2(r, th); return { h: r - RE, pos: V, up: V.clone().normalize(), d, i, th, push: pushAt(d, P), v: speedAt(d, P) }; };
  return { up1, X, Y, Z, phi1, dir2, at2, from, ahead: th => dir2(-sin(th), cos(th)), at(p) { if (p < 2) { const t = secAt(p), h = pathAt(max(0, t))[1] - FP[0][1]; q.copy(up0).lerp(up1, sm((t - 12) / 190)).normalize(); return { h, pos: q.clone().multiplyScalar(RE + h), up: q.clone(), t, th: phi1 }; }
      if (p < 3) { const [th, h] = orbit(p - 2), P = at2(RE + h, th); return { h, pos: P, up: P.clone().normalize(), th, v: sqrt(MU / LOWR) }; }
      return from(SPI, dayAt(p)); },
    lines() { const g = new T.Group(), mk = (pts, c, o) => { const l = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: c, transparent: true, opacity: o, toneMapped: false })); l.frustumCulled = false; g.add(l); return l; }, K = 1e-3, circ = r => [...Array(241)].map((_, i) => at2(r, i / 240 * 2 * PI).multiplyScalar(K));
      const paint = (l, P) => { const c = new Float32Array(P.length * 3); P.forEach((x, i) => { c.set(x[3] > .1 ? [2.6, .62, .28] : x[0] < .3 ? [1.5, .95, .55] : [.55, .75, 1.5], i * 3); }); l.geometry.setAttribute('color', new T.BufferAttribute(c, 3)); l.material.vertexColors = true; l.material.needsUpdate = true; };
      const pts = P => P.map(x => at2(x[1], x[2]).multiplyScalar(K)), low = mk(circ(RE + 207), 0x8fa6e8, .6), tr = mk([...Array(301)].map((_, i) => { const [th, h] = orbit(i / 300); return at2(RE + h, th).multiplyScalar(K); }), new T.Color(3, 1.1, .5), 1), spi = mk(pts(SPI), 0xffffff, 1), alt = mk(pts(SPI), 0xffffff, 1), moonO = mk(circ(384400), 0x7f8db8, .55), loop = mk([...Array(121)].map((_, i) => { const a = i / 120 * 2 * PI; return q.copy(X).multiplyScalar(PLACE + 33000 * cos(a)).addScaledVector(Y, 105000 * sin(a)).multiplyScalar(K).clone(); }), 0xaebbe6, .8);
      paint(spi, SPI); alt.visible = false; const moon = new T.Mesh(new T.SphereGeometry(1.737, 32, 24), new T.MeshStandardMaterial({ color: 0xbdbab4, roughness: 1 })); g.add(moon); const occ = new T.Mesh(new T.SphereGeometry(RE * K, 128, 96), new T.MeshBasicMaterial({ colorWrite: false })); occ.renderOrder = -1; g.add(occ);
      return { g, low, tr, spi, alt, moon, loop, moonO, moonPos: d => at2(384400, 1.5 * PI + 2 * PI * d * (1 / 27.32 - 1 / 365.25)), L: at2(PLACE, 0), other(P) { alt.geometry.dispose(); alt.geometry = new T.BufferGeometry().setFromPoints(pts(P)); paint(alt, P); },
        set(p, s, sc) { if (sc?.r.P && sc.r.P !== alt.userData.P) { alt.userData.P = sc.r.P; this.other(sc.r.P); } const A = p < 4 && !sc; low.visible = tr.visible = A; moonO.visible = moon.visible = loop.visible = !A; spi.visible = p >= 3 || !!sc; alt.visible = !!sc; spi.material.vertexColors = !sc; spi.material.color.set(sc ? 0x56648f : 0xffffff); spi.material.needsUpdate = spi.userData.sc !== !!sc; spi.userData.sc = !!sc; if (A) tr.geometry.setDrawRange(0, Math.ceil(cl(p - 2) * 300) + 1); spi.geometry.setDrawRange(0, sc ? SPI.length : (s.i ?? 0) + 2); if (sc) alt.geometry.setDrawRange(0, (s.i ?? 0) + 2); moon.position.copy(this.moonPos(s.d ?? 0)).multiplyScalar(K); } }; } };
}
