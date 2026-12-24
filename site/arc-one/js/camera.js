// One camera for 1 m to 40 AU. Positions are doubles; travel follows the van Wijk and Nuij smooth zoom-and-pan path.
const len = v => Math.hypot(v[0], v[1], v[2]);
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len,
  norm: a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
};
export function slerp(a, b, k) {
  const d = Math.min(1, Math.max(-1, V.dot(a, b))), w = Math.acos(d);
  if (w < 1e-4) return V.norm(V.add(V.mul(a, 1 - k), V.mul(b, k)));
  if (w > Math.PI - 1e-3) { const p = V.norm(V.cross(a, Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); return V.add(V.mul(a, Math.cos(w * k)), V.mul(V.cross(p, a), Math.sin(w * k))); }
  const s = Math.sin(w); return V.add(V.mul(a, Math.sin((1 - k) * w) / s), V.mul(b, Math.sin(k * w) / s));
}
export function zoomPath(U, w0, w1, rho = 1.3) {        // U: distance between targets, w: viewing distances
  const r2 = rho * rho;
  if (U < 1e-6 * Math.min(w0, w1)) { const S = Math.abs(Math.log(w1 / w0)) / rho; return { S, at: k => ({ u: k, w: w0 * (w1 / w0) ** k }) }; }
  const b0 = (w1 * w1 - w0 * w0 + r2 * r2 * U * U) / (2 * w0 * r2 * U), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * U * U) / (2 * w1 * r2 * U);
  const R0 = -Math.asinh(b0), R1 = -Math.asinh(b1), S = (R1 - R0) / rho;
  return { S, at: k => { const s = k * S, w = w0 * Math.cosh(R0) / Math.cosh(rho * s + R0);
    const u = k >= 1 ? 1 : Math.min(1, Math.max(0, w0 / r2 * (Math.cosh(R0) * Math.tanh(rho * s + R0) - Math.sinh(R0)) / U)); return { u, w }; } };
}
// Basis around a focus: `n` is the axis the view tilts toward ("up"), `f` the zero-azimuth direction.
export function dirFrom(basis, az, el) {
  const n = V.norm(basis.up), f = V.norm(V.sub(basis.front, V.mul(n, V.dot(basis.front, n)))), r = V.cross(n, f);
  const c = Math.cos(el); return V.add(V.add(V.mul(f, c * Math.cos(az)), V.mul(r, c * Math.sin(az))), V.mul(n, Math.sin(el)));
}
