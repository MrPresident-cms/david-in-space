// Arc Two: The Weave. Engine of Arc One, made smaller: one camera with double numbers, flights between places, light, exposure, hands, panel.
import { setLoops } from './loops.js';
import * as THREE from '../vendor/three.module.min.js';
import * as M from './model.js';
import { V, slerp, zoomPath, dirFrom } from './camera.js';
import { createSky } from './sky.js';
import { createPost } from './post.js';
import { createSun } from './sun.js';
import { createRings } from './rings.js';
import { createMarks, createGlow } from './marks.js';
import { P_AU } from './orbits.js';
import { createScenes } from './scenes.js';
import { num, metres, watts, seconds } from './format.js';
import { dragbar } from './dragbar.js';
import { createMachine } from './machine.js';

const { C } = M, $ = id => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, lmix = (a, b, k) => Math.exp(mix(Math.log(a), Math.log(b), k)), sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches, MANUAL = !!window.__manual, LD = window.__load, P = P_AU * C.AU;
const fail = m => { $('fail').hidden = false; $('fail').textContent = m; };
const canvas = $('view'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, logarithmicDepthBuffer: true, powerPreference: 'high-performance' }); } catch (e) { fail('This page needs WebGL 2, and this browser does not offer it.'); LD?.finish(true); throw e; }
setLoops(renderer.getContext()); renderer.debug.checkShaderErrors = MANUAL; renderer.autoClear = false; renderer.info.autoReset = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.05, 1e13), sky = createSky(), post = createPost(renderer); scene.add(sky.object3D);
const swarm = new THREE.Group(); swarm.scale.setScalar(P); scene.add(swarm);                  // everything here is measured in p, the size of the ovals; the Sun is in the middle

// ---------- shared state, changed by the panel ----------
export const S = { t: 0, rate: 1, go: 0, mode: 'euv304', wind: 1, loops: 1, dist: 0, fade: 1, open: 1 };
const W = {}, world = { S, W, C, M, V, P, THREE, reduced, sun: () => [0, 0, 0], lift: () => [0, P * (S.lift ?? 0), 0], scene, renderer };

