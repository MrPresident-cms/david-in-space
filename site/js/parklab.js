// The parking spot: one collector near Earth's orbit, pushed by gravity, sunlight and the recoil of its own beam. Equations from research/solve/unique_calc.py.
const G0 = 1361, c = 299792458, R = 149597870700, GMs = 1.32712440018e20, GMe = 403505328800000, n = Math.sqrt((GMs + GMe) / R ** 3), SIG = 75000 / 490000, AF = 0.95, ETA = 0.09, RHO = 0.15, DEG = Math.PI / 180, YEAR = 365.25 * 86400;
const { sin, cos, sqrt, max, min, abs, PI } = Math, AGE = [[0, 1], [5, 0.788], [10, 0.646], [15, 0.525], [30, 0.25]];
export const beamAt = y => { let i = 0; while (i < AGE.length - 2 && y > AGE[i + 1][0]) i++; const [a, p] = AGE[i], [b, q] = AGE[i + 1]; return max(0.1, p + (q - p) * (y - a) / (b - a)); };
/** The two pushes, in m/s2. st: tilt in degrees, shine 0..1, k = beam power compared with new. */
export function pushes(r, th, st) {
  const a = st.tilt * DEG, P = G0 / c * (R / r) ** 2 * cos(a) * AF / SIG, rs = RHO * st.shine, rd = RHO * (1 - st.shine), B = P * ETA * st.k, d = sqrt(R * R + r * r - 2 * R * r * cos(th));
  const Lo = P * (1 + rs * cos(2 * a) + 2 / 3 * rd * cos(a)), La = -P * sin(a) * (2 * rs * cos(a) + 2 / 3 * rd), ga = GMe * sin(th) * (1 / R ** 2 - R / d ** 3), ba = B * R * sin(th) / d;
  return { out: n * n * r - GMs / r ** 2 + GMe * ((R * cos(th) - r) / d ** 3 - cos(th) / R ** 2) + Lo + B * (r - R * cos(th)) / d, along: ga + La + ba, sun: La, beam: ba, earth: ga };
}
export function restRadius(th, st) { let r = 0.9988 * R; for (let i = 0; i < 6; i++) { const f = pushes(r, th, st).out, g = (pushes(r + 1e4, th, st).out - f) / 1e4; r -= f / g; } return r; }
export const sideways = (deg, st) => pushes(restRadius(deg * DEG, st), deg * DEG, st).along;
/** First angle, going away from Earth, where the pushes cancel. null when there is none. */
export function balance(st) { let a = 2, fa = sideways(a, st); for (let b = 2.5; b <= 76; b += 0.5) { const fb = sideways(b, st); if (fa < 0 && fb >= 0) { let lo = a, hi = b; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; sideways(m, st) < 0 ? lo = m : hi = m; } return (lo + hi) / 2; } a = b; fa = fb; } return null; }
export function start(deg, st) { return { r: restRadius(deg * DEG, st), th: deg * DEG, v: 0, w: 0 }; }
export function step(s, st, h) {
  const f = q => { const p = pushes(q.r, q.th, st); return { r: q.v, th: q.w, v: p.out + 2 * q.r * n * q.w + q.r * q.w * q.w, w: (p.along - 2 * q.v * (n + q.w)) / q.r }; }, add = (a, b, k) => ({ r: a.r + b.r * k, th: a.th + b.th * k, v: a.v + b.v * k, w: a.w + b.w * k });
  const a = f(s), b = f(add(s, a, h / 2)), e = f(add(s, b, h / 2)), g = f(add(s, e, h)); return { r: s.r + h / 6 * (a.r + 2 * b.r + 2 * e.r + g.r), th: s.th + h / 6 * (a.th + 2 * b.th + 2 * e.th + g.th), v: s.v + h / 6 * (a.v + 2 * b.v + 2 * e.v + g.v), w: s.w + h / 6 * (a.w + 2 * b.w + 2 * e.w + g.w) };
}
export function mountPark(box) {
  const st = { tilt: 45, shine: 0, power: 1, at: 12.5, age: true, k: 1 }, sim = { on: false, y: 0, s: null, path: [], end: '' };
  box.innerHTML = `<div class="hl pk"><div class="hlv"><canvas role="img" aria-label="The collector on Earth’s orbit, with the two sideways pushes drawn as arrows, and a chart of the total push at each angle"></canvas><p class="hls" role="status"></p></div>
  <div class="hlc"><dl><div><dt>Parking spot</dt><dd data-r="spot"></dd></div><div><dt>Collector is now at</dt><dd data-r="now"></dd></div><div><dt>Beam pushes it away</dt><dd data-r="beam"></dd></div><div><dt>Sunlight pushes it back</dt><dd data-r="sun"></dd></div></dl>
  <label>Beam power, compared with new <output data-o="power"></output><input type="range" data-k="power" min="0.5" max="1.1" step="0.01" value="1"></label>
  <label>Mirror-like share of reflected light <output data-o="shine"></output><input type="range" data-k="shine" min="0" max="0.4" step="0.005" value="0"></label>
  <label>Tilt of the film <output data-o="tilt"></output><input type="range" data-k="tilt" min="30" max="55" step="0.5" value="45"></label>
  <label>Leave it at this angle from Earth <output data-o="at"></output><input type="range" data-k="at" min="5" max="30" step="0.1" value="12.5"></label>
  <div class="hlb"><button type="button" data-a="run">Let go</button><button type="button" data-a="age" aria-pressed="true">The film ages</button><button type="button" data-a="reset">Reset</button></div></div></div>`;
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), $ = s => box.querySelector(s); let W = 0, H = 0, raf = 0, last = 0, vis = false, spot = 0, curve = [];
  const now = () => { st.k = st.power * (sim.s && st.age ? beamAt(sim.y) : 1); return st; };
  const solve = () => { now(); spot = balance(st); curve = []; for (let d = 4; d <= 40; d += 0.6) curve.push([d, sideways(d, st) * 1e6]); };
  const reset = () => { Object.assign(sim, { on: false, y: 0, s: null, path: [], end: '' }); solve(); show(); draw(); };
  function show() {
    const o = { power: Math.round(st.power * 100) + '%', shine: (st.shine * 100).toFixed(1).replace('.0', '') + '%', tilt: st.tilt + '°', at: st.at.toFixed(1) + '°' }; for (const k in o) $(`[data-o=${k}]`).textContent = o[k];
    const deg = sim.s ? sim.s.th / DEG : st.at, q = pushes(sim.s ? sim.s.r : restRadius(deg * DEG, st), deg * DEG, st); $('[data-r=spot]').textContent = spot ? spot.toFixed(1) + '°' : 'none'; $('[data-r=spot]').style.color = spot ? '' : '#ff8a6a'; $('[data-r=now]').textContent = deg.toFixed(1) + '°'; $('[data-r=beam]').textContent = (q.beam * 1e6).toFixed(2); $('[data-r=sun]').textContent = (-q.sun * 1e6).toFixed(2);
    $('[data-a=run]').textContent = sim.on ? 'Pause' : sim.s && !sim.end ? 'Go on' : sim.end ? 'Let go again' : 'Let go'; $('[data-a=age]').setAttribute('aria-pressed', st.age); $('[data-a=age]').textContent = st.age ? 'The film ages' : 'The film stays new';
    $('.hls').textContent = sim.end || (sim.s ? `Year ${sim.y.toFixed(1)}. Beam at ${Math.round(st.k * 100)}% of new. ` + (spot ? `The spot is now at ${spot.toFixed(1)}°.` : 'The spot has gone. Sunlight and beam no longer cancel, and the collector starts to drift.') : spot ? `The pushes cancel ${spot.toFixed(1)}° from Earth, about ${Math.round(2 * 149.6 * sin(spot * DEG / 2))} million km away. Press “Let go” to see if the collector stays there.` : 'With these settings the pushes never cancel. There is no parking spot.');
  }
  function draw() {
    const d = min(2, devicePixelRatio || 1), w = cv.clientWidth; if (!w) return; W = w; H = Math.round(w * (w < 520 ? 1.05 : 0.78)); if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); cv.style.aspectRatio = `${W}/${H}`; } g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#070b1c'; g.fillRect(0, 0, W, H);
    const text = (t, x, y, col = '#dfe6ff', al = 'left', s = 14, wt = 600) => { g.font = `${wt} ${s}px "Hanken Grotesk",system-ui,sans-serif`; g.textAlign = al; g.fillStyle = col; g.fillText(t, x, y); };
    // upper picture: the angle is true, seen from above the Sun's north pole; planets move anticlockwise
    const top = H * 0.57, RR = W * (W < 520 ? 0.6 : 0.64), sx = W * 0.08, sy = top * 0.84, tilt0 = 0, P = (th, r = 1) => [sx + RR * r * cos(th + tilt0), sy - RR * r * sin(th + tilt0)], deg = sim.s ? sim.s.th / DEG : st.at, th = deg * DEG, shift = sim.s ? (sim.s.r / R - 0.9988) * 2 : 0;
    g.save(); g.beginPath(); g.rect(0, 0, W, top); g.clip(); const q = g.createRadialGradient(sx, sy, 2, sx, sy, W * 0.3); q.addColorStop(0, '#fff3c0'); q.addColorStop(0.09, '#ffb23c'); q.addColorStop(0.14, 'rgba(255,120,40,.5)'); q.addColorStop(1, 'rgba(255,90,40,0)'); g.fillStyle = q; g.fillRect(0, 0, W, top);
    g.strokeStyle = '#4c5f9c'; g.lineWidth = 1.5; g.beginPath(); g.arc(sx, sy, RR, -PI / 2, 0.2); g.stroke(); const [ex, ey] = P(0); g.fillStyle = '#3f8fd8'; g.beginPath(); g.arc(ex, ey, 9, 0, 7); g.fill(); text('Earth', ex + 13, ey + (W < 520 ? 25 : 5));
    for (let a = 10; a <= 60; a += 10) { const A = P(a * DEG, 0.985), B = P(a * DEG, 1.015); g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke(); const C = P(a * DEG, 1.05); if (C[1] > 18) text(a + '°', C[0], C[1] + 4, '#93a3d6', 'left', 13, 500); }
    if (spot) { const s = P(spot * DEG); g.strokeStyle = '#5fd39a'; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.arc(s[0], s[1], 19, 0, 7); g.stroke(); g.setLineDash([]); const l = P(spot * DEG, 0.91); text('parking spot', l[0] - 6, l[1] + 4, '#7fe3b0', 'right'); }
    if (sim.path.length > 1) { g.strokeStyle = '#ff9a6a'; g.lineWidth = 2; g.globalAlpha = 0.7; g.beginPath(); sim.path.forEach((p, i) => { const c1 = P(p * DEG, 0.965 - 0.0); i ? g.lineTo(...c1) : g.moveTo(...c1); }); g.stroke(); g.globalAlpha = 1; }
    const F = pushes(sim.s ? sim.s.r : restRadius(th, st), th, st), [x, y] = P(th, 1 + shift), ux = -sin(th + tilt0), uy = -cos(th + tilt0), L = W * 0.10 / 1.6e-6, arrow = (f, col, lab, off) => { const l = f * L, ox = cos(th + tilt0) * off, oy = -sin(th + tilt0) * off, X = x + ox + ux * l, Y = y + oy + uy * l; g.strokeStyle = g.fillStyle = col; g.lineWidth = 4; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(X, Y); g.stroke(); const s = Math.sign(l) * 9; g.beginPath(); g.moveTo(X + ux * s, Y + uy * s); g.lineTo(X - uy * 6, Y + ux * 6); g.lineTo(X + uy * 6, Y - ux * 6); g.fill(); text(lab, X + 46, Y + (l > 0 ? -2 : 6), col, 'left'); };
    if (W > 420 || deg < 40) { arrow(F.beam, '#ff7a5c', 'beam', 5); arrow(F.sun + F.earth, '#ffd36a', 'sunlight', -5); }
    g.save(); g.translate(x, y); g.rotate(-(th + tilt0) + PI / 2 + st.tilt * DEG); g.fillStyle = '#6f9dff'; g.fillRect(-13, -2.5, 26, 5); g.fillStyle = '#ffd98a'; g.fillRect(-3, -3.5, 6, 7); g.restore(); text(`Collector, ${deg.toFixed(1)}°`, x - 18, y - 14, '#fff', 'right'); g.restore();
    // lower picture: the total push at each angle
    const cy0 = top + 34, ch = H - cy0 - 34, x0 = 46, cw = W - x0 - 16, X = a => x0 + (a - 4) / 36 * cw, lim = 0.8, Y = v => cy0 + ch / 2 - max(-1.05, min(1.05, v / lim)) * ch / 2; g.fillStyle = '#0d1430'; g.fillRect(0, top, W, H - top); text(W < 520 ? 'Total push along the orbit' : 'Total push along the orbit, at each angle from Earth', 16, top + 22);
    g.strokeStyle = '#6d7db3'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, Y(0)); g.lineTo(x0 + cw, Y(0)); g.stroke(); text('away', 6, Y(0.55) + 4, '#ff9a7c', 'left', 13, 500); text('back', 6, Y(-0.55) + 4, '#ffd36a', 'left', 13, 500); for (let a = 10; a <= 40; a += 10) text(a + '°', X(a), H - 10, '#93a3d6', 'center', 13, 500);
    g.save(); g.beginPath(); g.rect(x0, cy0, cw, ch); g.clip(); g.strokeStyle = '#9fb4ff'; g.lineWidth = 2.5; g.beginPath(); curve.forEach(([a, v], i) => i ? g.lineTo(X(a), Y(v)) : g.moveTo(X(a), Y(v))); g.stroke(); g.restore();
    if (spot && spot < 40) { g.fillStyle = '#5fd39a'; g.beginPath(); g.arc(X(spot), Y(0), 6, 0, 7); g.fill(); } if (deg < 40) { g.fillStyle = '#fff'; g.beginPath(); g.arc(X(max(4, deg)), Y(F.along * 1e6), 5, 0, 7); g.fill(); }
  }
  function tick(ms) {
    raf = vis && sim.on ? requestAnimationFrame(tick) : 0; const dt = min(0.05, (ms - (last || ms)) / 1000); last = ms; const N = Math.round(dt * 0.6 * 365.25);
    for (let i = 0; i < N; i++) { now(); sim.s = step(sim.s, st, 86400); sim.y += 86400 / YEAR; } if (N && ((sim.tick = (sim.tick || 0) + 1) % 4 === 0)) solve(); const deg = sim.s.th / DEG; if (!sim.path.length || abs(deg - sim.path.at(-1)) > 0.05) sim.path.push(deg);
    if (deg < 3.5) sim.end = `After ${sim.y.toFixed(1)} years it has come back within 3.5° of Earth. A real collector would have to fire its engines long before this.`; else if (sim.y >= 15 || deg > 60) sim.end = `After ${sim.y.toFixed(1)} years without engines it is ${deg.toFixed(1)}° from Earth, ${abs(deg - st.at) < 1.5 ? 'almost where you left it.' : `${abs(deg - st.at).toFixed(1)}° from where you left it.`}`;
    if (sim.end) { sim.on = false; cancelAnimationFrame(raf); raf = 0; } show(); draw();
  }
  box.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; st[k] = +e.target.value; if (k === 'at' || !sim.s) reset(); else { solve(); show(); draw(); } });
  box.addEventListener('click', e => { const a = e.target.closest('button')?.dataset.a; if (!a) return; e.stopPropagation(); if (a === 'run') { if (sim.end) reset(); if (!sim.s) { now(); sim.s = start(st.at, st); } sim.on = !sim.on; last = 0; if (sim.on && !raf) raf = requestAnimationFrame(tick); } if (a === 'age') { st.age = !st.age; solve(); } if (a === 'reset') { Object.assign(st, { tilt: 45, shine: 0, power: 1, at: 12.5, age: true }); for (const k of ['tilt', 'shine', 'power', 'at']) $(`[data-k=${k}]`).value = st[k]; reset(); } show(); draw(); });
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; last = 0; if (vis) { draw(); if (sim.on && !raf) raf = requestAnimationFrame(tick); } }).observe(cv); new ResizeObserver(() => draw()).observe(box); reset();
}
