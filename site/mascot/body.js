// The body: 15 solid parts, 14 joints, position based (small steps, no library). Metres, y up, z to the viewer.
// Muscles are springs between neighbours, so turning force and momentum stay inside the body: arms in, and he spins faster.
export const P = { hips: 0, chest: 1, head: 2, uaR: 3, faR: 4, haR: 5, uaL: 6, faL: 7, haL: 8, thR: 9, shR: 10, ftR: 11, thL: 12, shL: 13, ftL: 14 }, NP = 15;
export const JT = ['chest', 'head', 'uaR', 'faR', 'haR', 'uaL', 'faL', 'haL', 'thR', 'shR', 'ftR', 'thL', 'shL', 'ftL'];   // a joint is named after its outer part
const { hypot, sqrt, min, max, abs, atan2, sin, cos, sign, PI } = Math;
export const v3 = (x = 0, y = 0, z = 0) => [x, y, z], nrm = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], qc = a => [-a[0], -a[1], -a[2], a[3]];
export const qr = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
export const qa = (ax, an) => { const s = sin(an / 2), n = nrm(ax); return [n[0] * s, n[1] * s, n[2] * s, cos(an / 2)]; };
/** quaternion of a frame: y along d, x as near to h as possible */
export const frame = (d, h) => { const y = nrm(d); let x = sub(h, [y[0] * dt3(h, y), y[1] * dt3(h, y), y[2] * dt3(h, y)]); x = nrm(x); const z = crs(x, y); return mq(x, y, z); };
export const mq = (x, y, z) => { const t = x[0] + y[1] + z[2]; let q; if (t > 0) { const r = sqrt(1 + t) * 2; q = [(y[2] - z[1]) / r, (z[0] - x[2]) / r, (x[1] - y[0]) / r, r / 4]; } else if (x[0] > y[1] && x[0] > z[2]) { const r = sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [r / 4, (y[0] + x[1]) / r, (z[0] + x[2]) / r, (y[2] - z[1]) / r]; } else if (y[1] > z[2]) { const r = sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / r, r / 4, (z[1] + y[2]) / r, (z[0] - x[2]) / r]; } else { const r = sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / r, (z[1] + y[2]) / r, r / 4, (x[1] - y[0]) / r]; } const l = hypot(...q); return q.map(v => v / l); };
export const slerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = [0, 1, 2, 3].map(i => a[i] * (1 - t) + b[i] * t * s), l = hypot(...q) || 1; return q.map(v => v / l); };

const MASS = [13, 24, 5, 3, 2.2, 1.2, 3, 2.2, 1.2, 8, 4.2, 1.8, 8, 4.2, 1.8];
const INER = [[.12, .13, .12], [.42, .38, .45], [.045, .04, .045], [.028, .011, .028], [.020, .008, .020], [.009, .007, .009], [.028, .011, .028], [.020, .008, .020], [.009, .007, .009], [.14, .035, .14], [.065, .016, .065], [.016, .012, .016], [.14, .035, .14], [.065, .016, .065], [.016, .012, .016]];
// size of the thing that a joint has to move, for the strength of its muscle
const LOAD = { chest: 1.1, head: .10, uaR: .34, faR: .085, haR: .016, uaL: .34, faL: .085, haL: .016, thR: 1.0, shR: .30, ftR: .03, thL: 1.0, shL: .30, ftL: .03 };

