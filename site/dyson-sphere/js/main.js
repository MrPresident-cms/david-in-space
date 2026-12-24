// Dyson sphere: one star, one set of plates. Scrolling moves a point p along the steps; the picture follows it with inertia.
const Q = new URLSearchParams(location.search), root = document.documentElement; root.classList.add('js');
const steps = [...document.querySelectorAll('.step')], keys = steps.map(s => s.dataset.k), txt = steps.map(s => s.querySelector('.txt')), tabs = [...document.querySelectorAll('#rail a')], parts = tabs.map(a => document.querySelector(a.hash));
const calm = matchMedia('(prefers-reduced-motion: reduce)'), still = Q.has('still'), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, lerp = (a, b, x) => a + (b - a) * x;
const film = document.getElementById('film'), view = document.getElementById('view'), stills = document.getElementById('stills');

// one line per step. x,y: where the star stands on the screen (wide), r: radius of the shell as part of the height; f: shape; b: how much of the shell stands
const D = { x: .61, y: .5, r: .33, ty: .30, tr: .40, az: 0, el: 12, f: 1, b: 0, crack: 0, drift: 0, hot: 1, red: 0, gain: 1, glow: 1, star: 8, key: 1, heat: 0, ir: 0, lines: 0, pair: 0, sails: 0, crash: 0, dust: 0, gal: 0, sky: 1, hub: 0, earth: 0, day: 1, rock: 0, film: 0, fill: 0 };
const K = {
  hero: { b: 0, az: 0, el: 0, r: .2855, tr: .346, glow: 0, sky: 1, hub: 1, ty: .34 },
  lost: { b: 0, az: 14, el: 6, r: .80, tr: 1.1, hot: 0, gain: 1, glow: .8, star: 7 },
  idea: { b: .52, az: 40, el: 16, x: .66, r: .30, hot: .75 },
  y1937: { b: .20, az: 62, el: 4, r: .30, sky: 1.4 },
  y1960: { b: 0, az: 78, el: 2, y: .4, film: 1 }, reply: { b: 0, az: 84, el: 2, y: .4, film: 1 },
  y1964: { b: 0, az: 100, el: 8, r: 1.2, tr: 1.7, hot: 0, gain: 1, glow: .9 },
  y2009: { b: 1, az: 130, el: 10, r: .30, ir: 1, key: .25, sky: 1.2 },
  y2024: { b: 0, az: 150, el: 10, r: .26, tr: .34, red: 1, hot: 0, gain: .75, glow: 1, sky: 1.8 },
  y2026: { b: 0, az: 162, el: 10, r: .46, tr: .55, red: 1, hot: 0, gain: .45, glow: .8, gal: 1, sky: 1.2 },
  shell: { b: 1, az: 196, el: 14, r: .33, key: 1.25 },
  ring: { f: 2, az: 220, el: 15, x: .66, r: .30, tr: .33 },
  swarm: { f: 3, az: 246, el: 14, x: .65, r: .29, tr: .33, lines: 1, sails: 1 },
  hold: { b: .70, az: 354, el: 14, x: .62, r: .31, star: 11, drift: 1, heat: 1 },
  strong: { b: 1, az: 372, el: 10, x: .64, r: .31, star: 15, drift: .25, crack: 1, heat: .3 },
  mass: { b: 1, az: 392, el: 12, x: .67, r: .20, tr: .29, crack: 3.2, hot: 1 },
  cross: { f: 3, az: 420, el: 22, x: .67, r: .30, tr: .36, lines: .6, sails: 1, crash: 1, pair: 1, dust: .12 },
  launch: { f: 3, az: 440, el: 10, r: .16, tr: .2, x: .56, y: .30, ty: .2, lines: .5, sails: .8, earth: 1, rock: 1, dust: .0 },
  earth: { b: 1, az: 462, el: 10, r: .17, tr: .2, x: .56, y: .30, ty: .2, earth: 1, day: .10, key: .6 },
  weave: { f: 4, az: 536, el: 21, x: .67, r: .275, tr: .315, fill: 1 }, open: { f: 4, az: 543, el: 25, x: .68, r: .265, tr: .30, fill: .8 }, arc: { f: 4, az: 551, el: 15, x: .67, r: .275, tr: .30, fill: 1 }
};
const S = keys.map(k => ({ ...D, ...K[k] })), num = Object.keys(D).filter(k => k !== 'f'), cur = {};
function state(p) {                                   // the picture at the place p (0 = first step)
  const i = clamp(Math.floor(p), 0, S.length - 1), j = Math.min(i + 1, S.length - 1), e = sm(.10, .90, p - i); for (const k of num) cur[k] = lerp(S[i][k], S[j][k], e);
  cur.fa = S[i].f; cur.fb = S[j].f; cur.m = S[i].f === S[j].f ? 0 : e; cur.film = S[i].film && S[j].film ? 1 : S[j].film ? sm(.45, .85, p - i) : S[i].film ? 1 - sm(.10, .50, p - i) : 0; return cur;
}

