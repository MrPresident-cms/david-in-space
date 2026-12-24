/* The scroll film. No libraries.
   frames-7c33f448/manifest.js tells which pictures exist, frames-7c33f448/*.bin hold them (WebP pictures one after the other, coarse ones first).
   The reader's scroll position is turned into a place in the film; a critically damped spring follows it, and the nearest picture is drawn. */
(() => {
'use strict';
const root = document.documentElement, D = window.STORY, $ = (q, e = document) => [...e.querySelectorAll(q)];
if (!root.classList.contains('film')) return;
if (!D) { root.classList.remove('film'); return; }
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ease = x => (x = clamp(x), x * x * (3 - 2 * x)), mix = (a, b, t) => a + (b - a) * t;
const cv = document.getElementById('view'), cx = cv.getContext('2d', { alpha: false }), NIGHT = '#040306';
const net = navigator.connection || {}, slow = !!net.saveData || /(^|-)[23]g$/.test(net.effectiveType || ''), modest = net.downlink < 2.5 || navigator.deviceMemory <= 2;

/* ---------- the film: scenes, pictures, chapters ---------- */
const scenes = D.scenes; let N = 0;
scenes.forEach((s, i) => { s.i = i; s.at = N; N += s.n; s.order = []; for (const [st, off] of [[8, 0], [8, 4], [4, 2], [2, 1]]) for (let k = off; k < s.n; k += st) s.order.push(k); });
const byId = Object.fromEntries(scenes.map(s => [s.id, s])), owner = new Uint8Array(N); scenes.forEach(s => owner.fill(s.i, s.at, s.at + s.n));
const chapters = $('main section').map((el, i) => ({ el, i, say: el.querySelector('.say'), shade: +el.dataset.shade || 0, side: /\br[ml]\b/.test(el.querySelector('.say').className) ? -1 : 1, tab: $('#tabs a')[i], scenes: el.dataset.scenes.split(' ').map(q => byId[q]) }));
let H = 0, vw = 0, vh = 0, total = 0, portrait = false, low = false, set = '';
/* a scene can rest: hold = [u, length, model]. The film stands still there for a while and a live model can be turned */
const place = q => { const [id, u] = q.split(':'), s = byId[id], o = s.hold; return s.y + s.run * u + (o && (u > o[0] || u >= 1) ? s.rest : 0); };
const inside = (s, y) => { const o = s.hold, d = y - s.y; if (!o) return d / s.run; const a = o[0] * s.run; return d < a ? d / s.run : d < a + s.rest ? o[0] : (d - s.rest) / s.run; };
function layout() {
  const probe = document.getElementById('screen').getBoundingClientRect(), keep = total ? scrollY / total : 0, first = !total, oldW = vw;
  vw = probe.width; vh = probe.height; H = vh; portrait = vw / vh < 1; low = !portrait && innerHeight < 520; far = clamp((vw / vh - 1.8) / .35); total = 0;
  for (const s of scenes) { s.y = total; s.run = s.vh / 100 * H; s.rest = s.hold ? s.hold[1] / 100 * H : 0; s.h = s.run + s.rest; total += s.h; }
  chapters.forEach((c, i) => {
    c.y0 = c.scenes[0].y; const l = c.scenes.at(-1); c.y1 = l.y + l.h; c.el.style.height = (c.y1 - c.y0 + (i === chapters.length - 1 ? innerHeight : 0)) + 'px';
    [c.t0, c.t1] = c.el.dataset.text.split(' ').map(place); c.go = place(c.el.dataset.at);
  });
  const dpr = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(8.3e6 / (vw * vh)))), w = Math.round(vw * dpr), h = Math.round(vh * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; grain(dpr);
  /* three sizes: t phones, w slow lines and phones lying down (every 2nd picture), x all other windows, in the full size of the clips */
  const want = vw < 700 && portrait ? 't' : slow || modest || low ? 'w' : 'x'; if (want !== set && !(set === 'x' && want === 'w')) { hold(); set = want; scenes.forEach(drop); now = -1; }
  if (!first && oldW !== vw) { scrollTo(0, keep * total); ys = scrollY; }
  dirty = true; wake();
}

/* fine film grain, made here, one grain = one pixel of the screen. The clips have theirs taken out: it is lighter to send, and grain that is not stretched looks sharp. It moves (css). */
let grained = 0;
function grain(dpr) {
  if (grained === dpr) return; grained = dpr; const n = 256, g = document.createElement('canvas'); g.width = g.height = n; const q = g.getContext('2d'), d = q.createImageData(n, n), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const z = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5, v = z > 0 ? 255 : 0; a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = Math.abs(z) * (z > 0 ? 13 : 24); }
  q.putImageData(d, 0, 0); const b = document.querySelector('#grain b').style; b.backgroundImage = `url(${g.toDataURL()})`; b.backgroundSize = n / dpr + 'px';
}