export class Body {
  constructor(hd) {
    const J = hd.J, s = this, rest = [], c = [], q0 = [], ID = [0, 0, 0, 1];
    s.hd = hd; s.waist = [0, 1.10, 0]; s.neck = [0, 1.555, .0]; s.side = { R: -1, L: 1 };
    c[0] = [0, .955, 0]; q0[0] = ID; c[1] = [0, 1.30, -.03]; q0[1] = ID; c[2] = [0, 1.665, .01]; q0[2] = ID;
    const mid = (a, b, k = .5) => add(a, sub(b, a), k);
    for (const S of ['R', 'L']) {
      const o = S === 'R' ? 3 : 6, l = S === 'R' ? 9 : 12, u = nrm(sub(J[S + 'e'], J[S + 's'])), f = nrm(sub(J[S + 'w'], J[S + 'e'])), h = nrm(crs(u, [0, 0, 1])), t = nrm(sub(J[S + 'k'], J[S + 'h'])), d = nrm(sub(J[S + 'a'], J[S + 'k'])), g = nrm(crs(t, [s.side[S] * -.10, 0, -1]));
      c[o] = mid(J[S + 's'], J[S + 'e'], .48); q0[o] = frame(u, h); c[o + 1] = mid(J[S + 'e'], J[S + 'w'], .5); q0[o + 1] = frame(f, h);
      // hand: y to the finger tips, z out of the back of the hand
      const hz = nrm([s.side[S] * .64, -.74, .20]), hb = nrm([s.side[S] * .74, .66, .10]), hx = nrm(crs(hz, hb)); c[o + 2] = add(J[S + 'w'], hz, .085); q0[o + 2] = frame(hz, hx);
      c[l] = mid(J[S + 'h'], J[S + 'k'], .45); q0[l] = frame(t, g); c[l + 1] = mid(J[S + 'k'], J[S + 'a'], .45); q0[l + 1] = frame(d, g);
      const toe = nrm([s.side[S] * .26, 0, 1]); c[l + 2] = add([J[S + 'a'][0], .055, J[S + 'a'][2]], toe, .045); q0[l + 2] = mq(nrm(crs(toe, [0, 1, 0])), toe, [0, 1, 0]);   // foot: y to the toes, z up
    }
    s.c0 = c; s.q0 = q0; s.X = new Float64Array(NP * 3); s.Q = new Float64Array(NP * 4); s.V = new Float64Array(NP * 3); s.O = new Float64Array(NP * 3); s.Xp = new Float64Array(NP * 3); s.Qp = new Float64Array(NP * 4); s.im = MASS.map(m => 1 / m); s.ii = new Float64Array(NP * 3); INER.forEach((a, i) => a.forEach((v, k) => { s.ii[i * 3 + k] = 1 / v; })); s.mass = MASS.reduce((a, b) => a + b);
    const loc = (i, p) => qr(qc(q0[i]), sub(p, c[i])); s.loc = loc;
    const jo = (n, a, p) => { const b = P[n], la = loc(a, p), lb = loc(b, p); return { n, a, b, la, lb, rest: qm(qc(q0[a]), q0[b]), t: [0, 0, 0, 1], f: 8, z: .7, load: LOAD[n] }; };
    s.J = [jo('chest', 0, s.waist), jo('head', 1, s.neck)];
    for (const S of ['R', 'L']) { s.J.push(jo('ua' + S, 1, J[S + 's']), jo('fa' + S, P['ua' + S], J[S + 'e']), jo('ha' + S, P['fa' + S], J[S + 'w'])); }
    for (const S of ['R', 'L']) { s.J.push(jo('th' + S, 0, J[S + 'h']), jo('sh' + S, P['th' + S], J[S + 'k']), jo('ft' + S, P['sh' + S], J[S + 'a'])); }
    s.j = Object.fromEntries(s.J.map(j => [j.n, j]));
    for (const S of ['R', 'L']) {
      const q = s.side[S]; Object.assign(s.j['ua' + S], { cone: nrm([q * .60, -.10, .55]), ca: cos(1.96) }); Object.assign(s.j['th' + S], { cone: nrm([q * .30, -.75, .60]), ca: cos(1.36) });
      Object.assign(s.j['fa' + S], { hinge: true, lo: .03, hi: 2.55 }); Object.assign(s.j['sh' + S], { hinge: true, lo: .03, hi: 2.50 }); s.j['ha' + S].cap = 1.75; s.j['ha' + S].cone = qr(s.j['ha' + S].rest, [0, 1, 0]); s.j['ha' + S].ca = cos(1.05); s.j['ft' + S].cap = .85;
    }
    s.j.chest.cap = .75; s.j.head.cap = .85;
    for (const j of s.J) j.t = [...j.rest];
    // points that touch the walls: part, place, radius, kind
    const T = s.touch = [], tp = (n, p, r, k) => T.push({ i: P[n], l: loc(P[n], p), r, k, n: 0, hit: 0 });
    tp('chest', hd.bub[0], hd.bub[1] + .004, 'bubble'); tp('chest', [-.10, 1.38, .0], .125, 'chest'); tp('chest', [.10, 1.38, .0], .125, 'chest'); tp('chest', [-.07, 1.20, .01], .125, 'belly'); tp('chest', [.07, 1.20, .01], .125, 'belly'); tp('chest', [-.075, 1.35, -.17], .128, 'back'); tp('chest', [.075, 1.35, -.17], .128, 'back'); tp('chest', [-.07, 1.11, -.17], .135, 'back'); tp('chest', [.07, 1.11, -.17], .135, 'back');
    tp('hips', [-.075, .95, -.015], .135, 'bottom'); tp('hips', [.075, .95, -.015], .135, 'bottom');
    for (const S of ['R', 'L']) {
      const a = (x, y, k) => add(J[S + x], sub(J[S + y], J[S + x]), k), hz = qr(q0[P['ha' + S]], [0, 1, 0]), hb = qr(q0[P['ha' + S]], [0, 0, 1]); tp('ua' + S, a('s', 'e', .25), .085, 'shoulder'); tp('ua' + S, a('s', 'e', .98), .070, 'elbow'); tp('fa' + S, a('e', 'w', .92), .066, 'wrist'); tp('ha' + S, add(add(J[S + 'w'], hz, .075), hb, -.008), .062, 'hand'); tp('ha' + S, add(add(J[S + 'w'], hz, .158), hb, -.018), .078, 'fingers');
      tp('th' + S, a('h', 'k', .45), .105, 'thigh'); tp('th' + S, a('h', 'k', .98), .095, 'knee'); tp('sh' + S, a('k', 'a', .45), .080, 'shin'); tp('sh' + S, a('k', 'a', .90), .082, 'ankle'); const o = P['ft' + S], toe = qr(q0[o], [0, 1, 0]); tp('ft' + S, add([J[S + 'a'][0], .062, J[S + 'a'][2]], toe, .122), .092, 'toe'); tp('ft' + S, add([J[S + 'a'][0], .062, J[S + 'a'][2]], toe, -.035), .090, 'heel');
    }
    // soft parts that keep hands and knees out of the body
    const cap = (n, a, b, r) => ({ i: P[n], a: loc(P[n], a), b: loc(P[n], b), r }); const tor = [cap('chest', [-.065, 1.15, .005], [-.075, 1.36, .005], .112), cap('chest', [.065, 1.15, .005], [.075, 1.36, .005], .112), cap('hips', [-.06, .93, 0], [.06, .93, 0], .125), cap('chest', hd.bub[0], hd.bub[0], .188), cap('chest', [-.06, 1.10, -.17], [-.06, 1.42, -.17], .10), cap('chest', [.06, 1.10, -.17], [.06, 1.42, -.17], .10)], pt = (n, p, r) => ({ i: P[n], l: loc(P[n], p), r }); s.pairs = [];
    for (const S of ['R', 'L']) {
      const hz = qr(q0[P['ha' + S]], [0, 1, 0]), pts = [pt('ua' + S, J[S + 'e'], .045), pt('fa' + S, J[S + 'w'], .040), pt('ha' + S, add(J[S + 'w'], hz, .11), .036)]; for (const p of pts) for (const c_ of tor) s.pairs.push([p, c_]);
      const O = S === 'R' ? 'L' : 'R'; s.pairs.push([pts[2], cap('th' + S, J[S + 'h'], J[S + 'k'], .070)], [pts[2], cap('th' + O, J[O + 'h'], J[O + 'k'], .070)], [pts[1], cap('fa' + O, J[O + 'e'], J[O + 'w'], .040)], [pts[2], cap('fa' + O, J[O + 'e'], J[O + 'w'], .040)], [pt('sh' + S, J[S + 'k'], .062), tor[0]], [pt('sh' + S, J[S + 'k'], .062), tor[1]], [pt('sh' + S, J[S + 'k'], .062), cap('sh' + O, J[O + 'k'], J[O + 'a'], .055)], [pt('sh' + S, J[S + 'a'], .06), cap('sh' + O, J[O + 'k'], J[O + 'a'], .06)], [pt('ft' + S, add([J[S + 'a'][0], .06, J[S + 'a'][2]], qr(q0[P['ft' + S]], [0, 1, 0]), .10), .052), cap('sh' + O, J[O + 'k'], J[O + 'a'], .055)]);
    }
    s.wall = { hw: 6, hh: 4, D: 18, z0: -1.6, z1: 2.6 }; s.acc = [0, 0, 0]; s.alp = [0, 0, 0]; s.drag = .12; s.spin = .25; s.tone = 1; s.bounce = .28; s.grip = .35; s.grab = null; s.news = []; s.tie = null; s.time = 0; s.acu = 0; s.w = [0, 0, 0]; s.bumps = 0;
    s.place([0, 0, 0]);
  }
  /** stands in the rest pose with the middle at p, turned by q */
  place(p, q = [0, 0, 0, 1]) { const s = this, m = [0, 1.05, 0]; for (let i = 0; i < NP; i++) { const x = qr(q, sub(s.c0[i], m)), r = qm(q, s.q0[i]); for (let k = 0; k < 3; k++) { s.X[i * 3 + k] = s.Xp[i * 3 + k] = x[k] + p[k]; s.V[i * 3 + k] = s.O[i * 3 + k] = 0; } for (let k = 0; k < 4; k++) s.Q[i * 4 + k] = s.Qp[i * 4 + k] = r[k]; } s.tieReset(); }
  q(i) { const Q = this.Q, k = i * 4; return [Q[k], Q[k + 1], Q[k + 2], Q[k + 3]]; }
  at(i, l) { const r = qr(this.q(i), l), k = i * 3; return [r[0] + this.X[k], r[1] + this.X[k + 1], r[2] + this.X[k + 2]]; }
  /** turn of a part against the neutral pose */
  d(i) { return qm(this.q(i), qc(this.q0[i])); }
  com() { let x = 0, y = 0, z = 0; for (let i = 0; i < NP; i++) { const m = MASS[i]; x += m * this.X[i * 3]; y += m * this.X[i * 3 + 1]; z += m * this.X[i * 3 + 2]; } return [x / this.mass, y / this.mass, z / this.mass]; }
  vel() { let x = 0, y = 0, z = 0; for (let i = 0; i < NP; i++) { const m = MASS[i]; x += m * this.V[i * 3]; y += m * this.V[i * 3 + 1]; z += m * this.V[i * 3 + 2]; } return [x / this.mass, y / this.mass, z / this.mass]; }
  /** angular momentum round the middle, and the speed of turning of the whole */
  spinOf(c = this.com(), v = this.vel()) {
    let L = [0, 0, 0], a = 0, b = 0, d = 0, e = 0, f = 0, g = 0; for (let i = 0; i < NP; i++) {
      const m = MASS[i], k = i * 3, r = [this.X[k] - c[0], this.X[k + 1] - c[1], this.X[k + 2] - c[2]], u = [this.V[k] - v[0], this.V[k + 1] - v[1], this.V[k + 2] - v[2]], q = this.q(i), o = qr(qc(q), [this.O[k], this.O[k + 1], this.O[k + 2]]), I = INER[i], l = qr(q, [o[0] * I[0], o[1] * I[1], o[2] * I[2]]), x = crs(r, u); L[0] += m * x[0] + l[0]; L[1] += m * x[1] + l[1]; L[2] += m * x[2] + l[2]; const ie = (I[0] + I[1] + I[2]) / 3; a += m * (r[1] * r[1] + r[2] * r[2]) + ie; b += m * (r[0] * r[0] + r[2] * r[2]) + ie; d += m * (r[0] * r[0] + r[1] * r[1]) + ie; e -= m * r[0] * r[1]; f -= m * r[0] * r[2]; g -= m * r[1] * r[2]; }
    const D = a * (b * d - g * g) - e * (e * d - g * f) + f * (e * g - b * f) || 1, w = [((b * d - g * g) * L[0] + (f * g - e * d) * L[1] + (e * g - f * b) * L[2]) / D, ((g * f - e * d) * L[0] + (a * d - f * f) * L[1] + (f * e - a * g) * L[2]) / D, ((e * g - b * f) * L[0] + (e * f - a * g) * L[1] + (a * b - e * e) * L[2]) / D]; return { L, w, c, v, I: [a, b, d] };
  }
  /** the same push for every part: moves the whole man, bends nothing */
  kick(v, w, c = this.com()) { const { V, O, X } = this; for (let i = 0; i < NP; i++) { const k = i * 3; for (let j = 0; j < 3; j++) V[k + j] += v[j]; if (w) { const r = [X[k] - c[0], X[k + 1] - c[1], X[k + 2] - c[2]], u = crs(w, r); for (let j = 0; j < 3; j++) { V[k + j] += u[j]; O[k + j] += w[j]; } } } }
  shift(d) { for (let i = 0; i < NP; i++) for (let k = 0; k < 3; k++) { this.X[i * 3 + k] += d[k]; this.Xp[i * 3 + k] += d[k]; } if (this.tie) for (const p of this.tie) for (let k = 0; k < 3; k++) { p.x[k] += d[k]; p.o[k] += d[k]; } }

