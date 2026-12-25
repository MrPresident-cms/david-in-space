// David inside a heavy page: waits until the page is open and calm, measures it, puts the small button in a free place, then brings him.
//   settle({ open(): may he come?, scene(): see companion.js, spot(): {right, bottom} or {right, top} in window pixels for the button, or null = hidden, size, z })
import { companion } from './companion.js';
const Q = new URLSearchParams(location.search), nap = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => { requestAnimationFrame(r); setTimeout(() => r(performance.now()), 400); });
export async function settle({ open, scene, spot, size, z = 2, zButton = 4 }) {
  while (!open()) await nap(300); await nap(Q.has('still') ? 0 : 1200); let base = 0; if (!Q.has('still')) { while (document.hidden || !open() || scene().away) await nap(300); let a = await frame(), L = []; for (let i = 0; i < 40; i++) { const b = await frame(); L.push(b - a); a = b; } L.sort((x, y) => x - y); base = L[20]; if (base > 60 && !Q.has('force')) return null; }      // a page that has no time left has none for him
  const b = document.createElement('button'), css = document.createElement('style'); b.type = 'button'; b.id = 'davidButton';
  css.textContent = `#davidButton{position:fixed;z-index:${zButton};left:auto;top:auto;width:auto;margin:0;min-height:32px;padding:6px 10px;background:#07040d8c;border:0;border-radius:4px;box-shadow:none;color:#c9c0d8;font:400 13px/20px "Hanken Grotesk",Figtree,system-ui,sans-serif;white-space:nowrap;cursor:pointer;text-shadow:0 0 6px #000,0 0 2px #000;transition:color .2s}#davidButton::after{content:"";position:absolute;inset:-6px 0}#davidButton:hover{color:#fff}#davidButton:focus-visible{outline:2px solid #f0b06a;outline-offset:0}@media print{#davidButton{display:none}}`; document.head.append(css); document.body.append(b);
  let was = ''; const put = () => { const p = spot(), k = JSON.stringify(p); if (k === was) return; was = k; b.style.display = p ? '' : 'none'; if (p) for (const e of ['left', 'right', 'top', 'bottom']) b.style[e] = p[e] === undefined ? 'auto' : p[e] + 'px'; }; put(); const T = setInterval(put, 200); addEventListener('resize', put);
  let THREE; try { THREE = await import(new URL('vendor/three.module.min.js', document.baseURI).href); } catch {}      // the copy that the page itself runs with, so nothing is loaded twice
  const d = await companion({ THREE, scene, button: b, size, z, base, quality: Math.min(innerWidth, innerHeight) < 600 || matchMedia('(pointer: coarse)').matches ? 0 : 1 }); if (!d) { clearInterval(T); b.remove(); css.remove(); } return d;
}
export const box = e => { if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom } : null; };
/** the place of the words themselves, not of the wide box round them */
export const words = e => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return r.width && r.height ? { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom } : null; };
/** his height in these pages, and the middle of the chair in the lower right corner above y */
export const tall = (w, h) => w > 760 ? Math.min(195, Math.max(78, h * .195)) : Math.min(150, Math.max(78, Math.min(h * .15, w * .23)));
export const corner = (w, y, h) => { const q = tall(w, h) / 1.86; return { x: w - 1.22 * q - (w > 760 ? 14 : 4), y: y - .74 * q }; };
/** the first free place for the chair at the right side, from the bottom up; words: boxes that must stay readable. It only moves when it has to */
let at = 0, since = 0; export function freeCorner(w, y, h, top, words) {
  const q = tall(w, h) / 1.86, list = []; for (let i = 0; i < 6; i++) { const c = corner(w, y - i * .7 * q, h); if (i && c.y - 1.05 * q < top) break; c.free = !words.some(b => b && b.x0 < c.x + 1.12 * q && b.x1 > c.x - 1.18 * q && b.y0 < c.y + .74 * q && b.y1 > c.y - 1.0 * q); list.push(c); }
  if (at >= list.length) at = 0; const now = performance.now(), best = list.findIndex(c => c.free); if (list[at].free && (best === at || best < 0) || best < 0) since = now; else if (now - since > (list[at].free ? 2500 : 350)) { at = best; since = now; } return best < 0 && !list[at].free ? null : list[at];
}