/* ---------- loading: the scene in view first, neighbours next, far ones are given back ---------- */
const blobs = new Array(N), maps = new Map(), busy = new Set(); let moved = false;
const step = () => slow ? 4 : 1;                                  // slow line: every 4th picture
function drop(s) { s.ctl?.abort(); s.ctl = null; s.done = s.wait = false; for (let g = s.at; g < s.at + s.n; g++) { blobs[g] = null; maps.get(g)?.close(); maps.delete(g); } }
async function load(s) {
  const [name, sizes] = s[set], my = s.ctl = new AbortController(), most = Math.min(Math.ceil(s.n / step()), sizes.length);
  try {
    const r = await fetch('frames-7c33f448/' + name, { signal: my.signal, headers: most < sizes.length ? { Range: `bytes=0-${sizes.slice(0, most).reduce((a, b) => a + b) - 1}` } : {} }); if (!r.ok) throw Error(r.status);
    const rd = r.body.getReader(); let have = [], len = 0, k = 0;
    while (k < most) {
      const { done, value } = await rd.read(); if (done) break;
      have.push(value); len += value.length; if (len < sizes[k]) continue;
      let all = new Blob(have), at = 0; while (k < most && len - at >= sizes[k]) { blobs[s.at + s.order[k]] = all.slice(at, at += sizes[k], 'image/webp'); k++; }
      have = [all.slice(at)]; len -= at; decode();
    }
    if (k >= most) { s.done = true; if (most < sizes.length) my.abort(); } else throw Error('short');
  } catch (e) { if (!s.done && s.ctl === my) { s.wait = true; setTimeout(() => { s.wait = false; plan(); }, 3000); } }
  if (s.ctl === my) s.ctl = null; plan();
}
let now = -1, dir = 1;
function plan() {
  const c = owner[Math.round(clamp(pos, 0, N - 1))], list = [c]; if (moved) list.push(c + dir, c - dir, c + 2 * dir); else if (scenes[c].done && !slow && !modest) list.push(c + 1);
  for (const s of scenes) if (Math.abs(s.i - c) > 3 && (s.ctl || s.done || s.wait)) drop(s);
  let open = scenes.filter(s => s.ctl).length;
  for (const i of list) { const s = scenes[i]; if (!s || s.done || s.wait || s.ctl) continue; if (open >= 2 && i !== c) break; open++; load(s); }
}

