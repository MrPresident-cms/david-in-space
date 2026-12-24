// David in Space, the hub: five things, one scene, one renderer. The places come from hub.css; without WebGL the pictures move instead.
const Q = new URLSearchParams(location.search), STILL = Q.has('still'), root = document.documentElement, body = document.body, DIS = window.DIS;
const calm = matchMedia('(prefers-reduced-motion:reduce)'), canvas = document.getElementById('space');
const DIST = 10, T = Math.tan(14 * Math.PI / 180), FLY = 1.6, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x;
const ease = x => x < .5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2, soft = x => x * x * (3 - 2 * x);
const things = [...document.querySelectorAll('#row li')].map((li, i) => ({ i, li, a: li.firstElementChild, img: li.querySelector('img'), label: li.querySelector('.label'), name: li.dataset.name, file: li.dataset.module, open: li.firstElementChild.hasAttribute('href'), hover: 0, dim: 0, vx: 0, vy: 0, z: .8 - i * .5 }));
let W = 1, H = 1, on = -1, time = 12, fly = null, e = 0, gone = false, mx = 0, my = 0, sx = 0, sy = 0, seen = false, stage = null;

/* ---- David in his suit: mascot/mascot.js, drawn in the same scene, lives in the whole window. ?nomascot leaves him out ---- */
const pal = { on: !Q.has('nomascot'), mod: null, names: [], id: null, took: -1e9 };
const tell = (type, o) => { const d = { type, name: o?.name ?? null, open: o?.open ?? null }; dispatchEvent(new CustomEvent('hub', { detail: d })); };

/* ---- places: everything is thought in window pixels, then turned into the world ---- */
function measure() {
  W = innerWidth; H = innerHeight;
  for (const o of things) { const b = o.li.getBoundingClientRect(); o.r0 = b.width / 2; o.x0 = b.left + o.r0; o.y0 = b.top + o.r0; o.lx = b.left + o.label.offsetLeft + o.label.offsetWidth; o.ly = b.top + o.label.offsetTop + o.label.offsetHeight; }
  pal.title = document.querySelector('h1').getBoundingClientRect(); pal.names = [...things.map(o => { const b = o.li.getBoundingClientRect(), l = o.label, x = b.left + l.offsetLeft, y = b.top + l.offsetTop; return { left: x, top: y, right: x + l.offsetWidth, bottom: y + l.offsetHeight }; })].map(b => ({ x0: b.left, y0: b.top, x1: b.right, y1: b.bottom }));
  const a = things[0], b = things[4], l = Math.hypot(b.x0 - a.x0, b.y0 - a.y0) || 1; measure.dir = [(b.x0 - a.x0) / l, (b.y0 - a.y0) / l];
  stage?.size();
}
const cam = { x: 0, y: 0, z: DIST, v: { x: 0, y: 0, z: 0 } }, was = { x: 0, y: 0, z: DIST };
/** speed of the camera, for the streaks of the wind */
function speed(dt) { const k = dt > 0 ? 1 / dt : 0; for (const a of ['x', 'y', 'z']) { const v = clamp((cam[a] - was[a]) * k, -30, 30); cam.v[a] = fly && !fly.wait ? v : 0; was[a] = cam[a]; } }
function pose(dt) {
  const still = calm.matches, k = still ? 1 : 1 - Math.exp(-dt * 6.5), target = fly ? fly.i : on, any = target >= 0 && !(fly && fly.back);
  sx += ((seen && !still ? mx : 0) - sx) * (still ? 1 : 1 - Math.exp(-dt * 2.6)); sy += ((seen && !still ? my : 0) - sy) * (still ? 1 : 1 - Math.exp(-dt * 2.6));
  const by = !still && !fly && pal.mod?.touching?.();                    // the thing that he plays with wakes up too
  for (const o of things) { const h = any && o.i === target ? 1 : by && by.name === o.name ? by.k : 0; o.hover += (h - o.hover) * k; o.dim += ((any && !h ? 1 : 0) - o.dim) * k; }
  const f = fly && things[fly.i], g = soft(e);
  for (const o of things) {
    let x = o.x0, y = o.y0, r = o.r0;
    if (!still) { y += Math.sin(time * .55 + o.i * 1.9) * 2.2; r *= 1 + .007 * Math.sin(time * .8 + o.i * 2.4) + (o.open ? .13 : .06) * o.hover; }
    for (const p of things) if (p !== o && !still) { const s = Math.sign(o.i - p.i), q = p.hover * p.r0 * (p.open ? .2 : .1) * .4 ** (Math.abs(o.i - p.i) - 1); x += measure.dir[0] * s * q; y += measure.dir[1] * s * q; }
    if (f && o !== f) { const s = Math.sign(o.i - f.i), q = g * g * Math.max(W, H) * .42; x += measure.dir[0] * s * q; y += measure.dir[1] * s * q; }
    const d = DIST - o.z, u = d * T / (H / 2); o.X = (x - W / 2) * u; o.Y = -(y - H / 2) * u; o.Z = o.z; o.R = r * u; o.x = x; o.y = y;
  }
  cam.x = sx * .2; cam.y = -sy * .13; cam.z = DIST;
  if (f) {                                                             // one straight flight: the distance shrinks evenly, the thing glides to its place on the next page
    const n = DIS.place(f.name, W, H), d0 = DIST - f.Z, d1 = f.R * (H / 2) / (T * n.r), d = d0 * (d1 / d0) ** e, u = d * T / (H / 2);
    const X = f.X - (mix(f.x, n.x, e) - W / 2) * u, Y = f.Y + (mix(f.y, n.y, e) - H / 2) * u; cam.x = X + cam.x * (1 - e); cam.y = Y + cam.y * (1 - e); cam.z = f.Z + d;
  }
  for (const o of things) {
    const u = (cam.z - o.Z) * T / (H / 2); o.px = W / 2 + (o.X - cam.x) / u; o.py = H / 2 - (o.Y - cam.y) / u; o.pr = o.R / u;
    if (e < .4) {                                                      // the name goes with its thing, but never over the edge of the window
      const lx = Math.min(o.px - o.x0, W - 10 - o.lx), ly = Math.min(o.py - o.y0 + (o.pr - o.r0) * (W < 600 && H > W ? 0 : .8), H - 8 - o.ly); o.label.style.transform = `translate(${lx.toFixed(2)}px,${ly.toFixed(2)}px)`;
    }
    if (!o.mod) { o.img.style.transform = `translate(${(o.px - o.x0).toFixed(2)}px,${(o.py - o.y0).toFixed(2)}px) scale(${(o.pr / o.r0).toFixed(4)})`; o.img.style.opacity = 1 - .5 * o.dim; }
  }
}

