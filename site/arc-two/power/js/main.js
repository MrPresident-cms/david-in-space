import { flow } from './flow.js';
import { beam } from './beam.js';
import * as P from './parts.js';
const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const val = n => $(`input[name="${n}"]:checked`)?.value, on = (n, f) => all(`input[name="${n}"]`).forEach(i => i.addEventListener('change', () => f(i.value))), fill = r => r.style.setProperty('--v', (r.value - r.min) / (r.max - r.min) * 100 + '%');
// opening
const F = flow($('#flow'), $('#marks'), calm), pause = $('#pause'); let playing = !calm;
const setPlay = p => { playing = p; F.play(p); pause.textContent = p ? 'Pause' : 'Play'; }; setPlay(playing); pause.removeAttribute('aria-pressed'); pause.onclick = () => setPlay(!playing);
on('route', v => { $('#say').textContent = F.route(v); const o = $(`input[name="route2"][value="${v}"]`); o.checked = true; chain(); });
// donut
const B = beam($('#beam'), $('#curve')), size = $('#size'), faint = $('#faint');
const spot = () => { const r = +size.value, q = B(r, faint.checked), e = q.edge; fill(size); size.setAttribute('aria-valuetext', `${2 * r} kilometres across`); $('#sizeOut').textContent = `${2 * r} km across`; $('#got').textContent = `${Math.round(q.share * 100)} of 100`; $('#land').textContent = `${q.land < 10 ? q.land.toFixed(1) : Math.round(q.land)} km²`;
  const w = e >= 9.95 ? Math.round(e) : e >= .1 ? e.toFixed(1) : 'less than 0.1'; $('#edge').textContent = `At the edge one square metre gets ${w} watts. ${e > 30 ? 'The land outside is still worth a lot. Make the field bigger.' : e >= 9 ? 'This is where the plan of 1978 stops. A bit further out, solar panels would give more from the same land.' : e >= 1 ? 'Panels on this land would give more than the net, about 10 to 14 watts all year round.' : 'So thin that a net there would never pay for itself.'}`; };
size.oninput = spot; faint.onchange = spot; spot(); document.fonts?.ready.then(spot);
// chain
const chain = () => P.chain(val('route2'), val('ring')); on('route2', chain); on('ring', chain); chain();
// one place for the field and for the day
all('.place').forEach((b, k) => b.insertAdjacentHTML('beforeend', P.PLACES.map(p => `<label><input type="radio" name="place${k}" value="${p}" ${p === (k ? 'Belgium' : 'Kourou') ? 'checked' : ''}><span>${p}</span></label>`).join('')));
on('place0', P.field); P.field('Kourou'); const day = () => P.day(val('place1'), val('season')); on('place1', day); on('season', day); day();
const rain = $('#rain'); rain.oninput = () => { fill(rain); P.rain(+rain.value); }; rain.oninput();
P.compare(); on('where', P.wheels); P.wheels('wheel'); on('filter', P.ideas); P.ideas('all');
let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; day(); P.field(val('place0')); P.wheels(val('where')); } });
const links = all('header nav a'), io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }), { rootMargin: '-45% 0px -50% 0px' }); all('section[id]').forEach(s => io.observe(s));
window.power = { still: F.still, rain: P.rain };