// ---------- camera ----------
const ptr = new Map(); let booting = true, last = 0;
const cam = { basis: { up: [0, 1, 0], front: [1, 0, 0] }, dist: 3e9, pos: [3e9, 0, 0], look: [0, 0, 0], up: [0, 1, 0], ex: 1, sunGain: 1, coronaGain: 1, min: 1, max: 1e13 };
let travel = null, cur = null, wanted = 'sun', scenes = [], drag = { az: 0, el: 0 };
const aim = { az: 0, el: 0, dist: 3e9, v: 0, w: 9, vx: 0, vy: 0, rest: 9, sway: 0, t: 0 }, glide = {};
const retarget = d => { aim.az = drag.az; aim.el = drag.el; aim.dist = d; aim.v = 0; aim.w = 9; aim.vx = aim.vy = 0; };
function motion(dt) {
  if (!dt) return; aim.t += dt; aim.rest += dt;
  if (!ptr.size) { aim.az += aim.vx * dt; aim.el = clamp(aim.el + aim.vy * dt, -1.6, 1.6); const f = Math.exp(-dt * 3.2); aim.vx *= f; aim.vy *= f; } else aim.rest = 0;
  const live = reduced ? 0 : clamp((aim.rest - 1.2) / 3, 0, 1); aim.sway = mix(aim.sway, live, 1 - Math.exp(-dt * 1.2)); if (cur?.drift) aim.az += cur.drift * aim.sway * dt;
  const k = 1 - Math.exp(-dt * 11); drag.az += (aim.az - drag.az) * k; drag.el += (aim.el - drag.el) * k; const A = (cur?.sway ?? 0) * aim.sway; aim.sx = A * Math.sin(aim.t * 0.21); aim.sy = A * 0.45 * Math.sin(aim.t * 0.157 + 1.1);
  if (!travel && cam.dist !== aim.dist) { const x = Math.log(cam.dist / aim.dist), n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; let y = x; for (let i = 0; i < n; i++) { aim.v += (-aim.w * aim.w * y - 2 * aim.w * aim.v) * h; aim.v = clamp(aim.v, -2.6, 2.6); y += aim.v * h; } cam.dist = Math.abs(y) < 1e-6 && Math.abs(aim.v) < 1e-5 ? aim.dist : clamp(aim.dist * Math.exp(y), cam.min, cam.max); }
  for (const id in glide) { const g = glide[id]; if (g.wait > 0) { g.wait -= dt; continue; } if (g.dur) { g.k = Math.min(1, g.k + dt / g.dur); const e = g.k * g.k * (3 - 2 * g.k); S[id] = g.a + (g.b - g.a) * e; if (g.k >= 1) { delete glide[id]; g.then?.(); } } else { S[id] += (g.b - S[id]) * (1 - Math.exp(-dt * 7)); if (Math.abs(g.b - S[id]) < (g.eps ?? 1e-3)) { S[id] = g.b; delete glide[id]; } } }
}
// play: move a value from a to b in some seconds. ease: let a value glide to b.
world.play = (id, a, b, dur, wait = 0, then) => { if (reduced) { S[id] = b; delete glide[id]; then?.(); return; } S[id] = a; glide[id] = { a, b, k: 0, dur, wait, then }; }; world.ease = (id, b, eps) => { if (reduced) { S[id] = b; delete glide[id]; } else glide[id] = { b, eps }; }; world.goal = id => glide[id] ? glide[id].b : S[id]; world.still = id => { delete glide[id]; }; world.playing = id => !!glide[id];
const viewDir = sc => dirFrom(sc.basis ? sc.basis(world) : cam.basis, (sc.az ?? 0) + drag.az + (aim.sx ?? 0), clamp((sc.el ?? 0) + drag.el + (aim.sy ?? 0), -1.5, 1.5));
// the same place, another picture: fly there without a new panel
world.refly = () => { const i = scenes.indexOf(cur), c = cur; ui.show(c); W.machine.scene(c, reduced); const A = cam.look.slice(), d0 = V.len(V.sub(cam.pos, cam.look)), dir0 = V.norm(V.sub(cam.pos, cam.look)), w1 = v(c.dist) * (c.fixed ? 1 : world.narrow()), B = world[c.focus ?? 'sun'](), path = zoomPath(V.len(V.sub(B, A)), d0, w1); drag.az = drag.el = 0; cam.min = c.min; cam.max = c.max; travel = reduced ? null : { k: 0, dur: clamp(path.S * 0.38, 1.6, 5), path, from: A, dir0, up0: cam.up.slice(), fov0: camera.fov, ex0: cam.ex, sg0: cam.sunGain, cg0: cam.coronaGain }; cam.dist = w1; retarget(w1); };
world.turn = (az, el) => { aim.az = az - (cur.az ?? 0); aim.el = el - (cur.el ?? 0); aim.vx = aim.vy = 0; aim.rest = 0; if (reduced) { drag.az = aim.az; drag.el = aim.el; } };
const trip = Object.assign(document.createElement('p'), { id: 'trip', hidden: true }); trip.setAttribute('role', 'status'); document.body.append(trip); let tripEnd = 0;
function line(sc, from) { clearTimeout(tripEnd); trip.hidden = !sc.way || !from || booting || !travel; if (trip.hidden) return; trip.textContent = sc.way; tripEnd = setTimeout(() => { trip.hidden = true; }, Math.max(2600, travel.dur * 1000)); }
const v = (f, ...a) => typeof f === 'function' ? f(...a) : f;
const hold = Object.assign(document.createElement('p'), { id: 'hold', hidden: true, textContent: 'Getting this place ready' }); hold.setAttribute('role', 'status'); document.body.append(hold);
const ready = sc => { if (!sc.prepare || sc.ready) return null; return sc.job ??= sc.prepare(world).then(() => { sc.ready = true; }).catch(e => { sc.job = null; throw e; }); };
function go(i, instant) {
  const sc = scenes[clamp(i, 0, scenes.length - 1)], from = cur; wanted = sc.id; if (sc === cur) return; const job = booting ? null : ready(sc); if (job) { const t = setTimeout(() => { hold.hidden = false; }, 180); [...$('rail').children].forEach((b, j) => b.classList.toggle('next', j === i)); job.then(() => wanted === sc.id && go(i, instant)).catch(e => { console.error(e); trip.textContent = 'This place could not be loaded. Please try again.'; trip.hidden = false; setTimeout(() => { trip.hidden = true; }, 4000); }).finally(() => { clearTimeout(t); hold.hidden = true; }); return; }
  for (const k in glide) { S[k] = glide[k].b; delete glide[k]; }
  const A = cam.look.slice(), d0 = V.len(V.sub(cam.pos, cam.look)), dir0 = V.norm(V.sub(cam.pos, cam.look));
  from?.leave?.(world); cur = sc; drag.az = drag.el = 0; Object.assign(S, { wind: 0, loops: 0 }); sc.enter?.(world, instant); W.machine?.scene(sc, instant || reduced);
  const narrow = innerWidth < 760 ? sc.wide ?? 1.5 : innerWidth < 1100 ? 1.25 : 1, w1 = v(sc.dist) * (sc.fixed ? 1 : narrow); cam.min = sc.min; cam.max = sc.max;
  const B = world[sc.focus ?? 'sun'](), path = zoomPath(V.len(V.sub(B, A)), d0, w1);
  travel = instant || reduced ? null : { k: 0, dur: clamp(path.S * 0.42, 1.8, 6.5), path, from: A, dir0, up0: cam.up.slice(), fov0: camera.fov, ex0: cam.ex, sg0: cam.sunGain, cg0: cam.coronaGain };
  cam.dist = w1; retarget(w1); if (!travel) { cam.ex = v(sc.exposure, w1, S); cam.sunGain = v(sc.sunGain, w1, S); cam.coronaGain = sc.coronaGain ?? 1; }
  line(sc, from); ui.show(sc); if (!booting) keep(instant === 'back');
}
const fovOf = sc => { const f = v(sc.fov, cam.dist), a = innerWidth / innerHeight; return a < 0.8 ? Math.min(80, f * 1.12) : f; };
function stepCamera(rdt) {
  motion(rdt); const sc = cur, B = world[sc.focus ?? 'sun'](), up1 = sc.basis ? sc.basis(world).up : [0, 1, 0], cg = sc.coronaGain ?? 1, ex1 = v(sc.exposure, cam.dist, S), sg1 = v(sc.sunGain, cam.dist, S);
  if (travel) { travel.k = Math.min(1, travel.k + rdt / travel.dur); const k = travel.k, e = k * k * k * (k * (6 * k - 15) + 10), p = travel.path.at(e), look = V.add(travel.from, V.mul(V.sub(B, travel.from), p.u)), dir = slerp(travel.dir0, viewDir(sc), clamp(e * 1.15, 0, 1));
    cam.look = look; cam.pos = V.add(look, V.mul(dir, p.w)); cam.up = slerp(travel.up0, up1, e); camera.fov = mix(travel.fov0, fovOf(sc), e); cam.ex = lmix(travel.ex0, ex1, e); cam.sunGain = lmix(travel.sg0, sg1, e); cam.coronaGain = mix(travel.cg0, cg, e); if (k >= 1) travel = null;
  } else { cam.look = B; cam.pos = V.add(B, V.mul(viewDir(sc), cam.dist)); cam.up = up1; camera.fov = fovOf(sc); const s = 1 - Math.exp(-rdt * 5); cam.ex = lmix(cam.ex, ex1, s); cam.sunGain = lmix(cam.sunGain, sg1, s); cam.coronaGain = mix(cam.coronaGain, cg, s); }
  const l0 = V.len(cam.pos), r0 = C.sun.R * 1.004 * bigSun(l0); if (l0 < r0) cam.pos = V.mul(cam.pos, r0 / l0);
  const o = V.sub(cam.look, cam.pos), l = V.len(o); camera.position.set(0, 0, 0); camera.up.set(...cam.up); camera.lookAt(o[0] / l, o[1] / l, o[2] / l); camera.updateMatrixWorld();
}
// From far away the Sun would be a point. There it is drawn six times too large, and the panel says so.
const bigSun = d => cur?.show?.launch ? 1 : 1 + 5 * sm(Math.log(d / 3e10) / Math.log(4)); world.bigSun = () => bigSun(V.len(cam.pos));

