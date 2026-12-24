// The research file, short first: a title, one line, the main numbers. Every other part shows its name and its first sentence, and opens with a click.
import { fitTables } from './dragbar.js';
const LIVE = '[data-lab],[data-sim],canvas,.asks,.qa,.strip,figure', make = (t, o = {}) => Object.assign(document.createElement(t), o);
// where the first sentence of a text ends: a point, then a space and a capital letter or a number
const end = t => { const re = /[.?!]["”’)]?\s+(?=[A-Z0-9“"(])/g; let m; while ((m = re.exec(t))) { const w = t.slice(0, m.index + 1); if (w.length > 24 && !/\b(e\.g|i\.e|vs|No|Dr|approx|ca|St|Mr)\.$/.test(w)) return m.index + m[0].trimEnd().length; } return -1; };
// split one paragraph behind its first sentence, without breaking bold words or links inside it
function cut(p, min = 60) {
  const t = p.textContent, at = end(t); if (at < 0 || t.length - at < min) return;
  const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let n, sum = 0; while ((n = w.nextNode())) { if (sum + n.length >= at) break; sum += n.length; } if (!n) return;
  const r = document.createRange(); r.setStart(n, at - sum); r.setEnd(p, p.childNodes.length); const rest = make('span', { className: 'skrest', hidden: true }); rest.append(r.extractContents());
  const b = make('button', { type: 'button', className: 'skmore', textContent: 'more' }); b.setAttribute('aria-expanded', 'false'); b.onclick = () => { rest.hidden = false; b.remove(); }; p.append(rest, ' ', b);
}
const teaser = els => { for (const e of els) { const q = e.matches('p,li') ? e : e.querySelector('p,li,td small,.big span'); if (!q || q.closest('.srcs')) continue; const t = q.textContent.trim(), i = end(t), s = i > 0 ? t.slice(0, i) : t; if (s.length > 12) return s.length > 130 ? s.slice(0, s.lastIndexOf(' ', 122)) + ' …' : s; } return ''; };
export function skim(sheet, name) {
  if (name && sheet.querySelector('h3')?.textContent === 'The plan today' && !sheet.querySelector(':scope>.lead')) sheet.prepend(make('h3', { textContent: name }));
  const kids = [...sheet.children], heads = kids.filter(e => e.tagName === 'H3'); if (!heads.length) return;
  const part = h => { const o = []; for (let e = h.nextElementSibling; e && e.tagName !== 'H3'; e = e.nextElementSibling) o.push(e); return o; };
  const title = heads.find(h => part(h).some(e => e.classList.contains('lead'))) ?? heads[0];
  if (title !== heads[0]) { const el = [title, ...part(title)]; sheet.prepend(...el); }                          // the title of the page stands first
  for (const h of [...sheet.children].filter(e => e.tagName === 'H3')) {
    const body = part(h), live = body.some(e => e.matches(LIVE) || e.querySelector(LIVE));
    if (h === title || live || !body.length) {
      body.forEach(e => { if (e.matches('p') && !e.querySelector('button') && !e.matches('.srcs,.kid')) cut(e, e.classList.contains('lead') ? 1 : 60); });
      if (h !== title || live) continue;
      const more = body.filter(e => !e.matches('.lead,.big,.kid,.effort')); if (more.map(e => e.textContent).join('').length < 260) continue;
      const d = make('details', { className: 'sk' }), s = make('summary'); s.append(make('b', { textContent: 'More about this' }), make('span', { textContent: teaser(more) })); more[0].before(d); d.append(s, ...more); continue;
    }
    const d = make('details', { className: 'sk' }), s = make('summary'); h.before(d); s.append(h, make('span', { textContent: /^sources/i.test(h.textContent) ? '' : teaser(body) })); d.append(s, ...body);
  }
  { const all = sheet.querySelectorAll(':scope>details.sk'); if (all.length === 1 && !sheet.querySelector(':scope>.big')) { all[0].open = true; all[0].querySelectorAll(':scope>p').forEach(p => cut(p)); } }      // a page with one part only: open
  sheet.querySelectorAll(':scope>.effort>p').forEach(p => p.querySelector('button') || cut(p));
  sheet.querySelectorAll('details.sk').forEach(d => d.addEventListener('toggle', () => { if (d.open && !d.dataset.fit) { d.dataset.fit = 1; fitTables(d); } }));
}
/** Open every closed part around an element, so that a link to it lands on something that can be seen. */
export const reveal = el => { for (let d = el?.closest('details'); d; d = d.parentElement?.closest('details')) d.open = true; };
