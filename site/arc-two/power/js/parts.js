// Words and small pictures of the other parts. Numbers come from data.js where they are drawn.
import D from './data.js';
const f = (x, d = 0) => x.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }), $ = (s, r = document) => r.querySelector(s);
export const units = v => v >= 10 ? f(v) : v >= 1 ? f(v, 1) : f(v, 2);
// ---- the chain
const WHY = {
  wheel: [
    ['Sunlight on the wheel', 'light', '120 megawatts of light fall on one wheel of 200 m.', 'It flies much closer to the Sun than we do.'],
    ['Electricity on the wheel', 'el', 'A solar cell can use only a part of the light. The rest makes it warm.', 'The film is thinner than a hair, so its cells must be simple. We count 17 of 100.'],
    ['Made into laser light', 'light', 'The road is up to 234 million km long. Only light can make it. The lamps turn more than half of the electricity into heat.', '41 of 100 is a hope. Nobody sells such a lamp.'],
    ['Lands on the station', 'light', 'Light spreads on its way. When it gets here the spot is wider than the station, and a part flies past.', 'From the nearest point of the ring 83 of 100 land, on average 40, from the farthest point 17.'],
    ['Electricity on the station', 'el', 'The light must become electricity again. The cells have to like sunlight and laser light. They are not great at either.', '21 of 100. This cell does not exist yet at the weight we need.'],
    ['Radio waves in the field', 'radio', 'Three losses in one step. Making the waves costs 37 of 100. The way down and the weak edges cost 19. And our field has only half the full width, which costs another 26.', 'The bigger field would need four times the land.'],
    ['Electricity from the net', 'el', 'Tiny one-way valves, called diodes, turn the waves into electricity. Each one takes a small fixed toll. A weak wave has little to pay with.', '51 of 100, cables and boxes counted.'],
    ['Over a whole year', 'el', 'Twice a day the station has to turn over, and then it sends nothing.', '75 of 100 of the best hour are left.']],
  near: [
    ['Sunlight on the station', 'light', 'Above the clouds, almost without night.', '1,361 watts fall on each square metre.'],
    ['Electricity', 'el', 'A solar cell can use only a part of the light. This is the biggest loss of all.', 'NASA counts 35 of 100. Simple thin cells give about 20. The best cell in a laboratory reached 47.'],
    ['Carried to the senders', 'el', 'Wires get warm, and the voltage has to be changed.', 'Studies count 85 to 95 of 100.'],
    ['Made into radio waves', 'radio', 'Every sender gets warm, like a phone in a long call.', 'NASA hopes for 63 of 100. A test in Japan in 2015 reached 35. The study of 1978 hoped for 81.'],
    ['Through the air', 'radio', 'Clear air and clouds take almost nothing.', '98 of 100. A cloudburst is another story, see below.'],
    ['Caught by the field', 'radio', 'A little falls outside the net. That is the thin light round the spot.', 'NASA counts 95, the study of 1978 has 89. Our own small field would catch 60.'],
    ['Electricity from the net', 'el', 'Tiny one-way valves, called diodes, turn the waves into electricity. They work well when the wave is strong.', 'NASA counts 78. One receiver passed 80 in 1975. A whole receiver in Japan gave 42.'],
    ['Into the grid', 'el', 'The last boxes change it into the electricity of your plug.', '85 to 97 of 100.']] };