// ---------- size, speed ----------
const phone = Math.min(innerWidth, innerHeight) < 600 || innerWidth < 760; let px = 1, focal = 1000;
const LEVEL = [[1, 5, 4, 0], [0.7, 3.5, 4, 16], [0.5, 2.2, 4, 16], [0.42, 1.4, 0, 33], [0.33, 0.9, 0, 33], [0.25, 0.5, 0, 33]], want = new URLSearchParams(location.search).get('level');
const power = MANUAL ? 0 : (() => { try { const s = new THREE.Scene(), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), t = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false }), dot = new Uint8Array(4), g = new THREE.PlaneGeometry(2, 2);
  const m = new THREE.ShaderMaterial({ uniforms: { n: { value: 1 } }, depthTest: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 v; uniform int n; void main(){ vec4 a = vec4(v, v.yx + 0.3); for (int i = 0; i < n; i++) { a = fract(a*a.yzwx*1.37 + a.zwxy*0.71 + 0.113); a += a.wxyz*0.21; } gl_FragColor = a; }' });
  const run = n => { m.uniforms.n.value = n; const t0 = performance.now(); renderer.setRenderTarget(t); renderer.render(s, c); renderer.readRenderTargetPixels(t, 0, 0, 1, 1, dot); return performance.now() - t0; }; s.add(new THREE.Mesh(g, m)); run(1); const none = Math.min(run(1), run(1)); let ms = run(400); if (ms < 60) ms = Math.min(ms, run(400), run(400)); renderer.setRenderTarget(null); t.dispose(); m.dispose(); g.dispose(); return Math.max(0, ms - none); } catch { return 0; } })();