/* ---- choosing ---- */
const rest = things.findIndex(o => o.li.classList.contains('main'));
function mark() { const m = on < 0 ? rest : on; things.forEach(o => o.li.classList.toggle('on', o.i === m)); }
function choose(i) { if (fly || on === i) return; on = i; mark(); wake(); tell(i < 0 ? 'leave' : 'hover', things[i]); if (i >= 0 && things[i].open) fetchPage(things[i]); }
const asked = new Set();
function fetchPage(o) { if (asked.has(o.name) || navigator.connection?.saveData) return; asked.add(o.name); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = o.a.href; document.head.append(l); }
let touchTimer, grab = null, dropped = -1e9;
for (const o of things) {
  o.a.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') choose(o.i); });
  o.a.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse') choose(things.findIndex(q => q.a === document.activeElement && q.a.matches(':focus-visible'))); });
  o.a.addEventListener('focus', () => { if (o.a.matches(':focus-visible')) choose(o.i); });
  o.a.addEventListener('blur', () => { if (on === o.i) choose(-1); });
  // grab and turn: a pull turns the thing, a short click flies in
  o.a.draggable = false; o.a.addEventListener('dragstart', ev => ev.preventDefault());
  o.a.addEventListener('pointerdown', ev => { if (ev.button || fly || !o.mod || ev.target.closest('.label')) return; grab = { o, id: ev.pointerId, x: ev.clientX, y: ev.clientY, sum: 0, at: ev.timeStamp }; o.vx = o.vy = 0; });
  o.a.addEventListener('pointermove', ev => {
    if (!grab || grab.o !== o || ev.pointerId !== grab.id) return; const dx = ev.clientX - grab.x, dy = ev.clientY - grab.y; grab.sum += Math.hypot(dx, dy); grab.x = ev.clientX; grab.y = ev.clientY;
    if (grab.sum < 6) return; if (!grab.on) { grab.on = true; try { o.a.setPointerCapture(ev.pointerId); } catch {} root.classList.add('grabbing'); choose(o.i); }
    const s = 1 / Math.max(40, o.pr), dt = Math.max(.008, (ev.timeStamp - grab.at) / 1000); grab.at = ev.timeStamp; stage?.turn(o, dx * s, dy * s); o.vx = mix(o.vx, dx * s / dt, .35); o.vy = mix(o.vy, dy * s / dt, .35); wake();
  });
  const drop = ev => { if (!grab || grab.o !== o) return; if (grab.on) { dropped = performance.now(); root.classList.remove('grabbing'); if (ev.timeStamp - grab.at > 90 || calm.matches) o.vx = o.vy = 0; if (ev.pointerType !== 'mouse') choose(-1); } grab = null; };
  o.a.addEventListener('pointerup', drop); o.a.addEventListener('pointercancel', drop);
  o.a.addEventListener('click', ev => {
    if (performance.now() - dropped < 350) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }
    if (!o.open) { ev.preventDefault(); tell('soon', o); choose(o.i); clearTimeout(touchTimer); if (!o.a.matches(':hover')) touchTimer = setTimeout(() => choose(-1), 1800); return; }
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button) return;
    if (fly && !fly.back) return;                                      // second click: go at once
    ev.preventDefault(); ev.stopPropagation(); enter(o);
  });
}
document.getElementById('row').addEventListener('keydown', ev => {
  const i = things.findIndex(o => o.a === document.activeElement), s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key]; if (i < 0 || !s) return;
  ev.preventDefault(); things[clamp(i + s, 0, 4)].a.focus();
});
addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse') return; seen = true; mx = ev.clientX / W * 2 - 1; my = ev.clientY / H * 2 - 1; mouse[0] = ev.clientX; mouse[1] = ev.clientY; if (on < 0 && !fly) { const a = ev.target.closest?.('#row a'); if (a) choose(things.findIndex(o => o.a === a)); } }, { passive: true });
root.addEventListener('pointerleave', () => { seen = false; });
const mouse = [0, 0];
// David first: whoever takes him by an arm does not turn or open the thing behind him
const mine = ev => { ev.preventDefault(); ev.stopImmediatePropagation(); };
addEventListener('pointerdown', ev => {
  if (ev.button || fly || gone || grab || pal.id !== null || !pal.mod) return; const x = ev.clientX, y = ev.clientY, touch = ev.pointerType !== 'mouse';
  if (!pal.mod.down(x, y, ev.timeStamp, touch && !ev.target.closest?.('#row a') ? 10 : 2)) return;            // fingers get a little more, but not beside a thing
  mine(ev); pal.id = ev.pointerId; try { root.setPointerCapture(ev.pointerId); } catch {} root.classList.add('grabbing'); wake();
}, true);
addEventListener('pointermove', ev => {
  if (pal.id === ev.pointerId) { mine(ev); pal.mod?.move(ev.clientX, ev.clientY, ev.timeStamp); wake(); }
  else if (pal.id === null && ev.pointerType === 'mouse' && !ev.buttons) root.classList.toggle('on-david', !fly && !!pal.mod?.hit(ev.clientX, ev.clientY, 2));
}, true);
const drop = ev => { if (pal.id !== ev.pointerId) return; mine(ev); pal.id = null; pal.took = performance.now(); root.classList.remove('grabbing'); pal.mod?.up(); wake(); };
addEventListener('pointerup', drop, true); addEventListener('pointercancel', drop, true);
addEventListener('click', ev => { if (ev.detail && performance.now() - pal.took < 350) mine(ev); }, true);

