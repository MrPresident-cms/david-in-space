/* Resting points: the film stands still and hands over to a live 3D model in the same view.

   show3d(name, camera) -> Promise of a handle, or null when there is no model (then the film picture simply stays).
     name    'drum' | 'wheel' | 'weave', or any name given to provide()
     camera  the film's own camera: { target:[x,y,z], distance, az, el, roll, lens, sun:[x,y,z], earth:{dir,half,lon,lat} }   degrees, metres, lens in mm on 36 mm film
   provide(name, make): make(canvas, camera) returns { ready, setCamera(view), draw?(seconds), moves?, dispose() } or a promise of it.
     view = { ...camera, W, H, rect:{l,t,w,h} }   rect = where the whole 1280 x 544 film picture lies on the screen (CSS pixels), so model and film match on every screen. */
export const CAMERAS = {   // read from thermo/cinema/film.py (shot 2 at 0.7 s, shot 4 at 6.4 s) and movie/shots/sun_end.py
  drum: { target: [-.2, 0, .188], distance: 13.195, az: -50.93, el: 19.73, roll: -6, lens: 36, sun: [-.696, .06, .716], earth: { dir: [.0479, .3119, -.9489], half: 54.04, lon: -38, lat: 43 }, name: 'The packed drum' },
  wheel: { target: [40.286, -5.048, 0], distance: 453.58, az: -104.24, el: 56.34, roll: -10, lens: 34, sun: [0, 0, 1], earth: { dir: [.499, .4196, -.7582], half: 4.33, lon: -25, lat: 14 }, name: 'The open wheel' },
  weave: { target: [0, 0, 0], distance: 4.712, az: -20, el: 24, roll: -6, lens: 30, name: 'The whole Weave' } };
const MACHINE = new URL(document.querySelector('meta[name=machine]')?.content || 'explore/js/mount.js', document.baseURI).href;
/* the models of the page "The machine": film camera -> camera of explore/js/mount.js */
const toMount = v => ({ target: v.target, distance: v.distance, az: v.az, el: v.el, roll: v.roll, fov: 2 * Math.atan(18 / v.lens * 544 / 1280 * v.H / v.rect.h) * 180 / Math.PI, shift: [(v.rect.l + v.rect.w / 2) / v.W - .5, .5 - (v.rect.t + v.rect.h / 2) / v.H] });
const machine = model => async (canvas, cam) => { const { mount } = await import(MACHINE), m = mount(canvas, { model, camera: toMount(cam), light: { sun: cam.sun, earth: cam.earth, disc: false }, maxPixels: 2e6 }); m.setOpen(model === 'wheel' ? 1 : 0); return { ready: m.ready, setCamera: v => m.setCamera(toMount(v)), dispose: () => m.dispose() }; };
const makers = { drum: machine('drum'), wheel: machine('wheel'), weave: async c => (await import('./weave3d.js')).mountWeave(c) };
export const provide = (name, make) => { makers[name] = make; };
const box = document.getElementById('live3d'); let cur = null;
export async function show3d(name, camera = CAMERAS[name], place = null) {
  if (cur?.name === name) return cur.wait; hide3d(true); if (!makers[name]) return null;
  const canvas = document.createElement('canvas'); canvas.tabIndex = -1; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `${camera.name || name}. Turn it with the left and right arrow keys.`); box.replaceChildren(canvas);
  const me = cur = { name, camera, canvas, az: 0, el: 0, vaz: 0, vel: 0, held: false, used: false, on: false, place, dead: false };
  me.wait = (async () => { try { const m = await makers[name](canvas, { ...camera, ...(place || full()) }); if (me.dead) { m.dispose(); return null; } me.m = m; await m.ready; if (me.dead) return null; me.ok = true; put(me); return me; } catch (e) { me.failed = true; if (!me.dead) box.classList.remove('on'); return null; } })();
  return me.wait;
}
const full = () => { const W = innerWidth, H = innerHeight, k = Math.max(W / 1280, H / 544); return { W, H, rect: { l: (W - 1280 * k) / 2, t: (H - 544 * k) / 2, w: 1280 * k, h: 544 * k } }; };
function put(g, sway = 0, nod = 0) { const p = g.place || full(); g.m.setCamera({ ...g.camera, ...p, az: g.camera.az - g.az + sway, el: Math.max(-80, Math.min(86, g.camera.el + g.el + nod)) }); }
export function hide3d(now) { if (!cur) return; box.classList.remove('on'); cur.on = false; if (now) { cur.dead = true; cur.m?.dispose(); box.replaceChildren(); cur = null; } }
/* called by story.js on every picture while a resting point is near. in_: inside the resting point, moving: the reader scrolls, mx my: pointer -1..1 */
export function update(dt, time, { place, in_, moving, mx, my }) {
  const g = cur; if (!g?.ok) return false; const show = in_ && !g.failed; if (show !== g.on) { g.on = show; box.classList.toggle('on', show); g.canvas.tabIndex = show ? 0 : -1; }
  g.place = place; if (!g.held) { g.az += g.vaz * dt; g.el += g.vel * dt; const f = Math.exp(-2.6 * dt); g.vaz *= f; g.vel *= f; if (moving || !show) { const b = Math.exp(-5 * dt); g.az = ((g.az + 180) % 360 + 360) % 360 - 180; g.az *= b; g.el *= b; } }
  const pose = [g.az, g.el, mx, my, place.rect.l, place.rect.t, place.rect.w, place.W, place.H].map(x => x.toFixed(2)).join(); if (pose !== g.pose) { g.pose = pose; put(g, mx * 2.2, my * 1.4); } else if (!g.m.moves) return g.held || Math.abs(g.vaz) + Math.abs(g.vel) > .3;
  if (g.m.draw) g.m.draw(time); return show;
}
export const state = () => cur && { name: cur.name, ok: !!cur.ok, on: cur.on, used: cur.used, failed: !!cur.failed, az: cur.az };
/* turning: mouse in all directions, finger sideways (up and down stays scrolling), arrow keys */
let last = null;
box.addEventListener('pointerdown', e => { if (!cur?.on || e.button) return; cur.held = true; cur.vaz = cur.vel = 0; last = [e.clientX, e.clientY, performance.now()]; box.setPointerCapture(e.pointerId); box.classList.add('held'); wake(); });
box.addEventListener('pointermove', e => { const g = cur; if (!g?.held) return; const n = performance.now(), dt = Math.max((n - last[2]) / 1000, .004), k = 240 / Math.max(500, Math.min(innerWidth, 1100)), dx = (e.clientX - last[0]) * k, dy = e.pointerType === 'mouse' ? (e.clientY - last[1]) * k * .7 : 0; g.az += dx; g.el = Math.max(-100, Math.min(70, g.el + dy)); g.vaz = g.vaz * .6 + dx / dt * .4; g.vel = g.vel * .6 + dy / dt * .4; if (Math.abs(g.az) > 6) g.used = true; last = [e.clientX, e.clientY, n]; wake(); });
const drop = () => { if (!cur?.held) return; cur.held = false; if (performance.now() - last[2] > 90) cur.vaz = cur.vel = 0; box.classList.remove('held'); wake(); };
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(n, drop);
box.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || !cur) return; e.preventDefault(); cur.vaz += d * 42; cur.used = true; wake(); });
let wake = () => { }; export const onWake = f => { wake = f; };