let level = want ? clamp(+want | 0, 0, 5) : power > 60 ? 5 : power > 25 ? 4 : power > 12 ? 3 : power > 6 ? 2 : power > 3 ? 1 : 0; const quality = phone || level > 2 ? 0 : 1; world.quality = quality; world.phone = phone; world.level = () => level;
const pixels = L => { const a = innerWidth * innerHeight; return Math.min(a * Math.min(devicePixelRatio || 1, quality ? 1.75 : 1.5) ** 2, LEVEL[L][1] * 1e6); };
function setLevel(L) { level = L; resize(); cur?.level?.(world); }
function resize() { const w = innerWidth, h = innerHeight; px = MANUAL ? Math.min(devicePixelRatio || 1, 1.5) : Math.sqrt(pixels(level) / (w * h)); renderer.setPixelRatio(1); renderer.setSize(Math.round(w * px), Math.round(h * px), false); camera.aspect = w / h; ctx.width = Math.round(w * px); ctx.height = Math.round(h * px); post.size(ctx.width, ctx.height, LEVEL[level][2] && (quality || phone && level < 2 ? 4 : 0), level > 2); W.machine?.resize(); }
// Keep the subject in the part of the window that the panel leaves free.
const off = { x: 0, y: 0, top: 1e9, right: 0 };
function frameSubject(rdt) { const c = $('card'), r = c.getBoundingClientRect(), folded = c.classList.contains('folded'), w = innerWidth, h = innerHeight, side = r.width < w * 0.6, tx = folded || !side ? 0 : -r.right / 2 / w, ty = folded || side ? 0 : (h - r.top - 40) / 2 / h, k = rdt ? 1 - Math.exp(-rdt * 3.2) : 1;
  off.top = r.height ? r.top : 1e9; off.right = r.right; off.x = mix(off.x, tx, k); off.y = mix(off.y, ty, k); camera.setViewOffset(ctx.width, ctx.height, off.x * ctx.width, off.y * ctx.height, ctx.width, ctx.height); world.off = off; }
function render(seed) { camera.updateProjectionMatrix(); renderer.info.reset(); W.sun?.draw(camera, ctx.width, ctx.height, LEVEL[level][0]); post.render(scene, camera, cam.ex, seed % 64); }