  /* ---- one small step ---- */
  turn(i, x, y, z) { const Q = this.Q, k = i * 4, a = Q[k], b = Q[k + 1], c = Q[k + 2], d = Q[k + 3]; const A = a + .5 * (x * d + y * c - z * b), B = b + .5 * (y * d + z * a - x * c), C = c + .5 * (z * d + x * b - y * a), D = d - .5 * (x * a + y * b + z * c), l = 1 / sqrt(A * A + B * B + C * C + D * D); Q[k] = A * l; Q[k + 1] = B * l; Q[k + 2] = C * l; Q[k + 3] = D * l; }
  /** world inverse inertia times a vector, into this.t */
  iw(i, x, y, z) { const Q = this.Q, k = i * 4, a = -Q[k], b = -Q[k + 1], c = -Q[k + 2], w = Q[k + 3]; let p = 2 * (b * z - c * y), q = 2 * (c * x - a * z), r = 2 * (a * y - b * x); let X = x + w * p + b * r - c * q, Y = y + w * q + c * p - a * r, Z = z + w * r + a * q - b * p; const I = this.ii, j = i * 3; X *= I[j]; Y *= I[j + 1]; Z *= I[j + 2]; const A = -a, B = -b, C = -c; p = 2 * (B * Z - C * Y); q = 2 * (C * X - A * Z); r = 2 * (A * Y - B * X); const t = this.t; t[0] = X + w * p + B * r - C * q; t[1] = Y + w * q + C * p - A * r; t[2] = Z + w * r + A * q - B * p; return t; }
  /** turns b against a by the vector r (alpha: softness / h^2) */
  ang(a, b, x, y, z, al) { const th = sqrt(x * x + y * y + z * z); if (th < 1e-7) return; const nx = x / th, ny = y / th, nz = z / th; let t = this.iw(a, nx, ny, nz), ax = t[0], ay = t[1], az = t[2]; const wa = ax * nx + ay * ny + az * nz; t = this.iw(b, nx, ny, nz); const bx = t[0], by = t[1], bz = t[2], wb = bx * nx + by * ny + bz * nz, l = th / (wa + wb + al); this.turn(b, bx * l, by * l, bz * l); this.turn(a, -ax * l, -ay * l, -az * l); }
  /** moves the point (world lever r) of part i along n by a push of size l */
  poke(i, rx, ry, rz, px, py, pz) { const k = i * 3, m = this.im[i], X = this.X; X[k] += px * m; X[k + 1] += py * m; X[k + 2] += pz * m; const t = this.iw(i, ry * pz - rz * py, rz * px - rx * pz, rx * py - ry * px); this.turn(i, t[0], t[1], t[2]); }
  gw(i, rx, ry, rz, nx, ny, nz) { const a = ry * nz - rz * ny, b = rz * nx - rx * nz, c = rx * ny - ry * nx, t = this.iw(i, a, b, c); return this.im[i] + a * t[0] + b * t[1] + c * t[2]; }
  lever(i, l, o) { const Q = this.Q, k = i * 4, x = Q[k], y = Q[k + 1], z = Q[k + 2], w = Q[k + 3], a = 2 * (y * l[2] - z * l[1]), b = 2 * (z * l[0] - x * l[2]), c = 2 * (x * l[1] - y * l[0]); o[0] = l[0] + w * a + y * c - z * b; o[1] = l[1] + w * b + z * a - x * c; o[2] = l[2] + w * c + x * b - y * a; return o; }
  sub(h) {
    const s = this, { X, Q, V, O, Xp, Qp, J } = s, n3 = NP * 3, ih = 1 / h, c = s.com(), A = s.alp, a = s.acc;
    for (let i = 0; i < NP; i++) { const k = i * 3, x = X[k] - c[0], y = X[k + 1] - c[1], z = X[k + 2] - c[2]; V[k] += h * (a[0] + A[1] * z - A[2] * y); V[k + 1] += h * (a[1] + A[2] * x - A[0] * z); V[k + 2] += h * (a[2] + A[0] * y - A[1] * x); O[k] += h * A[0]; O[k + 1] += h * A[1]; O[k + 2] += h * A[2]; }
    Xp.set(X); Qp.set(Q); for (let i = 0; i < n3; i++) X[i] += h * V[i]; for (let i = 0; i < NP; i++) s.turn(i, O[i * 3] * h, O[i * 3 + 1] * h, O[i * 3 + 2] * h);
    const ra = s.ra, rb = s.rb, ih2 = ih * ih;
    // muscles, hinges, limits
    for (const j of J) {
      const ia = j.a * 4, ib = j.b * 4, ax = Q[ia], ay = Q[ia + 1], az = Q[ia + 2], aw = Q[ia + 3], t = j.t, tx = aw * t[0] + ax * t[3] + ay * t[2] - az * t[1], ty = aw * t[1] - ax * t[2] + ay * t[3] + az * t[0], tz = aw * t[2] + ax * t[1] - ay * t[0] + az * t[3], tw = aw * t[3] - ax * t[0] - ay * t[1] - az * t[2], bx = -Q[ib], by = -Q[ib + 1], bz = -Q[ib + 2], bw = Q[ib + 3];
      let ex = tw * bx + tx * bw + ty * bz - tz * by, ey = tw * by - tx * bz + ty * bw + tz * bx, ez = tw * bz + tx * by - ty * bx + tz * bw; const ew = tw * bw - tx * bx - ty * by - tz * bz, sg = ew < 0 ? -2 : 2, f = j.f * s.tone; if (f > .01) s.ang(j.a, j.b, ex * sg, ey * sg, ez * sg, ih2 / (f * f * j.load));
      if (j.hinge) { s.hinge(j);
      } else {
        if (j.cone) { s.lever(j.a, j.cone, ra); s.lever(j.b, UY, rb); const co = ra[0] * rb[0] + ra[1] * rb[1] + ra[2] * rb[2]; if (co < j.ca) { const x = rb[1] * ra[2] - rb[2] * ra[1], y = rb[2] * ra[0] - rb[0] * ra[2], z = rb[0] * ra[1] - rb[1] * ra[0], l = sqrt(x * x + y * y + z * z) || 1, e = (Math.acos(max(-1, co)) - Math.acos(j.ca)) / l; s.ang(j.a, j.b, x * e, y * e, z * e, 0); } }
        if (j.cap) { const r = j.rest, a0 = Q[ia], a1 = Q[ia + 1], a2 = Q[ia + 2], a3 = Q[ia + 3], X0 = a3 * r[0] + a0 * r[3] + a1 * r[2] - a2 * r[1], Y0 = a3 * r[1] - a0 * r[2] + a1 * r[3] + a2 * r[0], Z0 = a3 * r[2] + a0 * r[1] - a1 * r[0] + a2 * r[3], W0 = a3 * r[3] - a0 * r[0] - a1 * r[1] - a2 * r[2], b0 = -Q[ib], b1 = -Q[ib + 1], b2 = -Q[ib + 2], b3 = Q[ib + 3]; ex = W0 * b0 + X0 * b3 + Y0 * b2 - Z0 * b1; ey = W0 * b1 - X0 * b2 + Y0 * b3 + Z0 * b0; ez = W0 * b2 + X0 * b1 - Y0 * b0 + Z0 * b3; const w = W0 * b3 - X0 * b0 - Y0 * b1 - Z0 * b2, S = sqrt(ex * ex + ey * ey + ez * ez), th = 2 * atan2(S, abs(w)); if (th > j.cap) { const e = (th - j.cap) / S * (w < 0 ? -1 : 1); s.ang(j.a, j.b, ex * e, ey * e, ez * e, 0); } }
      }
    }
    // limbs do not go through the body
    for (const [p, q] of s.pairs) {
      s.lever(p.i, p.l, ra); const kp = p.i * 3, kq = q.i * 3, px = ra[0] + X[kp], py = ra[1] + X[kp + 1], pz = ra[2] + X[kp + 2]; if (abs(px - X[kq]) + abs(py - X[kq + 1]) + abs(pz - X[kq + 2]) > 1.1) continue; s.lever(q.i, q.a, s.rc); s.lever(q.i, q.b, s.rd); const cx = s.rc[0], cy = s.rc[1], cz = s.rc[2], dx = s.rd[0] - cx, dy = s.rd[1] - cy, dz = s.rd[2] - cz, gx = px - X[kq] - cx, gy = py - X[kq + 1] - cy, gz = pz - X[kq + 2] - cz, dd = dx * dx + dy * dy + dz * dz, u = dd > 1e-9 ? min(1, max(0, (gx * dx + gy * dy + gz * dz) / dd)) : 0; let nx = gx - dx * u, ny = gy - dy * u, nz = gz - dz * u; const l = sqrt(nx * nx + ny * ny + nz * nz), dep = p.r + q.r - l; if (dep <= 0 || l < 1e-6) continue; nx /= l; ny /= l; nz /= l;
      const qx = cx + dx * u + nx * q.r, qy = cy + dy * u + ny * q.r, qz = cz + dz * u + nz * q.r, w = s.gw(p.i, ra[0], ra[1], ra[2], nx, ny, nz) + s.gw(q.i, qx, qy, qz, nx, ny, nz), L = min(dep, .02) / (w + ih2 * 4e-6); s.poke(p.i, ra[0], ra[1], ra[2], nx * L, ny * L, nz * L); s.poke(q.i, qx, qy, qz, -nx * L, -ny * L, -nz * L);
    }
    // the finger holds a point of him
    const g = s.grab; if (g) { s.lever(g.i, g.l, ra); const k = g.i * 3; let dx = g.x - X[k] - ra[0], dy = g.y - X[k + 1] - ra[1], dz = (g.z - X[k + 2] - ra[2]) * .5; const l = sqrt(dx * dx + dy * dy + dz * dz); if (l > 1e-6) { const nx = dx / l, ny = dy / l, nz = dz / l, w = s.gw(g.i, ra[0], ra[1], ra[2], nx, ny, nz), L = min(l / (w + ih2 / g.k), g.max * h * h); s.poke(g.i, ra[0], ra[1], ra[2], nx * L, ny * L, nz * L); g.pull = L * ih2; } }
    // joints hold together, and the box: four sides that follow the view, the glass in front, a limit behind. More rounds while he is pressed against a side.
    const W = s.wall, kx = W.hw / W.D, ky = W.hh / W.D, lx = 1 / sqrt(1 + kx * kx), ly = 1 / sqrt(1 + ky * ky); let con = 0;
    for (let it = 0, rounds = s.grab ? 6 : 2; it < rounds; it++) {
      for (const j of J) { s.lever(j.a, j.la, ra); s.lever(j.b, j.lb, rb); const ka = j.a * 3, kb = j.b * 3; let dx = X[ka] + ra[0] - X[kb] - rb[0], dy = X[ka + 1] + ra[1] - X[kb + 1] - rb[1], dz = X[ka + 2] + ra[2] - X[kb + 2] - rb[2]; const l = sqrt(dx * dx + dy * dy + dz * dz); if (l < 1e-7) continue; dx /= l; dy /= l; dz /= l; const L = l / (s.gw(j.a, ra[0], ra[1], ra[2], dx, dy, dz) + s.gw(j.b, rb[0], rb[1], rb[2], dx, dy, dz)); s.poke(j.b, rb[0], rb[1], rb[2], dx * L, dy * L, dz * L); s.poke(j.a, ra[0], ra[1], ra[2], -dx * L, -dy * L, -dz * L); }
      if (!it) continue; for (const j of J) if (j.hinge) s.hinge(j); let hits = 0;
      if (!s.wallOff) for (const p of s.touch) {
      if (!it) p.n = 0; s.lever(p.i, p.l, ra); const k = p.i * 3; let x = X[k] + ra[0], y = X[k + 1] + ra[1], z = X[k + 2] + ra[2];
      for (let q = 0; q < 6; q++) {
        let nx = 0, ny = 0, nz = 0, d; if (q === 0) { nx = -lx; nz = -kx * lx; d = (W.hw - x) * lx - z * kx * lx; } else if (q === 1) { nx = lx; nz = -kx * lx; d = (W.hw + x) * lx - z * kx * lx; } else if (q === 2) { ny = -ly; nz = -ky * ly; d = (W.hh - y) * ly - z * ky * ly; } else if (q === 3) { ny = ly; nz = -ky * ly; d = (W.hh + y) * ly - z * ky * ly; } else if (q === 4) { nz = -1; d = W.z1 - z; } else { nz = 1; d = z - W.z0; }
        const dep = p.r - d; if (dep <= 0) continue; const vx = V[k] + O[k + 1] * ra[2] - O[k + 2] * ra[1], vy = V[k + 1] + O[k + 2] * ra[0] - O[k] * ra[2], vz = V[k + 2] + O[k] * ra[1] - O[k + 1] * ra[0], vn = vx * nx + vy * ny + vz * nz, w = s.gw(p.i, ra[0], ra[1], ra[2], nx, ny, nz), L = dep / w; s.poke(p.i, ra[0], ra[1], ra[2], nx * L, ny * L, nz * L); x += nx * dep; y += ny * dep; z += nz * dep;
        hits++; let C = null; for (let m = 0; m < con; m++) if (s.con[m].p === p && s.con[m].q === q) C = s.con[m]; if (C) C.L += L * ih; else if (con < 120) { C = s.con[con++] ||= {}; C.p = p; C.q = q; C.nx = nx; C.ny = ny; C.nz = nz; C.vn = vn; C.L = L * ih; p.n = q + 1; if (vn < -.35) s.news.push({ q, k: p.k, i: p.i, v: -vn }); } s.lever(p.i, p.l, ra); x = X[k] + ra[0]; y = X[k + 1] + ra[1]; z = X[k + 2] + ra[2];
      }
    }
      if (hits && it < 7 && it + 2 > rounds) rounds = it + 2;
    }
    s.con.n = con;
    // speeds
    for (let i = 0; i < n3; i++) V[i] = (X[i] - Xp[i]) * ih; for (let i = 0; i < NP; i++) { const k = i * 4, a = Q[k], b = Q[k + 1], c_ = Q[k + 2], d = Q[k + 3], e = -Qp[k], f = -Qp[k + 1], g_ = -Qp[k + 2], w = Qp[k + 3], W_ = d * w - a * e - b * f - c_ * g_, z = (W_ < 0 ? -2 : 2) * ih, o = i * 3; O[o] = (d * e + a * w + b * g_ - c_ * f) * z; O[o + 1] = (d * f - a * g_ + b * w + c_ * e) * z; O[o + 2] = (d * g_ + a * f - b * e + c_ * w) * z; }
    for (let m = 0; m < con; m++) { const C = s.con[m], i = C.p.i, k = i * 3; s.lever(i, C.p.l, ra); const vx = V[k] + O[k + 1] * ra[2] - O[k + 2] * ra[1], vy = V[k + 1] + O[k + 2] * ra[0] - O[k] * ra[2], vz = V[k + 2] + O[k] * ra[1] - O[k + 1] * ra[0], vn = vx * C.nx + vy * C.ny + vz * C.nz; let tx = vx - vn * C.nx, ty = vy - vn * C.ny, tz = vz - vn * C.nz; const vt = sqrt(tx * tx + ty * ty + tz * tz), want = C.vn < -.4 ? -s.bounce * C.vn : 0, up = want - min(vn, want); let ix = 0, iy = 0, iz = 0; if (up > 0) { const p = up / s.gw(i, ra[0], ra[1], ra[2], C.nx, C.ny, C.nz); ix += C.nx * p; iy += C.ny * p; iz += C.nz * p; } if (vt > 1e-4) { tx /= vt; ty /= vt; tz /= vt; const p = min(vt / s.gw(i, ra[0], ra[1], ra[2], tx, ty, tz), s.grip * C.L); ix -= tx * p; iy -= ty * p; iz -= tz * p; } s.push(i, ra, ix, iy, iz); }
    // muscles also brake
    for (const j of J) { const a_ = j.a * 3, b_ = j.b * 3; const x = O[b_] - O[a_], y = O[b_ + 1] - O[a_ + 1], z = O[b_ + 2] - O[a_ + 2], l = sqrt(x * x + y * y + z * z); if (l < 1e-6) continue; const nx = x / l, ny = y / l, nz = z / l; let t = s.iw(j.a, nx, ny, nz); const ax = t[0], ay = t[1], az = t[2], wa = ax * nx + ay * ny + az * nz; t = s.iw(j.b, nx, ny, nz); const w = wa + t[0] * nx + t[1] * ny + t[2] * nz, cq = 2 * j.z * max(3, j.f * s.tone) * j.load * h, p = l * min(1 / w, cq / (1 + cq * w)); O[b_] -= t[0] * p; O[b_ + 1] -= t[1] * p; O[b_ + 2] -= t[2] * p; O[a_] += ax * p; O[a_ + 1] += ay * p; O[a_ + 2] += az * p; }
    // a trace of air: everything slows down together
    const dv = Math.exp(-s.drag * h), v = s.vel(); for (let i = 0; i < NP; i++) { const k = i * 3; for (let m = 0; m < 3; m++) { V[k + m] = V[k + m] - v[m] * (1 - dv); } } if (s.spin > 0) { const f = Math.exp(-s.spin * h), u = [v[0] * dv, v[1] * dv, v[2] * dv]; for (let i = 0; i < NP; i++) for (let m = 0; m < 3; m++) { const k = i * 3 + m; V[k] = u[m] + (V[k] - u[m]) * f; O[k] *= f; } }
  }
  /** elbow and knee: one axis, never backwards */
  hinge(j) { const s = this, ra = s.ra, rb = s.rb;
    s.lever(j.a, UX, ra); s.lever(j.b, UX, rb); s.ang(j.a, j.b, rb[1] * ra[2] - rb[2] * ra[1], rb[2] * ra[0] - rb[0] * ra[2], rb[0] * ra[1] - rb[1] * ra[0], 0);
        s.lever(j.a, UX, ra); const ux = ra[0], uy = ra[1], uz = ra[2]; s.lever(j.a, UY, ra); s.lever(j.b, UY, rb); const si = (ra[1] * rb[2] - ra[2] * rb[1]) * ux + (ra[2] * rb[0] - ra[0] * rb[2]) * uy + (ra[0] * rb[1] - ra[1] * rb[0]) * uz; let th = atan2(si, ra[0] * rb[0] + ra[1] * rb[1] + ra[2] * rb[2]); if (th < -1.7) th += 2 * PI; const e = th < j.lo ? j.lo - th : th > j.hi ? j.hi - th : 0; if (e) s.ang(j.a, j.b, ux * e, uy * e, uz * e, 0); j.th = th;
  }
  push(i, r, x, y, z) { const k = i * 3, m = this.im[i], { V, O } = this; V[k] += x * m; V[k + 1] += y * m; V[k + 2] += z * m; const t = this.iw(i, r[1] * z - r[2] * y, r[2] * x - r[0] * z, r[0] * y - r[1] * x); O[k] += t[0]; O[k + 1] += t[1]; O[k + 2] += t[2]; }
  /** one picture of 1/60 s */
  step(n = 4) {
    const s = this, h = 1 / 60 / n; for (let i = 0; i < n; i++) s.sub(h); s.time += 1 / 60; const v = s.vel(), l = hypot(...v); const vm = s.vmax || 15; if (l > vm) s.kick([0, 1, 2].map(i => v[i] * (vm / l - 1)));
    for (let i = 0; i < NP * 3; i++) { if (!(abs(s.X[i]) < 200) || !(abs(s.V[i]) < 400)) { s.bumps++; s.place([0, 0, 0]); break; } } s.tieStep();
  }
  /* ---- the tie: five points on a string, it floats, but not through the chest ---- */
  tieReset() { const s = this; s.tieL = s.hd.tie.map(p => sub(p, s.c0[1])); s.tie = s.tieL.map(l => { const x = s.at(1, l); return { x, o: [...x] }; }); s.tieUp = 0; s.tieHand = null; }
  tieStep() {
    const s = this, T = s.tie, q = s.q(1), t = s.time, n = 3, h = 1 / 60 / n, k = i => s.at(1, s.tieL[i]), f = qr(q, [0, 0, 1]), dn = qr(q, [0, -1, 0]), sd = qr(q, [1, 0, 0]), L = .09, up = s.tieUp;
    for (let r = 0; r < n; r++) {
      T[0].x = k(0); for (let i = 1; i < 5; i++) { const p = T[i], w = .030 + .02 * sin(t * .7 + i); for (let c = 0; c < 3; c++) { const v = (p.x[c] - p.o[c]) * .985, a = f[c] * (.9 * sin(t * 1.1 - i * .9) + .55 + up * 14) + sd[c] * (.8 * sin(t * .83 + i * .8)) + (dn[c] * (.9 - up * 7)); p.o[c] = p.x[c]; p.x[c] += max(-.05, min(.05, v)) + a * h * h; } }
      if (s.tieHand) { const p = T[4]; for (let c = 0; c < 3; c++) p.x[c] += (s.tieHand[c] - p.x[c]) * .5; }
      for (let m = 0; m < 4; m++) {
        T[0].x = k(0); const l1 = add(add(T[0].x, dn, L * (up > .4 ? .55 : .95)), f, L * (.10 + up * .8)); for (let c = 0; c < 3; c++) T[1].x[c] += (l1[c] - T[1].x[c]) * .25;
        for (let i = 1; i < 5; i++) { const a = T[i - 1].x, b = T[i].x, d = sub(b, a), l = hypot(...d) || 1e-6, e = (l - L) / l * (i === 1 ? 1 : .5); for (let c = 0; c < 3; c++) { b[c] -= d[c] * e; if (i > 1) a[c] += d[c] * e; } }
        for (let i = 1; i < 4; i++) { const a = T[i - 1].x, b = T[i].x, c_ = T[i + 1].x; for (let c = 0; c < 3; c++) c_[c] += (2 * b[c] - a[c] - c_[c]) * .06; }   // cloth does not fold sharply
        for (let i = 1; i < 5; i++) { const l = qr(qc(q), sub(T[i].x, [s.X[3], s.X[4], s.X[5]])), y = l[1] + s.c0[1][1], z0 = (y > 1.02 && y < 1.5 ? s.tieL[i][2] - .004 : .06) - .5 * max(0, abs(l[0]) - .06); let ch = 0; if (l[2] < z0) { l[2] += (z0 - l[2]); ch = 1; } const bz = s.hd.bub, e = sub(add(l, s.c0[1]), bz[0]), r_ = hypot(...e); if (r_ < bz[1] + .015) { const g = (bz[1] + .015) / r_; l[0] = bz[0][0] + e[0] * g - s.c0[1][0]; l[1] = bz[0][1] + e[1] * g - s.c0[1][1]; l[2] = bz[0][2] + e[2] * g - s.c0[1][2]; ch = 1; } if (ch) { const w = s.at(1, l); T[i].x = w; } }
      }
    }
  }
  /* ---- for the picture ---- */
  bones(u) {
    const s = this, set = (b, q, t, piv, last) => { if (last && q[0] * last[0] + q[1] * last[1] + q[2] * last[2] + q[3] * last[3] < 0) q = q.map(v => -v); const r = qr(q, piv), x = t[0] - r[0], y = t[1] - r[1], z = t[2] - r[2]; u[b * 2].set(q[0], q[1], q[2], q[3]); u[b * 2 + 1].set(.5 * (x * q[3] + y * q[2] - z * q[1]), .5 * (-x * q[2] + y * q[3] + z * q[0]), .5 * (x * q[1] - y * q[0] + z * q[3]), -.5 * (x * q[0] + y * q[1] + z * q[2])); return q; };
    const part = (b, i, l) => set(b, s.d(i), [s.X[i * 3], s.X[i * 3 + 1], s.X[i * 3 + 2]], s.c0[i], l), hip = part(0, 0, u[0].w || u[0].x ? [u[0].x, u[0].y, u[0].z, u[0].w] : null), ch = part(2, 1, hip), sp = slerp(hip, ch, .5); set(1, sp, s.at(0, s.J[0].la), s.waist, hip); const hd = part(4, 2, ch); set(3, slerp(ch, hd, .5), s.at(1, s.J[1].la), s.neck, ch);
    let l = ch; for (const [b, i] of [[5, 3], [6, 4], [7, 5]]) l = part(b, i, l); l = ch; for (const [b, i] of [[8, 6], [9, 7], [10, 8]]) l = part(b, i, l); l = hip; for (const [b, i] of [[11, 9], [12, 10], [13, 11]]) l = part(b, i, l); l = hip; for (const [b, i] of [[14, 12], [15, 13], [16, 14]]) l = part(b, i, l);
    const T = s.tie, sd = qr(ch, [1, 0, 0]); l = ch; for (let i = 0; i < 4; i++) { const d = sub(T[i].x, T[i + 1].x), q = frame(d, sd), d0 = sub(s.hd.tie[i], s.hd.tie[i + 1]); l = set(17 + i, qm(q, qc(frame(d0, [1, 0, 0]))), T[i].x, s.hd.tie[i], l); }
  }
  /** limbs as rods, for shadows and for the finger */
  rods() { const s = this, J = s.hd.J, p = (n, a) => s.at(P[n], s.loc(P[n], a)); return [[p('chest', [0, 1.40, .0]), p('hips', [0, .97, 0]), .135], [p('chest', s.hd.bub[0]), p('chest', [0, 1.62, 0]), .115], ...['R', 'L'].flatMap(S => [[p('ua' + S, J[S + 's']), p('ua' + S, J[S + 'e']), .058], [p('fa' + S, J[S + 'e']), p('ha' + S, add(J[S + 'w'], qr(s.q0[P['ha' + S]], [0, 1, 0]), .10)), .050]]), ...['R', 'L'].flatMap(S => [[p('th' + S, J[S + 'h']), p('th' + S, J[S + 'k']), .078], [p('sh' + S, J[S + 'k']), p('sh' + S, J[S + 'a']), .062]]), [p('chest', [-.05, 1.27, -.17]), p('chest', [.05, 1.27, -.17]), .12], ...['R', 'L'].map(S => [p('ft' + S, [J[S + 'a'][0], .06, J[S + 'a'][2]]), p('ft' + S, add([J[S + 'a'][0], .05, J[S + 'a'][2]], qr(s.q0[P['ft' + S]], [0, 1, 0]), .13)), .055])]; }
}
const UX = [1, 0, 0], UY = [0, 1, 0];
Object.assign(Body.prototype, { }); for (const k of ['t', 'ra', 'rb', 'rc', 'rd']) Object.defineProperty(Body.prototype, k, { value: [0, 0, 0] }); Object.defineProperty(Body.prototype, 'con', { value: [] });
export const RODS = [1, 2, 4, 5, 7, 8, 9, 10, 12, 13, 1, 11, 14];
