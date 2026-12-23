// "Design your own collector": the page part. The calculation itself is in sizemodel.js.
import { design, PRESET as SETS, LIMIT } from './sizemodel.js';
// The plan of today is the design of the book (Rev F): 205 m, one on each New Glenn 9x4, thrown straight away from the Earth.
const PRESET = { ...SETS, today: { ...SETS.best, width: 205, body: 'wide' } };
const C = { red: '#ff7a5c', amber: '#f2c14e', good: '#5fd39a', ink: '#e8ecf8', dim: '#8fa0d6', bg: '#0b1330' };
const IDEA = 'https://github.com/MrPresident-cms/david-in-space/issues/new?template=1-idea.yml';
const PICK = {
  ride: ['The ride', [['slow', 'Slow climb from 2,000 km'], ['direct', 'Straight away from the Earth']]],
  body: ['Folded package', [['wide', 'About 6 m wide'], ['narrow', 'Narrow, 4.6 m']]],
  job: ['What does it do with the power?', [['laser', 'Laser to a relay'], ['board', 'Use it on board'], ['panel', 'Be a relay piece']]],
  cooling: ['Cooling of the lasers', [['drawn', '42 panels, water'], ['p38', '38 thick panels'], ['p53', '53 thin, boiling liquid']]],
  arms: ['Engine arms', [['free', 'Turn freely'], ['oneway', 'Push one way, craft leans']]],
  gas: ['The last argon', [['drawn', 'Two cold balls'], ['bottles', 'One empty ball, four bottles']]],
  dots: ['Hard dots between the film layers', [[false, 'No'], [true, 'Yes']]],
  stack: ['On one rocket', [['1', 'One'], ['2', 'Two, stacked'], ['2t', 'Two, upper one in a tube']]] };