// ---------- the Earth and the rocket ----------
const place = (o, p) => { const d = V.sub(p, cam.pos); o.position.set(...d); return V.len(d); }, sunLight = new THREE.DirectionalLight(0xfff6ea, 0), fill = new THREE.HemisphereLight(0x8fb3ff, 0x223044, 0); scene.add(sunLight, sunLight.target, fill);
function planet() { const E = world.earth(); sunLight.position.set(...V.mul(V.norm(E), -1)); sunLight.intensity = Math.PI; fill.intensity = 0.2; fill.position.set(...V.norm(V.sub(E, cam.pos))); place(W.earth.object3D, E); const c = { ...ctx, cam: cam.pos }; W.earth.update(c, E); W.earth.showSite?.(true); W.launch.update(c, S.launchT, E); }
world.loadLaunch = async () => { const m = await import('./earth.js'), e = m.createEarth(THREE, { base: './img/', cloudSize: 2048 }), done = compiled(e.object3D); await e.ready; await done; e.prepare(renderer); W.earth = e; e.object3D.visible = false; scene.add(e.object3D); await breathe(); const l = await import('./launch.js'), beach = compiled(e.beachMesh()), x = await l.createLaunchAsync(THREE, { earth: e }); await compiled(x.object3D); await beach; x.object3D.visible = false; scene.add(x.object3D); W.launch = x; };
// ---------- one picture ----------
const ctx = { cam: cam.pos, camera, t: 0, dt: 0, now: 0, rdt: 0, width: 1, height: 1, quality, reduced };
function update(now, rdt) {
  const dt = rdt * S.rate; S.t += dt; cur.tick?.(world, rdt); stepCamera(rdt); S.dist = cam.dist; focal = ctx.height / 2 / Math.tan(camera.fov * Math.PI / 360); const d = V.len(cam.pos), B = bigSun(d), c = cur.show ?? {};
  Object.assign(ctx, { cam: V.mul(cam.pos, 1 / B), t: S.t, dt, now, rdt, exposure: cam.ex }); sky.material.uniforms.gain.value = cur.stars ?? 1; sky.material.uniforms.px.value = px;
  W.sun.uniforms.uBig.value = B; W.sun.update(ctx, { mode: d > 45 * C.sun.R ? 'white' : S.band ?? S.mode, sunGain: cam.sunGain, coronaGain: cam.coronaGain, wind: S.wind, loops: S.loops, photons: 0 });
  swarm.position.set(...V.mul(cam.pos, -1)); const cp = V.mul(cam.pos, 1 / P); world.camP = cp; world.focal = focal; world.px = px; world.now = now; if (!reduced) S.go = (S.go + rdt * (cur.pace ?? 0.012)) % 1;
  const rg = W.rings; rg.object3D.visible = !!c.rings && S.fade > 0.003; if (rg.object3D.visible) { rg.U.uFade.value = S.fade; rg.U.uOpen.value = S.open; rg.update(cp, focal, S.go); }
  const lt = W.light, lf = c.rings ? S.lights ?? 0 : 0; lt.object3D.visible = lf > .01; if (lt.object3D.visible) { lt.U.uFade.value = 1; lt.wheel(.0118 * lf); lt.U.uOpen.value = S.open; lt.update(cp, focal, S.go); }
  const gk = (v(cur.glow, S) ?? 0) * sm((d / P - .12) * 4); W.glow.object3D.visible = gk > .01 && (!travel || travel.k > .3); W.glow.U.uK.value = gk;
  W.marks.object3D.visible = !!c.marks; W.marks.U.px.value = px; W.marks.U.t.value = reduced ? 0 : now % 1e4;
  for (const n of ['flower', 'shell', 'flights', 'lane', 'chain', 'launch', 'earth']) if (W[n]) W[n].object3D.visible = !!c[n === 'earth' ? 'launch' : n]; if (c.launch) planet(); cur.draw?.(world, rdt); hud(d); labels();
}
// ---------- readings in the top bar ----------
let hudT = 0, hudAll = false; $('hud').onclick = () => { hudAll = !hudAll; hudT = 0; }; $('hud').title = 'More numbers';
function hud(d) { if (ctx.now - hudT < 0.15) return; hudT = ctx.now; const own = cur.hud?.(world) || null; $('hud').innerHTML = (own ?? [['Distance to the Sun', d < 1e10 ? num(d / 1e9, 3) + ' million km' : Math.round(d / 1e9) + ' million km'], ['Sunlight here', watts(M.flux(d)) + '/m²'], ['Pull of the Sun', num(M.gSun(d)) + ' m/s²'], ['Light needs', seconds(d / C.c)]]).slice(0, hudAll ? 5 : 1).map(([a, b]) => `<span>${a} <b>${b}</b></span>`).join(''); ui.live(); }
const pool = [], vv = new THREE.Vector3();
function labels() {
  const list = travel ? [] : (cur.labels?.(world, cam) ?? []); let n = 0; const used = [];
  for (const [text, p, cls] of list) { const d = V.sub(V.mul(p, P), cam.pos), l = V.len(d); vv.set(d[0] / l, d[1] / l, d[2] / l).applyMatrix4(camera.matrixWorldInverse); if (vv.z > -0.01) continue; vv.applyMatrix4(camera.projectionMatrix); const x = (vv.x * 0.5 + 0.5) * innerWidth; let y = (0.5 - vv.y * 0.5) * innerHeight; if (x < 0 || x > innerWidth - 40 || y < 70 || y > innerHeight - 80) continue;
    const el = pool[n] ??= $('labels').appendChild(document.createElement('span')); if (el.textContent !== text || el.vw !== innerWidth) { el.textContent = text; el.vw = innerWidth; el.w = el.offsetWidth; el.h = el.offsetHeight; }
    const X = Math.max(4, Math.min(x, innerWidth - el.w - 6)); if (y > off.top - 8 && X < off.right) continue; for (let i = 0; i < 6; i++) { const u = used.find(([a, b, w, h]) => X < a + w + 6 && X + el.w + 6 > a && y < b + h + 2 && y + el.h + 2 > b); if (!u) break; y = u[1] + u[3] + 3; } used.push([X, y, el.w, el.h]); if (el.cls !== cls) { el.className = el.cls = cls ?? ''; el.w = el.offsetWidth; el.h = el.offsetHeight; } el.style.opacity = 1; el.style.transform = `translate(${X.toFixed(1)}px,${(y - 9).toFixed(1)}px)`; n++; }
  for (; n < pool.length; n++) pool[n].style.opacity = 0;
}

