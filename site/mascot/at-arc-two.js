// David inside Arc Two. He finds out everything from the page (window.__sim of its main.js); the page knows nothing of him.
import { settle, box, tall, corner } from './at.js';
const $ = id => document.getElementById(id), HOT = [3.4, 1.25, .34, .95];
const PLAY = { sun: ['hot', 'lounge'] };                                       // place of the page -> what he plays there, the last one stays. A place that is not in the list: he is away
const covered = () => document.body.matches('.filming,.booting') || $('opening') || $('loader') || ($('plan') && !$('plan').hidden) || !$('fail').hidden;
const top = () => { const c = $('card').getBoundingClientRect(), r = $('rail').getBoundingClientRect(), wide = c.width < innerWidth * .6; return { rail: r.top, y: wide ? r.top : Math.min(c.top, r.top), wide }; };
function scene() {
  const W = innerWidth, H = innerHeight, s = window.__sim, w = s?.world, id = w?.cur()?.id, play = PLAY[id], t = top(), away = !!covered() || !play;
  const f = (w?.focal || H) / (w?.px || 1), off = w?.off || { x: 0, y: 0 }, d = s?.cam.dist || 1, R = w?.C.sun.R || 0; let x = W * (.5 - off.x), y = H * (.5 - off.y), r = id === 'sun' ? f * R / Math.sqrt(Math.max(d * d - R * R, 1e-3 * R * R)) : 60;
  const L = [box(document.querySelector('header')), box($('rail')), box($('card')), box($('hold'))]; for (const e of $('labels').children) if (e.style.opacity > 0) L.push(box(e)); const c = corner(W, t.y - (t.wide ? 32 : 26), H);
  return { place: id, away, play, busy: !!s?.travel || !window.__ready, things: [{ name: 'arc-one', x, y, r: Math.min(r, H), core: r, glow: HOT, sun: true }], avoid: L.filter(Boolean), corner: away ? null : c };
}
settle({ open: () => window.__open && !covered(), scene, size: tall, spot: () => { if (covered() || !PLAY[window.__sim?.world.cur()?.id]) return null; const t = top(); return { right: 8, bottom: Math.round(innerHeight - t.y + 2) }; } }).catch(e => console.warn('David', e));