// ---------- scroll ----------
let W = 0, H = 0, tall = false, mid = [], ends = [];
function measure() { W = innerWidth; H = innerHeight; tall = H > W; const y = scrollY; mid = steps.map(s => { const r = s.getBoundingClientRect(); return r.top + y + (r.height - H) / 2; }); mid[0] = 0; const max = root.scrollHeight - H; mid[mid.length - 1] = Math.min(mid.at(-1), max); ends = parts.map(s => { const r = s.getBoundingClientRect(); return [r.top + y, r.bottom + y]; }); }
function place(y) { let i = 0; while (i < mid.length - 1 && y >= mid[i + 1]) i++; return i >= mid.length - 1 ? mid.length - 1 : i + clamp((y - mid[i]) / (mid[i + 1] - mid[i])); }
let tabNow = -1; const seen = [];
function words(p) {
  txt.forEach((t, i) => { const d = p - i, o = i === steps.length - 1 && d > 0 ? 1 : 1 - sm(.26, .46, Math.abs(d)); if (seen[i] !== o) { seen[i] = o; t.style.opacity = o; t.classList.toggle('off', o < .3); } });
  const y = scrollY + H * .5; let n = 0; ends.forEach(([a, b], i) => { if (y >= a) n = i; tabs[i].style.setProperty('--p', clamp((scrollY + H * .5 * (i ? 1 : clamp(scrollY / H * 2)) - a) / (b - a)).toFixed(3)); }); if (n !== tabNow) { tabNow = n; tabs.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
}
function go(i, focus) { const y = Math.max(0, mid[i]); scrollTo({ top: y, behavior: calm.matches ? 'auto' : 'smooth' }); if (focus) { const h = txt[i].querySelector('h1,h2,h3'); h.tabIndex = -1; h.focus({ preventScroll: true }); } }
tabs.forEach((a, n) => a.addEventListener('click', e => { e.preventDefault(); const i = steps.findIndex(s => parts[n].contains(s)); history.replaceState(null, '', a.hash); go(i, e.detail === 0); }));
addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('summary,.src')) return; const d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key] || (e.key === ' ' && e.target === document.body ? (e.shiftKey ? -1 : 1) : 0); if (!d) return; e.preventDefault(); const p = place(want ?? scrollY), i = clamp(d > 0 ? Math.floor(p + .02) + 1 : Math.ceil(p - .02) - 1, 0, steps.length - 1); want = mid[i]; clearTimeout(wt); wt = setTimeout(() => want = null, 700); go(i); });
let want = null, wt = 0;
const spot = { p: 0, v: 0, ball: 0 }; let guest; const david = THREE => guest ??= import('./david.js').then(m => m.david({ THREE, keys, txt, now: spot, state })).catch(() => {});   // the small astronaut; without him the page is the same

// ---------- the film of the study, matched to the star ----------
let F = null; const pic = [];
async function filmLoad() { if (F) return; F = {}; const j = await (await fetch('film/film.json')).json(); F = tall ? { n: j.pn, w: j.pw, h: j.h, ball: j.pball, name: i => 'film/p' + String(i).padStart(2, '0') } : { n: j.n, w: j.w, h: j.h, ball: j.ball, name: i => 'film/' + String(i).padStart(2, '0') };
  const get = i => new Promise(r => { const im = new Image(); im.onload = () => { pic[i] = im; r(); }; im.onerror = r; im.src = F.name(i) + '.webp'; }); for (const st of [8, 4, 2, 1]) { const l = []; for (let i = 0; i < F.n; i += st) if (!pic[i]) l.push(i); for (let a = 0; a < l.length; a += 6) await Promise.all(l.slice(a, a + 6).map(get)); } }