// ---------- panel ----------
const make = (t, p) => Object.assign(document.createElement(t), p), turnPage = d => { const s = scenes[scenes.indexOf(cur) + d]; if (s) goId(s.id); };
const ui = {
  facts: [],
  show(sc) {
    if (!reduced) $('cardBody').animate?.([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.7,.2,1)' });
    $('title').textContent = sc.title; $('text').textContent = v(sc.caption) ?? sc.text; $('real').textContent = sc.real ?? ''; $('note').textContent = v(sc.note) ?? ''; $('controls').replaceChildren(...(sc.controls ?? []).map(c => this.control(c)));
    this.names = null; this.facts = sc.facts ?? []; $('facts').replaceChildren();
    $('more').replaceChildren(...(sc.more ?? []).map(([t, p]) => { const d = document.createElement('details'); d.append(make('summary', { textContent: t }), ...[p].flat().map(x => make('p', { textContent: x }))); return d; }));
    const i = scenes.indexOf(sc), n = scenes[i + 1], b = make('button', { type: 'button', textContent: n ? 'Next: ' + n.short : 'Again from the start' }); b.onclick = () => goId((n ?? scenes[0]).id); $('next').replaceChildren(b);
    [...$('rail').children].forEach((b, j) => b.setAttribute('aria-current', j === i)); $('rail').children[i]?.scrollIntoView({ block: 'nearest', inline: 'center' }); $('card').scrollTop = 0; this.live();
  },
  control(c) {
    const box = document.createElement('div'); box.className = 'ctl';
    if (c.range) { const id = 'c-' + c.id; box.innerHTML = `<label for="${id}"><span></span><output for="${id}"></output></label><input id="${id}" type="range" min="${c.range[0]}" max="${c.range[1]}" step="${c.range[2]}">`; const name = box.querySelector('span'); name.textContent = v(c.label); const inp = box.querySelector('input'); inp.oninput = () => { c.set(+inp.value); this.live(true); };
      c.sync = () => { const x = c.get(), nm = v(c.label); if (name.textContent !== nm) name.textContent = nm; if (document.activeElement !== inp || !inp.matches(':active')) inp.value = x; inp.style.setProperty('--p', (inp.value - c.range[0]) / (c.range[1] - c.range[0]) * 100 + '%'); const s = c.fmt(x), o = box.querySelector('output'); if (o.textContent !== s) o.textContent = s; inp.setAttribute('aria-valuetext', s); }; }
    if (c.seg) { if (c.label) box.append(make('label', { textContent: c.label, className: 'sl' })); const s = make('div', { className: 'seg' }); s.setAttribute('role', 'group'); if (c.label) s.setAttribute('aria-label', c.label); box.append(s); c.seg.forEach(([x, t]) => { const b = make('button', { type: 'button', textContent: t }); b.onclick = () => { c.set(x); this.live(true); }; b.dataset.v = x; s.append(b); }); c.sync = () => { const g = String(c.get()); [...s.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.v === g)); }; }
    if (c.buttons) { const s = make('div', { className: 'seg' }); box.append(s); c.buttons.forEach(([t, fn]) => { const b = make('button', { type: 'button' }); b.onclick = () => { fn(); this.live(true); }; b.t = t; s.append(b); }); c.sync = () => [...s.children].forEach(b => { const t = v(b.t); if (b.textContent !== t) b.textContent = t; }); }
    if (c.html) { box.className = 'bars'; let old; c.sync = () => { const h = c.html(); if (h !== old) box.innerHTML = old = h; }; } c.sync?.(); return box;
  },
  live() { if (!cur) return; (cur.controls ?? []).forEach(c => c.sync?.()); const list = typeof this.facts === 'function' ? this.facts() : this.facts; if (list) { const names = list.map(f => f[0]).join('|'); if (names !== this.names) { this.names = names; $('facts').replaceChildren(...list.flatMap(([k]) => [make('dt', { textContent: k }), document.createElement('dd')])); } } const dd = $('facts').querySelectorAll('dd'); (list ?? []).forEach(([, f], i) => { const s = v(f); if (dd[i] && dd[i].textContent !== s) dd[i].textContent = s; }); if (cur.caption) { const s = cur.caption(); if ($('text').textContent !== s) $('text').textContent = s; } if (typeof cur.note === 'function') { const s = cur.note() ?? ''; if ($('note').textContent !== s) $('note').textContent = s; } },
};
Object.assign(world, { ui, cam, scenes: () => scenes, travelling: () => !!travel, cur: () => cur, setDist: (d, w = 2.4) => { aim.dist = clamp(d, cam.min, cam.max); aim.w = w; if (reduced) cam.dist = aim.dist; }, aimDist: () => aim.dist, putDist: d => { cam.dist = aim.dist = clamp(d, cam.min, cam.max); aim.v = 0; }, narrow: () => innerWidth < 760 ? cur?.wide ?? 1.5 : innerWidth < 1100 ? 1.25 : 1 });