const SLIDE = { width: ['Film, width', 10, 300, 1, v => v + ' m'], sheet: ['Plastic sheet, thickness', 6, 25, .5, v => v + ' micrometres'], share: ['Light used at the start', 5, 100, 5, v => v + '%'], reserve: ['Spare weight we keep', 0, 30, 5, v => v + '%'] };
const n0 = x => Math.round(x), n1 = x => x < 9.95 ? (Math.round(x * 10) / 10).toFixed(1) : String(Math.round(x)), to = (a, b) => a === b ? a : `${a} to ${b}`, span = (r, f = n0) => to(f(r[0]), f(r[r.length - 1]));
const SHORT = { lift: 'weight', roll: 'roll', sway: 'sway', plate: 'hot lasers', film: 'hot film', stack: 'panels', arms: 'engine arms', gas: 'argon', stick: 'sticking film', boom: 'booms', narrow: 'package' };
const kw = m => m >= .95 ? `${n1(m)} MW` : m * 1e3 >= 95 ? `${n0(m * 100) * 10} kW` : `${m * 1e3 >= 9.5 ? n0(m * 1e3) : (m * 1e3).toFixed(1)} kW`;
const years = h => h[1] < .05 ? 'nothing left' : `lasts ${span(h.map(x => Math.min(x, 60)))} years`;
/** the results as [name, value] in plain words */
export function words(o) {
  const I = o.input, p = o.power, laser = I.job === 'laser', panel = I.job === 'panel';
  return [
    laser ? ['Power at the socket on Earth', `${kw(p.grid[0])} to ${kw(p.grid[2])}`] : panel ? ['Power at the socket, if 16 fly together', `about ${kw(p.near)} from this one`] : ['Power used on board', kw(p.board)],
    ['Package on the rocket', `${span(o.packs)} t of ${n1(o.cap)} t`], ...(o.straight ? [['Width of the package', `${o.wide.toFixed(1)} m, ${o.free} m is free`]] : []),
    ...(laser ? [['Plate under the lasers', `${span(o.plate)} °C, goal 120`]] : []),
    [panel ? 'Arrives near the Earth' : 'Arrives', `on day ${span(o.arrive)}`],
    ['One collector, empty', `${span(o.dry, n1)} t`], ['With spare weight and argon', `${n1(o.wet)} t`],
    ['Argon left at the end', `${n0(o.argonLeft[1] * 1e3 / 10) * 10} kg, ${years(o.holdYears)}`],
    ['Days of push', `${span(o.days)}`],
    ['Film', `${o.film[1].toFixed(0)} °C${laser ? `, above the wings ${n0(o.hot)} °C` : ''}`],
    ['Sway on the rocket', `${o.sway[0] > 24 ? 'over 24' : span(o.sway, n1)} times a second, needs ${o.hz}`],
    ['Pull on each boom', `${span(o.pull)} N, motor gives 40`],
    ['Film in its roll', `${o.roll.toFixed(2)} m across, 1.32 fits`]];
}
export function copyText(o) {
  const I = o.input, lab = k => PICK[k][1].find(x => x[0] === I[k])[1], reds = o.flags.filter(f => f.level === 'red'), am = o.flags.filter(f => f.level === 'amber');
  return ['### My collector', `Result: ${reds.length ? `${reds.length} thing${reds.length > 1 ? 's' : ''} fail${reds.length > 1 ? '' : 's'}` : 'no red flag, closes on paper'}`, '', '**What I chose**', ...Object.entries(SLIDE).map(([k, s]) => `- ${s[0]}: ${s[4](k === 'share' || k === 'reserve' ? n0(I[k] * 100) : I[k])}`), ...Object.keys(PICK).map(k => `- ${PICK[k][0].replace('?', '')}: ${lab(k)}`), '', '**What the model says**', ...words(o).map(r => `- ${r[0]}: ${r[1]}`), `- Rocket: ${o.rocket}`, '', '**Red flags**', ...(reds.length ? reds.map(f => '- ' + f.text) : ['- none']), '', '**Careful**', ...(am.length ? am.map(f => '- ' + f.text) : ['- none']), '', '**My idea**', '(write here what you would change, and why)', '', 'Made with "Design your own" on Arc One, model of 23 December 2026. Calculated, not tested.'].join('\n');
}
function draw(cv, o) {
  const w = cv.clientWidth; if (!w) return; const h = Math.round(w < 460 ? w * .76 : w * .66), d = Math.min(2, devicePixelRatio || 1), g = cv.getContext('2d'); cv.style.setProperty('aspect-ratio', `${w}/${h}`, 'important'); cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
  const I = o.input, W = I.width, has = id => o.flags.find(f => f.id === id)?.level, col = (...ids) => ids.some(i => has(i) === 'red') ? C.red : ids.some(i => has(i) === 'amber') ? C.amber : C.good, fs = w < 460 ? 12 : 14, txt = (t, x, y, c = C.ink, a = 'left') => { g.fillStyle = c; g.textAlign = a; g.font = `600 ${fs}px "Saira Semi Condensed",sans-serif`; g.fillText(t, x, y); };
  g.fillStyle = C.bg; g.fillRect(0, 0, w, h);
  const split = w * (w < 460 ? .66 : .7), pad = 12, big = W >= 35, rw = big ? 68 : 1.2, gap = big ? 12 : 1, s = Math.min((split - 2 * pad) / (W + gap + rw), (h - 66) / Math.max(W, big ? 105 : 1.8)), x0 = pad + (split - 2 * pad - (W + gap + rw) * s) / 2, y1 = h - 30, F = W * s, cx = x0 + F / 2, cy = y1 - F / 2;
  // film with its cells, booms, cooling wings and laser frame, all to scale
  g.fillStyle = has('film') === 'red' ? '#5a2f55' : '#2a4aa0'; g.fillRect(x0, y1 - F, F, F); g.strokeStyle = '#ffffff1c'; g.lineWidth = 1; const step = F / Math.max(4, Math.min(24, Math.round(W / 10))); g.beginPath(); for (let i = step; i < F - 1; i += step) { g.moveTo(x0 + i, y1 - F); g.lineTo(x0 + i, y1); g.moveTo(x0, y1 - i); g.lineTo(x0 + F, y1 - i); } g.stroke();
  g.strokeStyle = has('stick') || has('boom') ? col('stick', 'boom') : '#c9d3f5'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, y1 - F); g.lineTo(x0 + F, y1); g.moveTo(x0 + F, y1 - F); g.lineTo(x0, y1); g.stroke();
  if (o.panels) { const L = (o.wing + 2) * s, t = Math.max(1.6, s * .5), a = 1.25 * s < 2 ? 2 : 1.25 * s; g.fillStyle = col('plate', 'stack') === C.good ? '#fff' : col('plate', 'stack'); for (const q of [-a, a]) { g.fillRect(cx - L, cy + q - t / 2, 2 * L, t); g.fillRect(cx + q - t / 2, cy - L, t, 2 * L); } }
  if (I.job === 'laser') { const r = Math.max(4, 2 * s); g.fillStyle = has('plate') ? col('plate') : '#ffe09a'; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(cx + r * Math.cos(i * Math.PI / 3), cy + r * Math.sin(i * Math.PI / 3)); g.fill(); g.strokeStyle = C.bg; g.lineWidth = 1; g.stroke(); }
  txt(`${W} m`, cx, y1 + 19, C.ink, 'center');
  const X = x0 + F + gap * s;
  if (big) { const a = 68 * s, b = 105 * s; g.fillStyle = '#2f7d54'; g.fillRect(X, y1 - b, a, b); g.strokeStyle = '#ffffffb0'; g.lineWidth = 1; g.strokeRect(X + 1.5, y1 - b + 1.5, a - 3, b - 3); g.beginPath(); g.moveTo(X + 1.5, y1 - b / 2); g.lineTo(X + a - 1.5, y1 - b / 2); g.moveTo(X + a / 2 + 9.15 * s, y1 - b / 2); g.arc(X + a / 2, y1 - b / 2, 9.15 * s, 0, 7); g.stroke(); txt('football', X + a / 2, y1 + 19, C.dim, 'center'); }
  else { const H = 1.8 * s, m = X + .6 * s; g.fillStyle = C.ink; g.beginPath(); g.arc(m, y1 - H * .92, H * .085, 0, 7); g.fill(); g.fillRect(m - H * .11, y1 - H * .82, H * .22, H * .4); g.fillRect(m - H * .1, y1 - H * .44, H * .085, H * .44); g.fillRect(m + H * .015, y1 - H * .44, H * .085, H * .44); txt('1.8 m', m, y1 + 19, C.dim, 'center'); }
  if (o.panels && F > 70) txt(F > 150 ? `cooling wings ${n0(o.wing)} m` : `wings ${n0(o.wing)} m`, x0 + 6, y1 - F - 7, C.dim); else txt(big ? 'All to scale' : 'To scale', x0, y1 - F - 7, C.dim);
  // nose cone with the package inside, own scale
  const R = split + (w - split - pad) / 2, small = o.cap === LIMIT.small, D = o.straight ? (o.free < 5 ? 5.2 : o.free < 7 ? 7 : o.free + .8) : small ? 5.2 : o.cap === LIMIT.ring ? 7 : 8.7, tot = o.straight ? (o.free < 5 ? 13 : I.stack === '1' ? 17 : 20) : small ? 11 : I.stack === '1' ? 17 : 20, k = Math.min((w - split - 2 * pad) / D, (h - 78) / tot), yb = h - 48, c = col('lift', 'sway', 'roll', 'narrow'), hw = D * k / 2;
  g.strokeStyle = c; g.lineWidth = 2.5; g.fillStyle = c + '1c'; g.beginPath(); g.moveTo(R - hw, yb); g.lineTo(R - hw, yb - tot * k * .55); g.quadraticCurveTo(R - hw * .9, yb - tot * k * .9, R, yb - tot * k); g.quadraticCurveTo(R + hw * .9, yb - tot * k * .9, R + hw, yb - tot * k * .55); g.lineTo(R + hw, yb); g.closePath(); g.fill(); g.stroke();
  const f = Math.min(1, .35 + .65 * W / 245), pw = Math.min(o.straight ? o.wide : 6.2 * f, D * .9) * k, ph = (o.straight && I.body === 'narrow' ? 8 : 4.9) * (.45 + .55 * f) * k, tube = I.stack === '2t', st = tube || o.straight ? .5 : 3.2 * f; let y = yb - 3; g.fillStyle = '#7f8fc4'; g.fillRect(R - pw * .33, y - st * k, pw * .66, st * k); y -= st * k;
  for (let i = 0; i < (I.stack === '1' ? 1 : 2); i++) { g.fillStyle = c; g.globalAlpha = .85; g.fillRect(R - pw / 2, y - ph + 2, pw, ph - 3); g.globalAlpha = 1; g.fillStyle = C.bg; g.fillRect(R - pw * .22, y - ph + 2, 1.5, ph - 3); g.fillRect(R + pw * .22, y - ph + 2, 1.5, ph - 3); if (tube && !i) { g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeRect(R - pw / 2 - 3, y - ph - 1, pw + 6, ph + 2); } y -= ph + 2; }
  txt(`${n0(o.pack)} t`, R, h - 26, c, 'center'); txt(`${n1(o.cap)} t is the most`, R, h - 9, C.dim, 'center');
}
const CSS = `.sz .hlc label{margin:2px 0}.sz .hlc input[type=range]{height:44px;margin:0}#sheet .sz .mseg{margin:0 0 12px}#sheet .sz .mseg button{padding:4px 6px;line-height:1.2;font-size:15px}#sheet .sz .mlab{margin:0 0 5px}.sz .hls{min-height:0;font-size:19px}.sz .szf{list-style:none;margin:10px 0 0;padding:0}.sz .szf li{margin:0;padding:9px 0 9px 26px;position:relative;border-bottom:1px solid var(--rule);line-height:1.4}.sz .szf li::before{content:"";position:absolute;left:2px;top:15px;width:12px;height:12px;border-radius:50%;background:${C.amber};box-shadow:0 0 0 1px #0004}.sz .szf li.red::before{background:#d8341a;border-radius:2px}.sz .szf small{display:block;font-size:14px;opacity:.85}#sheet .sz .hlb{margin:0 0 14px}.szr{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr));gap:12px 18px;margin:4px 0 18px}.szr dt{font-size:14px;opacity:.85}.szr dd{margin:0;font-weight:600;font-size:18px;line-height:1.3}#sheet .szw td:last-child,#sheet .szw th:last-child{text-align:right}.szc textarea{width:100%;height:190px;font:14px/1.45 ui-monospace,Consolas,monospace;padding:10px;border:1px solid var(--ink);border-radius:4px;box-sizing:border-box;background:var(--wash);color:var(--ink)}.szc a{display:inline-flex;align-items:center;min-height:44px}.sz [hidden],.szc[hidden]{display:none}
@media(max-width:760px) and (min-height:700px){.sz .hlv>.szp{position:sticky}.sz .hlv{display:contents}.sz .szp{position:sticky;top:-19px;z-index:1;order:-2;background:var(--paper);padding:6px 0 4px;box-shadow:0 8px 8px -8px #11151f30}.sz .hls{order:-1}.sz .hlc{order:1}.sz .szn{order:2}.hl.sz{gap:10px}#sheet .sz .hls{margin:4px 0!important;font-size:16px}}`;
export function mountSize(box) {
  const s = { ...PRESET.today }; let o;
  const seg = k => `<p class="mlab" id="sz-${k}">${PICK[k][0]}</p><div class="mseg" role="group" aria-labelledby="sz-${k}">${PICK[k][1].map(([v, t]) => `<button type="button" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div>`, sl = k => `<label><span>${SLIDE[k][0]}</span><output data-o="${k}"></output><input type="range" data-s="${k}" min="${SLIDE[k][1]}" max="${SLIDE[k][2]}" step="${SLIDE[k][3]}"></label>`;
  box.innerHTML = `<style>${CSS}</style><div class="hl ml sz"><div class="hlv"><div class="szp"><canvas role="img"></canvas><p class="hls" role="status"></p></div><div class="szn"><ul class="szf"></ul></div></div><div class="hlc"><div class="hlb" role="group" aria-label="Ready designs"><button type="button" data-p="today">Plan of today, 205 m</button><button type="button" data-p="best">For a Falcon Heavy, 175 m</button><button type="button" data-p="drawn">Old drawing, 245 m</button><button type="button" data-p="sail">A small one, 49 m</button></div>${sl('width')}${seg('ride')}${seg('job')}${sl('share')}${seg('cooling')}${seg('arms')}${seg('gas')}${seg('dots')}${seg('stack')}${seg('body')}${sl('sheet')}${sl('reserve')}</div></div>
  <h4>What comes out</h4><dl class="szr"></dl><div class="hlb"><button type="button" class="mgo" data-a="copy">Copy my design</button></div><div class="szc" hidden><p role="status"></p><textarea readonly aria-label="Your design as text"></textarea><a href="${IDEA}" target="_blank" rel="noopener">Open a new idea on GitHub and paste it there</a></div><details class="szd"><summary>Weight, part by part</summary><div class="scroll"></div></details>`;
  const cv = box.querySelector('canvas'), $ = q => box.querySelector(q);
  const same = (a, b) => Object.keys(PRESET.drawn).every(k => a[k] === b[k]);
  const run = () => { o = design(s); const reds = o.flags.filter(f => f.level === 'red'), am = o.flags.filter(f => f.level === 'amber'), off = s.job !== 'laser';
    for (const k in SLIDE) { const v = k === 'share' || k === 'reserve' ? n0(s[k] * 100) : s[k], e = $(`[data-s=${k}]`); if (+e.value !== v) e.value = v; $(`[data-o=${k}]`).textContent = SLIDE[k][4](v); e.setAttribute('aria-valuetext', SLIDE[k][4](v)); }
    box.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', String(s[b.dataset.k]) === b.dataset.v)); box.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', same(s, PRESET[b.dataset.p])));
    $('[data-s=share]').closest('label').firstChild.textContent = s.job === 'board' ? 'Power used at the start' : SLIDE.share[0]; $('[data-s=share]').disabled = s.job === 'panel'; $('[data-s=sheet]').disabled = s.job === 'panel'; for (const [k, no] of [['cooling', off], ['ride', s.job === 'panel'], ['arms', o.straight], ['gas', o.straight], ['body', !o.straight]]) box.querySelectorAll(`[data-k=${k}]`).forEach(b => { b.disabled = no; b.style.opacity = no ? .45 : 1; });
    $('.hls').textContent = reds.length ? `${reds.length} thing${reds.length > 1 ? 's' : ''} fail${reds.length > 1 ? '' : 's'}: ${reds.map(f => SHORT[f.id]).join(', ')}.` : `No red flag. It closes on paper${am.length ? `, with ${am.length} warning${am.length > 1 ? 's' : ''}` : ''}.`;
    $('.szf').innerHTML = [...reds, ...am].map(f => `<li class="${f.level}"><span class="sr">${f.level === 'red' ? 'Fails: ' : 'Warning: '}</span>${f.text}${f.fix ? `<small>Try: ${f.fix}</small>` : ''}</li>`).join('');
    const r = words(o); $('.szr').innerHTML = r.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    $('.szd .scroll').innerHTML = `<table class="szw"><thead><tr><th>Part</th><th>Weight</th></tr></thead><tbody>${o.groups.map(x => `<tr><td>${x.name}</td><td>${x.hi < .95 ? to(...[x.lo, x.hi].map(v => v < .0095 ? (v * 1e3).toFixed(0) : n0(v * 100) * 10)) + ' kg' : to(...[x.lo, x.hi].map(v => v.toFixed(1))) + ' t'}</td></tr>`).join('')}<tr><td><b>All together, empty</b></td><td><b>${span(o.dry, n1)} t</b></td></tr></tbody></table><p>The rocket is ${o.rocket}.${s.width === 245 && s.job === 'laser' ? ' The old design book counted only 12.3 t for this empty collector.' : ''}</p>`;
    cv.setAttribute('aria-label', `Film of ${s.width} m beside ${s.width >= 35 ? 'a football field' : 'a person'}, and the package of ${n0(o.pack)} t in the nose cone. ${reds.length ? 'It does not close.' : 'It closes on paper.'}`); if (!$('.szc').hidden) $('.szc').hidden = true; draw(cv, o); };
  box.addEventListener('input', e => { const k = e.target.dataset.s; if (!k) return; s[k] = k === 'share' || k === 'reserve' ? +e.target.value / 100 : +e.target.value; run(); });
  box.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.k) { s[b.dataset.k] = b.dataset.k === 'dots' ? b.dataset.v === 'true' : b.dataset.v; run(); }
    else if (b.dataset.p) { Object.assign(s, PRESET[b.dataset.p]); run(); }
    else if (b.dataset.a === 'copy') { const t = copyText(o), c = $('.szc'), a = c.querySelector('textarea'); a.value = t; c.hidden = false; let ok = true; try { await navigator.clipboard.writeText(t); } catch { a.focus(); a.select(); ok = false; try { ok = document.execCommand('copy'); } catch { /* the text stays marked */ } } c.querySelector('p').textContent = ok ? 'Copied. Paste it into a new idea and write what you would change.' : 'The text is marked. Copy it with your keyboard.'; } });
  new ResizeObserver(() => o && draw(cv, o)).observe(cv); run();
}