/* ---------- decoding: only the pictures round the present one stay unpacked ---------- */
const AHEAD = () => set === 't' ? 26 : set === 'x' ? 12 : 18, BACK = () => set === 't' ? 14 : set === 'x' ? 6 : 9, FAR = () => set === 'x' ? 32 : 60;
function near(g) { const d = (g - pos) * dir; return d >= 0 ? d <= AHEAD() : -d <= BACK(); }
const rough = g => { const s = scenes[owner[g]]; return (g - s.at) % 8 === 0 && Math.abs(g - pos) < FAR(); };
function decode() {
  for (const [g, m] of maps) if (!near(g) && !rough(g)) { m.close(); maps.delete(g); }
  while (busy.size < 3) {
    let best = -1, cost = 1e9; const a = Math.max(0, Math.floor(pos - 60)), b = Math.min(N - 1, Math.ceil(pos + 60));
    for (let g = a; g <= b; g++) { if (!blobs[g] || maps.has(g) || busy.has(g)) continue; const n = near(g); if (!n && !rough(g)) continue; const d = (g - pos) * dir, c = (d < 0 ? -d * 1.6 : d) + (n ? 0 : 40) - ((g - scenes[owner[g]].at) % 4 ? 0 : 3); if (c < cost) { cost = c; best = g; } }
    if (best < 0) return;
    const g = best, blob = blobs[g]; busy.add(g);
    createImageBitmap(blob).then(m => { busy.delete(g); if (blobs[g] !== blob) m.close(); else { maps.set(g, m); if (Math.abs(g - pos) < 9) { dirty = true; wake(); } } decode(); }, () => { busy.delete(g); blobs[g] = null; });
  }
}
function pick(g) { const s = scenes[owner[g]]; for (let d = 0; d < s.n; d++) { if (g - d >= s.at && maps.has(g - d)) return g - d; if (g + d < s.at + s.n && maps.has(g + d)) return g + d; } return -1; }

