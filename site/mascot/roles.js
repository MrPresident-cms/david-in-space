// Small roles for the project pages: he plays with the thing of the page. One entry per role:
//   start(m, o, p) finds a place (false = no room for it), run(m, p, dt) gives the wish for this moment, null = over.
// m is the Mind, o the thing {name, x, y, r} in window pixels, p the notebook of the role. Metres, y up.
import { add, sub, nrm } from './body.js';
import { reach, POSE as Z, eul } from './poses.js';
import { FREE, AFTER, stroke, look, bell, soft, mix } from './mind.js';
const { sin, cos, PI, min, max, abs, hypot } = Math, TAU = PI * 2, R = PI / 180, F = Z.float, clamp = (x, a = 0, b = 1) => min(b, max(a, x));

/* ---- places ---- */
const free = (m, p) => { const [x, y] = m.pixel(p); return x > 5 && y > 5 && x < m.W - 5 && y < m.H - 5 && !m.avoid.some(b => x > b.x0 - 4 && x < b.x1 + 4 && y > b.y0 - 4 && y < b.y1 + 4); };
/** is there room for him at the angle a, from low to high metres outside of the thing? */
export function fits(m, o, a, low = .05, high = 1.84, wide = .30) { const h = m.world(o.x, o.y), r = o.r / m.ppm, N = [cos(a), sin(a)]; for (const d of [low, (low + high) / 2, high]) for (const s of [-wide, 0, wide]) if (!free(m, [h[0] + N[0] * (r + d) - N[1] * s, h[1] + N[1] * (r + d) + N[0] * s, 0])) return false; return true; }
const spot = (m, o, list, ...k) => { const a = list.find(a => fits(m, o, a * R, ...k)); return a === undefined ? null : a * R; };
const at = (m, o, a, d) => { const h = m.world(o.x, o.y), r = o.r / m.ppm + d; return [h[0] + cos(a) * r, h[1] + sin(a) * r, 0]; };
const now = (m, p) => m.things.find(q => q.name === p.o.name) || p.o;
const go = (p, ph) => { p.ph = ph; p.pt = 0; };
/** swims to a place, true when he is there */
function come(m, p, to, near = .45, fast = 2.6) { const d = sub(to, m.c), l = hypot(d[0], d[1]); m.goal = to; if (l < near || p.pt > 7) return null; const s = min(fast, l * 1.8 + .2) * soft(p.pt / .5 + .15) / l; for (let i = 0; i < 2; i++) m.b.acc[i] += clamp((d[i] * s - m.v[i]) * 4, -9, 9); m.b.tone = 1.9; const a = m.t * 6.2; return { want: m.S(stroke(a, 1)), face: m.along([0, -.62, .72], 14 * sin(a)), kf: 16, hand: [1, 1] }; }
const hands = (m, s, more) => { const g = S => reach(m.b, S, m.loc([m.b.side[S] * .185, 1.70 + s, .05]), [1, .15, .35]); return m.S({ ...F, R: [...g('R'), [-.25, .92, .1], [.9, .3, .2]], L: [...g('L'), [-.25, .92, .1], [.9, .3, .2]], ...more }); };
const you = (m, lim = 10) => m.toward([m.c[0], m.c[1], 9], lim);
/** to the thing, but his face stays to be seen */
const half = (m, h, k = 46) => m.toward([h[0], h[1], 1.2], k);

