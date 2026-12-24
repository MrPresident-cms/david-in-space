// "Where on Earth should it land?": without this file the section is a plain list. Here: map, card, order.
const box = document.querySelector('#places'), $ = s => box.querySelector(s), ol = $('.pl-list'), map = $('.pl-map'), svg = map.querySelector('svg'), card = $('.pl-card');
const N = 'http://www.w3.org/2000/svg', P = [...ol.children].map(li => ({ ...JSON.parse(li.dataset.p), li, say: li.querySelector('p').textContent }));
const WORD = { k: 'Known', c: 'Calculated', g: 'Guess' }, em = l => `<em class="${l}">${WORD[l]}</em>`;
const MODE = {
  geo: ['How high the station stands, and so how round the spot is.', p => p.geo / 10, p => -p.long, p => `Station ${p.up}° high`],
  dear: ['What it costs to make 1 MWh there today. Not the bill, which also holds grid and tax.', p => p.dear / 10, p => p.make, p => `About ${p.make} euro to make 1 MWh`],
  score: ['Geometry, price, dark winters, room, and calm ground and sky.', p => (p.score - 30) / 50, p => p.score, p => `${p.score} of 100 points`] };
let mode = 'score', cur = P.find(p => p.id === 'gf');
const mix = v => { const a = [[122, 104, 180], [210, 154, 159], [255, 215, 154]], t = Math.max(0, Math.min(1, v)) * 2, i = Math.min(1, t | 0); return `rgb(${a[i].map((c, k) => Math.round(c + (a[i + 1][k] - c) * (t - i)))})`; };
for (const p of P) {
  p.c = document.createElementNS(N, 'circle'); p.c.setAttribute('cx', p.xy[0]); p.c.setAttribute('cy', p.xy[1]); $('.dots').append(p.c);
  p.b = document.createElement('button'); p.b.type = 'button'; p.b.innerHTML = `<span></span>${p.name}<i></i>`; p.b.onclick = () => pick(p, true); p.li.append(p.b);
}
function paint() {
  const [why, f, by] = MODE[mode]; $('.pl-why').textContent = why; P.sort((a, b) => by(b) - by(a) || b.score - a.score);
  P.forEach((p, i) => { const v = Math.max(.04, Math.min(1, f(p))); p.n = i + 1; p.c.setAttribute('r', 4 + 5 * v); p.c.setAttribute('fill', mix(v)); p.b.style.setProperty('--v', v); p.b.style.setProperty('--c', mix(v)); p.b.firstChild.textContent = i + 1; ol.append(p.li); });
  box.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mode)); show();
}
function sky(p) { // left: the station seen from the side, right: the spot seen from above, 1 km = 9
  const a = p.up * Math.PI / 180, x0 = p.up > 60 ? 118 : 62, y0 = 150, r = 112, x = x0 + r * Math.cos(a), y = y0 - r * Math.sin(a), k = 9, L = p.l * k, W = p.w * k, cx = 336, cy = 104, t = Math.cos(a), s = Math.sin(a), h = 15;
  return `<svg viewBox="0 18 400 164" role="img" aria-label="The station stands ${p.up} degrees above the horizon. The spot is ${p.w} by ${p.l} kilometres."><path d="M8 150H232" stroke="#8b78c4" stroke-width="1.5"/><path d="M${x} ${y}L${x0 - h / s / 1.6} 150H${x0 + h / s / 1.6}z" fill="#ffd79a" opacity=".22"/><path d="M${x0 - h / s / 1.6} 150H${x0 + h / s / 1.6}" stroke="#ffd79a" stroke-width="5"/><path d="M${x0 + 46} 150A46 46 0 0 0 ${x0 + 46 * t} ${150 - 46 * s}" fill="none" stroke="#e39a6b" stroke-width="1.6"/><rect x="-8" y="-8" width="16" height="16" rx="1" fill="#ffe0bd" transform="translate(${x} ${y}) rotate(${90 - p.up})"/><text class="big" x="${x0 + 52}" y="${p.up > 60 ? 128 : 143}">${p.up}°</text><text x="8" y="174">horizon and field</text><text x="${x + 14}" y="${y + 5}">station</text><ellipse cx="${cx}" cy="${cy}" rx="${W / 2}" ry="${L / 2}" fill="#ffd79a" opacity=".85"/><text x="${cx}" y="${cy + L / 2 + 19}" text-anchor="middle">${p.w} x ${p.l} km</text><text x="${cx}" y="${cy - L / 2 - 9}" text-anchor="middle">the spot from above</text></svg>`;
}
function show() {
  const p = cur, row = (a, b, c = '') => `<div class="${c}"><dt>${a}</dt><dd>${b}</dd></div>`;
  P.forEach(q => { q.b.setAttribute('aria-pressed', q === p); q.c.classList.toggle('on', q === p); }); $('.dots').append(p.c);
  const [x, y, ex, ey] = p.xy, left = x > 800, nm = p.name.split(',')[0]; $('.way').innerHTML = `<path d="M${ex} ${ey}L${x} ${y}"/><rect x="${ex - 4.5}" y="${ey - 4.5}" width="9" height="9"/><text x="${x + (left ? -14 : 14)}" y="${y + (y > ey ? 18 : -8)}" text-anchor="${left ? 'end' : 'start'}">${nm}</text>`;
  card.innerHTML = `<p class="rk">Place ${p.n} of ${P.length}. ${MODE[mode][3](p)}</p><h3>${p.name}</h3><p class="say">${p.say}</p>${sky(p)}<dl>` +
    row('Land for half a field', `${p.land} km² ${em('c')}`) + row('Sun on 1 m² in a day', `${p.sun} kWh ${em(p.sunL)}`) + row('Sun in the darkest month', `${p.darkpc}% of that ${em(p.sunL)}`) +
    row('Bill of a small firm', p.bill ? `${p.bill} € ${em('k')}` : 'no number found') + row('Making the power there', `${p.make} € ${em(p.makeL)}`) + row('Panels and battery alone', `${p.pv > 999 ? 'over 1,000' : p.pv} € ${em('c')}`) + row('Our field alone would need', `${p.ours} € ${em('c')}`, 'win') + row('To win, it must stay below', `${p.beat} €`) +
    `</dl><p class="sm">Euro for 1 MWh. A home uses roughly 3 MWh in a year. The station and the rockets are not in our price.</p>`;
}
function pick(p, far) { cur = p; show(); if (map.scrollWidth > map.clientWidth) map.scrollTo({ left: p.xy[0] / 1000 * svg.clientWidth - map.clientWidth / 2, behavior: 'smooth' }); if (far) { const r = card.getBoundingClientRect(); const one = r.top > map.getBoundingClientRect().bottom; if (r.top > innerHeight - 300 || r.top < 0) (one ? card : $('.pl-main')).scrollIntoView({ block: 'start' }); } }
svg.addEventListener('click', e => { const m = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()), d = p => Math.hypot(p.xy[0] - m.x, p.xy[1] - m.y), n = P.reduce((a, b) => d(b) < d(a) ? b : a); if (d(n) < 40) pick(n); });
box.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => { mode = b.dataset.m; paint(); }; });
box.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => pick(P.find(p => p.id === b.dataset.go), true); });
box.classList.add('pl-js'); const all = document.createElement('div'); all.className = 'pl-all'; all.append($('.pl-lh'), ol); $('.pl-main').append(all); // the list moves under the map, on a phone under the card
 box.querySelectorAll('.pl-tool,.pl-main,.pl-go').forEach(n => { n.hidden = false; }); paint();
map.scrollLeft = cur.xy[0] / 1000 * svg.clientWidth - map.clientWidth / 2;
