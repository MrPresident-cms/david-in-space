// Active regions: where the spots are, how they move, and the magnetic field lines above them.
import { R, omega } from './sun-data.js';

// Lengths in thousands of km (Mm). x points along the rotation (leading side), y toward the pole of that hemisphere.
// spots: [x, y, umbra radius, penumbra radius (0 = pore)]. charges: [x, y, strength, depth], the sources of the field.
export const VARIANTS = [
  { spots: [[30, 0, 7.6, 18], [-27, 5, 3.9, 9.6], [-37, -4, 2.7, 7.2], [-19, -5, 1.3, 0], [-31, -11, 1.0, 0], [-10, 3, 1.1, 0], [2, -4, 0.8, 0], [-45, 3, 1.3, 0], [8, 6, 0.7, 0]],
    charges: [[30, 0, 1.0, 9], [18, 8, 0.12, 6], [-27, 5, -0.45, 7], [-37, -4, -0.32, 7], [-46, 10, -0.18, 8], [-18, -9, -0.17, 8]] },
  { spots: [[26, 4, 5.6, 15], [34, -5, 5.0, 14], [-24, -3, 5.0, 12.5], [-36, 6, 2.2, 6], [-6, 6, 1.2, 0], [4, -7, 1.0, 0], [-14, 8, 1.4, 0], [-42, -4, 1.0, 0], [9, 9, 0.7, 0], [-33, -10, 0.9, 0]],
    charges: [[26, 4, 0.62, 8], [34, -5, 0.5, 8], [-24, -3, -0.6, 8], [-36, 6, -0.3, 7], [-6, 8, -0.12, 6], [4, -8, 0.10, 6], [-44, -8, -0.2, 9]], bridge: [27, 4, 0.55, 7.5] },
  { spots: [[22, 0, 4.4, 11], [-20, 3, 1.9, 5], [-26, -3, 1.4, 0], [-14, -2, 1.1, 0], [-30, 4, 0.9, 0], [6, 2, 0.8, 0], [-4, -3, 0.7, 0]],
    charges: [[22, 0, 0.6, 8], [-20, 3, -0.3, 7], [-28, -4, -0.2, 8], [-12, 8, -0.12, 9]] },
];

export const rnd = (...k) => { let x = 2166136261; for (const v of k) { x = Math.imul(x ^ (v | 0), 16777619); x ^= x >>> 13; x = Math.imul(x, 0x5bd1e995); x ^= x >>> 15; } return (x >>> 0) / 4294967296; };

const DAY = 86400, D2R = Math.PI / 180;
// First set is placed by hand so that the side facing Earth at the start has a good group on it.
const FIRST = [[14, 12, 0, 1.0], [-19, -34, 1, 0.92], [22, 62, 2, 0.8], [-11, 118, 0, 0.75], [17, 171, 1, 0.85], [-24, 214, 2, 0.95], [9, 262, 1, 0.7], [-15, 301, 0, 0.6]];

/** Active regions at visual time ts (s). lon in the frame that does not rotate. */
export function regionsAt(ts, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const P = (46 + 9 * (i % 4) + 3 * i) * DAY, off = P * (0.18 + 0.055 * i), e = Math.floor((ts + off) / P), age = ts + off - e * P, u = age / P;
    let lat, lon0, v, size;
    if (e === 0) { [lat, lon0, v, size] = FIRST[i]; lon0 = lon0 * D2R - omega(Math.sin(lat * D2R)) * off; }
    else {
      const a = rnd(i, e, 1), north = rnd(i, e, 2) < 0.5;
      lat = (north ? 1 : -1) * (6 + 26 * (0.35 * rnd(i, e, 3) + 0.65 * a)); lon0 = rnd(i, e, 4) * 2 * Math.PI; v = Math.floor(rnd(i, e, 5) * 3); size = 0.55 + 0.5 * rnd(i, e, 6);
    }
    const env = Math.min(1, u / 0.10) * Math.min(1, (1 - u) / 0.35), s = Math.sin(lat * D2R);
    const w = omega(s), lon = (lon0 + (w * age) % (2 * Math.PI)) % (2 * Math.PI);
    // Joy's law: the leading spot sits closer to the equator. sin(tilt) = 0.5 sin(latitude)
    const tilt = Math.asin(0.5 * Math.abs(s));
    const north = lat >= 0 ? 1 : -1, cl = Math.cos(lat * D2R);
    const c = [cl * Math.cos(lon), cl * Math.sin(lon), s];
    const east = [-Math.sin(lon), Math.cos(lon), 0], pole = [-s * Math.cos(lon) * north, -s * Math.sin(lon) * north, cl * north];
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const ex = east.map((q, k) => q * ct - pole[k] * st), ey = east.map((q, k) => q * st + pole[k] * ct);
    out.push({ c, ex, ey, lat, lon, tilt, variant: v, size: size * (0.55 + 0.45 * env), env: env * env * (3 - 2 * env),
      polarity: north * (Math.floor(ts / (11 * 365.25 * DAY)) % 2 ? -1 : 1), id: i, epoch: e });   // Hale: the sign swaps across the equator and every 11 years
  }
  return out;
}

const MM = 1e6 / R;                              // one Mm in solar radii
export const LINE_N = 64;

function fieldAt(ch, x, y, z, o) {
  let bx = 0, by = 0, bz = 0;
  for (const q of ch) { const dx = x - q[0], dy = y - q[1], dz = z - q[2], l2 = dx * dx + dy * dy + dz * dz, k = q[3] / (l2 * Math.sqrt(l2)); bx += dx * k; by += dy * k; bz += dz * k; }
  const l = Math.hypot(bx, by, bz) || 1e-30; o[0] = bx / l; o[1] = by / l; o[2] = bz / l; o[3] = l;
}

