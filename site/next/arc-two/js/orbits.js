// The rule of the Weave: 1/r = (1 + e cos f)/p, closest where the path climbs north through the middle plane, e grows with the tilt.
// Formulas: paper "Kepler orbits that never cross", rule (1) and Lemma 5. Unit of length: p. North is +Y.
const { PI, sin, cos, sqrt, asin, abs, min, max, hypot } = Math;
export const GOLDEN = 180 * (3 - sqrt(5));                                        // 137.5078 degrees
export const P_AU = 0.565, P_KM = P_AU * 149597870.7;                               // size of every oval
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// One ring from its tilt, the direction of its axis (both in radians) and how oval it is.
export function ring(t, a, e) { const s = sin(t), n = [s * cos(a), cos(t), -s * sin(a)], x = [-sin(a), 0, -cos(a)], y = cross(n, x); return { n, x, y, e, t, a }; }
export const at = (o, f, k = 1) => { const r = k / (1 + o.e * cos(f)), c = r * cos(f), s = r * sin(f); return [o.x[0] * c + o.y[0] * s, o.x[1] * c + o.y[1] * s, o.x[2] * c + o.y[2] * s]; };
// K rings placed like the seeds of a sunflower. T: steepest tilt in degrees, em: most oval, ang: turn from one ring to the next in degrees.
export function sunflower(K, T = 84, em = 0.18, ang = GOLDEN) { const O = [], st = sin(T * PI / 180), sh = sin(T * PI / 360), g = ang * PI / 180; for (let k = 0; k < K; k++) { const t = asin(st * sqrt((k + .5) / K)); O.push(ring(t, k * g, em * sin(t / 2) / sh)); } return O; }
// The steepest tilt that the paper uses for a number of rings.
export const tiltOf = K => K <= 12 ? 72 : K <= 300 ? 72 + 8 * (K - 12) / 288 : K <= 1200 ? 80 + 3 * (K - 300) / 900 : min(84, 83 + (K - 1200) / 3800);
// Smallest distance towards the Sun between two rings, on the line where their planes cross.
export function gap(A, B) { const d = cross(A.n, B.n), l = hypot(...d); if (l < 1e-9) return abs(A.e - B.e); const u = [d[0] / l, d[1] / l, d[2] / l], a = A.e * dot(A.x, u), b = B.e * dot(B.x, u); return min(abs(1 / (1 + a) - 1 / (1 + b)), abs(1 / (1 - a) - 1 / (1 - b))); }
export function smallestGap(O) { let m = 9, I = 0, J = 1; const n = O.length, N = new Float64Array(n * 7); O.forEach((o, i) => N.set([...o.n, o.e * o.x[0], o.e * o.x[1], o.e * o.x[2], o.e], i * 7));
  for (let i = 0; i < n; i++) { const p = i * 7, a = N[p], b = N[p + 1], c = N[p + 2], g = N[p + 3], h = N[p + 4], k = N[p + 5]; for (let j = i + 1; j < n; j++) { const q = j * 7, x = b * N[q + 2] - c * N[q + 1], y = c * N[q] - a * N[q + 2], z = a * N[q + 1] - b * N[q], l = sqrt(x * x + y * y + z * z); if (l < 1e-9) continue;
    const u = (g * x + h * y + k * z) / l, v = (N[q + 3] * x + N[q + 4] * y + N[q + 5] * z) / l, w = abs(u - v); if (w > m * 1.5) continue; const r = min(w / ((1 + u) * (1 + v)), w / ((1 - u) * (1 - v))); if (r < m) { m = r; I = i; J = j; } } } return { gap: m, i: I, j: J }; }
// True shortest distance between two ovals, and the two points where it is.
export function nearest(A, B) { let m = 9, fa = 0, fb = 0; const n = 180; for (let i = 0; i < n; i++) { const p = at(A, 2 * PI * i / n), f = Math.atan2(dot(p, B.y), dot(p, B.x)); for (const g of [f, f + .04, f - .04]) { const q = at(B, g), d = hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (d < m) { m = d; fa = 2 * PI * i / n; fb = g; } } }
  let h = 2 * PI / n; for (let k = 0; k < 90; k++) { let best = false; for (const [x, y] of [[h, 0], [-h, 0], [0, h], [0, -h], [h, h], [-h, -h], [h, -h], [-h, h]]) { const p = at(A, fa + x), q = at(B, fb + y), d = hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (d < m - 1e-15) { m = d; fa += x; fb += y; best = true; break; } } if (!best) h *= .6; } return { d: m, a: at(A, fa), b: at(B, fb) }; }