/* ---- the flight ---- */
function enter(o) {
  if (fly?.back) finishBack();
  on = o.i; mark(); fetchPage(o); if (calm.matches) return leave(o);
  fly = { i: o.i, t: 0, back: false }; root.classList.add('flying'); tell('fly', o); wake();
}
function leave(o) {
  if (gone) return; gone = true; let pic = null, clean = null;
  try { if (stage && !calm.matches && fly) { e = 1; pose(0); speed(0); pic = stage.picture(); if (o.name !== 'dyson-sphere') clean = stage.picture(true); } } catch {}
  DIS.keep(o.name, pic, time, clean); history.replaceState(null, '', '#' + o.name); location.href = o.a.href;
}
function back(name) { const i = things.findIndex(o => o.name === name && o.open); if (i < 0) return; fly = { i, t: 0, back: true, wait: true }; e = 1; on = -1; mark(); }
function takeOff() { if (!fly?.wait) return; fly.wait = false; DIS.ready(); tell('back', things[fly.i]); wake(); setTimeout(() => { root.classList.remove('flying'); delete root.dataset.near; }, STILL ? 0 : 850); }
function finishBack() { const i = fly?.i ?? rest; if (fly) tell('home', things[i]); fly = null; e = 0; root.classList.remove('flying'); delete root.dataset.near; history.replaceState(null, '', location.pathname + location.search); if (document.activeElement === body) things[i].a.focus({ focusVisible: false, preventScroll: true }); }
function advance(dt) {
  if (!fly || fly.wait || gone) return; fly.t = Math.min(1, fly.t + dt / FLY); e = fly.back ? 1 - ease(fly.t) : ease(fly.t);
  if (fly.t >= 1) fly.back ? finishBack() : leave(things[fly.i]);
}
const skip = () => { if (fly && !fly.wait) { fly.t = 1; if (fly.back) finishBack(); else leave(things[fly.i]); } };
addEventListener('keydown', ev => { if (ev.key === 'Escape' || (fly && (ev.key === 'Enter' || ev.key === ' '))) { if (fly) ev.preventDefault(); skip(); } });
addEventListener('click', skip);
addEventListener('pageshow', ev => { if (!ev.persisted) return; gone = false; if (calm.matches) { finishBack(); on = -1; mark(); return; } const n = location.hash.slice(1); if (n) { root.classList.add('flying'); back(n); requestAnimationFrame(takeOff); } });