/** Field lines above one variant. Returns rows of LINE_N points [x, y, z, s] in solar radii, origin on the surface, z up. */
export function traceVariant(vi, count) {
  const V = VARIANTS[vi], ch = V.charges.map(([x, y, q, d]) => { const X = x * MM, Y = y * MM, rr = 1 - d * MM, n = Math.hypot(X, Y, 1); return [X / n * rr, Y / n * rr, rr / n - 1, q]; });
  const rows = [], o = [0, 0, 0, 0], o2 = [0, 0, 0, 0], step = 1.6 * MM, tot = V.charges.reduce((s, c) => s + Math.abs(c[2]), 0);
  let guard = 0;
  while (rows.length < count && guard++ < count * 12) {
    const k = guard; let pick = rnd(vi, k, 1) * tot, i = 0; while (i < ch.length - 1 && (pick -= Math.abs(V.charges[i][2])) > 0) i++;
    const q = V.charges[i], sg = Math.sign(q[2]), a = rnd(vi, k, 2) * 2 * Math.PI, rad = (2 + 20 * Math.sqrt(rnd(vi, k, 3))) * (0.7 + 0.5 * Math.abs(q[2]));
    // footpoints gather in bundles, as real loops do
    const g = Math.floor(rnd(vi, k, 5) * 26), ga = rnd(vi, i, g, 6) * 6.283, gr = 20 * Math.sqrt(rnd(vi, i, g, 7)), bundled = rnd(vi, k, 8) < 0.72;
    let x = (q[0] + (bundled ? gr * Math.cos(ga) + 2.4 * (rnd(vi, k, 9) - 0.5) : rad * Math.cos(a))) * MM, y = (q[1] + (bundled ? gr * Math.sin(ga) + 2.4 * (rnd(vi, k, 10) - 0.5) : rad * Math.sin(a))) * MM;
    let z = Math.sqrt(1 - x * x - y * y) - 1 + 1e-4; const P = [[x, y, z]]; let closed = false, L = 0;
    for (let n = 0; n < 420; n++) {
      fieldAt(ch, x, y, z, o); fieldAt(ch, x + o[0] * sg * step / 2, y + o[1] * sg * step / 2, z + o[2] * sg * step / 2, o2);
      x += o2[0] * sg * step; y += o2[1] * sg * step; z += o2[2] * sg * step; L += step; P.push([x, y, z]);
      if (Math.hypot(x, y, 1 + z) < 1 && n > 2) { closed = true; break; }
      if (Math.hypot(x, y, 1 + z) > 1.55) break;
    }
    if (P.length < 9 || L < 14 * MM) continue;
    if (!closed && rnd(vi, k, 11) < 0.35) continue;
    const S = [0]; for (let n = 1; n < P.length; n++) S.push(S[n - 1] + Math.hypot(P[n][0] - P[n - 1][0], P[n][1] - P[n - 1][1], P[n][2] - P[n - 1][2]));
    const T = S[S.length - 1], pts = []; let j = 1;
    for (let n = 0; n < LINE_N; n++) { const s = T * n / (LINE_N - 1); while (j < S.length - 1 && S[j] < s) j++; const f = Math.min(1, (s - S[j - 1]) / (S[j] - S[j - 1])); pts.push([0, 1, 2].map(m => P[j - 1][m] + (P[j][m] - P[j - 1][m]) * f)); }
    const hh = pts.map(p => Math.hypot(p[0], p[1], 1 + p[2]) - 1), top = Math.max(...hh);
    rows.push({ pts, len: T, top, closed, apex: hh.indexOf(top), foot: q[2] > 0 ? 1 : -1, near: Math.hypot(q[0] - P[0][0] / MM, q[1] - P[0][1] / MM) });
  }
  return rows;
}

/** Where a blob is on its line after falling from the apex, at equal steps of time. Gravity along the line, 274 m/s2 at the surface. */
export function fallTable(row) {
  const n = LINE_N, h = row.pts.map(p => Math.hypot(p[0], p[1], 1 + p[2]) - 1), dir = rnd(row.apex, Math.round(row.len * 1e6)) < 0.5 ? 1 : -1;
  const ds = row.len / (n - 1) * R, end = dir > 0 ? n - 1 : 0, g0 = 274, tt = [0], ss = [row.apex]; let v = 2e3, t = 0;
  for (let i = row.apex; i !== end && i >= 0 && i < n; i += dir) {
    const j = i + dir, hm = (h[i] + h[j]) / 2, a = g0 / (1 + hm) ** 2 * (h[i] - h[j]) * R / ds, v2 = Math.max(4e6, v * v + 2 * a * ds), vn = Math.sqrt(v2);
    t += 2 * ds / (v + vn); v = vn; tt.push(t); ss.push(j);
  }
  const out = []; let k = 1;
  for (let i = 0; i < n; i++) { const q = t * i / (n - 1); while (k < tt.length - 1 && tt[k] < q) k++; const f = tt.length > 1 ? Math.min(1, (q - tt[k - 1]) / Math.max(1e-6, tt[k] - tt[k - 1])) : 0; out.push((ss[k - 1] + ((ss[k] ?? ss[k - 1]) - ss[k - 1]) * f) / (n - 1)); }
  return { time: t, s: out, vEnd: v };
}
