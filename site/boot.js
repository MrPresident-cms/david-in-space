// The opening picture of Arc One and Arc Two while they load: the same thing that the visitor flew into on the hub, in the same place, with the same calm wind of streaks.
// From the hub: the hub's own last picture without streaks (sessionStorage 'dis-clean'). Direct visit: img/end-<page>.webp. It runs in a worker, so it keeps moving while the page is busy.
// Wind: the same rule as js/wind.js (directions in clusters, way outward, length, brightness), here for one star only.
function bootShow(cv, w, h, dpr, still, p, page) {
  const g = cv.getContext('2d', { alpha: false }), rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), weave = page === 'arc-two';
  let pic = null, at = 0, k = 0, goal = 0, done = 0, last = 0, t = 0, stop = false, glow = null, man = null, mk = 0, mv = 0, mt = 0;
  const N = 620, S = [], r0 = weave ? .98 : .70, far = weave ? 3.9 : 5.5, trip = weave ? 60 : 80;
  for (let i = 0; i < N; i++) { const c = Math.floor(rnd() * 80), q = rnd() < .45 ? .55 : .075, z0 = 1 - 2 * ((c * .7548776 + .31) % 1), t0 = c * 2.39996 + 1, l = Math.sqrt(1 - z0 * z0), j = () => q * (rnd() + rnd() - 1), d = [Math.cos(t0) * l + j(), Math.sin(t0) * l + j(), z0 + j()]; d[2] *= d[2] > 0 ? .35 : .85; const m = Math.hypot(...d) || 1, y = rnd(), a = rnd(); S.push({ d: d.map(v => v / m), f: rnd(), y, far: far * (.75 + .5 * rnd()), v: a > .8 ? 2 : 1, len: .016 + .04 * y * y, a: .10 + .9 * y ** 3, c: [153 + 82 * a, 199 + 41 * a, 255] }); }
  const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function size(W, H, D, P) { w = W; h = H; dpr = Math.min(D, 1.5); p = P; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  function drawPic(z) { const s = p.r / pic.r * z, x = p.x - pic.x * s, y = p.y - pic.y * s; g.drawImage(pic.im, x, y, pic.w * s, pic.h * s); }
  // David swims along while the page loads: wide window: round the thing, from below on the left to the right side; phone: over the thing from left to right. A strip of 5 x 5 pictures, one stroke (mascot/tools/swim_strip.py)
  function swim(dt) {
    man.a = still ? 1 : Math.min(1, man.a + dt / .8); mk += ((done ? 1.25 : .04 + .9 * k) - mk) * (still ? 0 : 1 - Math.exp(-dt * .9)); mv += ((mk - man.old) / Math.max(dt, .001) - mv) * .05; man.old = mk; if (!still) mt += dt * (.8 + Math.min(.9, mv * 5));
    const L = Math.max(78, Math.min(170, Math.min(h * .15, w * .27))), s = L / 160, tall = h > w; let x, y, a;      // 160: his length in the picture
    if (tall) { x = w * (.16 + .70 * mk); y = Math.max(76, p.y - p.r - 22) - 10 * Math.sin(mk * 3.1); a = -.08 + .16 * mk; }
    else { const R = Math.min(p.r * 1.04 + L * .30, h - p.y - L * .24, w - p.x - L * .26), q = (.70 - 1.0 * mk) * Math.PI; x = p.x + R * Math.cos(q); y = p.y + R * Math.sin(q); a = q - Math.PI / 2; }
    const f = Math.floor(mt / 1.25 * 25) % 25, W = man.im.width / 5, H = man.im.height / 5; g.globalCompositeOperation = 'source-over'; g.globalAlpha = man.a; g.save(); g.translate(x, y + 3 * Math.sin(mt * 1.3)); g.rotate(a); g.imageSmoothingQuality = 'high'; g.drawImage(man.im, f % 5 * W, Math.floor(f / 5) * H, W, H, -W * s / 2, -H * s / 2, W * s, H * s); g.restore(); g.globalAlpha = 1;
  }
  function frame(ms) {
    if (stop) return; const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; if (!still) t += dt; k += (goal - k) * (1 - Math.exp(-dt * 2)); if (done) done += dt; if (pic) at = Math.min(1, at + dt / (pic.hub ? .01 : .7));
    const u = Math.min(1, done / 1.5), z = weave && done && !still ? Math.exp(1.9 * u * u) : 1;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (pic) { g.globalAlpha = at; drawPic(z); }
    g.globalCompositeOperation = 'lighter';
    // the star breathes a little, and a little more light comes as the work gets done
    { const R = p.r * (weave ? .62 : 1.5) * z, a = (.035 + .05 * k) * (1 + .5 * Math.sin(t * .9)) * at, q = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, R); q.addColorStop(0, `rgba(255,190,120,${a})`); q.addColorStop(.45, `rgba(255,150,80,${a * .5})`); q.addColorStop(1, 'rgba(255,130,60,0)'); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(p.x - R, p.y - R, 2 * R, 2 * R); }
    if (!still) {
      const D = 1 / ((p.r / (h / 2)) * .24933), hide = weave ? 1 : .67; g.lineCap = 'butt';
      const pt = (s, f) => { const r = r0 + (s.far - r0) * f ** 1.25, m = p.r * z * r * D / (D - s.d[2] * r); return [p.x + s.d[0] * m, p.y - s.d[1] * m, r]; };
      for (const s of S) { s.f = (s.f + dt * s.v / trip) % 1; const f = s.f * (1 + s.len), a = pt(s, Math.min(1, f)), b = pt(s, Math.max(0, f - s.len)); if (a[0] < -40 || a[0] > w + 40 || a[1] < -40 || a[1] > h + 40) continue;
        const on = smooth(r0, r0 * 1.25 + .04, a[2]) * (1 - smooth(.45, 1, f)) * s.a * Math.min(1, t / .8); if (on < .015) continue; if (s.d[2] < 0 && Math.hypot(a[0] - p.x, a[1] - p.y) < p.r * hide * z) continue;
        const wa = weave ? 0 : .8 * Math.exp(-Math.abs(a[2] - .7) / 1), c = `rgb(${s.c[0] + (255 - s.c[0]) * wa | 0},${s.c[1] + (184 - s.c[1]) * wa | 0},${s.c[2] + (128 - s.c[2]) * wa | 0})`; g.strokeStyle = c; g.lineWidth = 1.05 * (.8 + .5 * s.y);
        for (let i = 0; i < 3; i++) { const x = i / 3, y = (i + 1) / 3; g.globalAlpha = on * .82 * [1, .5, .18][i]; g.beginPath(); g.moveTo(a[0] + (b[0] - a[0]) * x, a[1] + (b[1] - a[1]) * x); g.lineTo(a[0] + (b[0] - a[0]) * y, a[1] + (b[1] - a[1]) * y); g.stroke(); } }
    }
    if (man) swim(dt);
    if (still && !done && at >= 1) setTimeout(() => raf(frame), 250); else raf(frame);
  }
  const raf = f => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(f) : setTimeout(() => f(performance.now()), 16));
  size(w, h, dpr, p); raf(frame);
  return m => { if ('k' in m) goal = m.k; if (m.size) size(...m.size); if (m.pic) pic = m.pic; if (m.man) man = { im: m.man, a: 0, old: mk }; if (m.done) { goal = 1; done = done || 1e-6; } if (m.stop) stop = true; };
}
if (typeof document === 'undefined') { let send; onmessage = e => { const m = e.data; if (m.canvas) send = bootShow(m.canvas, m.w, m.h, m.dpr, m.still, m.p, m.page); else send?.(m); }; }
else (() => {
  const old = document.getElementById('bootSky'), still = matchMedia('(prefers-reduced-motion:reduce)').matches, me = document.currentScript.src, D = window.DIS, page = D?.page || 'arc-one'; let post = () => {};
  const place = () => D ? D.place(page, innerWidth, innerHeight) : { x: innerWidth * .61, y: innerHeight * .5, r: innerHeight * .34 }, dpr = () => devicePixelRatio || 1, args = () => [innerWidth, innerHeight, dpr(), place()];
  const local = c => { try { post = bootShow(c, ...args().slice(0, 3), still, place(), page); } catch (e) { console.warn(e); } };
  try { const w = new Worker(me), off = old.transferControlToOffscreen(), kept = []; post = (m, x) => { if (m.pic) kept[0] = m; w.postMessage(m, x || []); }; w.onerror = () => { const c = document.createElement('canvas'); (old.isConnected ? old : document.querySelector('#boot canvas'))?.replaceWith(c); local(c); picture(); david(); }; w.postMessage({ canvas: off, w: innerWidth, h: innerHeight, dpr: dpr(), still, p: place(), page }, [off]); window.__bootEnd = () => w.terminate(); }
  catch { const c = document.createElement('canvas'); old.replaceWith(c); local(c); }
  // the still pictures: centre and radius of the thing in them, as part of the picture
  async function picture() {
    const load = async u => { const im = await createImageBitmap(await (await fetch(u)).blob()); return im; };
    try { const c = D?.kept(page)?.clean; if (c) { const im = await load(c), s = im.width / innerWidth, q = place(); post({ pic: { im, w: im.width, h: im.height, x: q.x * s, y: q.y * s, r: q.r * s, hub: true } }); requestAnimationFrame(() => setTimeout(() => D.ready(), 60)); return; } } catch (e) { console.warn(e); }
    D?.ready();
    try { const tall = innerHeight > innerWidth, im = await load(new URL(`img/end-${page}${tall ? '-tall' : ''}.webp`, D?.base || '../')), W = im.width, H = im.height, q = D.place(page, W, H); post({ pic: { im, w: W, h: H, ...q } }); } catch (e) { console.warn(e); }
  }
  // the swimmer comes after the picture; not for somebody who has hidden him on a page
  async function david() { try { let no = null; try { no = localStorage.getItem('david'); } catch {} if (no !== 'off') post({ man: await createImageBitmap(await (await fetch(new URL('mascot/swim.webp', D?.base || me))).blob()) }); } catch (e) { console.warn(e); } }
  picture().then(david);
  addEventListener('resize', () => post({ size: args() }));
  window.__boot = m => post(m);
})();