/* ---- the clock ---- */
let raf = 0, last = 0, slow = 0, count = 0;
function tick(now) {
  raf = 0; const gap = (now - last) / 1000 || .016, dt = Math.min(.05, gap); last = now;
  if (gap < .5) stage?.pace(gap);
  if (!calm.matches) time += dt; advance(dt); pose(dt); speed(dt); stage?.draw(dt);
  if (!document.hidden && !gone && (!calm.matches || fly || count-- > 0 || pal.mod?.busy())) raf = requestAnimationFrame(tick);
}
function wake() { count = 3; if (!raf && !STILL) { last = performance.now(); raf = requestAnimationFrame(tick); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); });
let sizeTimer; addEventListener('resize', () => { clearTimeout(sizeTimer); sizeTimer = setTimeout(() => { measure(); wake(); }, 60); });
calm.addEventListener('change', wake);

measure(); mark();
if (root.dataset.near) { root.classList.add('flying'); time = DIS.kept(root.dataset.near)?.t || 0; back(root.dataset.near); }
else if (DIS.names.includes(location.hash.slice(1))) finishBack();
pose(0); wake(); document.fonts?.ready.then(measure);

/* ---- 3D ---- */
async function build() {
  const THREE = await import('three'), { createPost } = await import('./js/post.js'), { STARS } = await import('./js/stars.js'), { createSpace } = await import('./js/wind.js');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance', stencil: false });
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), chip = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
  if (!STILL && !Q.has('force') && /swiftshader|llvmpipe|software|basic render/i.test(chip)) { renderer.dispose(); throw Error('no graphics chip'); }
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.debug.checkShaderErrors = STILL;
  const small = Math.min(innerWidth, innerHeight) < 600 || matchMedia('(pointer:coarse)').matches, quality = Q.has('q') ? +Q.get('q') : small ? 0 : (navigator.hardwareConcurrency || 4) >= 8 ? 2 : 1;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, .05, 400), post = createPost(renderer), far = new THREE.Group();
  const space = createSpace({ quality, stars: STARS, far }); scene.add(space.show, space.near);
  const veilGeo = new THREE.PlaneGeometry(2.9, 2.9), veil = () => new THREE.Mesh(veilGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform float a;void main(){gl_FragColor=vec4(0.,0.,0.,a*(1.-smoothstep(.9,1.42,length(p))));}' }));
  const light = new THREE.Vector3(-.55, .5, .67);
  await Promise.all(things.map(async o => {
    try { const m = await (await import(`./objects/${o.file}.js`)).create({ renderer, quality: o.file === 'weave' ? 0 : quality, plate: space.rt.texture, plateSize: [1, 1] }); o.holder = new THREE.Group(); o.turn = new THREE.Group(); o.turn.add(m.group); o.holder.add(o.turn); o.veil = veil(); o.veil.renderOrder = 40 + o.i; o.holder.add(o.veil); scene.add(o.holder); o.ready = m; }
    catch (err) { console.error(o.file, err); }
  }));
  const loose = things.filter(o => o.ready), lens = []; loose.forEach(o => o.ready.group.traverse(m => { const p = m.material?.uniforms?.plateSize; if (p) lens.push(p.value); })); if (!loose.length) throw Error('no things');
  const steps = [1, .85, .7, .56, .45]; let level = Q.has('dpr') ? 0 : quality ? 0 : 1, avg = 0, n2 = 0, dead = false;
  const home = new THREE.Quaternion(), qa = new THREE.Quaternion(), ax = new THREE.Vector3();
  const S = {
    turn(o, a, b) { const l = Math.hypot(a, b); if (!l || !o.turn) return; o.free ||= o.turn.quaternion.clone(); o.free.premultiply(qa.setFromAxisAngle(ax.set(b / l, a / l, 0), l)).normalize(); },
    size() { const ratio = Q.has('dpr') ? +Q.get('dpr') : Math.min(devicePixelRatio || 1, quality === 2 ? 2 : 1.6) * steps[level]; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); const w = Math.round(W * ratio), h = Math.round(H * ratio); post.size(w, h, quality ? 4 : 2, quality < 2); camera.aspect = W / H; camera.updateProjectionMatrix(); space.size(w, h, ratio); lens.forEach(p => p.set(T * W / H, T)); },
    pace(gap) { if (dead || STILL || Q.has('force')) return; avg += gap; if (++n2 < 40) return; const f = avg / n2; avg = n2 = 0; if (fly) return; if (f > 1 / 42) { if (level < steps.length - 1) { level++; S.size(); } else if (f > 1 / 14) { dead = true; quit(); } } },
    draw(dt) {
      camera.position.set(cam.x, cam.y, cam.z); camera.updateMatrixWorld(); far.position.copy(camera.position);
      if (pal.mod) {
        const m = pal.s; m.on = on < 0 ? null : things[on].name; m.fly = fly ? { name: things[fly.i].name, e, back: !!fly.back, wait: !!fly.wait } : null; m.calm = calm.matches; m.mouse = seen ? mouse : null;
        try { pal.mod.update(dt, m); } catch (err) { console.error('mascot', err); dropPal(); }
      }
      space.avoid?.(...(pal.mod ? pal.mod.room() : [0, 0, 0, 0, 0]), W, H);                               // the stars give way to him
      space.update(time, dt, things, cam.v);
      for (const o of loose) {
        o.holder.position.set(o.X, o.Y, o.Z); o.holder.scale.setScalar(o.R); o.holder.visible = o.px + o.pr * 1.6 > 0 && o.px - o.pr * 1.6 < W && o.py + o.pr * 1.6 > 0 && o.py - o.pr * 1.6 < H;
        o.veil.position.z = 1.05; o.veil.material.uniforms.a.value = .58 * o.dim; o.veil.visible = o.dim > .01;
        if (grab?.o !== o && (o.vx || o.vy)) { S.turn(o, o.vx * dt, o.vy * dt); const k = Math.exp(-dt * 1.7); o.vx *= k; o.vy *= k; if (Math.hypot(o.vx, o.vy) < .01) o.vx = o.vy = 0; }
        if (o.free) { if (fly?.i === o.i) { o.vx = o.vy = 0; o.turn.quaternion.copy(o.free).slerp(home, soft(Math.min(1, e * 1.15))); if (fly.back) { o.free = null; o.turn.quaternion.identity(); } } else o.turn.quaternion.copy(o.free); }
        if (o.holder.visible) o.ready.update(time, dt, { hover: o.hover, zoom: fly && fly.i === o.i ? e : 0, px: seen ? clamp((mouse[0] - o.px) / o.pr, -1, 1) : 0, py: seen ? clamp((o.py - mouse[1]) / o.pr, -1, 1) : 0, camera, light });
      }
      space.render(renderer, camera); scene.updateMatrixWorld(); post.render(scene, camera, 1, (time * 60 % 97) | 0, S.photo ? 1 : pal.mod && pal.mod.near(pal.title) ? pal.mod.group : 0);
    },
    picture(clean) { const hide = clean ? [space.wind, space.near, pal.mod?.group].filter(m => m?.visible) : []; hide.forEach(m => { m.visible = false; }); S.photo = true; S.draw(0); S.photo = false; hide.forEach(m => { m.visible = true; }); const w = Math.min(clean ? 2000 : 1920, canvas.width), c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * canvas.height / canvas.width); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .86); },
    renderer, scene, camera, post, space,
  };
  function dropPal() { if (!pal.mod) return; const m = pal.mod; pal.mod = null; pal.id = null; root.classList.remove('grabbing', 'on-david'); m.group.removeFromParent(); try { m.dispose(); } catch {} }
  async function addPal() {                                             // after the five things, never in their way
    if (!pal.on) return;
    try {
      const m = await (await import('./mascot/mascot.js')).create({ THREE, renderer, quality, things: () => things.map(o => ({ name: o.name, x: o.px, y: o.py, r: o.pr, open: o.open })), size: () => ({ W, H, names: pal.names }) }), D = 3;
      pal.s = { place: () => ({ x: cam.x, y: cam.y, z: cam.z - D, u: D * T / (H / 2) }) };   // he keeps his distance to the eye, also during the flight
      if (!STILL) await renderer.compileAsync(m.group, camera, scene); if (!stage) return m.dispose(); scene.add(m.group); pal.mod = m; wake();
    } catch (err) { console.error('mascot', err); }
  }
  const quit = () => { stage = null; dropPal(); loose.forEach(o => { o.mod = null; o.li.classList.remove('has3d'); }); root.classList.remove('live'); setTimeout(() => { loose.forEach(o => o.ready.dispose()); space.dispose(); renderer.dispose(); }, 1000); };
  canvas.addEventListener('webglcontextlost', ev => { ev.preventDefault(); quit(); });
  stage = S; S.size(); loose.forEach(o => { o.mod = o.ready; });
  if (!STILL) await renderer.compileAsync(scene, camera);
  pose(0); S.draw(0); loose.forEach(o => o.li.classList.add('has3d')); root.classList.add('live');
  if (STILL) await addPal(); else setTimeout(addPal, 300);
  if (fly?.wait) setTimeout(takeOff, 60); wake();
}
const ready = (async () => {
  if (fly?.wait) setTimeout(takeOff, 2600);
  try { if (Q.has('posters')) throw Error('posters only'); await build(); } catch (err) { if (STILL) console.error(err.message); if (fly?.wait) takeOff(); }
})();
if (STILL || Q.has('force')) window.__hub = { ready, things, pal, get stage() { return stage; }, measure, set(s) { if ('t' in s) time = s.t; if ('on' in s) { on = s.on; mark(); things.forEach(o => { o.hover = +(o.i === on); o.dim = +(on >= 0 && o.i !== on); }); } if ('mouse' in s) { seen = !!s.mouse; if (s.mouse) { [mouse[0], mouse[1]] = s.mouse; sx = mx = mouse[0] / W * 2 - 1; sy = my = mouse[1] / H * 2 - 1; } } if ('fly' in s) { fly = s.fly == null ? null : { i: s.fly, t: 0, back: !!s.back }; e = s.e || 0; if (fly) { things.forEach(o => { o.hover = +(o.i === s.fly); o.dim = +(o.i !== s.fly); }); on = s.fly; mark(); } root.classList.toggle('flying', !!fly && e > .02); } if (fly && e > 0 && e < 1) { const x = e; e = Math.max(0, x - .02); pose(0); speed(0); e = x; pose(0); speed(.02 / (8 * Math.min(x, 1 - x) ** .75 * .84 / FLY)); } else { pose(0); speed(0); } stage?.draw(0); } };