// ---------- hands ----------
let pinch = 0; const zoom = f => { if (!travel) { cur.zoomed?.(world); aim.dist = clamp(aim.dist * f, cam.min, cam.max); aim.w = 9; aim.rest = 0; if (reduced) cam.dist = aim.dist; } };
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; aim.vx = aim.vy = 0; aim.stamp = performance.now(); });
canvas.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 1) { const k = 0.0045 * Math.min(1, cur?.turn?.(cam.dist) ?? 1) * Math.min(1, camera.fov / 30); aim.az -= dx * k; aim.el = clamp(aim.el + dy * k, -1.6, 1.6); const t = performance.now(), h = Math.max(8, t - aim.stamp) / 1000; aim.stamp = t; aim.vx = mix(aim.vx, clamp(-dx * k / h, -3, 3), 0.35); aim.vy = mix(aim.vy, clamp(dy * k / h, -3, 3), 0.35); if (reduced) aim.vx = aim.vy = 0; }
  else { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; } });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { ptr.delete(e.pointerId); pinch = 0; if (performance.now() - (aim.stamp ?? 0) > 90) aim.vx = aim.vy = 0; });
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 16 : 1), -240, 240) * 0.0022)); }, { passive: false }); for (const n of ['gesturestart', 'gesturechange']) canvas.addEventListener(n, e => e.preventDefault());
canvas.addEventListener('keydown', e => { const k = e.key; if (k === 'ArrowLeft') aim.az -= 0.12; else if (k === 'ArrowRight') aim.az += 0.12; else if (k === 'ArrowUp') aim.el += 0.09; else if (k === 'ArrowDown') aim.el -= 0.09; else if (k === '+' || k === '=') zoom(0.85); else if (k === '-') zoom(1.18); else if (k === 'PageDown') turnPage(1); else if (k === 'PageUp') turnPage(-1); else return; e.preventDefault(); });
$('fold').onclick = () => { const f = $('card').classList.toggle('folded'); $('fold').textContent = f ? 'Show panel' : 'Hide panel'; $('fold').setAttribute('aria-expanded', !f); }; $('title').onclick = () => { if (innerWidth <= 760) $('fold').click(); };
addEventListener('resize', () => scenes.length && resize()); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fail('The graphics card stopped the picture. Reload the page to go on.'); });
// every place has its own address, and the Back button of the browser goes to the place before
function keep(back) { const h = '#' + cur.id; if (back || location.hash === h) return; try { history.pushState(null, '', h); } catch {} } addEventListener('popstate', () => { const i = scenes.findIndex(s => '#' + s.id === location.hash); if (i >= 0 && !booting) go(i, reduced ? 'back' : undefined); });
const goId = id => { const i = scenes.findIndex(s => s.id === id); if (i >= 0) go(i); else console.warn('No place called', id); }; world.goId = goId;
new ResizeObserver(() => { const h = innerHeight - $('rail').getBoundingClientRect().top; if (h > 0 && h < 200) document.documentElement.style.setProperty('--bar', h + 'px'); }).observe($('rail'));

