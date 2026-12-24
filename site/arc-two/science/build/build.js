// "How it would be built": works without this file. Here: one button for all steps, links to a step open it, missing pictures vanish.
const box = document.querySelector('#build'), all = [...box.querySelectorAll('details')], row = box.querySelector('.all'), b = row.querySelector('button');
const tell = () => { const o = all.every(d => d.open); b.setAttribute('aria-pressed', o); b.textContent = o ? 'Close all steps' : 'Open all steps'; };
row.hidden = false; b.onclick = () => { const o = !all.every(d => d.open); all.forEach(d => { d.open = o; }); tell(); };
all.forEach(d => d.addEventListener('toggle', tell));
let at = -1e9; const go = () => { if (!/^#build-[a-z]+$/.test(location.hash)) return; const li = document.querySelector(location.hash), d = li && li.querySelector('details'); if (d) { d.open = true; at = performance.now(); li.scrollIntoView({ behavior: 'instant' }); } };
addEventListener('hashchange', go); go(); addEventListener('load', go, { once: true });
for (const i of box.querySelectorAll('summary img')) if (i.complete && !i.naturalWidth && i.currentSrc) i.remove();
// a missing picture that vanishes moves the page: find the place again, but only just after a link was followed
box.addEventListener('error', () => { if (performance.now() - at < 3000) requestAnimationFrame(go); }, true);