let open = 1;
export function chain(way, ring) {
  const v = way === 'wheel' ? D.wheel[ring] : D.near_earth.nasa, ol = $('#steps'); $('#ring').hidden = way !== 'wheel';
  if (ol.dataset.way !== way) { ol.dataset.way = way; ol.innerHTML = WHY[way].map(([name, c, a, b], i) => `<li><button type="button" aria-expanded="${i === open}" aria-controls="why${i}"><span class="n">${name}</span><span class="track" aria-hidden="true"><i class="gone"></i><i class="kept c-${c}"></i></span><span class="v"></span><span class="ar" aria-hidden="true"></span></button><div class="why" id="why${i}" ${i === open ? '' : 'hidden'}><p>${a}</p><p>${b}</p></div></li>`).join('');
    ol.querySelectorAll('button').forEach((b, i) => b.onclick = () => { const on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', on); b.nextElementSibling.hidden = !on; open = on ? i : -1; }); }
  [...ol.children].forEach((li, i) => { $('.gone', li).style.width = (i ? v[i - 1] : 0) + '%'; $('.kept', li).style.width = v[i] + '%'; $('.v', li).textContent = units(v[i]); });
  const e = v.at(-1); $('#sum').innerHTML = way === 'wheel' ? `<b>${units(e)}</b> of 100 arrive. One wheel gives a town ${f(120.5 * e / 100, 2)} megawatts. Panels of the same size, lying in Kourou, would give 0.90.` : `<b>${units(e)}</b> of 100 arrive in the plan of NASA. With the worst published values it is ${units(D.near_earth.low.at(-1))}, with the best ${units(D.near_earth.high.at(-1))}.`;
}
// ---- the field on the ground
export function field(p) {
  const q = D.places[p], area = 28.3 * q.longer, small = innerWidth < 700, k = small ? 28 : 34, a = 3 * k, b = a * q.longer, cx = small ? 195 : 280, cy = 158;
  let rows = ''; for (let x = -b; x <= b; x += 7) { const h = a * Math.sqrt(Math.max(0, 1 - (x / b) ** 2)); rows += `M${(cx + x).toFixed(1)} ${(cy - h).toFixed(1)}V${(cy + h).toFixed(1)}`; }
  $('#spot').setAttribute('viewBox', `0 0 ${2 * cx} 330`); $('#spot').innerHTML = `<defs><radialGradient id="g2"><stop offset="0" stop-color="#ffe9c8"/><stop offset=".45" stop-color="#f0905a" stop-opacity=".85"/><stop offset="1" stop-color="#5b3fb0" stop-opacity=".45"/></radialGradient></defs><ellipse cx="${cx}" cy="${cy}" rx="${b}" ry="${a}" fill="url(#g2)"/><path d="${rows}" stroke="#000" stroke-opacity=".35" stroke-width="1.5"/><ellipse cx="${cx}" cy="${cy}" rx="${b}" ry="${a}" fill="none" stroke="#f3effa" stroke-width="2.5"/>${q.longer > 1.05 ? `<ellipse cx="${cx}" cy="${cy}" rx="${a}" ry="${a}" fill="none" stroke="#f3effa" stroke-dasharray="4 6" stroke-width="1.5"/>` : ''}<path d="M${cx - b} 284v16M${cx - b} 292H${cx + b}M${cx + b} 284v16" stroke="#f3effa" stroke-width="1.5" fill="none"/><text class="hi" x="${cx}" y="318" text-anchor="middle">${f(6 * q.longer, 1)} km long, 6 km wide</text>`;
  $('#upOut').textContent = Math.round(q.up) + '°'; $('#landOut').textContent = f(area) + ' km²';
  $('#spotSay').textContent = { Kourou: 'The station stands almost overhead. The spot is round, and the land is as small as it can be.', 'Saudi desert': 'Still a good place. But panels are nowhere cheaper than here.', Spain: 'The spot is almost one and a half times as long. The same wave is spread over more ground.', Belgium: 'The spot is almost twice as long, in a country with little free land. At 60° north it would be 2.7 times as long.' }[p];
}
// ---- the day
export function day(p, season) {
  const q = D.places[p], dark = season === 'dark', L = dark ? q.light : 12, sum = 24 * (dark ? q.dark / q.sun : 1), small = innerWidth < 700, W = small ? 390 : 900, x0 = small ? 2 : 40, x1 = W - (small ? 2 : 10), y0 = 280, y1 = 18, top = 3.8, X = h => x0 + (x1 - x0) * h / 24, Y = v => y0 - (y0 - y1) * v / top, sh = h => { const u = (h - 12 + L / 2) / L; return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u) ** 1.25; };
  let tot = 0; for (let h = .05; h < 24; h += .1) tot += sh(h) * .1; let d = `M${X(0)} ${y0}`; for (let h = 0; h <= 24.001; h += .2) d += `L${X(h).toFixed(1)} ${Y(sh(h) * sum / tot).toFixed(1)}`; d += `L${X(24)} ${y0}Z`;
  const sr = h => h <= 6 || h >= 18 ? 0 : Math.sin(Math.PI * (h - 6) / 12) ** 1.25; let rt = 0, ref = ''; for (let h = .05; h < 24; h += .1) rt += sr(h) * .1; for (let h = 6; h <= 18.001; h += .2) ref += (ref ? 'L' : 'M') + X(h).toFixed(1) + ' ' + Y(sr(h) * 24 / rt).toFixed(1);
  const b = `M${X(0)} ${y0}H${X(.6)}V${Y(1)}H${X(23.4)}V${y0}H${X(24)}`;
  $('#day').setAttribute('viewBox', `0 0 ${W} 330`);
  $('#day').innerHTML = `<path d="${d}" fill="#f0b06a" fill-opacity=".85"/><path d="${b}Z" fill="#a08cff" fill-opacity=".26"/><path d="${b}" fill="none" stroke="#b9aaff" stroke-width="3"/><path d="M${x0} ${y0}H${x1}" stroke="#ffffff59"/>${dark ? `<path d="${ref}" fill="none" stroke="#f0b06a" stroke-width="1.5" stroke-dasharray="4 6"/><text x="${X(12)}" y="${Y(24 / rt) - 8}" text-anchor="middle">Panels, normal day</text>` : ''}${[0, 6, 12, 18, 24].map(h => `<text x="${X(h)}" y="${y0 + 26}" text-anchor="${h === 24 ? 'end' : h ? 'middle' : 'start'}">${h === 12 ? 'noon' : h % 24 ? h + ':00' : 'midnight'}</text>`).join('')}<text class="hi" x="${X(small ? 1 : 1.2)}" y="${Y(1) - 12}">From the sky</text><text class="hi" x="${X(12)}" y="${Math.min(Y(1) - 12, Y(sum / tot) - 10)}" text-anchor="middle">${dark ? 'Panels now' : 'Panels'}</text>`;
  const s = Math.round(100 * (dark ? q.dark / q.sun : 1)); $('#daySay').innerHTML = dark ? `On a day in the darkest month, panels in ${name(p)} make <b>${s}</b> of 100 parts of what they make on a normal day. The sky gives the same in every month.` : `Over a year both give the same here. Panels in ${name(p)} make it all in about 12 hours, so a battery must carry the night. The gap at midnight comes only in spring and autumn.`;
}
const name = p => p === 'Saudi desert' ? 'the Saudi desert' : p;
export function rain(r) { const at = ([k, a]) => 100 * (1 - 10 ** (-k * r ** a * .5)), [a, b] = [r ? at(D.db.short) : 0, r ? at(D.db.long) : 0], n = x => x < .05 ? 'nothing' : x < 1 ? 'under 1%' : f(x) + '%'; $('#rainOut').textContent = r + ' mm in an hour'; $('#rainWord').textContent = r < 1 ? 'Dry' : r < 3 ? 'Light rain' : r < 10 ? 'Rain' : r < 45 ? 'Heavy rain' : 'A cloudburst'; $('#r1').textContent = n(a); $('#r2').textContent = n(b); $('#b1').style.width = a + '%'; $('#b2').style.width = b + '%'; return [a, b]; }
// ---- against panels
export function compare() {
  const A = '#a08cff', G = '#f0b06a', l = D.land_W_per_m2, box = (h, rows, max, unit, note) => `<div><h3>${h}</h3><dl>${rows.map(([n, v, c, s]) => `<div class="row"><dt>${n}</dt><dd><i style="width:calc(${Math.max(.6, v / max * 100)}% * .62);background:${c}"></i>${s ?? f(v, v < 20 ? 1 : 0)} ${unit}</dd></div>`).join('')}</dl><p class="fine">${note}</p></div>`;
  $('#cmp').innerHTML = box('For one dollar', [['Space, plan of NASA today', 1.6, A], ['Panels and battery, Las Vegas', 9.6, G], ['Panels and battery, sunny lands', 13.8, G, '12 to 15'], ['Space, if everything goes right by 2050', 25, A]], 25, 'kWh', 'By 2050 panels and wind should give 20 to 50 kWh for a dollar.')
    + box('From one square metre of land', [['Space, field of NASA', l.nasa_field, A], ['Space, same field in Belgium', l.belgium_field, A], ['Space, British study', l.uk_study, A], ['Panels', l['fixed, USA median'], G, '10 to 14'], ['Our own weak field', l.ours, A, '0.8']], 72, 'W', 'Mean of the whole year, day and night.')
    + box('Climate cost of 1 kWh', [['Space, NASA, two designs', 33, A, '26 to 40'], ['Space, British study', 23.6, A, '24'], ['Panels', 45, G, '8 to 83'], ['Coal', 900, '#8b8591', '750 to 1,100']], 1000, 'g', 'CO₂ for building, launching and running. Rocket fuel is less than a thousandth of the energy that comes back.');
}
// ---- how many wheels
export function wheels(k) {
  const n = k === 'wheel' ? 1 : D.space.wheels_for_20MW_on_Earth[k], cv = $('#wheels'), g = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight, p = Math.min(2, devicePixelRatio || 1); if (!W) return n; cv.width = W * p; cv.height = H * p; g.scale(p, p); const s = n === 1 ? Math.min(150, H * .8) : Math.floor(Math.sqrt(W * H / n * .93)), per = Math.floor(W / s); g.strokeStyle = '#f0b06a'; for (let i = 0; i < n; i++) { const x = n === 1 ? s * .6 : (i % per + .5) * s, y = n === 1 ? H / 2 : (Math.floor(i / per) + .5) * s, r = s * .40; g.lineWidth = n === 1 ? 2 : 1.1; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.lineWidth = n === 1 ? 1 : .6; g.beginPath(); const m = n === 1 ? 24 : 6; for (let j = 0; j < m; j++) { g.moveTo(x, y); g.lineTo(x + r * Math.cos(j * 2 * Math.PI / m), y + r * Math.sin(j * 2 * Math.PI / m)); } g.stroke(); }
  $('#wn').textContent = n; $('#wt').textContent = n === 1 ? 'wheel is enough' : 'wheels for the same work'; return n;
}
// ---- ideas
const IDEAS = [
  ['no', 'Fill the hole in the middle', '57 of 100', 'There is no hole. The inner quarter of the land already makes more than half of the catch. This was the first question, and it led us to the next idea.'],
  ['yes', 'Put panels under the net', '+8 to 10 W on each m²', 'The net lets about three quarters of the light through. Panels below it would add about 13% to a strong published field. Under our own weak net they would give 12 times what the net gives.'],
  ['yes', 'Use the power in space', '200 times more', 'A wheel runs 20 megawatts of machines on the spot, or 0.1 megawatt on Earth. This is the best idea on the list.'],
  ['yes', 'Skip the long road', '13 instead of 0.09', 'A station near the Earth catches its own sunlight. It loses about 150 times less than a wheel far away. So the wheels should not make power for the Earth.'],
  ['no', 'Catch every last bit', '4 × land for 6% more', 'Outside the main spot the wave is so thin that a net never earns back what it cost.'],
  ['no', 'Cool the receivers', '260 to 1', 'Cold diodes lose a little less. But the Sun puts about 200 watts of heat on each square metre, and our net gives 0.8. The cooling would eat everything.'],
  ['no', 'Use the heat of the net', 'under 1 W of 180', 'Even in the middle of a strong field the net gets only about 3 °C warmer than the air. The best possible engine would win half a watt.'],
  ['no', 'Use the heat of the wheel', '8% at the very most', 'A perfect engine could add 8 units of 100. A real one adds less, and it needs a cold side, pipes and pumps. It weighs more than new cells with the same power.'],
  ['no', 'Send power only at dark hours', '33 times dearer', 'Panels and a battery already cover 97% of the hours in Las Vegas. A station that only fills the rest works 260 hours a year, and must be paid all year.'],
  ['yes', 'Follow the winter', '5 times less sun', 'In Belgium December has a fifth of the normal sunlight, and the sky gives the same as in June. Here a field is worth the most. It still costs more than wind.'],
  ['no', 'Send sunlight down with a mirror', '333 km wide', 'The Sun is a disc and not a point. From 36,000 km up, any flat mirror makes a spot at least 333 km wide. A mirror as big as our station would add 0.005 watts on a square metre.'],
  ['no', 'Bring full batteries down', '64 times too heavy', 'One kilogram of battery holds a quarter of a kilowatt-hour. Lifting that kilogram takes at least 16.']];
export function ideas(k) { $('#ideaList').innerHTML = IDEAS.filter(i => k === 'all' || i[0] === k).map(([c, h, n, t]) => `<li class="${c}"><h3>${h}</h3><span class="tag">${c === 'yes' ? 'Helps' : 'Failed'}</span><p class="num">${n}</p><p>${t}</p></li>`).join(''); }
export const PLACES = Object.keys(D.places);