// ---------- start: the Sun is painted piece by piece behind the opening picture ----------
const breathe = () => new Promise(r => { if (document.hidden) return setTimeout(r, 4); requestAnimationFrame(() => r()); setTimeout(r, 60); }), nap = ms => new Promise(r => setTimeout(r, ms)); let working = true, stirred = -1e9;
for (const n of ['wheel', 'pointerdown', 'keydown', 'touchmove']) addEventListener(n, () => { stirred = performance.now(); }, { passive: true, capture: true }); world.calm = async () => { while (travel || performance.now() - stirred < 500) await nap(120); await breathe(); };
const compiled = o => MANUAL ? null : Promise.race([renderer.compileAsync(o, camera, scene), nap(15000)]).catch(console.warn);
async function load() {
  LD?.done('files'); LD?.at('page', 0.2); W.rings = createRings(10000, quality ? 160 : 112, level < 2 && !phone ? 96 : 72); W.marks = createMarks(); W.light = createRings(160, 192, 8); W.glow = createGlow(); swarm.add(W.glow.object3D, W.rings.object3D, W.light.object3D, W.marks.object3D); W.sun = createSun(THREE, renderer, { quality }); scene.add(W.sun.object3D);
  world.compiled = compiled; world.add = (n, o) => { W[n] = o; swarm.add(o.object3D); o.object3D.visible = false; return compiled(o.object3D); };
  scenes = createScenes(world); resize(); $('rail').replaceChildren(...scenes.map((s, i) => { const b = make('button', { type: 'button', textContent: s.short }); b.onclick = () => go(i); return b; })); dragbar($('rail'), { cls: 'dbrail' });
  const i = Math.max(0, scenes.findIndex(s => '#' + s.id === location.hash)); W.machine = createMachine(world); if (scenes[i].prepare) await ready(scenes[i]); go(i, true); stepCamera(0.016); LD?.done('page');
  if (MANUAL) { W.sun.finish(quality); } else { const first = compiled(W.sun.ahead(quality, [['euv304', false], ['white', false]])); while (!W.sun.paint(quality)) { LD?.at('sun', 0.9 * (W.sun.state.progress || 0)); await breathe(); } await first; LD?.done('sun'); await compiled(W.rings.object3D); LD?.done('rings'); await match(); }
  booting = false; document.body.classList.remove('booting'); window.__open = true; last = performance.now(); if (!MANUAL) requestAnimationFrame(frame); await new Promise(r => LD ? LD.finish(MANUAL, r) : r()); window.__boot?.({ done: true }); $('boot').classList.add('gone'); setTimeout(() => { window.__boot?.({ stop: true }); window.__bootEnd?.(); $('boot').remove(); }, 2600);
  if (!MANUAL) for (const s of scenes) if (s.prepare && !(s.late && (phone || level > 2))) { await world.calm(); await ready(s)?.catch(console.warn); if (s.id === 'sunflower') { await world.calm(); W.machine.load().catch(console.warn); } } working = false; window.__ready = true;
}
async function match() { if (want) return; const gl = renderer.getContext(), dot = new Uint8Array(4), ms = [], share = L => pixels(L) * (0.9 * LEVEL[L][0] ** 2 + 0.1); frameSubject(0); for (let i = 0; i < 4; i++) { const t = performance.now(); update(2 + i * 0.016, 0.016); render(i); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); ms.push(performance.now() - t); await breathe(); } const t = Math.min(...ms.slice(1)), a = share(level); let L = 0; while (L < 5 && t * share(L) / a > (L > 2 ? 22 : 12)) L++; if (L !== level) setLevel(L); }
let pace = 0.016, tries = [], fixed = !!want, due = 0, owed = 0, seen = 0, since = 0, late = 0, rest = 0, calm = 0;
const cost = ms => { const gl = renderer.getContext(), dot = new Uint8Array(4); let best = 1e9; for (let i = 0; i < 2; i++) { const t = performance.now(); render(ms); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); best = Math.min(best, performance.now() - t); } return best; };
// Every second: are the pictures late? Then go down one level or more. If two steps down did not help, the picture was not the reason.
function judge(ms) { if (document.hidden || travel || fixed || booting || working || ms - due > 3000) { seen = 0; since = ms; return; } seen++; if (ms - since < 900) return; const mean = (ms - since) / seen, most = LEVEL[level][3] > 20 ? 42 : 22; seen = 0; since = ms; if (mean < most) { late = 0; return; } if (ms < calm) return; if (++late < 2 && mean < most * 2.5) return; late = 0; if (cost(ms) < most * 0.6) { calm = ms + 8000; return; }
  tries.push([level, mean]); const was = tries.at(-3); if (was && mean > was[1] * 0.93) { fixed = true; if (mean > 28) rest = 33; setLevel(was[0]); } else if (level < 5) setLevel(Math.min(5, level + (mean > most * 3 ? 3 : mean > most * 1.8 ? 2 : 1))); else fixed = true; }
const covered = () => document.hidden || (!$('plan').hidden && innerWidth < 1100);
function frame(ms) { const raw = Math.min(0.1, (ms - last) / 1000 || 0.016); last = ms; pace = mix(pace, raw, raw > 0.09 ? 1 : 0.22); owed = Math.min(0.1, owed + pace);
  if (!covered() && ms - due >= Math.max(rest, LEVEL[level][3]) - 5) { judge(ms); due = ms; const d = owed; owed = 0; frameSubject(d); update(ms / 1000, d); if (!W.machine?.full()) render(ms); W.machine?.tick(ms, d); } requestAnimationFrame(frame); }
// Used by the render tests: draws one place at one time without the loop.
window.__sim = { S, W, world, cam, go, goId, get scenes() { return scenes; }, get travel() { return travel; }, async shot(id, set = {}, n = 2, dt = 0.05) { const i = scenes.findIndex(s => s.id === id); await ready(scenes[i]); cur = null; world.pre = set; for (const k in set) S[k] = set[k]; go(i, true); travel = null; cur.enter?.(world, true); for (const k in glide) { S[k] = glide[k].b; const f = glide[k].then; delete glide[k]; f?.(); } Object.assign(S, set); await cur.set?.(world, set); for (let k = 0; k < n; k++) { frameSubject(0); update(5 + k * dt, dt); cam.dist = aim.dist; drag.az = aim.az; drag.el = aim.el; } hudT = 0; frameSubject(0); update(6, 0.0001); if (W.machine.wants) await W.machine.still(); else render(1); renderer.getContext().finish(); return [cur.id, renderer.info.render.triangles]; }, film(sec, dt = 0.05) { this.k ??= 100; for (let t = 0; t < sec; t += dt) { this.k += dt; frameSubject(dt); update(this.k, dt); } render(1); renderer.getContext().finish(); } };
import('./extra.js').then(m => m.start(world)).catch(e => console.error(e));
load().then(() => { window.__done = true; }).catch(e => { console.error(e); fail('The page could not start. Reload it to try again.'); LD?.finish(true); });
