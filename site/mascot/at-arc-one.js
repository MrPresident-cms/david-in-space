// David inside Arc One. He finds out everything from the page (body classes, #intro, window.__sim); the page knows nothing of him.
import { settle, box, words, tall, corner } from './at.js';
const $ = id => document.getElementById(id), HOT = [3.4, 1.25, .34, .95];
const covered = () => document.body.matches('.booting,.loading,.reading,.presenting,.flying,.looking') || $('loader') || !$('plan').hidden || !$('story').hidden || !$('stage').hidden || !$('fail').hidden;
const cover = () => { const i = $('intro'), c = i && !i.hidden ? i.querySelector('.cover') : null; return c && i.scrollTop < innerHeight * .98 ? c : null; };
/** the opening of the introduction: he lies in the lower right corner of the first screen and scrolls away with it */
function scene() {
  const W = innerWidth, H = innerHeight, c = cover(), away = !!covered() || !c, wide = W > 760; if (away) return { place: 'intro', away, things: [{ name: 'arc-one', x: W * .7, y: H / 2, r: H * .3 }], avoid: [], play: null };
  const o = c.getBoundingClientRect(), s = window.__sim, d = s?.cam.dist || 3, R = s?.M.C.sun.R || 1, r = H / 2 / Math.tan(20 * Math.PI / 180) * R / Math.sqrt(Math.max(d * d - R * R, .05 * R * R)), L = []; let low = o.height;
  for (const e of c.querySelectorAll('h1,p,.filmcta,button,a')) { const b = e.matches('h1,p') ? words(e) : box(e); if (b) L.push({ x0: b.x0 - o.left, y0: b.y0 - o.top, x1: b.x1 - o.left, y1: b.y1 - o.top }); } const b = box(document.querySelector('.dis-back')); if (b) L.push(b);
  if (!wide && L.length) low = Math.min(low, ...L.filter(q => q.y0 > H * .2).map(q => q.y0)); else if (L.length > 1) L.push({ x0: 0, y0: 0, x1: Math.max(...L.map(q => q.x1)) + 10, y1: H });
  return { place: 'intro', mount: c, away, busy: !window.__done && !window.__ready, play: 'lounge', things: [{ name: 'arc-one', x: wide ? W * .69 : W / 2, y: wide ? H / 2 : H * .3, r, core: r, glow: HOT, sun: true }], avoid: L, corner: corner(W, wide ? H - 44 : low - 8, H) };
}
settle({ open: () => window.__sim && !covered(), scene, size: tall, spot: () => { const c = cover(); if (covered() || !c || $('intro').scrollTop > innerHeight * .3) return null; return innerWidth > 760 ? { right: 12, bottom: 6 } : { right: 8, top: 8 }; } }).catch(e => console.warn('David', e));
