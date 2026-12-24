// The opening: 100 threads leave the wheel (or the station). At every step some turn away as heat. The rest go on to the town.
import D from './data.js';
const L = [255, 240, 210], E = [240, 176, 106], V = [160, 140, 255], F = [255, 90, 54];
const n = x => x >= 10 ? String(Math.round(x)) : x >= 1 ? x.toFixed(1) : x.toFixed(x >= .1 ? 1 : 2);
// at: place on the way 0..1; keep: units left from there on; c: colour from there on
const w = D.wheel.mean, s = D.near_earth.nasa;
export const ROUTES = {
  wheel: { say: 'Start with 100 units of sunlight on a wheel near the Sun. Less than a tenth of one unit reaches a plug on Earth.', steps: [[0, w[0], L, 'sunlight'], [.13, w[1], E, 'electricity'], [.27, w[2], L, 'laser light'], [.46, w[3], L, 'at the station'], [.55, w[4], E, 'electricity'], [.72, w[5], V, 'radio waves'], [.84, w[7], E, 'at the plug']] },
  near: { say: 'Start with 100 units of sunlight on a station high above the Earth. In the plan of NASA about 13 of them reach the grid.', steps: [[0, s[0], L, 'sunlight'], [.15, s[1], E, 'electricity'], [.33, s[3], V, 'radio waves'], [.62, s[5], V, 'in the field'], [.74, s[6], E, 'electricity'], [.86, s[7], E, 'in the grid']] } };