const fx = film.getContext('2d'); let fKey = '';
function filmAt(p, sx, sy) {                          // returns the radius the star must have on the screen, in CSS px
  if (!F?.ball) return 0; const a = keys.indexOf('y1960') - .55, q = clamp((p - a) / 2.15), i = q * (F.n - 1), n = Math.round(i); let k = n; for (let d = 0; d < F.n && !pic[k]; d++) k = clamp(n + (d % 2 ? -1 : 1) * (d + 1 >> 1), 0, F.n - 1); const [bx, by, br] = F.ball[k];
  const bottom = tall ? H * .70 : H, s = Math.max(sx * W / bx, (1 - sx) * W / (F.w - bx), sy * H / by, (bottom - sy * H) / (F.h - by)), im = pic[k], o = cur.film; film.style.opacity = im ? o : 0;
  const dpr = Math.min(devicePixelRatio || 1, 1.5), key = `${k}|${W}|${H}|${!!im}`; if (o > 0 && im && key !== fKey) { fKey = key; const w = Math.round(W * dpr), h = Math.round(H * dpr); if (film.width !== w || film.height !== h) { film.width = w; film.height = h; } fx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.clearRect(0, 0, W, H); fx.fillStyle = '#000'; fx.fillRect(0, 0, W, H); fx.imageSmoothingQuality = 'high'; fx.drawImage(im, sx * W - bx * s, sy * H - by * s, F.w * s, F.h * s); if (tall) { const g = fx.createLinearGradient(0, H * .44, 0, H * .70); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000'); fx.fillStyle = g; fx.fillRect(0, H * .44, W, H); } }
  return br * s;
}

// ---------- stills: reduced motion, or no WebGL ----------
let stillsOn = false;
function useStills() { if (stillsOn) return; stillsOn = true; view.style.display = film.style.display = 'none'; const f = () => { const p = Math.round(place(scrollY)); spot.p = p; words(calm.matches ? p : place(scrollY)); [p, p + 1].forEach(i => { if (!keys[i]) return; let im = stills.querySelector(`[data-i="${i}"]`); if (!im) { im = new Image(); im.alt = ''; im.dataset.i = i; im.src = `img/${tall ? 't' : 'w'}/${keys[i]}.webp`; stills.append(im); } im.classList.toggle('on', i === p); }); stills.querySelectorAll('.on').forEach(m => +m.dataset.i !== p && m.classList.remove('on')); }; addEventListener('scroll', f, { passive: true }); addEventListener('resize', () => { const t = tall; measure(); if (t !== tall) stills.replaceChildren(); f(); }); f(); window.DIS?.ready?.(); david(); }

// ---------- 3D ----------
async function start() {
  measure(); if (calm.matches && !still) return useStills();
  let THREE, R; try { const c = document.createElement('canvas').getContext('webgl2'); if (!c) return useStills(); c.getExtension('WEBGL_lose_context')?.loseContext(); THREE = await import('three'); R = new THREE.WebGLRenderer({ canvas: view, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false }); } catch (e) { return useStills(); }
  const gl = R.getContext(), ri = gl.getExtension('WEBGL_debug_renderer_info'); if (!still && !Q.has('force') && ri && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(ri.UNMASKED_RENDERER_WEBGL))) { R.dispose(); return useStills(); }
  R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace;
  const [{ makePanels }, X, { createPost }] = await Promise.all([import('./panels.js'), import('./world.js'), import('./post.js')]);
  const phone = matchMedia('(pointer: coarse)').matches || W < 761, U = {}; for (const k of ['t', 'uM', 'uFa', 'uFb', 'uCrack', 'uB', 'uDust', 'uW', 'uStar', 'uKey', 'uHeat', 'uIR', 'uFill', 'uHot', 'uRed', 'uGain', 'uGlow', 'uSky', 'uLines', 'uPair', 'uSails', 'uCrash', 'uGal', 'uDay', 'uRock', 'uHub', 'tB', 'px', 'pv', 'tD', 'tN', 'tM', 'tS', 'tE', 'tC']) U[k] = { value: 0 };
  U.px.value = 1; for (const [k, v] of [['uDrift', [0, 0, 0]], ['uK1', [-.466, .544, .699]], ['uK2', [.92, -.10, .10]], ['uSunE', [-.8, .5, .3]]]) U[k] = { value: new THREE.Vector3(...v) };
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 200), sky = X.makeSky(U), star = X.makeStar(U), quality = Q.has('q') ? +Q.get('q') : Math.min(innerWidth, innerHeight) < 600 || phone ? 0 : (navigator.hardwareConcurrency || 4) >= 8 ? 2 : 1, pan = makePanels(U, [7, 8, 9][quality]), circles = X.makeCircles(U), sails = X.makeSails(U, phone ? 3000 : 8000), crash = X.makeCrashes(U), gal = X.makeGalaxy(U), earth = X.makeEarth(U);
  scene.background = new THREE.Color(0); scene.add(sky, star, pan.mesh, circles, sails, crash, gal, earth); [U.tS.value, U.tM.value, U.tN.value, U.tB.value] = await Promise.all([X.tex('sun.webp'), X.tex('milkyway.webp', true), X.tex('../objects/tex/noise.png'), X.tex('band.webp', true)]);
  const hub = await (await import('../objects/dyson.js')).create({ renderer: R, quality, sky: U.tM.value }), hubR = 1 / .865; hub.group.scale.setScalar(hubR); hub.star.visible = false; scene.add(hub.group); const sun0 = new THREE.Vector3(-6, 7, 9); let earthOn = false;
  const post = createPost(R); 
  let scale = Math.min(devicePixelRatio || 1, phone ? 1.6 : 1.5); if (Q.has('dpr')) scale = +Q.get('dpr'); const key1 = U.uK1.value.clone(), key2 = U.uK2.value.clone(), v = new THREE.Vector3(), m3 = new THREE.Matrix3();
  function size() { measure(); R.setPixelRatio(1); const w = Math.round(W * scale), h = Math.round(H * scale); R.setSize(w, h, false); post.size(w, h, phone ? 2 : 4, phone || scale < 1); U.px.value = scale; U.pv.value = h / 900; }
  let ptr = [0, 0], ps = [0, 0], awake = 0, lit = root.dataset.fromHub === undefined ? .5 : 1; if (!phone) addEventListener('pointermove', e => ptr = [e.clientX / W * 2 - 1, e.clientY / H * 2 - 1], { passive: true });
  function draw(p, t, dt = 0) {
    const c = state(p), sx = tall ? .5 : c.x, sy = tall ? c.ty : c.y; U.t.value = t; const starPx = c.film > 0 ? filmAt(p, sx, sy) : (film.style.opacity = 0); spot.p = p; spot.ball = starPx;
    if (c.film > .995 && F?.ball && pic.some(Boolean)) return;
    const f = Math.tan(cam.fov * Math.PI / 360), one = H / 2 / f; let dist = one / (tall ? c.tr * W : c.r * H); if (starPx > 0) dist = lerp(dist, one * X.RS / starPx, sm(0, .35, c.film));   // one: px of a thing of size 1 at distance 1
    ps[0] += (ptr[0] - ps[0]) * Math.min(1, dt * 2.5); ps[1] += (ptr[1] - ps[1]) * Math.min(1, dt * 2.5); if (!still) awake = Math.min(1, awake + dt / 3); const sway = still ? 0 : awake * awake;
    const a = (c.az + sway * (ps[0] * 3.5 + Math.sin(t * .11) * 1.6)) * Math.PI / 180, e = (c.el + sway * (ps[1] * 2.5 + Math.sin(t * .083 + 1) * 1.1)) * Math.PI / 180;
    cam.quaternion.setFromEuler(new THREE.Euler(-e, a, 0, 'YXZ')); cam.position.set(-(sx - .5) * W * dist / one, (sy - .5) * H * dist / one, dist).applyQuaternion(cam.quaternion); cam.aspect = W / H; cam.near = clamp(dist - 9, .05, 2); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    lit += (.45 + .15 * Math.sin(t * .5) - lit) * (still ? 1 : Math.min(1, dt * .8)); const burst = p < 1 ? sm(.08, .85, p) : 1; hub.group.visible = burst < .999; if (hub.group.visible) hub.update(t, dt, { hover: lit, zoom: 1, px: 0, py: 0, camera: cam, light: sun0, burst });
    U.uFa.value = c.fa; U.uFb.value = c.fb; U.uM.value = c.m; U.uB.value = c.b; U.uCrack.value = c.crack; U.uDust.value = c.dust + (c.crash > 0 ? .0 : 0); U.uStar.value = c.star * (c.red > .5 ? .4 : 1); U.uKey.value = c.key; U.uHeat.value = c.heat; U.uIR.value = c.ir; U.uFill.value = c.fill; U.uHot.value = c.hot; U.uRed.value = c.red; U.uGain.value = c.gain; U.uGlow.value = c.glow; U.uSky.value = c.sky; U.uLines.value = c.lines; U.uPair.value = c.pair; U.uSails.value = c.sails; U.uCrash.value = c.crash; U.uGal.value = c.gal; U.uDay.value = c.day; U.uRock.value = c.rock; U.uHub.value = c.hub; sky.userData.plate.visible = c.hub > .01;
    m3.setFromMatrix4(cam.matrixWorld); U.uK1.value.copy(key1).applyMatrix3(m3).normalize(); U.uK2.value.copy(key2).applyMatrix3(m3).normalize();
    v.set(tall ? .1 : .62, .06, tall ? .55 : .10).applyMatrix3(m3).normalize().multiplyScalar(c.drift * .60); U.uDrift.value.copy(v);
    pan.mesh.visible = c.b > 0 || c.m > 0 || c.fa > 1; pan.mesh.rotation.y = 0; circles.visible = c.lines + c.pair > .01; sails.visible = c.sails > .01; crash.visible = c.crash > .01; gal.visible = c.gal > .01; star.rotation.y = t * .02;
    earth.visible = c.earth > .01 && earthOn; if (c.earth > .001) { if (!U.tE.value) { U.tE.value = 1; U.tE.value = null; load(); } const z = 4, hh = z * f, er = (tall ? .56 * W / H * 1.05 : .60) * hh, ex = tall ? .40 : .84, ey = (tall ? .60 : .98) + 1 - sm(0, 1, c.earth); v.set((ex * 2 - 1) * hh * W / H, -(ey * 2 - 1) * hh, -z); earth.position.copy(v).applyMatrix4(cam.matrixWorld); earth.quaternion.copy(cam.quaternion); earth.scale.setScalar(er); earth.userData.ball.rotation.y = 2.2 + t * .004; U.uSunE.value.set(-.72, .62, .16).applyMatrix3(m3).normalize(); }
    post.render(scene, cam, 1, still ? 0 : t % 7);
  }
  let loading; function load() { loading ??= Promise.all([X.tex('earth.webp', true), X.tex('clouds.webp')]).then(([a, b]) => { U.tE.value = a; U.tC.value = b; earthOn = true; }); return loading; }
  size(); let tm; addEventListener('resize', () => { const w = innerWidth; if (phone && w === W && Math.abs(innerHeight - H) < 130) return; clearTimeout(tm); size(); });
  if (still) { view.classList.add('on'); document.getElementById('stage').style.backgroundImage = 'none'; await Promise.all([load(), filmLoad(), document.fonts.ready]); globalThis.__d = { keys, U, go: (p, t = 20, w = true) => { if (w) { scrollTo(0, lerp(mid[Math.floor(p)], mid[Math.min(Math.ceil(p), mid.length - 1)], p % 1)); words(p); } draw(p, t); return cur; }, mid }; await david(THREE); return; }
  let p = place(scrollY), v0 = 0, last = performance.now(), t = window.DIS?.kept?.('dyson-sphere')?.t ?? 20, slow = 0, nF = 0, lost = false; draw(p, t); words(p); view.classList.add('on'); setTimeout(() => document.getElementById('stage').style.backgroundImage = 'none', 900); await document.fonts.ready; window.DIS?.ready?.(); setTimeout(() => lost || david(THREE), root.dataset.fromHub === undefined ? 900 : 1700);
  addEventListener('scroll', () => { const q = place(scrollY); if (q > .6) filmLoad(); }, { passive: true }); if (p > .6) filmLoad();
  view.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; useStills(); });
  R.setAnimationLoop(now => { if (lost) return R.setAnimationLoop(null); const dt = Math.min(.05, (now - last) / 1000), raw = now - last; last = now; t += dt; const q = place(scrollY), k = 26, d = 2 * Math.sqrt(k); if (Math.abs(q - p) > 2.5) { p = q - Math.sign(q - p) * 2.5; v0 = 0; } v0 += (k * (q - p) - d * v0) * dt; p += v0 * dt; spot.v = v0; words(q); draw(clamp(p, 0, steps.length - 1), t, dt);
    if (raw < 200) { slow += raw; if (++nF === 50) { const ms = slow / nF; if (ms > 27 && scale > .6) { scale = Math.max(.6, scale * .8); size(); } else if (ms > 75 && !Q.has('force')) { R.setAnimationLoop(null); lost = true; useStills(); } slow = nF = 0; } } });
}
calm.addEventListener('change', () => location.reload());
start().then(() => { if (location.hash.length > 1 && !still) { const n = tabs.findIndex(a => a.hash === location.hash); if (n >= 0) scrollTo(0, mid[steps.findIndex(s => parts[n].contains(s))]); } });