/* ---------- drawing ---------- */
function key(k, u, j = 1) { if (u <= k[0][0]) return k[0][j]; for (let i = 1; i < k.length; i++) if (u <= k[i][0]) return mix(k[i - 1][j], k[i][j], ease((u - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return k.at(-1)[j]; }
/* the eye point glides over a passage too: the last pictures of a scene already look where the next one will */
function focus(f) {
  const s = scenes[owner[Math.round(f)]], k = portrait ? 'tall' : 'wide', u = clamp((f - s.at) / (s.n - 1)); return key(s[k], u);
}
let got = 1, cut = 0, liveBox = document.getElementById('live3d'), words = 0, old = null, oldA = 0, shown = -1;
/* the picture is drawn a little larger than the screen, so it can move against the words and the dust */
const LARGE = 1.045; let rect = null;
function put(g, x, alpha) {
  const m = maps.get(g), W = cv.width, T = cv.height, h = portrait ? T * mix(1, set === 't' ? .69 : .72, words) : T, k = Math.max(W / m.width, h / m.height) * LARGE, w = m.width * k, t = m.height * k;
  /* it always covers the whole window: it steps aside for the words and follows the hand only as far as it reaches */
  const l0 = clamp(set === 't' ? (W - w) / 2 : W / 2 - x * w + aside * W, W - w, 0), t0 = (h - t) * .45, left = clamp(l0 - px * W * .022, W - w, 0), top = clamp(t0 - py * T * .016, h - t, 0);
  cx.globalAlpha = alpha; cx.drawImage(m, left, top, w, t); cx.globalAlpha = 1; rect = [l0, t0, w, t]; return h;
}
/* where the whole film picture lies on the screen, for the live models */
function filmRect(f) {
  const q = vw / cv.width; let [l, t, w, h] = rect.map(v => v * q); if (set === 't') { const s = scenes[owner[Math.round(f)]], u = s.u[Math.round(f) - s.at], x = key(s.tall, u), z = key(s.tall, u, 2), k = h / 544, x0 = clamp(x * 1280 - 200 / z, 0, 1280 - 400 / z); return { W: vw, H: vh, rect: { l: l - x0 * z * k, t: t + (544 - 544 * z) * .4 * k, w: 1280 * z * k, h: 544 * z * k } }; }
  return { W: vw, H: vh, rect: { l, t, w, h } };
}
function draw() {
  const f = clamp(pos, 0, N - 1), a = Math.floor(f), g = pick(a); if (g < 0) return false;
  const b = Math.min(a + 1, N - 1), x = focus(f); if (portrait && words > 0) { cx.fillStyle = NIGHT; cx.fillRect(0, 0, cv.width, cv.height); }
  let h = put(g, x, 1); const t = ease((f - a - .28) / .44);
  if (t > .01 && maps.has(b)) { if (g === a || t > .5) h = put(b, x, g === a ? t : 1); }
  if (portrait && words > 0) { const q = cx.createLinearGradient(0, h - cv.height * .2, 0, h + 1), A = Math.min(1, words * 2.5); q.addColorStop(0, '#04030600'); q.addColorStop(.55, `rgba(4,3,6,${.62 * A})`); q.addColorStop(1, `rgba(4,3,6,${A})`); cx.fillStyle = q; cx.fillRect(0, h - cv.height * .2, cv.width, cv.height * .2 + 2); cx.fillStyle = NIGHT; cx.fillRect(0, h, cv.width, cv.height - h); }
  if (portrait) { const c = words > .01 ? (h / cv.height * 100).toFixed(1) : 130; if (c !== cut) liveBox.style.setProperty('--cut', (cut = c) + '%'); }
  if (old && oldA > 0) { cx.globalAlpha = oldA; cx.drawImage(old, 0, 0, cv.width, cv.height); cx.globalAlpha = 1; }
  shown = g; return true;
}

/* ---------- words, tabs, live values ---------- */
const FADE = .24, tabs = $('#tabs a'), rail = document.getElementById('tabs'), shade = document.getElementById('shade'); let shadeNow = 0, shadeSide = 1, aside = 0, far = 0;   /* far: 0..1 on very wide screens, where the picture steps aside for the words */ let chapter = -1;
function strength(c, y) { const F = FADE * H, i = c.t0 <= 1 ? 1 : (y - c.t0) / F, o = c.t1 >= total - 1 ? 1 : (c.t1 - y) / F; return ease(Math.min(i, o)); }
function texts(y) {
  let most = 0, dark = 0, side = 0;
  for (const c of chapters) {
    const v = strength(c, y) * ease(got); if (v > most) most = v; const d = v * Math.max(c.shade, far > .02 ? .5 + .5 * far : 0); if (d > dark) { dark = d; shadeSide = c.side; } if (v > Math.abs(side)) side = v * c.side; if (v === 0 && c.v === 0) continue; c.v = v;
    const q = clamp((y - c.t0) / (c.t1 - c.t0)); c.say.style.opacity = v.toFixed(3); c.say.style.transform = `translate3d(${(-px * (portrait ? 5 : 15)).toFixed(1)}px,${((.5 - q) * (portrait ? 14 : 54) - py * 7).toFixed(1)}px,0)`; c.say.classList.toggle('on', v > .5);
  }
  if (dark !== shadeNow) { shade.style.opacity = shadeNow = dark; shade.style.transform = shadeSide < 0 ? 'scaleX(-1)' : ''; }
  aside = side * far * .17;
  let i = chapters.findIndex(c => y < c.y1 - 2); if (i < 0) i = chapters.length - 1;
  const c = chapters[i]; tabs[i].style.setProperty('--p', clamp((y - c.y0) / (c.y1 - c.y0)).toFixed(3));
  if (i !== chapter) { tabs.forEach((t, k) => { if (k !== i) t.style.setProperty('--p', 0); k === i ? t.setAttribute('aria-current', 'step') : t.removeAttribute('aria-current'); }); chapter = i; const t = tabs[i]; rail.scrollTo({ left: t.offsetLeft - (rail.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' }); }
  return most;
}
/* Values: measured or calculated ones from thermo/timeline and the section "How it would be built"; height and speed of the rocket are typical round ones. */
const two = x => +x.toPrecision(2), num = x => two(x).toLocaleString('en-GB', { maximumFractionDigits: 2 }), secs = t => { const s = Math.abs(Math.round(t)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const lg = (a, b, u) => Math.exp(mix(Math.log(a), Math.log(b), u)), AU = 150, RINGS = [[1, .02], [60, 1], [300, 5], [5000, 55]];
const sunny = d => [['Distance to the Sun', num(d) + ' million km', 'To the Sun'], ['Sunlight there', num((AU / d) ** 2) + ' × Earth’s', 'Sunlight'], ['Light from the Sun takes', d < 18 ? num(d / .3) + ' s' : num(d / 18) + ' min']];
const rocket = (t, h, v) => [[t < 0 ? 'Before launch' : 'Since launch', secs(t)], ['Height above the ground', (h < .05 ? 0 : h < 1 ? h.toFixed(1) : Math.round(h / 5) * 5) + ' km', 'Height'], ['Speed', (v < .05 ? 0 : v.toFixed(1)) + ' km/s']];
const wheel = w => [['Height above the ground', '1,500 km', 'Height'], ['Width of the wheel', num(w) + ' m', 'Width'], ['Speed', '7.1 km/s']];
const sail = d => [['Distance to the Sun', num(d) + ' million km', 'To the Sun'], ['Power it could make', Math.round(6.6 * (AU / d) ** 2) + ' MW', 'Power'], ['Push of the light', (.194 * (AU / d) ** 2).toFixed(1) + ' N']];
const ride = t => [['On the way', secs(t) + ' min'], ['Distance to the Earth', num(Math.max(65 - t * .3, .04)) + ' million km', 'To the Earth'], ['Speed', '300,000 km/s']];
const VALUES = {
  a01_sun: () => sunny(1), a02_dark: u => sunny(lg(1, 85, ease(u * 1.1))), a03_reveal: u => sunny(lg(85, 300, u)), a04_title: () => sunny(300),
  d01_pad: u => rocket(-10 + 9 * u, 0, 0), d02_fire: u => rocket(-1 + u, 0, 0), d03_lift: u => rocket(12 * u, .4 * u * u, .1 * u), d04_climb: u => rocket(mix(120, 155, u), mix(50, 75, u), mix(1.7, 2.3, u)), d05_fairing: u => rocket(mix(185, 215, u), mix(105, 125, u), mix(2.6, 2.9, u)),
  e01_a: () => wheel(3), e01_b: u => wheel(lg(3, 60, clamp(u * 1.3 - .3))), e02_a: u => wheel(lg(60, 200, u)), e02_b: () => wheel(200),
  f01_push: () => sail(150), f02_blinds: u => sail(mix(150, 110, u)), f03_ring: u => sail(mix(100, 85, ease(u * 1.6))),
  h01_send: () => ride(0), h02_ride: u => ride(40 * u), h03_rush: u => ride(mix(40, 216, u)), h04_time: () => ride(217),
  i01_station: () => [['Width of the station', '600 m', 'Station'], ['Height above the ground', '36,000 km', 'Height'], ['It sends', 'radio waves']],
  i02_kourou: () => [['Place', 'Kourou, French Guiana'], ['Size of the field', '9 km²', 'Field'], ['Middle of the beam', '4 W/m²']],
  i03_city: () => [['One field', '7 MW on average'], ['Enough for about', '17,000 homes', 'About'], ['Place', 'French Guiana']],
  k01_end: u => { const r = u < .3 ? 1 : lg(1, 5000, clamp((u - .3) / .65)); let i = 1; while (i < 3 && r > RINGS[i][0]) i++; const [a, b] = [RINGS[i - 1], RINGS[i]], p = lg(a[1], b[1], Math.log(r / a[0]) / Math.log(b[0] / a[0])); return [['Rings', num(Math.round(r))], ['Part of the sunlight they catch', p < 1 ? 'under 1 %' : Math.round(p) + ' %', 'Sunlight caught'], ['Distance to the Sun', '85 million km']]; } };
const live = document.getElementById('live'), cells = [0, 1, 2].map(() => { const s = document.createElement('span'), t = document.createTextNode(''), b = document.createElement('b'); s.append(t, b); live.append(s); return [t, b, '', '']; });
function values(f) { const s = scenes[owner[Math.round(f)]], v = VALUES[s.id](clamp((f - s.at) / (s.n - 1))); v.forEach(([l, x, k], i) => { const c = cells[i]; if (k && vw < 700) l = k; if (c[2] !== l) c[0].data = c[2] = l; if (c[3] !== x) c[1].textContent = c[3] = x; }); }

/* ---------- the visitor's hand: mouse, finger sideways, tilt of the phone ---------- */
let px = 0, py = 0, pvx = 0, pvy = 0, tx = 0, ty = 0, dragX = 0, finger = null;
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = clamp(e.clientX / innerWidth * 2 - 1, -1, 1); ty = clamp(e.clientY / innerHeight * 2 - 1, -1, 1); } else if (finger && e.pointerId === finger[0]) dragX = clamp(finger[2] - (e.clientX - finger[1]) / vw * 2.4, -1, 1); else return; wake(); }, { passive: true });
addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') finger = [e.pointerId, e.clientX, dragX]; }, { passive: true });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (finger && e.pointerId === finger[0]) { finger = null; dragX = 0; wake(); } }, { passive: true });
document.documentElement.addEventListener('mouseleave', () => { tx = ty = 0; wake(); });
if (window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission && matchMedia('(pointer: coarse)').matches) { let g0 = null, b0 = 0; addEventListener('deviceorientation', e => { if (e.gamma === null) return; if (g0 === null) { g0 = e.gamma; b0 = e.beta; } g0 += (e.gamma - g0) * .01; b0 += (e.beta - b0) * .01; const x = clamp((e.gamma - g0) / 16, -1, 1), y = clamp((e.beta - b0) / 20, -1, 1); if (Math.abs(x - tx) + Math.abs(y - ty) > .03) { tx = x; ty = y; wake(); } }); }

/* ---------- light dust in front: two sheets that drift by themselves (css) and move faster than the picture ---------- */
const dust = $('#dust>i').map((el, k) => { const size = k ? 900 : 640, c = document.createElement('canvas'); c.width = c.height = size; const q = c.getContext('2d'); for (let i = 0; i < (k ? 13 : 34); i++) { const r = k ? 1.6 + Math.random() ** 3 * 5 : .5 + Math.random() ** 2 * 1.3, x = 8 + Math.random() * (size - 16), y = 8 + Math.random() * (size - 16), a = (k ? .13 : .34) * (.35 + .65 * Math.random()), g = q.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,226,184,${a})`); g.addColorStop(.45, `rgba(255,214,164,${a * .55})`); g.addColorStop(1, 'rgba(255,206,150,0)'); q.fillStyle = g; q.fillRect(x - r, y - r, 2 * r, 2 * r); } el.firstChild.style.backgroundImage = `url(${c.toDataURL()})`; el.firstChild.style.backgroundSize = size + 'px'; return { el, size, k }; });
function drift() { for (const d of dust) { const v = d.k ? .42 : .2, y = ((ys * v) % d.size + d.size) % d.size; d.el.style.transform = `translate3d(${(-px * vw * (d.k ? .075 : .042)).toFixed(1)}px,${(-y - py * vh * (d.k ? .05 : .028)).toFixed(1)}px,0)`; } }

/* ---------- resting points: the live model comes only when the reader stays there ---------- */
const holds = scenes.filter(s => s.hold).map(s => ({ s, name: s.hold[2], at: s.at + s.hold[0] * (s.n - 1) })), hint = document.getElementById('turn'), heavy = h => h.name !== 'weave' && vw < 700;
let grab = null, asked = '', calmFor = 0, hinted = false;
const need = h => { asked = h.name; hint.classList.add('wait'); const go = g => g.show3d(h.name, undefined, filmRect(pos)).then(m => { hint.classList.remove('wait'); if (!m) { h.none = true; hint.classList.remove('on'); } wake(); }); grab ? go(grab) : import('./grab.js').then(g => { grab = g; g.onWake(wake); go(g); }, () => { h.none = true; }); };
function rest(dt, t, moving) {
  let h = null; for (const q of holds) { const a = q.s.y + q.s.hold[0] * q.s.run; if (ys > a - .12 * H && ys < a + q.s.rest + .02 * H) { h = q; q.in = ys > a - .02 * H; } }
  calmFor = h && !moving ? calmFor + dt : 0; const st = grab?.state();
  if (h && !h.none && !slow && window.WebGL2RenderingContext) { if (st?.name !== h.name && asked !== h.name && !heavy(h) && calmFor > .12) need(h); }
  else if (!h && st && !holds.some(q => q.name === st.name && Math.abs(q.s.y - ys) < 4 * H)) { grab.hide3d(true); asked = ''; }
  let on = false; if (st) on = grab.update(dt, t / 1000, { place: filmRect(clamp(pos, 0, N - 1)), in_: !!h && h.in && h.name === st.name, moving, mx: px, my: py });
  const ready = h && st?.name === h.name && st.ok, offer = !!h && h.in && !h.none && !slow && (ready ? !st.used : heavy(h)); if (offer !== hinted) { hinted = offer; hint.classList.toggle('on', offer); } hint.tabIndex = offer && !ready ? 0 : -1; if (offer) hint.dataset.at = h.name;
  return on || (h && !moving && calmFor <= .2);
}
hint.addEventListener('click', () => { const h = holds.find(q => q.name === hint.dataset.at); if (h && grab?.state()?.name !== h.name) need(h); });

/* ---------- the clock: runs only while something moves ---------- */
let pos = 0, ys = scrollY, vel = 0, off = 0, offv = 0, dirty = true, on = false, last = 0, still = 0, lastY = -1;
const WEIGHT = 9.5, HAND = 5;                                                           // critically damped followers: film settles in half a second, the hand's sway in one
const follow = (x, v, goal, w, dt) => { const d = x - goal, e = Math.exp(-w * dt), q = (v + w * d) * dt; return [goal + (d + q) * e, (v - w * q) * e]; };
function aim(y) { y = clamp(y, 0, total); let s = scenes[0]; for (const q of scenes) if (y >= q.y) s = q; return Math.min(s.at + clamp(inside(s, y)) * s.n, N - 1); }
/* where the film may stand still: one whole picture, never a blend, and never the smeared pictures of a passage */
function clean(f) { const g = Math.round(f), s = scenes[owner[g]], lo = s.at + s.calm[0], hi = s.at + s.calm[1]; if (g >= lo && g <= hi) return g; if (g > hi) { const n = scenes[s.i + 1]; return n && n.at + n.calm[0] - g < g - hi ? n.at + n.calm[0] : hi; } const p = scenes[s.i - 1]; return p && g - p.at - p.calm[1] < lo - g ? p.at + p.calm[1] : lo; }
function wake() { if (!on) { on = true; last = performance.now(); requestAnimationFrame(tick); } }
function tick(t) {
  const dt = clamp((t - last) / 1000, .001, .05); last = t; const y = clamp(scrollY, 0, total), moving = y !== lastY; still = moving ? 0 : still + dt; lastY = y;
  if (Math.abs(y - ys) > 5 * H) leap(y);
  [ys, vel] = follow(ys, vel, y, WEIGHT, dt); const settled = Math.abs(ys - y) < .4 && Math.abs(vel) < 4; if (settled) { ys = y; vel = 0; }
  [px, pvx] = follow(px, pvx, clamp(tx + dragX, -1, 1), HAND, dt); [py, pvy] = follow(py, pvy, ty, HAND, dt); const swaying = Math.abs(px - clamp(tx + dragX, -1, 1)) + Math.abs(py - ty) > .002 || Math.abs(pvx) + Math.abs(pvy) > .004;
  const f = aim(ys), want = settled ? clean(f) - f : 0; [off, offv] = follow(off, offv, want, settled ? 7 : 5, dt); const stands = settled && Math.abs(off - want) < .012 && Math.abs(offv) < .05; if (stands) { off = want; offv = 0; }
  pos = stands ? clean(f) : clamp(f + off, 0, N - 1); if (Math.abs(vel) > 8) dir = vel > 0 ? 1 : -1;
  words = texts(ys); values(clamp(pos, 0, N - 1)); const c = Math.round(pos); if (c !== now) { now = c; plan(); decode(); }
  const ok = draw(); got = clamp(got + (ok ? dt * 3 : -dt * 6)); if (ok && old) { oldA -= dt / .5; if (oldA <= 0) old = null; } drift(); const live = rect && rest(dt, t, moving || !settled);
  dirty = false; if (moving || !stands || swaying || old || live || got < 1 && ok || !ok && got > 0) requestAnimationFrame(tick); else on = false;
}
/* a far jump (tab, address): the present picture melts into the new place */
function hold() { if (shown < 0) return; old ||= document.createElement('canvas'); if (!(oldA > 0) || !old.width) { old.width = cv.width >> 1; old.height = cv.height >> 1; old.getContext('2d').drawImage(cv, 0, 0, old.width, old.height); } oldA = 1; }
function leap(y) { hold(); ys = y; vel = off = offv = 0; pos = aim(y); const c = owner[Math.round(pos)]; for (const s of scenes) if (s.ctl && Math.abs(s.i - c) > 2) drop(s); }
function go(c, tell) { moved = true; const y = Math.round(c.go); if (Math.abs(y - ys) > 1.6 * H) leap(y); scrollTo(0, y); if (tell) history.replaceState(null, '', '#' + c.el.id); wake(); }

addEventListener('scroll', () => { if (!moved && scrollY > 2) { moved = true; plan(); } wake(); }, { passive: true });
let size; addEventListener('resize', () => { clearTimeout(size); size = setTimeout(layout, 120); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { dirty = true; wake(); } });
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'), c = a && chapters.find(c => '#' + c.el.id === a.getAttribute('href')); if (c && !e.ctrlKey && !e.metaKey) { e.preventDefault(); go(c, true); if (a.classList.contains('skip')) c.say.querySelector('a').focus({ preventScroll: true }); } });
document.addEventListener('focusin', e => { const c = chapters.find(c => c.say.contains(e.target)); if (c && strength(c, scrollY) < .5) go(c); });
addEventListener('hashchange', () => { const c = chapters.find(c => '#' + c.el.id === location.hash); if (c) go(c); });

layout(); const start = chapters.find(c => '#' + c.el.id === location.hash); if (start) requestAnimationFrame(() => go(start)); plan();
document.fonts?.ready.then(wake);
window.story = { show3d: async (name, camera) => { grab ||= await import('./grab.js'); return grab.show3d(name, camera); }, provide: async (name, make) => { grab ||= await import('./grab.js'); grab.provide(name, make); }, state: () => ({ pos, set, px_: cv.width + 'x' + cv.height, pic: maps.get(shown)?.width, rect, slow, shown, ys, px, live: grab?.state() || null, unpacked: maps.size, packed: blobs.filter(Boolean).length, bytes: blobs.reduce((a, b) => a + (b ? b.size : 0), 0), open: scenes.filter(s => s.ctl || s.done).map(s => s.id), resting: !on }), places: () => ({ H, total, scenes: scenes.map(s => [s.id, s.y, s.run, s.rest]), chapters: chapters.map(c => [c.el.id, c.t0, c.t1, c.go]) }) };
})();