export const ROLES = {
  /* lands on the shell, walks, knocks, listens, walks on, jumps off */
  walk: {
    start(m, o, p) {
      let best = 0, run = null, a0 = null; for (let a = -70; a <= 135; a += 5) { const ok = a < 135 && fits(m, o, a * R); if (ok && a0 === null) a0 = a; if (!ok && a0 !== null) { let w = 0; for (let q = a0; q < a; q += 5) w += max(.12, sin(q * R) + .3); if (w > best) { best = w; run = [a0 * R, (a - 5) * R]; } a0 = null; } } if (!run) return false;
      const arc = min(run[1] - run[0], 3.6 / (o.r / m.ppm + .85)), c = clamp(74 * R, run[0] + arc / 2, run[1] - arc / 2), e = m.edge(o), a = Math.atan2(e.n[1], e.n[0]); p.s = a > c ? -1 : 1; p.a = c - p.s * arc / 2; p.end = c + p.s * arc / 2; p.mid = c + p.s * arc * .05; go(p, 'come');
    },
    run(m, p, dt) {
      let t = p.pt += dt; const b = m.b, o = now(m, p), h = m.world(o.x, o.y), R0 = o.r / m.ppm + .85; if (p.ph === 'come') { const r = come(m, p, at(m, o, p.a, 1.0)); if (r) return r; go(p, 'land'); t = 0; m.from = m.cur; m.fade = 0; }
      const N = [cos(p.a), sin(p.a)], T = [-N[1] * p.s, N[0] * p.s], on = p.ph === 'land' ? soft(t / .9) : 1; p.k = .5;
      if (p.ph === 'hop') { b.kick([N[0] * 1.2 - m.v[0], N[1] * 1.2 - m.v[1], 0]); m.after('stretch'); return null; }
      m.carry([h[0] + N[0] * R0, h[1] + N[1] * R0], 20 + 60 * on); b.tone = 1.6;
      if (p.ph === 'land' && p.pt > .9) go(p, 'walk');
      if (p.ph === 'walk') { p.a += p.s * dt * .66 / R0; if (!p.did && (p.end - p.a) * p.s < (p.end - p.mid) * p.s) { p.did = 1; go(p, 'knock'); } else if ((p.end - p.a) * p.s <= 0) go(p, 'hop'); }
      if (p.ph === 'knock' && p.pt > 1.5) go(p, 'hear'); if (p.ph === 'hear' && p.pt > 1.7) go(p, 'walk');
      if (p.ph === 'knock') return { want: m.S({ ...Z.stand, R: [[.35, -.80, .55], [-.10, -.55 - .20 * sin(t * 22), .80]], L: [[.45, -.80, .1], [-.20, -.75, .45]], r: [[.12, -.80, .60], 62, 0], l: [[.12, -.90, .28], 58, 12], sp: [17, 0, 0], hd: [18, 0, 8] }), face: look([T[0] * .35, T[1] * .35, .9], [N[0], N[1], .25]), kf: 60, hand: [1, 1] };
      if (p.ph === 'hear') { const k = bell(t, .1, 1.5, .3), ear = m.loc([.20, 1.72, .03]); return { want: m.B(m.S(Z.stand), m.S({ ...Z.stand, L: [...reach(b, 'L', ear, [1, .1, .2]), [-.3, .9, .2], [.8, .1, -.5]], r: [[.12, -.80, .60], 66, 0], l: [[.12, -.90, .28], 62, 12], sp: [20, 0, -12], hd: [10, 0, -13] }), k), face: look([T[0] * .3, T[1] * .3, .9], [N[0], N[1], .2]), kf: 60, hand: [1, 2] }; }
      return { want: m.B(m.S(Z.stand), FREE.walk.p(m.t * .86 + 3, m), on), face: look([T[0] * .95, T[1] * .95, .42], [N[0], N[1], .02]), kf: 60, hand: [1, 1] };
    }
  },
  /* the shell drifts into its star: he pushes with both hands, and it does not help */
  push: {
    start(m, o, p) { const a = spot(m, o, [-40, -34, -46, -52, -28, 40, 48, 34, 56, -60, 64], .05, 1.9, .5); if (a === null) return false; p.a = a; p.n = 0; go(p, 'come'); },
    run(m, p, dt) {
      let t = p.pt += dt; const b = m.b, o = now(m, p), h = m.world(o.x, o.y), r = o.r / m.ppm; if (p.ph === 'come') { const q = come(m, p, at(m, o, p.a, 1.1)); if (q) return q; go(p, 'push'); t = 0; m.from = m.cur; m.fade = 0; }
      const N = [cos(p.a), sin(p.a)], T = N[0] >= 0 ? [-N[1], N[0]] : [N[1], -N[0]], face = look([-T[0] * .50, -T[1] * .50, .80], [-N[0] * .93 + T[0] * .30, -N[1] * .93 + T[1] * .30, .10]);
      if (p.ph === 'push') {                                             // three times: arms long, then the shell wins and the arms bend again
        const L = 2.5, u = t % L / L, k = soft(u / .30) * (1 - soft((u - .42) / .55)), hard = .5 + .5 * bell(u, .05, .95, .2); p.k = .4 * hard; m.carry([h[0] + N[0] * (r + mix(.80, .98, k)), h[1] + N[1] * (r + mix(.80, .98, k)) + .012 * sin(t * 37) * hard], 90); b.tone = 1.8; if (t > L * 3) { go(p, 'slip'); }
        const nb = m.inBody([N[0], N[1], 0]), tb = m.inBody([T[0] * .8, T[1] * .8, 0]), arm = S => { const q = b.side[S], s = b.at(1, b.j['ua' + S].la), d = [s[0] - h[0], s[1] - h[1]], l = hypot(d[0], d[1]), g = [h[0] + d[0] / l * (r + .05), h[1] + d[1] / l * (r + .05), s[2] * .9 + .02]; return [...reach(b, S, g, [1, -.5, -.2]), [tb[0] * q, tb[1], tb[2]], [nb[0] * q, nb[1], nb[2]]]; };
        const a = t * (9 + 5 * hard), kick = q => [[.10, -.94, .16 + .70 * sin(a + q)], 18 + 56 * max(0, cos(a + q)), 46]; return { want: m.S({ R: arm('R'), L: arm('L'), r: kick(0), l: kick(PI), sp: [2 + 6 * hard, 5 * sin(a), 0], hd: [u > .45 ? 12 : -8, 0, 5 * sin(t * 2)] }), face, kf: 60, hand: [2, 2] };
      }
      if (p.ph === 'slip') { m.carry([h[0] + N[0] * (r + 1.15), h[1] + N[1] * (r + 1.15)], 10); if (t > 2.7) { go(p, 'give up'); t = 0; m.from = m.cur; m.fade = 0; } return { want: AFTER.phew.p(t, m), face: you(m, 12), kf: 10, hand: [2, 1] }; }
      if (t > 2.4) { m.after('drift'); return null; } m.carry([h[0] + N[0] * (r + 1.2), h[1] + N[1] * (r + 1.2)], 10); return { want: FREE.shrug.p(t, m), face: half(m, h, 20), kf: 8, hand: [2, 2], eye: 'you' };
    }
  },
  /* the shell breaks under his feet: he jumps off, hands on the helmet */
  jump: {
    start(m, o, p) { const a = spot(m, o, [62, 54, 70, 46, 78, 38, 30, 90, 105, 118, 22, -30, -40]); if (a === null) { p.off = p.a = spot(m, o, [-60, -120, -50, -130, -75, -105, -90], .25, 2.0, .35); p.d = 1.1; if (p.a === null) return false; p.float = true; go(p, 'come'); return; } p.a = a; p.d = 1.75; p.off = spot(m, o, a < 1.6 ? [28, 20, 36, 10, 44, 0, -20, -34, -46, 60] : [150, 160, 130], .9, 2.7, .4) ?? a; go(p, 'come'); },     // no room to stand on it: he only floats beside it
    run(m, p, dt) {
      let t = p.pt += dt; const b = m.b, o = now(m, p), h = m.world(o.x, o.y), R0 = o.r / m.ppm + .85; if (p.ph === 'come') { const q = come(m, p, at(m, o, p.a, 1.0)); if (q) return q; go(p, p.float ? 'fly' : 'stand'); t = 0; m.from = m.cur; m.fade = 0; }
      const N = [cos(p.a), sin(p.a)], s = N[0] >= 0 ? 1 : -1;
      if (p.ph === 'stand') { const k = soft((t - .7) / .8), w = sin(t * 15) * k; m.carry([h[0] + N[0] * R0 + .035 * w, h[1] + N[1] * R0 + .03 * sin(t * 41) * k], 80); b.tone = 1.7; if (t > 2.3) { go(p, 'fly'); b.kick([N[0] * 3.4, N[1] * 3.4, 0]); m.from = m.cur; m.fade = .3; }
        return { want: m.B(m.S(Z.stand), m.S({ R: [[.86, .10 + .40 * w, .20], [.86, .30 + .5 * w, .25]], L: [[.86, .10 - .40 * w, .20], [.86, .30 - .5 * w, .25]], r: [[.34, -.86, .34], 52, 0], l: [[.34, -.86, .30], 48, 0], sp: [12, 0, 12 * w], hd: [16, 0, -8 * w] }), k), face: look([s * .25, 0, 1], [N[0], N[1], .05]), kf: 60, hand: [2, 2] }; }
      const q = at(m, o, p.off, p.d); if (t > .25) m.carry(q, 4.5); b.tone = 1.4; if (t > 4.4) { m.after('drift'); return null; }
      const kick = sin(t * 9) * bell(t, .1, 1.8, .4); return { want: m.B(m.S(Z.super2), hands(m, .02 * sin(t * 5), { r: [[.22, -.70, .55 + .3 * kick], 70, 20], l: [[.22, -.78, .45 - .3 * kick], 76, 20], sp: [-6, 0, 0], hd: [2, 14 * sin(t * 1.7), 0] }), soft((t - .15) / .4)), face: half(m, h, 40), kf: 14, hand: [2, 2] };
    }
  },
  /* far too heavy: he tries to lift it from below, then shrugs */
  lift: {
    start(m, o, p) { const a = spot(m, o, [-90, -82, -98, -74, -66, -58, -50, -42], .0, 2.2, .3); p.a = a ?? spot(m, o, [-40, -30, 40, 30, 50, 60], .2, 1.7, .4); if (p.a === null) return false; p.can = a !== null; go(p, 'come'); },
    run(m, p, dt) {
      let t = p.pt += dt; const b = m.b, o = now(m, p), h = m.world(o.x, o.y), r = o.r / m.ppm; if (p.ph === 'come') { const q = come(m, p, at(m, o, p.a, 1.15)); if (q) return q; go(p, p.can ? 'lift' : 'shrug'); t = 0; m.from = m.cur; m.fade = 0; } const N = [cos(p.a), sin(p.a)];
      if (p.ph === 'lift') { const u = clamp(t / 3.4), k = soft((t - .5) / .5) * (1 - soft((u - .55) / .4)), tr = .012 * sin(t * 43) * k; m.carry([h[0] + N[0] * (r + mix(.98, 1.10, k)) + tr, h[1] + N[1] * (r + mix(.98, 1.10, k))], 80); b.tone = 2; if (t > 3.4) { go(p, 'shrug'); t = 0; m.from = m.cur; m.fade = 0; }
        const arm = S => { const q = b.side[S], g = add(at(m, o, p.a, .04), [q * .19, 0, .04]); return [...reach(b, S, g, [1, -.2, .2]), [.35, .2, .8], [0, -1, .2]]; }; return { want: m.S({ R: arm('R'), L: arm('L'), r: [[.24, -.92, .30], mix(74, 20, k), 6], l: [[.24, -.92, .24], mix(70, 18, k), 6], sp: [2, 0, 60 * tr], hd: [-12, 0, 200 * tr] }), face: look([.1, .1, 1], [-N[0], -N[1], .04]), kf: 60, hand: [2, 2] }; }
      m.carry(at(m, o, p.a, p.can ? 1.3 : 1.15), 9); if (t > 2.9) { m.after('drift'); return null; } return { want: FREE.shrug.p(t, m), face: you(m), kf: 9, hand: [2, 2], eye: 'you' };
    }
  },
  /* one lap round the star, like one of the parts: in front of it and behind it */
  swim: lap((m, t) => m.S(stroke(t * 6.0, 1)), 11.5, .17, -14, 1.02, a => 13 * sin(a * 6.0), [0, -.62, .72]),
  orbit: lap((m, t) => m.B(m.S(Z.super), m.S(Z.star), bell(t, 3.4, 5.2, .5)), 8.5, .40, 24, 1.10, () => 0, [0, -.2, .95]),
  /* splinters: he makes himself small, looks out, and makes himself small again */
  duck: {
    start(m, o, p) { const a = spot(m, o, [-36, -28, -44, 36, 44, -54, 28, 54, 64], .25, 1.95, .5) ?? spot(m, o, [-40, 40, -60, 60, 75], -.9, .7, .5); if (a === null) return false; p.a = a; p.d = fits(m, o, a, .25, 1.95, .5) ? 1.1 : -.1; go(p, 'come'); },
    run(m, p, dt) {
      let t = p.pt += dt; const b = m.b, o = now(m, p), h = m.world(o.x, o.y); if (p.ph === 'come') { const q = come(m, p, at(m, o, p.a, p.d), .6); if (q) return q; go(p, 'on'); t = 0; m.from = m.cur; m.fade = 0; }
      const N = [cos(p.a), sin(p.a)], T = 7.6, small = max(bell(t, .35, 2.5, .22), bell(t, 4.1, 6.5, .22)), out = bell(t, 2.6, 4.1, .3); m.carry(at(m, o, p.a, p.d + .25 * small), 7); for (const x of [.4, 1.25, 4.15, 5.1]) if (t >= x && t - dt < x) b.kick([N[0] * .9, N[1] * .9, 0], [0, 0, (x === 1.25 || x === 5.1 ? -1 : 1) * 1.5]); b.tone = 1.6; if (t > T) { m.after('phew'); return null; }
      const g = S => reach(b, S, m.loc([b.side[S] * .11, 1.86, .08]), [1, .1, .7]), ball = m.S({ R: [...g('R'), [-.8, .1, -.5], [.2, .9, .3]], L: [...g('L'), [-.8, .1, -.5], [.2, .9, .3]], r: [[.12, .20, .95], 122, 20], l: [[.12, .16, .95], 126, 20], sp: [32, 0, 0], hd: [18, 0, 0] });
      const vis = m.loc([-.10, 1.80, .19]), peek = m.S({ ...F, R: [...reach(b, 'R', vis, [1, .3, .3]), [-.86, .15, .35], [0, .95, .2]], r: [[.15, -.40, .85], 92, 20], l: [[.14, -.50, .80], 98, 20], sp: [16, 0, 0], hd: [0, 34 * sin((t - 2.7) * 4), 4] }); return { want: m.B(m.B(m.S(F), peek, out), ball, small), face: half(m, h, mix(34, 72, small)), kf: 12, hand: [2, 2] };
    }
  },
  /* the rockets fly: he stands on the Earth and salutes */
  salute: {
    start(m, o, p) { const e = m.things.find(q => q.name === 'earth'); if (e) p.o = o = e; const a = e ? spot(m, o, [128, 122, 134, 140, 116, 110, 60, 52, 44, 68, 90, 30]) : null; p.on = a !== null; p.a = a ?? spot(m, o, [-30, 30, -40, 40, 60], .3, 1.9, .4); if (p.a === null) return false; go(p, 'come'); },
    run(m, p, dt) {
      let t = p.pt += dt; const b = m.b, o = now(m, p), h = m.world(o.x, o.y), d = p.on ? .87 : 1.1; if (p.ph === 'come') { const q = come(m, p, at(m, o, p.a, d + .12)); if (q) return q; go(p, 'on'); t = 0; m.from = m.cur; m.fade = 0; }
      const N = [cos(p.a), sin(p.a)], up = p.on ? [N[0], N[1], .02] : [0, 1, 0], T = 8.2; m.carry(at(m, o, p.a, d), 20 + 50 * soft(t / .8)); b.tone = 1.6; if (t > T) { b.kick([N[0] * 1.6, N[1] * 1.6, 0]); m.after('wave'); return null; }
      const k = soft((t - 1.3) / .3) * (1 - soft((t - 5.4) / .4)), h1 = m.loc([-.13, 1.79, .15]), sky = m.S({ ...Z.stand, hd: [-15, -22, 0], sp: [-6, 0, 0] }), hi = m.S({ ...Z.stand, R: [...reach(b, 'R', h1, [1, .1, .1]), [-.72, .45, .25], [.1, .5, .85]], hd: [-9, -12, 0], sp: [-5, 0, 0] }); return { want: m.B(sky, hi, k), face: look([-N[0] * .15 + .25, .1, 1], up), kf: 50, hand: [2, 1] };
    }
  },
  /* the Sun: he comes too near, it is too hot (the same as on the hub) */
  hot: {
    start(m, o, p) { const a = spot(m, o, [-20, -35, 10, 30, -50, 45, -70, 60, 85, 120, 150], .5, 2.3, .4); if (a === null) return false; p.a = a; go(p, 'come'); },
    run(m, p, dt) { p.pt += dt; const o = now(m, p), q = come(m, p, at(m, o, p.a, .7), .5); if (q) return q; p.run = null; p.kind = 'hot'; p.t = 0; m.from = m.cur; m.fade = 0; return m.play(dt); }
  },
  /* he looks at the thing from near, with the hand over the eyes */
  peer: {
    start(m, o, p) { const a = side(m, o); if (a === null) return false; p.a = a; go(p, 'come'); },
    run(m, p, dt) { let t = p.pt += dt; const o = now(m, p), h = m.world(o.x, o.y); if (p.ph === 'come') { const q = come(m, p, at(m, o, p.a, 1.1)); if (q) return q; go(p, 'on'); t = 0; m.from = m.cur; m.fade = 0; } const T = 6; m.thing = [h[0], h[1], .3]; m.carry(at(m, o, p.a, 1.1 - .35 * bell(t, 1, 4.6, 1)), 6); if (t > T) { m.after('drift'); return null; } return { want: FREE.peer.p(clamp(t * .66, 0, 4), m), face: half(m, h, 50), kf: 8, hand: [2, 1], eye: 'thing' }; }
  },
  /* hand on the chin of the helmet, then he has it */
  think: {
    start(m, o, p) { const a = side(m, o); if (a === null) return false; p.a = a; go(p, 'come'); },
    run(m, p, dt) {
      let t = p.pt += dt; const b = m.b, o = now(m, p), h = m.world(o.x, o.y); if (p.ph === 'come') { const q = come(m, p, at(m, o, p.a, 1.15)); if (q) return q; go(p, 'on'); t = 0; m.from = m.cur; m.fade = 0; } const T = 8.4; m.thing = [h[0], h[1], .3]; m.carry(at(m, o, p.a, 1.15), 6); if (t > T) { m.after('drift'); return null; }
      const chin = m.loc([-.03, 1.505 + .012 * sin(t * 5), .225]), el = m.loc([-.06, 1.20, .235]), k = soft((t - .2) / .6), yes = bell(t, 5.6, 7.9, .25), q = { ...F, R: [...reach(b, 'R', chin, [1, -.9, .1]), [-.55, .7, -.1], [.2, .2, 1]], L: [...reach(b, 'L', el, [1, -.6, .1]), [-.9, .1, .1], [0, .3, .9]], r: [[.04, -.62, .74], 92, 24], l: [[-.02, -.70, .66], 80, 24], sp: [10, 0, 0], hd: [6 + 4 * sin(t * 2.6), 10 * sin(t * .9), 9] }; const got = m.S({ ...F, R: [[.40, .70, .35], [.10, 1, .15], [0, 1, .05], [0, .1, -1]], sp: [-8, 0, 0], hd: [-10, 0, 0] }); return { want: m.B(m.B(m.S(F), m.S(q), k), got, yes), face: yes > .5 ? you(m, 12) : half(m, h, 30), kf: 8, hand: yes > .5 ? [2, 1] : [1, 1], eye: yes > .5 ? 'you' : t % 4 < 2.4 ? 'thing' : null };
    }
  },
};
/** a free place beside a thing */
function side(m, o) { return spot(m, o, [-8, 8, -22, 22, -36, 36, -50, 50, 180, 165, 65, -65, 80], .2, 1.7, .5); }
/** a ring that he swims: T seconds for a lap, flat 0..1, turned by deg, size as part of the radius of the thing. m.occ tells the picture when he is behind the star */
function lap(pose, T, flat, deg, size, roll, chest) {
  const c = cos(deg * R), s = sin(deg * R), pt = (m, o, a, k = 1) => { const h = m.world(o.x, o.y), r = o.r / m.ppm * size * k + .1, x = cos(a) * r, y = -sin(a) * r * flat; return [h[0] + x * c - y * s, h[1] + x * s + y * c, 0]; };
  return {
    start(m, o, p) { p.k_ = [1, .92, .84, .76, .68, .6].find(k => { for (let i = 0; i < 16; i++) { const q = pt(m, o, i / 16 * TAU, k); for (const d of [[-.85, 0], [.85, 0], [0, .7], [0, -.7]]) if (!free(m, [q[0] + d[0], q[1] + d[1], 0])) return false; } return true; }); if (!p.k_) return false; const A = [0, PI].map(a => [a, pt(m, o, a, p.k_)]).sort((a, b) => hypot(a[1][0] - m.c[0], a[1][1] - m.c[1]) - hypot(b[1][0] - m.c[0], b[1][1] - m.c[1])); p.lap = true; p.a = p.a0 = A[0][0]; go(p, 'come'); },
    run(m, p, dt) {
      let t = p.pt += dt; const o = now(m, p); if (p.ph === 'come') { const q = come(m, p, pt(m, o, p.a, p.k_), .5); if (q) return q; go(p, 'on'); t = 0; m.from = m.cur; m.fade = 0; }
      const w = TAU / T, a = p.a = p.a0 + w * (t - .4 * soft(t / .8)), P0 = pt(m, o, a, p.k_), P1 = pt(m, o, a + .02, p.k_), u = [(P1[0] - P0[0]) / .02 * w, (P1[1] - P0[1]) / .02 * w]; if (t > T + .4) { m.occ = 0; m.after('drift'); return null; }
      m.carry(P0, 50, u); m.b.tone = 1.9; m.occ = sin(a) < 0 ? 1 : 0; m.hole = [m.c[0], m.c[1], 0]; m.pull = 1e-4; m.scale = 1 + .16 * sin(a); p.k = .6; const l = hypot(...u) || 1; m.goal = [m.c[0] + u[0] / l * 2, m.c[1] + u[1] / l * 2, 0]; return { want: pose(m, t), face: m.along(chest, roll(t)), kf: 40, hand: [1, 1] };
    }
  };
}
/** he is in front of the words: he swims to p.to, quickly */
export const leave = (m, p, dt) => { p.pt = (p.pt || 0) + dt; const q = come(m, p, p.to, .5, 3.4); if (!q) m.after('drift'); return q; };
/** somebody scrolls fast: he swims along, up or down, and plays nothing */
export const rush = (m, p, dt) => { p.pt = (p.pt || 0) + dt; const s = m.rush || 0; if (abs(s) < .12 && p.pt > .8) { m.after('drift'); return null; } if (abs(s) > .12) p.d = -Math.sign(s); const to = [m.home[0], clamp(m.home[1] + (p.d || 0) * m.home[2] * .75, m.home[1] - m.home[2], m.home[1] + m.home[2]), 0], d = sub(to, m.c), l = hypot(d[0], d[1]) + 1e-3, v = min(3.2, .5 + l * 1.4) * min(1, p.pt / .5) / l; m.goal = l > .5 ? to : [m.c[0] + .3, m.c[1] + (p.d || 1), 0]; for (let i = 0; i < 2; i++) m.b.acc[i] += clamp((d[i] * v - m.v[i]) * 4, -10, 10); m.b.tone = 1.9; const a = m.t * (6 + 3 * min(1, abs(s))); return { want: m.S(stroke(a, 1)), face: m.along([0, -.62, .72], 14 * sin(a)), kf: 14, hand: [1, 1] }; };
