// David inside Arc Two. He finds out everything from the page (window.__sim of its main.js); the page knows nothing of him.
import { settle, box, tall, freeCorner } from './at.js';
const $ = id => document.getElementById(id), HOT = [3.4, 1.25, .34, .95], WARM = [1.6, .95, .5, .5], SOFT = [.5, .45, .5, .5], { min, max, hypot, sqrt } = Math;
// place of the page -> what he plays there, one after the other; the last one stays. A name after the point is a button in the panel. A place that is not in the list: he is away
const PLAY = {
  sun: ['hot', 'lounge'], 'shell.whole': ['walk', 'lounge'], 'shell.weight': ['jump', 'lounge'], 'shell.push': ['push', 'lounge'], cross: ['duck', 'lounge'], rule: ['lounge'], sunflower: ['lounge'], weave: ['orbit', 'lounge'], 'weave.in': ['lounge'],
  wheel: ['lounge'], 'launch.launch': ['salute', 'lounge'], 'launch.open': ['peer', 'lounge'], steering: ['lounge'], home: ['lounge'], wrong: ['think', 'lounge'], first: ['lounge'],
};
const covered = () => document.body.matches('.filming,.booting') || $('opening') || $('loader') || document.querySelector('dialog[open]') || ($('plan') && !$('plan').hidden) || !$('fail').hidden;
const top = () => { const c = $('card').getBoundingClientRect(), r = $('rail').getBoundingClientRect(), wide = c.width < innerWidth * .6; return { rail: r.top, y: wide ? r.top : min(c.top, r.top), wide }; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => a.map((v, i) => v - b[i]), unit = a => { const l = hypot(...a) || 1; return a.map(v => v / l); };
const name = s => { const id = s?.world.cur()?.id, S = s?.S; return id === 'shell' ? 'shell.' + S.sm : id === 'launch' ? 'launch.' + S.l8 : id === 'weave' && s.cam.dist < 1.25 * s.world.P ? 'weave.in' : id; };
function scene() {
  const W = innerWidth, H = innerHeight, s = window.__sim, w = s?.world, id = name(s), t = top(), away = !!covered() || !PLAY[id], f = (w?.focal || H) / (w?.px || 1), off = w?.off || { x: 0, y: 0 }, cx = W * (.5 - off.x), cy = H * (.5 - off.y);
  /** a ball of the page in window pixels */
  const ball = (p, R) => { const c = s.cam, z = unit(sub(c.look, c.pos)), x = unit(cross(z, c.up)), y = cross(x, z), v = sub(p, c.pos), d = dot(v, z), l = hypot(...v); return d <= 0 ? null : { x: cx + f * dot(v, x) / d, y: cy - f * dot(v, y) / d, r: f * R / sqrt(max(l * l - R * R, 1e-3 * R * R)) }; };
  let o = { x: cx, y: cy, r: H * .16 }, core = 0, glow = SOFT; if (!away) {
    const P = w.P, AU = w.C.AU, sun = [0, 0, 0], R = w.C.sun.R * (w.bigSun?.() ?? 1), star = ball(sun, R);
    if (id === 'sun') { o = star || o; glow = HOT; core = o.r; } else if (id.startsWith('shell')) { const k = (s.S.drift || 0) * (AU - .045 * P); o = ball([-.52 * k, .22 * k, .826 * k], AU * (1 - .25 * (s.S.fall || 0))) || o; glow = WARM; }
    else if (id === 'cross' || id === 'rule' || id === 'weave' || id === 'weave.in') { o = ball(sun, P) || o; core = star ? star.r * 1.6 : 0; glow = WARM; } else if (id === 'sunflower') o = { x: cx, y: cy, r: H * .3 };
  }
  const words = []; for (const e of document.querySelectorAll('#labels span,#mlabels button,#mtag,#trip,#hold')) if (!e.hidden && getComputedStyle(e).opacity > .05) words.push(box(e)); const L = [box(document.querySelector('header')), box($('rail')), box($('card')), ...words].filter(Boolean), head = box(document.querySelector('header'))?.y1 || 0, travel = !!s?.travel;
  return { place: travel ? 'way' : id, away, play: travel ? ['lounge'] : PLAY[id], busy: travel || !window.__ready, things: [{ name: 'star', x: o.x, y: o.y, r: min(o.r, H), core, glow, sun: true }], avoid: L, corner: away ? null : freeCorner(W, t.y - (t.wide ? 32 : 26), H, head, words.filter(Boolean)) };
}
settle({ open: () => window.__open && !covered(), scene, size: tall, spot: () => { if (covered() || !PLAY[name(window.__sim)]) return null; const t = top(); return { right: 8, bottom: Math.round(innerHeight - t.y + 2) }; } }).catch(e => console.warn('David', e));
