// The opening picture while the simulator loads: a total eclipse that ends when the work is done.
// It runs in a worker, so it keeps moving while the page is busy. Test particles obey a = -GM/r2, as in the gravity scene.
function bootShow(cv, w, h, dpr, still) {
  const g = cv.getContext('2d', { alpha: false }), TAU = Math.PI * 2, rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  let cx, cy, R, corona = [], goal = 0.02, k = 0.0, done = 0, last = 0, t = 0, stop = false; const P = [], trail = new OffscreenCanvas(1, 1), q = trail.getContext('2d');
  const noise = (() => { const a = Array.from({ length: 512 }, rnd); return (x, n) => { x = ((x % 1) + 1) % 1 * n; const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return a[(i % n) + (n * 7) % 211] * (1 - u) + a[((i + 1) % n) + (n * 7) % 211] * u; }; })();
  function paint(seed, warm) {                                    // corona: streamers that narrow outward, brightness falling steeply with height
    const n = 640, c = new OffscreenCanvas(n, n), x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data, u = n / 2 / 2.9;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (i - n / 2) / u, b = (j - n / 2) / u, r = Math.hypot(a, b); if (r < 0.985 || r > 2.88) continue;
      const th = Math.atan2(b, a) / TAU + seed, z = r - 1, s = 0.55 * noise(th + z * 0.012, 11) + 0.28 * noise(th - z * 0.02, 37) + 0.17 * noise(th + z * 0.01, 113), ray = Math.pow(s, 2.2 + z * 2.6) * (3.6 + 3 * z);
      const I = (0.95 * Math.exp(-z / 0.055) + 0.85 * ray * Math.exp(-z / 0.34) + 0.35 * ray * Math.exp(-z / 0.9)) * Math.min(1, (2.88 - r) * 2), o = (j * n + i) * 4;
      d[o] = 255 * Math.min(1, I * (warm ? 1 : 0.86)); d[o + 1] = 255 * Math.min(1, I * (warm ? 0.86 : 0.92)); d[o + 2] = 255 * Math.min(1, I * (warm ? 0.70 : 1)); d[o + 3] = 255; }
    x.putImageData(im, 0, 0); return c; }
  corona = [paint(0.13, true), paint(0.61, false)];
  function size(W, H, D) { w = W; h = H; dpr = Math.min(D, 1.5); cv.width = trail.width = Math.round(w * dpr); cv.height = trail.height = Math.round(h * dpr); q.fillStyle = '#000'; q.fillRect(0, 0, cv.width, cv.height);
    const m = 3.15 * (w < 760 ? 1.6 : w < 1100 ? 1.35 : 1); R = h / 2 / Math.sqrt(m * m - 1) / 0.36397; cx = w > 760 ? w * 0.69 : w * 0.5; cy = w > 760 ? h * 0.5 : h * 0.3; }
  const spawn = (p, far) => { const r = far ? 1.25 + 3.6 * rnd() ** 0.8 : 4.2 + 1.2 * rnd(), a = rnd() * TAU, v = Math.sqrt(1 / r) * (0.80 + 0.30 * rnd()), tl = (rnd() - 0.5) * 0.5; p.x = r * Math.cos(a); p.y = r * Math.sin(a); p.z = r * tl * 0.5; p.vx = -v * Math.sin(a); p.vy = v * Math.cos(a); p.vz = v * tl * 0.3; p.b = 0; return p; };
  const N = still ? 0 : Math.min(1500, Math.round(w * h / 900)); for (let i = 0; i < N; i++) P.push(spawn({}, true));
  const T = 0.42, ct = Math.cos(T), st = Math.sin(T), roll = -0.32, cr = Math.cos(roll), sr = Math.sin(roll);          // the disc of particles is seen at a slant
  const view = p => { const y = p.y * st + p.z * ct, d = p.y * ct - p.z * st; return [cx + (p.x * cr - y * sr) * R, cy + (p.x * sr + y * cr) * R, d]; };
  const hue = v => { const u = Math.min(1, Math.max(0, (v - 0.42) / 0.55)); return u < 0.5 ? `rgb(${70 + 330 * u | 0},${120 + 130 * u | 0},${255 - 120 * u | 0})` : `rgb(255,${185 - 190 * (u - 0.5) | 0},${190 - 330 * (u - 0.5) | 0})`; };
  function frame(ms) {
    if (stop) return; const dt = Math.min(0.05, (ms - last) / 1000 || 0.016); last = ms; t += dt; k += (goal - k) * (1 - Math.exp(-dt * 2.6)); if (done) done += dt;
    const flash = done ? Math.min(1, done / 0.5) : 0, open = done ? Math.min(1, done / 1.3) : 0;
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.fillStyle = `rgba(0,0,0,${1 - Math.exp(-dt * 4.2)})`; q.fillRect(0, 0, cv.width, cv.height); q.setTransform(dpr, 0, 0, dpr, 0, 0); q.globalCompositeOperation = 'lighter'; q.lineCap = 'round';
    for (const p of P) { const a = view(p), n = 2, e = dt * 0.9 / n; for (let i = 0; i < n; i++) { const r = Math.hypot(p.x, p.y, p.z), f = -1 / (r * r * r); p.vx += p.x * f * e; p.vy += p.y * f * e; p.vz += p.z * f * e; p.x += p.vx * e; p.y += p.vy * e; p.z += p.vz * e; }
      const r = Math.hypot(p.x, p.y, p.z); if (r < 1.02 || r > 6.5) { spawn(p); continue; } p.b = Math.min(1, p.b + dt); const b = view(p); if (b[2] > 0 && Math.hypot(b[0] - cx, b[1] - cy) < R) continue;   // behind the Moon
      q.strokeStyle = hue(Math.hypot(p.vx, p.vy, p.vz)); q.globalAlpha = p.b * 0.75; q.lineWidth = 1.15; q.beginPath(); q.moveTo(a[0], a[1]); q.lineTo(b[0], b[1]); q.stroke(); } q.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'lighter';
    corona.forEach((c, i) => { g.save(); g.translate(cx, cy); g.rotate((i ? -1 : 1) * t * 0.013 + i); const s = R * 2.9 * (1 + 0.012 * Math.sin(t * 0.5 + i * 2)); g.globalAlpha = (0.50 + 0.10 * Math.sin(t * 0.37 + i * 3)) * (0.55 + 0.45 * k); g.drawImage(c, -s, -s, 2 * s, 2 * s); g.restore(); });
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, R * 0.996, 0, TAU); g.fill(); g.globalCompositeOperation = 'lighter';
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(trail, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // the bright edge: sunlight returns round the limb as the work gets done
    const A0 = -0.62, half = Math.PI * Math.min(1, k); g.lineCap = 'round';
    for (const [lw, al, c] of [[R * 0.05, 0.10, '#ff5a1c'], [R * 0.02, 0.35, '#ff9a3c'], [R * 0.0075, 1, '#fff3d6']]) { g.strokeStyle = c; g.globalAlpha = al; g.lineWidth = lw; g.beginPath(); g.arc(cx, cy, R, A0 - half, A0 + half); g.stroke(); }
    g.globalAlpha = 1; for (const s of [-1, 1]) { const a = A0 + s * half, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a), rr = R * (0.16 + 0.02 * Math.sin(t * 2.1 + s)) * (1 + 5 * flash), gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,250,235,.95)'); gr.addColorStop(0.12, 'rgba(255,220,160,.55)'); gr.addColorStop(0.4, 'rgba(255,130,50,.12)'); gr.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
    if (open) { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R); gr.addColorStop(0, `rgba(255,120,40,${0.55 * open})`); gr.addColorStop(1, `rgba(255,190,90,${0.8 * open})`); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill(); }
    if (!still || done || Math.abs(goal - k) > 0.002) raf(frame); else setTimeout(() => raf(frame), 200);
  }
  const raf = f => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(f) : setTimeout(() => f(performance.now()), 16));
  size(w, h, dpr); raf(frame);
  return m => { if ('k' in m) goal = m.k; if (m.size) size(...m.size); if (m.done) { goal = 1; done = 1e-6; } if (m.stop) stop = true; };
}
if (typeof document === 'undefined') { let send; onmessage = e => { const m = e.data; if (m.canvas) send = bootShow(m.canvas, m.w, m.h, m.dpr, m.still); else send?.(m); }; }
else {
  const old = document.getElementById('bootSky'), still = matchMedia('(prefers-reduced-motion:reduce)').matches, base = document.currentScript.src; let post = () => {};
  const local = c => { try { post = bootShow(c, innerWidth, innerHeight, devicePixelRatio || 1, still); } catch (e) { console.warn(e); } };
  try { const w = new Worker(base), off = old.transferControlToOffscreen(); post = m => w.postMessage(m); w.onerror = () => { const c = document.createElement('canvas'); old.replaceWith(c); local(c); }; w.postMessage({ canvas: off, w: innerWidth, h: innerHeight, dpr: devicePixelRatio || 1, still }, [off]); window.__bootEnd = () => w.terminate(); }
  catch { const c = document.createElement('canvas'); old.replaceWith(c); local(c); }
  addEventListener('resize', () => post({ size: [innerWidth, innerHeight, devicePixelRatio || 1] }));
  window.__boot = m => post(m);
}
