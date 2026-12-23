// The research file on a phone: a short list of headings, a way back to the top, and table cells that can become cards. The looks are in css/plan-phone.css; on a computer these parts stay hidden.
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches, make = (t, o) => Object.assign(document.createElement(t), o);
const goTo = (sheet, y) => sheet.scrollTo({ top: y, behavior: still() || Math.abs(y - sheet.scrollTop) > 6000 ? 'auto' : 'smooth' });

/** Bring the chosen button of a bar into the middle, without moving anything else. */
export function centre(bar, sel) { const b = bar?.querySelector(sel); if (b) bar.scrollLeft += b.getBoundingClientRect().left + b.offsetWidth / 2 - bar.getBoundingClientRect().left - bar.clientWidth / 2; }

/** Once: the button that goes back to the top of a long page. It stands before the sheet, so the last stop of the Tab key stays inside the page. */
export function phoneBar(sheet) {
  if (document.getElementById('planTop')) return;
  const b = make('button', { type: 'button', id: 'planTop', hidden: true, textContent: 'Back to top' });
  b.onclick = () => { goTo(sheet, 0); sheet.focus({ preventScroll: true }); }; sheet.before(b);
  // it shows when somebody turns back or reaches the end, so that it does not cover what they are reading
  let last = 0, up = false; sheet.addEventListener('scroll', () => { const y = sheet.scrollTop, d = y - last; if (Math.abs(d) > 6) { up = d < 0; last = y; } b.hidden = y < sheet.clientHeight * 1.5 || !(up || y > sheet.scrollHeight - sheet.clientHeight - 80); }, { passive: true });
}

/** A slider inside a label that also shows its value gets no name from the browser: the label then belongs to the value. So the words of the label are given to the slider itself, also for the simulators that arrive later. */
export function nameInputs(root) {
  const run = () => root.querySelectorAll('label input:not([aria-label])').forEach(i => { if (i.labels?.length) return; const t = i.closest('label').cloneNode(true); t.querySelectorAll('output,input').forEach(x => x.remove()); i.setAttribute('aria-label', t.textContent.trim()); });
  let due = 0; new MutationObserver(() => { due ||= setTimeout(() => { due = 0; run(); }, 60); }).observe(root, { childList: true, subtree: true }); run();
}

/** After each page is written into the sheet. */
export function phonePage(sheet) {
  sheet.querySelectorAll('figure>[data-book]:not([aria-label])').forEach(b => b.setAttribute('aria-label', 'Open drawing ' + (b.parentNode.querySelector('figcaption')?.textContent.trim() ?? b.dataset.book)));
  // one box around the content of each cell, so that a card has two columns: the name of the column and the content
  sheet.querySelectorAll('.stack tr:not(.grp) td').forEach(td => { const s = make('span', { className: 'cell' }); s.append(...td.childNodes); td.append(s); });
  sheet.querySelectorAll('.risk .x').forEach(x => { const m = /^(Likelihood) (\d)$/.exec(x.textContent); if (m) x.innerHTML = `<span class="lk">${m[1]} </span>${m[2]}`; });
  const h = [...sheet.querySelectorAll('h3')].filter(x => !x.closest('details')); if (h.length < 3 || sheet.scrollHeight < sheet.clientHeight * 3) return;
  const d = make('details', { className: 'onpage' }); d.append(make('summary', { textContent: `On this page: ${h.length} parts` }));
  const ul = make('ul', {}); h.forEach((x, i) => { if (!i) return; const li = make('li', {}), b = make('button', { type: 'button', textContent: x.textContent }); b.onclick = () => { d.open = false; x.tabIndex = -1; goTo(sheet, sheet.scrollTop + x.getBoundingClientRect().top - sheet.getBoundingClientRect().top - 12); x.focus({ preventScroll: true }); }; li.append(b); ul.append(li); });
  d.append(ul); h[0].after(d);
}