export function flow(cv, marks, calm) {
  const g = cv.getContext('2d'); let W = 0, H = 0, px = 1, tall = false, R = ROUTES.wheel, base, T = [], sp = [], run = !calm, vis = true, t = 0, last = 0, raf = 0;
  const rnd = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(4711), sm = x => (x = Math.min(1, Math.max(0, x)), x * x * (3 - 2 * x));
  const X = s => tall ? W * .30 + Math.sin(s * 5) * W * .04 : W * (.10 + .80 * s), Y = s => tall ? H * (.09 + .80 * s) : H * (.655 + .10 * Math.sin(s * 3.1 - 1.1) - .02);
  // thread i: lane from -1 to 1; it leaves at step 'out' (outer lanes go first, so the stream gets thin)
  const build = () => {
    const order = [...Array(100).keys()].map(i => ({ i, u: (i - 49.5) / 50 })).sort((a, b) => Math.abs(b.u) - Math.abs(a.u) || a.i - b.i);
    T = order.map((o, k) => { const left = 100 - k; let out = R.steps.findIndex(q => q[1] < left - .5); if (left === 1) out = -1; return { u: o.u, out: out < 0 ? 9 : R.steps[out][0] + (rnd() - .5) * .018, far: .10 + rnd() * .10, bend: .5 + rnd() * .8, side: o.u >= 0 ? 1 : -1, last: left === 1 }; });
  };
  const keep = s => { let k = 100, p = 0; for (const q of R.steps) if (s >= q[0]) k = q[1]; else break; return k; };
  const wide = s => { let a = 1; for (let j = 1; j < R.steps.length; j++) { const f0 = Math.sqrt(Math.max(.4, R.steps[j - 1][1]) / 100), f1 = Math.sqrt(Math.max(.4, R.steps[j][1]) / 100); a *= 1 + (f1 / f0 - 1) * sm((s - R.steps[j][0]) / .09); } return a; };
  const lanes = () => tall ? W * .17 : H * .115;
  const pos = (th, s) => { const d = s - th.out, a = d > 0 ? Math.pow(d / th.far, 1.6) * th.bend * lanes() * 1.15 : 0, r = th.u * lanes() * wide(d > 0 ? th.out : s) + th.side * a; return tall ? [X(s) + r, Y(s)] : [X(s), Y(s) + r]; };
  const col = (th, s) => { if (s > th.out) return F; let c = L; for (const q of R.steps) if (s >= q[0]) c = q[2]; return c; };
  const alpha = (th, s) => s > th.out ? Math.max(0, 1 - (s - th.out) / th.far) : th.last ? Math.max(.42, Math.min(1, keep(s) ** .3)) : 1;
  const draw0 = () => { // everything that does not move
    base = document.createElement('canvas'); base.width = cv.width; base.height = cv.height; const b = base.getContext('2d'); b.scale(px, px);
    const sx = X(0), sy = Y(0); let q = b.createRadialGradient(sx, sy, 0, sx, sy, lanes() * 3.4); q.addColorStop(0, '#ffcf8a40'); q.addColorStop(.4, '#ff8a4614'); q.addColorStop(1, '#0000'); b.fillStyle = q; b.fillRect(0, 0, W, H);
    // the Earth: a dark limb with a thin blue edge of air
    const ex = tall ? W * .30 : W * 1.02, ey = tall ? H * 1.75 : H * 1.95, er = tall ? H * .80 : H * 1.13; q = b.createRadialGradient(ex, ey, er * .985, ex, ey, er * 1.05); q.addColorStop(0, '#0a1220'); q.addColorStop(.28, '#0b1a30'); q.addColorStop(.31, '#5e8fd880'); q.addColorStop(.5, '#3a62b030'); q.addColorStop(1, '#0000'); b.fillStyle = q; b.beginPath(); b.arc(ex, ey, er * 1.05, 0, 7); b.fill();
    b.globalCompositeOperation = 'lighter';
    for (const th of T) { const end = Math.min(1, th.out + th.far); let p = pos(th, 0); for (let s = .008; s <= end; s += .008) { const e = pos(th, s), c = col(th, s), a = alpha(th, s) * (s > th.out ? .34 : .20) * (th.last && R.steps.at(-1)[1] < 1 ? 2.6 : 1); b.strokeStyle = `rgba(${c},${Math.min(.9, a)})`; b.lineWidth = th.last ? 1.5 : 1; b.beginPath(); b.moveTo(...p); b.lineTo(...e); b.stroke(); p = e; } }
    b.globalCompositeOperation = 'source-over'; things(b);
  };
  const things = b => {
    const far = R === ROUTES.wheel; // station: nine sheets
    const sheet = (x, y, k) => { b.save(); b.translate(x, y); b.transform(1, -.28, .16, .92, 0, 0); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { b.fillStyle = '#1a1533'; b.strokeStyle = '#c9bcff'; b.lineWidth = 1; b.beginPath(); b.rect(i * k * 1.06 - k / 2, j * k * 1.06 - k / 2, k, k); b.fill(); b.stroke(); } b.restore(); };
    if (far) { const s = .50; sheet(X(s), Y(s), lanes() * .26); } else sheet(X(0), Y(0), lanes() * (tall ? .5 : .74));
    // the net: thin tilted rows on the ground
    const f = far ? .78 : .68, x = X(f), y = Y(f), k = lanes(); b.strokeStyle = '#c9bcff'; b.lineWidth = 1.2; for (let i = -4; i < 5; i++) { b.beginPath(); if (tall) { b.moveTo(x - k * .75 + i * 2, y + i * 3); b.lineTo(x + k * .75 + i * 2, y + i * 3); } else { b.moveTo(x + i * 5 - 5, y - k * .55); b.lineTo(x + i * 5 + 5, y + k * .55); } b.stroke(); }
    town(b);
  };
  const town = b => { const k = tall ? W / 390 : Math.min(1.5, H / 620), x = tall ? X(1) - 50 * k : X(1) - 26 * k, y = Y(1) + (tall ? 38 : 44) * k, lit = R.steps.at(-1)[1]; let c = 0; const hs = [[0, 12, 34], [14, 14, 58], [30, 12, 44], [44, 16, 76], [62, 13, 50], [77, 15, 62], [94, 11, 32]]; for (const [hx, w0, h0] of hs) { b.fillStyle = '#10131f'; b.strokeStyle = '#4a5270'; b.lineWidth = 1; b.fillRect(x + hx * k, y - h0 * k, w0 * k, h0 * k); b.strokeRect(x + hx * k, y - h0 * k, w0 * k, h0 * k); }
    const win = []; for (const [hx, w0, h0] of hs) for (let r = 0; r < Math.floor(h0 / 7.4); r++) for (let q = 0; q < Math.floor(w0 / 5.4); q++) win.push([x + (hx + 2.2 + q * 5) * k, y - (h0 - 3 - r * 7) * k]); const step = 37; for (let i = 0; i < win.length; i++) { const j = i * step % win.length; const on = lit >= 1 ? c < Math.round(lit / 100 * win.length) : c < 1; c++; b.fillStyle = on ? lit >= 1 ? '#ffd79a' : '#ffd79a90' : '#262b40'; b.fillRect(win[j][0], win[j][1], 2.7 * k, 3.6 * k); if (on && lit >= 1) { b.fillStyle = '#ffb65b2e'; b.fillRect(win[j][0] - 2 * k, win[j][1] - 2 * k, 6.7 * k, 7.6 * k); } } };
  const wheel = a => { const x = X(0), y = Y(0), r = lanes() * 1.06, e = tall ? .42 : .40; g.save(); g.translate(x, y); if (tall) g.scale(1, e); else g.scale(e, 1); g.strokeStyle = '#ffe2b4'; g.lineWidth = 1.6; g.fillStyle = '#2a1a0ccc'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke(); g.lineWidth = .9; g.strokeStyle = '#ffdca877'; for (let i = 0; i < 24; i++) { const q = a + i * Math.PI / 12; g.beginPath(); g.moveTo(Math.cos(q) * r * .14, Math.sin(q) * r * .14); g.lineTo(Math.cos(q) * r, Math.sin(q) * r); g.stroke(); } for (const f of [.4, .7]) { g.beginPath(); g.arc(0, 0, r * f, 0, 7); g.stroke(); } g.fillStyle = '#fff0d2'; g.beginPath(); g.arc(0, 0, r * .12, 0, 7); g.fill(); g.restore(); };
  const frame = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(base, 0, 0); g.scale(px, px); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (const p of sp) { const th = T[p.k], s = (p.s + t * p.v) % 1, end = Math.min(1, th.out + th.far); if (s > end) continue; const a = alpha(th, s) * Math.min(1, s * 30); if (a < .04) continue; const c = col(th, s), q = pos(th, s), o = pos(th, Math.max(0, s - .013)); g.strokeStyle = `rgba(${c},${a * .85})`; g.lineWidth = s > th.out ? 1.5 : 1.9; g.beginPath(); g.moveTo(...o); g.lineTo(...q); g.stroke(); }
    g.globalCompositeOperation = 'source-over'; if (R === ROUTES.wheel) wheel(t * .35); };
  const tick = now => { raf = 0; if (!run || !vis) return; if (now - last >= 24) { t += Math.min(.05, (now - last) / 1000); last = now; frame(); } raf = requestAnimationFrame(tick); };
  const wake = () => { last = performance.now(); if (run && vis && !raf) raf = requestAnimationFrame(tick); };
  const label = () => { marks.innerHTML = R.steps.map(([a, v, , name], i) => { if (tall) { const s = i === 0 ? .005 : Math.min(.985, a + .035); return `<span style="left:${W * .60}px;top:${Y(s)}px"><b>${n(v)}</b>${name}</span>`; } const s = i === 0 ? .0 : i === R.steps.length - 1 ? 1 : a + .035; return `<span style="left:${X(s)}px;top:${Y(s) - lanes() * (i === 0 ? 1.95 : i % 2 ? 1.72 : 1.3) - 24}px"><b>${n(v)}</b>${name}</span>`; }).join(''); };
  const size = () => { const r = cv.parentElement.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; tall = innerWidth <= 700; px = Math.min(devicePixelRatio || 1, tall ? 2 : 1.75); cv.width = W * px; cv.height = H * px; build(); const N = tall ? 260 : 420; sp = Array.from({ length: N }, () => ({ k: Math.floor(rnd() * 100), s: rnd(), v: .035 + rnd() * .02 })); for (let i = 0; i < 7; i++) sp.push({ k: 99, s: i / 7, v: .045 }); draw0(); label(); frame(); wake(); };
  new ResizeObserver(size).observe(cv.parentElement); new IntersectionObserver(e => { vis = e[0].isIntersecting; wake(); }).observe(cv); document.addEventListener('visibilitychange', () => { vis = !document.hidden; wake(); });
  size(); document.fonts?.ready.then(label);
  return { route: k => { R = ROUTES[k]; size(); return R.say; }, play: on => { run = on; wake(); }, still: x => { run = false; t = x; frame(); } };
}
