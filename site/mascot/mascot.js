// David in his white suit, floating through the window. Window pixels in, a group in the scene of the hub out.
//   create({THREE, renderer, quality, things, size}) -> {group, update(dt, s), hit(x,y), down(x,y,t), move(x,y,t), up(x,y,t), leave(), busy(), dispose()}
//   things() gives [{name, x, y, r, open}] in window pixels, size() gives {W, H, names: [{x0,y0,x1,y1}]}
//   s = {fly: null or {name, e: 0..1, back}, on: name or null, calm, mouse: [x,y] or null, place(): {x, y, z of the window centre, u: world size of a pixel}}
import { loadFigure } from './figure.js';
import { Body, qr, qc, sub, add } from './body.js';
import { Mind } from './mind.js';
// the light of the five things, as he sees it: colour, share of the disc that shines
const GLOW = { 'dyson-sphere': [.75, .52, .30, .7], 'arc-one': [3.4, 1.25, .34, .95], 'arc-two': [.95, .62, .52, .75], 'black-hole': [1.1, .72, .36, .8], wormhole: [.75, .34, .42, 1] };

export async function create({ THREE, quality = 1, things, size, base }) {
  const fig = await loadFigure({ THREE, quality, base }), body = new Body(fig.hd), mind = new Mind(body), group = fig.group, Q = fig.uQ, L = fig.light;
  const A = Q.map(q => q.clone()), B = Q.map(q => q.clone()); let W = 0, H = 0, acc = 0, state = 'wait', last = null, flying = null, start = 0, rest = 0, fpx = 100;
  body.bones(A); body.bones(B); group.visible = false; mind.sub = quality ? 4 : 3;
  const height = (w, h) => w < 600 || h < 500 ? Math.max(90, h * .13) : Math.max(110, Math.min(250, h * .19));
  const fit = () => { const s = size(); if (s.W !== W || s.H !== H) { W = s.W; H = s.H; fpx = s.px || height(W, H); mind.size(W, H, fpx); } mind.avoid = s.names || []; mind.things = things(); };
  const step = () => { for (let i = 0; i < 42; i++) A[i].copy(B[i]); mind.tick(); body.bones(B); };
  const jump = () => { body.bones(B); for (let i = 0; i < 42; i++) A[i].copy(B[i]); };
  const pop = name => { mind.popOut(name); jump(); state = 'here'; group.visible = true; };
  function show(k) {
    for (let i = 0; i < 42; i++) { const a = A[i], b = B[i], q = i & 1 ? i - 1 : i, s = A[q].dot(B[q]) < 0 ? -1 : 1; Q[i].set(a.x * s + (b.x - a.x * s) * k, a.y * s + (b.y - a.y * s) * k, a.z * s + (b.z - a.z * s) * k, a.w * s + (b.w - a.w * s) * k); }
    fig.hand.set(mind.hs[0], mind.hs[1]); const bub = body.at(1, body.loc(1, fig.hd.bub[0])); fig.bub.set(...bub); if (quality) { const r = body.rods(); for (let i = 0; i < 9; i++) { const [p, q, w] = r[i]; fig.caps[i * 2].set(p[0], p[1], p[2], w); fig.caps[i * 2 + 1].set(q[0], q[1], q[2], w); } }
    L.uHole.value.set(mind.hole[0], mind.hole[1], 0, 1.15); L.uPull.value.set(mind.pull, mind.swirl, mind.scale, 0);
    const D = body.wall.D; L.uEye.value.set(0, 0, D);
    // light: the Sun of Arc One and the star of the Weave, a little in front of the row so that they light his side
    mind.things.forEach((o, i) => { const g = o.glow || GLOW[o.name] || GLOW.wormhole, p = mind.world(o.x, o.y, -.8); L.uGlow.value[i]?.set(p[0], p[1], p[2], o.r / mind.ppm * g[3]); L.uGlowC.value[i]?.set(g[0], g[1], g[2]); if (o.name === 'arc-one') L.uSunP.value.set(p[0], p[1], 2.6); if (o.name === 'arc-two') L.uStarP.value.set(p[0], p[1], 3.0); });
    const W_ = body.wall, touch = body.touch[0].n === 5 ? 1 : 0; fig.press.set(.13, bub[0], bub[1], fig.press.w + (touch - fig.press.w) * .15);
  }
  const api = {
    group, mind, body, fig,
    update(dt, s) {
      fit(); if (!mind.things.length) return; const f = s.fly; mind.still = !!s.calm; mind.thingN = s.on || null; if (s.mouse) { mind.ptr.seen = true; if (!mind.drag) { mind.ptr.x = s.mouse[0]; mind.ptr.y = s.mouse[1]; } } else if (!mind.drag) mind.ptr.seen = false;
      if (state === 'wait') { if (s.calm) { mind.newGoal(); body.place(mind.goal); jump(); state = 'here'; group.visible = true; } else if (!f && (start += dt) > .25 || f?.back && !f.wait && f.e < .30) pop(f?.name || 'arc-two'); }
      if (f && !f.back && state === 'here' && (mind.mode !== 'suck' || mind.worm) && !s.calm) { mind.worm = null; last = f.name; mind.suck(f.name); }
      if (state === 'here' && mind.mode === 'suck' && !mind.worm && (mind.gone() || f?.back || !f)) { state = 'wait'; start = 0; group.visible = false; mind.mode = 'free'; mind.scale = 1; mind.pull = mind.swirl = 0; if (!f || f.back) start = -.05; }
      const place = s.place(); group.position.set(place.x, place.y, place.z); group.scale.setScalar(place.u * mind.ppm); if (state !== 'here') return;
      acc = Math.min(acc + dt, .067); let n = 0; while (acc >= 1 / 60) { step(); acc -= 1 / 60; if (++n > 4) break; } show(acc * 60);
    },
    /** is a point of the window on him? pad: a little more for fingers */
    hit(x, y, pad = 2) { return state === 'here' && mind.mode !== 'suck' && !!mind.hitTest(x, y, pad); },
    down(x, y, t, pad = 2) { return state === 'here' && mind.mode !== 'suck' && mind.take(x, y, pad); },
    move(x, y) { mind.pullTo(x, y); }, up() { mind.let(); }, leave() { mind.ptr.seen = false; },
    /** still something to see while nothing else moves (reduced motion) */
    busy() { if (state !== 'here') return false; if (mind.drag || Math.hypot(...body.vel()) > .03) rest = 0; return ++rest < 80; },
    /** the room he takes, for the stars that give way: head, feet, radius in window pixels; radius 0 while he is not there */
    room() { if (state !== 'here') return [0, 0, 0, 0, 0]; const h = mind.pixel(body.at(1, sub([0, 1.74, 0], body.c0[1]))), a = body.at(11, [0, 0, 0]), b = body.at(14, [0, 0, 0]), f = mind.pixel([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0]), u = mind.scale, H_ = mind.pixel([mind.hole[0], mind.hole[1], 0]), v = Math.hypot(...body.vel()); if (u < 1) for (let i = 0; i < 2; i++) { h[i] = H_[i] + (h[i] - H_[i]) * u; f[i] = H_[i] + (f[i] - H_[i]) * u; } return [h[0], h[1], f[0], f[1], (.17 * mind.ppm + 5 + Math.min(5, v) + 60 * mind.burst) * u]; },
    /** is he in front of this box of the page? */
    near(b) { if (state !== 'here' || !b) return false; const c = mind.pixel(mind.c), m = 1.35 * mind.ppm; return c[0] > b.left - m && c[0] < b.right + m && c[1] > b.top - m && c[1] < b.bottom + m; },
    /** the thing that he plays with: {name, k: 0..1} or null */
    touching() { return state === 'here' && mind.mode === 'play' ? { name: mind.pl.o.name, k: mind.pl.k } : null; },
    dispose() { fig.dispose(); },
  };
  return api;
}
