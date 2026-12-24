// Engine: floating origin, scene switching, light, exposure, input, interface.
import { setLoops } from './loops.js';
import * as THREE from '../vendor/three.module.min.js';
import * as M from './model.js';
import { V, slerp, zoomPath, dirFrom } from './camera.js';
import { createSky } from './sky.js';
import { createPost } from './post.js';
import { createGravity, createBalance, BALANCE } from './gravity.js';
import { createSwarm } from './swarm.js';
import { createTemplate } from './template.js';
import { createBeams } from './beams.js';
import { createScenes } from './scenes.js';
import { initPlan, isTeam } from './plan.js';
import { initShowcase } from './showcase.js';
import { num, metres, watts, seconds } from './format.js';
import { dragbar } from './dragbar.js';
import { nameInputs } from './plan-phone.js';
export { num, metres, watts, seconds, sup } from './format.js';

const { C, LEAF, NEAR } = M, $ = id => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k, lmix = (a, b, k) => Math.exp(mix(Math.log(a), Math.log(b), k));
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fail = m => { $('fail').hidden = false; $('fail').textContent = m; };

const canvas = $('view');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, logarithmicDepthBuffer: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
} catch (e) { fail('This simulator requires WebGL 2, which this browser does not provide.'); throw e; }
setLoops(renderer.getContext()); renderer.debug.checkShaderErrors = !!window.__manual;      /* asking for errors makes the page wait for the graphics card; the render tests still ask */ renderer.autoClear = false; renderer.info.autoReset = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.05, 1e13);
const sunLight = new THREE.DirectionalLight(0xffffff, Math.PI), fill = new THREE.HemisphereLight(0x8fb3ff, 0x223044, 0.02);
sunLight.color.setRGB(1, 0.965, 0.92); scene.add(sunLight, sunLight.target, fill);
const lamp = new THREE.DirectionalLight(0xdfe8ff, 0); scene.add(lamp, lamp.target);                        // work light on the shaded side of the collector; stays in the scene at zero, so no shader has to change
const sky = createSky(); scene.add(sky.object3D);
const post = createPost(renderer);

// ---------- shared state, changed by the scene controls ----------
export const S = {
  t: 0, rate: 1, paused: false, year: 10, scenario: 0, mode: 'euv304', band: 'euv304', wind: 1, loops: 1, photons: 0, cutaway: 0, gravity: 0,
  launchT: 0, launchRate: 1, deploy: 1, deployPlay: false, launchPlay: false, markers: 1, after: 0, fly: 0, doubling: 2, theta0: 0, dist: 0, eclipse: false, hourTo: null,
};
const W = {};                                                     // world modules by name; scenes ask for them through this object
const earthAngle = () => S.theta0 + 2 * Math.PI * (S.t % (C.year * 1e3)) / C.year;
const onOrbit = a => [C.AU * Math.cos(a), 0, -C.AU * Math.sin(a)];
const LEO_R = C.earth.R + 500e3, LEO_W = Math.sqrt(C.earth.GM / LEO_R ** 3);
const tilt = (LEAF.tilt ?? 0) * Math.PI / 180;

// Orientation of a Leaf at world position p: its Sun side turned `tilt` away from the Sun, toward Earth's direction along the arc.
function leafQuat(p, sign = 1) {
  const s = new THREE.Vector3(...V.mul(V.norm(p), -1)), y = new THREE.Vector3(0, 1, 0), x = new THREE.Vector3().crossVectors(y, s).normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, s));
  return new THREE.Quaternion().setFromAxisAngle(y, sign * tilt).multiply(q);
}
const local = (q, v) => { const u = new THREE.Vector3(...v).applyQuaternion(q); return [u.x, u.y, u.z]; };
const world = {
  S, W, C, LEAF, M, V, onOrbit, earthAngle, leafQuat, local, LEO_R,
  sun: () => [0, 0, 0], earth: () => onOrbit(earthAngle()),
  hero: () => V.mul(V.norm(world.earth()), C.AU - NEAR.dist),                                      // the first collectors: 1.5 million km from Earth, towards the Sun
  heroQuat: () => leafQuat(world.hero(), 0),                                                       // the film faces the Sun, the laser frame faces the Earth
  arcHero: () => onOrbit(earthAngle() + W.swarm.hero),                                             // our first plan, on the path of the Earth
  mid: () => V.mul(V.norm(world.earth()), C.AU - BALANCE * 0.85),
  groundSite: { lat: 24, lon: 12 }, groundHour: () => W.earth ? W.earth.solarHour(world.groundSite.lon, S.t, world.earth()) : 12,
  ground: (h = 0) => W.earth ? W.earth.siteFrame(world.groundSite.lat, world.groundSite.lon, S.t, h) : { pos: [C.earth.R, 0, 0], up: [1, 0, 0], north: [0, 1, 0], east: [0, 0, 1] },
  field: () => V.add(world.earth(), world.ground(6).pos),
  toHour(h) { S.t += (((h - world.groundHour()) % 24 + 36) % 24 - 12) * 3600; },
  leo: () => { const a = earthAngle(), sun = [-Math.cos(a), 0, Math.sin(a)], side = [Math.sin(a), 0, Math.cos(a)], ph = 0.75 + LEO_W * (S.t % 1e6);   // plane through the terminator side, lit on the way up
    const u = V.norm(V.add(V.mul(sun, 0.35), [0, 0.6, 0])), v = V.norm(V.sub(side, V.mul(u, V.dot(side, u))));
    return V.add(world.earth(), V.add(V.mul(u, LEO_R * Math.cos(ph)), V.mul(v, LEO_R * Math.sin(ph)))); },
  moon: () => { const a = 1.1 + 2 * Math.PI * (S.t / (27.321661 * 86400)); return V.add(world.earth(), [C.moon.a * Math.cos(a), C.moon.a * 0.0896 * Math.sin(a), -C.moon.a * Math.sin(a)]); },
  steward: () => V.add(world.hero(), local(world.heroQuat(), W.rig ? V.add(V.add(arr(W.rig.position), arr(W.figure.object3D.position)), [0, 0.9, 0]) : [-2.9, -3.4, -8.4])),
  room: () => V.add(world.earth(), [0, 6e7, 0]),                        // the control room is a closed interior; its place in the scene has no meaning
  desk: () => V.add(world.room(), W.room?.adamPos ? V.add(arr(W.room.adamPos), [0, 1.35, 0]) : [0, 1.35, 0]),
  delay: () => 2 * NEAR.dist / C.c,                                    // question and answer between Earth and the collector, s
  rocket: () => V.add(world.earth(), W.launch ? W.launch.stateAt(S.launchT).posECI : [0, C.earth.R, 0]),
  leaves: () => { const n = M.leavesAt ? M.leavesAt(S.year, S.scenario) : M.programme()[Math.max(0, Math.ceil(S.year) - 1)]?.leaves ?? 0; return n; },
};
const arr = p => Array.isArray(p) ? p : [p.x, p.y, p.z];

// ---------- camera ----------
const ptr = new Map(); let booting = true, last = 0;
const cam = { focus: 'sun', basis: { up: [0, 1, 0], front: [1, 0, 0] }, dist: 3e9, az: 0, el: 0, fov: 40, pos: [3e9, 0, 0], look: [0, 0, 0], up: [0, 1, 0], ex: 1, sunGain: 1, coronaGain: 1, min: 1, max: 1e13 };
let travel = null, cur = null, wanted = 'sun', scenes = [], drag = { az: 0, el: 0 };
// Everything the visitor moves is a target that the picture glides to; nothing jumps.
const aim = { az: 0, el: 0, dist: 3e9, v: 0, w: 9, vx: 0, vy: 0, rest: 9, sway: 0, t: 0 }, glide = {};
const retarget = d => { aim.az = drag.az; aim.el = drag.el; aim.dist = d; aim.v = 0; aim.w = 9; aim.vx = aim.vy = 0; };
function motion(dt) {
  if (!dt) return; aim.t += dt; aim.rest += dt;
  if (!ptr.size) { aim.az += aim.vx * dt; aim.el = clamp(aim.el + aim.vy * dt, -1.6, 1.6); const f = Math.exp(-dt * 3.2); aim.vx *= f; aim.vy *= f; } else aim.rest = 0;
  const live = reduced ? 0 : clamp((aim.rest - 1.2) / 3, 0, 1); aim.sway = mix(aim.sway, live, 1 - Math.exp(-dt * 1.2));
  const narrow = Math.min(1, camera.fov / 30) * (camera.fov < 6 ? 0.4 : 1); if (cur?.drift) aim.az += cur.drift * aim.sway * dt;
  const k = 1 - Math.exp(-dt * 11); drag.az += (aim.az - drag.az) * k; drag.el += (aim.el - drag.el) * k;
  const A = (cur?.sway ?? 0) * aim.sway * narrow; aim.sx = A * Math.sin(aim.t * 0.21); aim.sy = A * (camera.fov < 6 ? 0.12 : 0.45) * Math.sin(aim.t * 0.157 + 1.1);
  if (!travel && cam.dist !== aim.dist) {                                 // a critically damped spring in the logarithm of distance, with a speed limit
    const x = Math.log(cam.dist / aim.dist), n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; let y = x;
    for (let i = 0; i < n; i++) { aim.v += (-aim.w * aim.w * y - 2 * aim.w * aim.v) * h; aim.v = clamp(aim.v, -2.6, 2.6); y += aim.v * h; }
    cam.dist = Math.abs(y) < 1e-6 && Math.abs(aim.v) < 1e-5 ? aim.dist : clamp(aim.dist * Math.exp(y), cam.min, cam.max); }
  for (const id in glide) { const g = glide[id]; if (g.dur) { g.k = Math.min(1, g.k + dt / g.dur); const e = g.k * g.k * (3 - 2 * g.k); S[id] = g.a + (g.b - g.a) * e; if (g.k >= 1) delete glide[id]; }
    else { S[id] += (g.b - S[id]) * (1 - Math.exp(-dt * 7)); if (Math.abs(g.b - S[id]) < (g.eps ?? 1e-3)) { S[id] = g.b; delete glide[id]; } } }
}
world.play = (id, a, b, dur) => { if (reduced || world.scrolling) { S[id] = b; delete glide[id]; return; } S[id] = a; glide[id] = { a, b, k: 0, dur }; };
world.ease = (id, b, eps) => { glide[id] = { b, eps }; }; world.goal = id => glide[id] && !glide[id].dur ? glide[id].b : S[id]; world.still = id => { delete glide[id]; };
const viewDir = sc => { const a = sc.path ? sc.path(cam.dist) : [sc.az, sc.el]; return dirFrom(sc.basis ? sc.basis(world) : cam.basis, a[0] + drag.az + (aim.sx ?? 0), clamp(a[1] + drag.el + (aim.sy ?? 0), -1.5, 1.5)); };

let cutting = 0;
// One line of text while the camera travels.
const trip = Object.assign(document.createElement('p'), { id: 'trip', hidden: true }); trip.setAttribute('role', 'status'); document.body.append(trip); let tripEnd = 0;
function line(sc, from) { clearTimeout(tripEnd); const t = typeof sc.way === 'function' ? sc.way(from) : sc.way; trip.hidden = !t || !from || booting || !!sc.flight || !intro.hidden || !!tour?.on; if (trip.hidden) return; trip.textContent = t; tripEnd = setTimeout(() => { trip.hidden = true; }, Math.max(2600, travel ? travel.dur * 1000 : 0)); }
// Places that belong to another place (sc.in) have no button of their own in the bar.
const barId = sc => sc.in ?? sc.id, bar = () => scenes.filter(s => !s.in), nextOf = sc => { const b = bar(); return b[b.findIndex(s => s.id === barId(sc)) + 1]; };
const turnPage = d => { const b = bar(), k = b.findIndex(s => s.id === barId(cur)) + d; if (b[k]) goId(b[k].id); };
function go(i, instant) {
  const sc = scenes[clamp(i, 0, scenes.length - 1)], from = cur; wanted = sc.id;
  if (sc === cur) return;
  if (!instant && (sc.cut || from?.cut)) { const n = ++cutting, a = $('view').animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease-in', fill: 'forwards' }), done = () => { if (n !== cutting) return a?.cancel(); go(i, true); a?.cancel(); $('view').animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-out' }); }; if (a) a.finished.then(done, () => {}); else done(); return; }
  cutting++; for (const k in glide) { S[k] = glide[k].b; delete glide[k]; }
  const A = cam.look.slice(), Bf = world[sc.focus], d0 = V.len(V.sub(cam.pos, cam.look)), dir0 = V.norm(V.sub(cam.pos, cam.look));
  const anchor = from ? world[from.focus]() : A, rel = V.sub(A, anchor);
  from?.leave?.(world); if (from?.flight !== sc.flight) flightWas = null; cur = sc; drag.az = drag.el = 0; Object.assign(S, { wind: 0, loops: 0, photons: 0, cutaway: 0 }); sc.enter?.(world); if (world.scrolling) S.launchPlay = S.deployPlay = false;
  const narrow = innerWidth < 760 ? 1.6 : innerWidth < 1100 ? 1.35 : 1;
  const w1 = sc.dist * (sc.fixed ? 1 : sc.wide && innerWidth < innerHeight * 0.8 ? sc.wide : narrow); cam.min = sc.min; cam.max = sc.max;
  const U = V.len(V.sub(Bf(), A)), path = zoomPath(U, d0, w1);
  travel = instant || reduced ? null : { k: 0, dur: world.scrolling ? clamp(path.S * 0.12, 1, 2.4) : clamp(path.S * 0.3, 1.6, 7.5), path, from, rel, dir0, up0: cam.up.slice(), fov0: camera.fov, ex0: cam.ex, sg0: cam.sunGain, cg0: cam.coronaGain, w1 };
  cam.dist = w1; retarget(w1); if (!travel) { const v = f => typeof f === 'function' ? f(w1, S) : f; cam.ex = v(sc.exposure); cam.sunGain = v(sc.sunGain); cam.coronaGain = sc.coronaGain ?? 1; }
  if (!instant || sc.cut || from?.cut) line(sc, from); ui.show(sc, i); keep();
}
const fovOf = sc => typeof sc.fov === 'function' ? sc.fov(cam.dist) : sc.fov;
function stepCamera(rdt) {
  motion(rdt);
  const sc = cur, B = world[sc.focus](), up1 = sc.basis ? sc.basis(world).up : [0, 1, 0], cg = sc.coronaGain ?? 1;
  const ex1 = typeof sc.exposure === 'function' ? sc.exposure(cam.dist, S) : sc.exposure, sg1 = typeof sc.sunGain === 'function' ? sc.sunGain(cam.dist, S) : sc.sunGain;
  if (travel) {
    travel.k = Math.min(1, travel.k + rdt / travel.dur); const k = travel.k, e = k * k * k * (k * (6 * k - 15) + 10), p = travel.path.at(e);
    const A = travel.from ? V.add(world[travel.from.focus](), travel.rel) : travel.rel;
    const look = V.add(A, V.mul(V.sub(B, A), p.u)), dir = slerp(travel.dir0, viewDir(sc), clamp(e * 1.15, 0, 1));
    cam.look = look; cam.pos = V.add(look, V.mul(dir, p.w)); cam.up = slerp(travel.up0, up1, e);
    camera.fov = mix(travel.fov0, fovOf(sc), e); cam.ex = lmix(travel.ex0, ex1, e); cam.sunGain = lmix(travel.sg0, sg1, e); cam.coronaGain = mix(travel.cg0, cg, e);
    if (k >= 1) travel = null;
  } else {
    cam.look = B; cam.pos = V.add(B, V.mul(viewDir(sc), cam.dist)); cam.up = up1; camera.fov = fovOf(sc);
    const s = 1 - Math.exp(-rdt * 5); cam.ex = lmix(cam.ex, ex1, s); cam.sunGain = lmix(cam.sunGain, sg1, s); cam.coronaGain = mix(cam.coronaGain, cg, s);
  }
  for (const [p, r] of [[[0, 0, 0], C.sun.R * 1.004], [world.earth(), C.earth.R + 3]]) { const d = V.sub(cam.pos, p), l = V.len(d); if (l < r) cam.pos = V.add(p, V.mul(d, r / l)); }
  const o = V.sub(cam.look, cam.pos), l = V.len(o); camera.position.set(0, 0, 0); camera.up.set(...cam.up); camera.lookAt(o[0] / l, o[1] / l, o[2] / l); camera.updateMatrixWorld();
}

// ---------- modules, loaded in order of what the visitor sees first ----------
const place = (o, p) => { const d = V.sub(p, cam.pos); o.position.set(...d); return V.len(d); };
const phone = Math.min(innerWidth, innerHeight) < 600 || innerWidth < 760;                     // also a phone turned sideways
let px = 1, focal = 1000;
// Six levels, from a fast computer (0) to one without a graphics card (5): size of the Sun's own picture, most megapixels, smooth edges, milliseconds between two pictures.
const LEVEL = [[1, 5, 4, 0], [0.7, 3.5, 4, 16], [0.5, 2.2, 4, 16], [0.42, 1.4, 0, 33], [0.33, 0.9, 0, 33], [0.25, 0.5, 0, 33]], want = new URLSearchParams(location.search).get('level');
// A short sum on the graphics card, before anything heavy is made: about half a millisecond on a good card, ten on an old laptop, a hundred without a card.
const power = window.__manual ? 0 : (() => { try { const s = new THREE.Scene(), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), t = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false }), dot = new Uint8Array(4), g = new THREE.PlaneGeometry(2, 2), old = renderer.getRenderTarget();
  const m = new THREE.ShaderMaterial({ uniforms: { n: { value: 1 } }, depthTest: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 v; uniform int n; void main(){ vec4 a = vec4(v, v.yx + 0.3); for (int i = 0; i < n; i++) { a = fract(a*a.yzwx*1.37 + a.zwxy*0.71 + 0.113); a += a.wxyz*0.21; } gl_FragColor = a; }' }); s.add(new THREE.Mesh(g, m));
  const run = n => { m.uniforms.n.value = n; const t0 = performance.now(); renderer.setRenderTarget(t); renderer.render(s, c); renderer.readRenderTargetPixels(t, 0, 0, 1, 1, dot); return performance.now() - t0; }; run(1); const none = Math.min(run(1), run(1)); let ms = run(400); if (ms < 60) ms = Math.min(ms, run(400), run(400)); renderer.setRenderTarget(old); t.dispose(); m.dispose(); g.dispose(); return Math.max(0, ms - none); } catch (e) { console.warn(e); return 0; } })();
let level = want ? clamp(+want | 0, 0, 5) : power > 60 ? 5 : power > 25 ? 4 : power > 12 ? 3 : power > 6 ? 2 : power > 3 ? 1 : 0, quality = phone || level > 2 ? 0 : 1; const share = L => pixels(L) * (0.9 * LEVEL[L][0] ** 2 + 0.1), pixels = L => { const a = innerWidth * innerHeight; return Math.min(a * Math.min(devicePixelRatio || 1, quality ? 1.75 : 1.5) ** 2, LEVEL[L][1] * 1e6); };
// The opening screen (js/loader.js) stays until all parts are made, or until the visitor presses "Start now". While it is there, nothing waits for a calm moment.
const boot = $('boot'), LD = window.__load, count = {}, PIECES = { basic: 10, earth: 10, craft: 38, launch: 4 }, timing = window.__parts = {}; let loading = !window.__manual && !!LD;
function letIn(quick) { if (!loading) return; LD.finish(quick, () => { loading = false; }); }
const breathe = () => new Promise(r => { if (document.hidden) return setTimeout(r, 4); requestAnimationFrame(() => r()); setTimeout(r, 60); });     // a covered window gets one picture a second: do not wait for it
// The visitor may start as soon as the page itself is there (window.__open). The 3D parts are made afterwards, one small piece at a time, the ones that are needed first come first.
// A place whose parts are missing says so, and only that place. When all parts are there, window.__ready is true.
const MANUAL = !!window.__manual, nap = ms => new Promise(r => setTimeout(r, ms)), NEED = { launch: ['launch', 'earth'], deployment: ['craft'], power: ['earth', 'craft'], control: ['craft'], steward: ['craft', 'earth'], flight: ['craft'], first: ['earth'], arc: ['earth'], sphere: ['earth'], balance: ['earth'], field: ['earth', 'craft', 'field'] };
const made = new Set(), needOf = sc => ['sun', ...(NEED[sc?.id] ?? [])], missing = sc => needOf(sc).filter(n => !made.has(n));
let working = true, stirred = -1e9, matched = false; const stir = () => { stirred = performance.now(); };
for (const n of ['wheel', 'pointerdown', 'keydown', 'touchmove']) addEventListener(n, stir, { passive: true, capture: true }); document.addEventListener('scroll', stir, { passive: true, capture: true });
// Between two pieces: the next one waits while somebody scrolls, turns the picture or watches a film, but not if the place on the screen needs it.
async function piece(name) { if (MANUAL) return; if (loading && made.has('earth') && !letting && performance.now() > 12000) { letting = true; enter(); }     /* a first visit takes longer: after 12 s the visitor comes in, and the rest is made while nobody scrolls */ count[name] = (count[name] ?? 0) + 1; if (name !== 'sun') LD?.at(name, Math.min(0.97, count[name] / PIECES[name])); await breathe(); const calm = () => loading || performance.now() - stirred > (level > 2 ? 2000 : 400) && !story && !tour?.on && !ptr.size && !flightBusy; while (!calm() && !(!flightAt && !story && missing(cur).includes(name))) await nap(120); }
let letting = false; const compiled = o => MANUAL ? null : Promise.race([renderer.compileAsync(o, camera, scene), nap(15000)]).catch(console.warn);
// Draws new things once, a few at a time, into a picture that nobody sees. So their textures and shapes are on the graphics card before they are needed.
let dark = null; const eye = new THREE.PerspectiveCamera(60, 1, 0.05, 1e13); eye.layers.set(5);
async function rehearse(name, root) {
  if (MANUAL) return; await compiled(root); const tex = new Set(), list = [];
  root.traverse(o => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) list.push(o); for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture && !v.isRenderTargetTexture) tex.add(v); for (const u of Object.values(m.uniforms ?? {})) if (u.value?.isTexture && !u.value.isRenderTargetTexture) tex.add(u.value); } });
  for (const t of tex) if (t.isDataTexture || t.image?.width) { await piece(name); renderer.initTexture(t); }
  dark ??= new THREE.WebGLRenderTarget(32, 32, { type: THREE.HalfFloatType, samples: quality ? 4 : 0 }); [sunLight, fill, lamp].forEach(l => l.layers.enable(5));
  for (let i = 0; i < list.length; i += 24) { await piece(name); const some = list.slice(i, i + 24), up = new Map(), cull = some.map(o => o.frustumCulled), at = root.parent, old = renderer.getRenderTarget();
    some.forEach(o => { o.layers.enable(5); o.frustumCulled = false; for (let p = o; p; p = p.parent) if (!up.has(p)) { up.set(p, p.visible); p.visible = true; } }); if (!at) scene.add(root);
    try { renderer.setRenderTarget(dark); renderer.clear(); renderer.render(scene, eye); } catch (e) { console.warn(name, e); }
    renderer.setRenderTarget(old); if (!at) root.removeFromParent(); for (const [p, v] of up) p.visible = v; some.forEach((o, k) => { o.layers.disable(5); o.frustumCulled = cull[k]; }); }
}
// The Earth and the Moon have the longest programs. They go to the graphics driver while the Sun is still being painted.
let early = null; const ahead = () => early ??= import('./earth.js').then(m => { const e = m.createEarth(THREE, { base: './img/', cloudSize: quality ? 4096 : 2048 }), moon = m.createMoon?.(THREE), done = MANUAL ? null : Promise.all([compiled(e.object3D), moon && compiled(moon.object3D)]); return { e, moon, done }; });
const MAKE = {
  async sun() {
    if (MANUAL) return; const first = compiled(W.sun.ahead(quality, [['euv304', false], ['white', false], ['euv304', true]])); ahead(); while (!W.sun.paint(quality)) { LD?.at('sun', 0.9 * (W.sun.state.progress || 0)); await piece('sun'); } await first; await compiled(W.sun.object3D);
    const o = { sunGain: 1, coronaGain: 1, wind: 1, loops: 1, photons: 0 }; ctx.exposure = 1; for (const [mode, cutaway] of [['euv304', 0], ['white', 0], ['euv304', 1]]) { await piece('sun'); W.sun.update(ctx, { ...o, mode, cutaway }); await compiled(W.sun.object3D); if (mode === 'euv304' && !cutaway) made.add('sun'); }
  },
  async basic() { for (const o of [W.gravity, W.template, W.beams, W.balance, W.swarm]) await rehearse('basic', o.object3D); for (const o of [W.template.orbit, W.swarm.stream]) await rehearse('basic', o); },
  async earth() { const { e, moon, done } = await ahead(); await piece('earth'); while (nearHold.children.length) e.object3D.add(nearHold.children[0]);
    if (!MANUAL) { await Promise.race([e.ready, nap(20000)]); await done; await piece('earth'); e.prepare(renderer); await rehearse('earth', e.object3D); if (moon) await rehearse('earth', moon.object3D); } W.earth = e; scene.add(e.object3D); if (moon) { W.moon = moon; scene.add(moon.object3D); } },
  async craft() {
    const m = await import('./craft.js'), near = await import('./craft-near.js'), q = { quality }, rest = () => piece('craft'); await rest();
    const craft = new THREE.Group(), leaf = near.createNearLeaf(); craft.add(leaf.object3D); await rest(); let steward, figure, rig;
    if (m.createSteward) { steward = m.createSteward(THREE, q); await rest(); figure = await m.createAdamAsync(THREE, { pose: 'stand' }, rest); // 1.6 x 1.6 x 2.8 m: the older model of 3.2 x 3.2 x 6 m, made smaller. It stands beside the laser frame on the shaded side, where its arm reaches one engine arm. David keeps his 1.75 m.
      const k = [0.5, 0.5, 2.8 / 6], sp = arr(steward.scaleSpot.pos); rig = new THREE.Group(); rig.position.set(-4.585, -3.4, -3.61); steward.object3D.scale.set(...k); steward.lighting.uFilmHalf.value = 205; figure.object3D.position.set(...sp.map((x, i) => x * k[i])); if (steward.scaleSpot.quat) figure.object3D.quaternion.copy(steward.scaleSpot.quat); rig.add(steward.object3D, figure.object3D); craft.add(rig);
      const a = new THREE.Vector3(2.95, 1.95, -0.85), b = new THREE.Vector3(0.3, 0.25, -2.35), rod = new THREE.MeshStandardMaterial({ color: 0xc2c8d4, roughness: 0.5, metalness: 0.05 }); for (const s of [-1, 1]) { const o = new THREE.Vector3(-0.28 * s, 0.32 * s, 0), p = a.clone().add(o), z = b.clone().add(o), hold = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, p.distanceTo(z), 14), rod); hold.position.copy(p).add(z).multiplyScalar(0.5); hold.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), z.clone().sub(p).normalize()); rig.add(hold); } }
    await rest(); await rehearse('craft', craft); Object.assign(W, { leaf, steward, figure, rig, craft }); craft.visible = false; scene.add(craft); await rest();
    if (m.createControlRoom) { const room = m.createControlRoom(THREE); await rest(); const adam = await m.createAdamAsync(THREE, { pose: 'console' }, rest); adam.object3D.position.set(...arr(room.adamPos)); if (room.adamQuat) adam.object3D.quaternion.copy(room.adamQuat);
      room.object3D.add(adam.object3D); room.setDelay?.(world.delay()); await rest(); await rehearse('craft', room.object3D); Object.assign(W, { room, adam }); room.object3D.visible = false; scene.add(room.object3D); await rest(); }
    const relay = m.createRelay?.(THREE); if (relay) { relay.object3D.scale.setScalar(616 / 3000); await rehearse('craft', relay.object3D); relay.object3D.visible = false; W.relay = relay; scene.add(relay.object3D); }      // far away it is a few pixels: the old model, made as large as the plate of 616 m. Close up: craft-relay.js
  },
  async launch() { const m = await import('./launch.js'), beach = compiled(W.earth.beachMesh()); await piece('launch'); const l = m.createLaunchAsync ? await m.createLaunchAsync(THREE, { earth: W.earth }) : m.createLaunch(THREE, { earth: W.earth }); await rehearse('launch', l.object3D); await beach;  l.object3D.visible = false; W.launch = l; scene.add(l.object3D); scenes.forEach(s => s.ready?.(world)); },
  async field() { const m = await import('./craft.js'); await piece('field'); const f = m.createRectenna(THREE, { quality }); f.object3D.scale.setScalar(3.6 / 6.4); await rehearse('field', f.object3D); f.object3D.visible = false; W.field = f; scene.add(f.object3D); },
};
let nearPics = null; const nearHold = new THREE.Group(), LAST = ['basic', 'earth', 'craft', 'launch'];            // things that belong beside the Earth wait here until the Earth is made
async function make(name) { if (made.has(name)) return; const t0 = performance.now(); LD?.at(name, 0.01); if (name === 'launch') await make('earth'); try { await MAKE[name](); } catch (e) { console.error(name, e); } made.add(name); LD?.done(name); timing[name] = [Math.round(performance.now() - t0), count[name] ?? 0]; }
const nextPart = () => (flightAt ? null : missing(cur).find(n => n !== 'sun')) ?? LAST.find(n => !made.has(n));
async function enter() { for (let i = 0; i < 40 && !matched && !document.hidden; i++) await nap(100); letIn(); }     // a slow device lets the visitor in before the craft is made; the craft follows while nobody scrolls
async function makeAll() { await make('sun'); for (let n; (n = nextPart());) { if (loading && made.has('earth') && (level > 2 && n === 'craft' || n === 'launch')) await enter(); await make(n); } if (loading) { await Promise.race([Promise.all([import('../flight/launch.js'), import('./story.js'), import('./story-ask.js')]), nap(8000)]).catch(console.warn); await enter(); } working = false; window.__ready = true; wantField(); }
async function wantField() { while (!made.has('field')) { const n = missing(cur)[0]; if (n) { working = true; await make(n); working = false; } await nap(200); } }      // the ground station is large and few people go there: it is made on request
// Measure this device once, on the first real picture, so that the first seconds are already smooth.
async function match() {
  matched = true; const gl = renderer.getContext(), dot = new Uint8Array(4), ms = []; stepCamera(0.016); frameSubject(0);
  for (let i = 0; i < 4; i++) { const t = performance.now(); update(2 + i * 0.016, 0.016); render(i); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); ms.push(performance.now() - t); await breathe(); }
  const t = Math.min(...ms.slice(1)), a = share(level); if (want) return; let L = 0; while (L < 5 && t * share(L) / a > (L > 2 ? 22 : 12)) L++; if (L !== level) setLevel(L);
}
// Shows the picture when the place has its parts, and one line of text when it has not.
const hold = Object.assign(document.createElement('p'), { id: 'hold', hidden: true, textContent: 'Getting this place ready' }); hold.setAttribute('role', 'status'); document.body.append(hold); let held = !MANUAL, heldAt = 0, matching = false; if (held) canvas.style.visibility = 'hidden';
function holding() {
  if (MANUAL) return false; const h = missing(cur).length > 0; if (!h && !matched && (loading || !covered())) { if (!matching) { matching = true; match().finally(() => { matching = false; }); } return true; } if (matching || loading) return true;
  if (h !== held) { held = h; heldAt = performance.now(); canvas.style.visibility = $('labels').style.visibility = h ? 'hidden' : ''; if (!h) { cur.enter?.(world); ui.show(cur, scenes.indexOf(cur));      /* the place starts now, with all its parts */ canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? 1 : bootGone ? 700 : 1500, easing: 'ease-out' }); endBoot(); } }
  const say = h && !flightAt && !story && !tour?.covered && performance.now() - heldAt > 350 && !(!intro.hidden && cur.id === 'sun'); if (hold.hidden === say) hold.hidden = !say; return h;
}
let bootGone = false; function endBoot() { if (bootGone) return; bootGone = true; window.__boot?.({ done: true }); boot.classList.add('gone'); setTimeout(() => { window.__boot?.({ stop: true }); window.__bootEnd?.(); boot.remove(); }, 2600); }
async function load() {
  LD?.done('files'); LD?.at('page', 0.1);
  W.swarm = createSwarm(M.peakLeaves ? M.peakLeaves() : M.programme().at(-1).leaves, ...M.PLAN.arc); scene.add(W.swarm.object3D, W.swarm.stream);
  W.template = createTemplate(); scene.add(W.template.object3D, W.template.orbit);
  W.gravity = createGravity(quality ? 1500 : 700); scene.add(W.gravity.object3D);
  W.beams = createBeams(); scene.add(W.beams.object3D); W.balance = createBalance(); W.balance.object3D.visible = false; scene.add(W.balance.object3D);
  scenes = createScenes(world, ui); LD?.at('page', 0.4);
  const sun = await import('./sun.js'); W.sun = sun.createSun(THREE, renderer, { quality }); W.sun.layers ??= sun.layers; scene.add(W.sun.object3D); resize();
  W.earth = { object3D: nearHold };                                        // the start page puts its small pictures beside the Earth
  tour = await initShowcase(world, { go: goId, scenes: () => scenes, openPlan, closeIntro, openIntro, openSimple: w => openSimple(w).catch(console.error) }).catch(e => { console.error(e); return null; }); nearPics = nearHold.children[0]; W.earth = null;
  start(); LD?.done('page'); window.__maps?.(); booting = false; step0 = { ...nowAt(), n: 0 }; write('replaceState', step0); { const see = new MutationObserver(keep); addEventListener('arc-view', keep); for (const id of ['intro', 'plan', 'story']) see.observe($(id), { attributes: true, attributeFilter: ['hidden'] }); } last = performance.now(); document.body.classList.remove('booting'); window.__open = true; if (loading) { if (!$('plan').hidden || story || asked) letIn(true); else LD.open(() => letIn(true)); }
  if (MANUAL) { for (const n of LAST) await make(n); await make('sun'); working = false; ui.show(cur, scenes.indexOf(cur)); boot.remove(); LD?.finish(true); }
}

const ctx = { cam: cam.pos, camera, t: 0, dt: 0, now: 0, rdt: 0, width: 1, height: 1, quality, reduced };
function update(now, rdt) {
  const dt = S.paused ? 0 : rdt * S.rate; S.t += dt; cur.tick?.(world, S.paused ? 0 : rdt);
  stepCamera(rdt); S.dist = cam.dist;
  Object.assign(ctx, { cam: cam.pos, t: S.t, dt, now, rdt, quality });
  const E = world.earth(), dSun = V.len(cam.pos), near = cur.focus === 'sun' && !travel ? cam.pos : cam.look, r = Math.max(C.sun.R, V.len(near));
  sunLight.position.set(...V.mul(V.norm(near), -1)); sunLight.target.position.set(0, 0, 0); sunLight.intensity = Math.PI * Math.min(400, (C.AU / r) ** 2);
  const dEarth = V.len(V.sub(cam.pos, E)); fill.intensity = 0.015 + 0.22 * clamp(1 - (dEarth - C.earth.R) / 3e6, 0, 1);
  if (dEarth < 1e8) fill.position.set(...V.norm(V.sub(E, cam.pos)));
  sky.material.uniforms.gain.value = cur.stars ?? 1; sky.material.uniforms.px.value = px;

  ctx.exposure = cam.ex; W.sun?.update(ctx, { mode: S.mode, cutaway: S.cutaway, cutDir: S.cutaway > 0 && cur.id === 'interior' ? dirFrom(cam.basis, cur.az, cur.el) : null, sunGain: cam.sunGain, coronaGain: cam.coronaGain, wind: S.wind, loops: S.loops, photons: S.photons });
  if (W.earth) { W.earth.object3D.visible = dEarth < 2e11; if (W.earth.object3D.visible) { place(W.earth.object3D, E); W.earth.update(ctx, E); } }
  if (W.moon) { const on = dEarth < 6e10; W.moon.object3D.visible = on; if (on) { const p = world.moon(); place(W.moon.object3D, p); W.moon.update?.(ctx, p); } }
  const show = cur.show ?? {};
  if (W.launch) { const on = !!show.launch || !!(travel?.from?.show?.launch && travel.k < 0.4); W.launch.object3D.visible = on; W.earth?.showSite?.(on); if (on) W.launch.update(ctx, S.launchT, E); }
  if (W.craft) { const leo = !!show.deploying, p = world.hero(), on = V.len(V.sub(p, cam.pos)) < 3e6; W.craft.visible = on;
    if (on) { place(W.craft, p); W.craft.quaternion.copy(world.heroQuat()); if (W.rig) W.rig.visible = !leo && !!show.figure; W.leaf.setDeploy(leo ? S.deploy : 1); 
      const eye = V.norm(V.sub(cam.pos, cam.look)), out = V.norm(p); const shade = V.dot(eye, out) > -0.15; lamp.position.set(...V.norm(V.add(shade ? out : [0, 0, 0], V.add(V.mul(eye, 0.8), [0.1, 0.5, 0])))); lamp.intensity = shade ? 0.6 : 0.5; if (cam.dist < 1e4) fill.intensity = shade ? 0.05 : 0.3;
      const sl = new THREE.Vector3(...V.mul(V.norm(p), -1)).applyQuaternion(W.craft.quaternion.clone().invert()); if (W.rig?.visible) { W.steward.setTask?.(reduced ? 0.4 : (now * 0.02) % 1); W.steward.update?.(ctx, { sunDirLocal: sl }); W.figure.update?.(ctx); } } else lamp.intensity = 0; }
  if (W.room) { const on = !!show.room; W.room.object3D.visible = on; if (on) { place(W.room.object3D, world.room()); W.room.update?.(ctx); W.adam.update?.(ctx); sunLight.intensity = 0; fill.intensity = 0.06; } }
  W.swarm.object3D.visible = !!show.swarm; if (show.swarm) { const u = W.swarm.material.uniforms; place(W.swarm.object3D, world.arcHero()); W.swarm.object3D.rotation.y = earthAngle(); u.built.value = world.leaves() / W.swarm.object3D.geometry.attributes.ord.count; u.focal.value = focal; u.px.value = px; u.marker.value = S.markers * (show.marker ?? 1); u.ghost.value = show.swarmGhost ?? 0; u.sunDir.value.set(...V.mul(V.norm(world.arcHero()), -1)); u.t.value = reduced ? 0 : now % 3600; }
  { const st = W.swarm.stream, on = !!show.stream; st.visible = on; if (on) { place(st, E); st.rotation.y = earthAngle(); const u = st.material.uniforms; u.t.value = reduced ? 20 : now % 1e5; u.px.value = px; u.on.value = clamp(S.year * 0.5, 0, 1) * S.markers; } }
  W.template.object3D.visible = !!show.template; W.template.orbit.visible = !!show.orbit; if (show.template) { place(W.template.object3D, [0, 0, 0]); W.template.material.uniforms.fill.value = world.fillFraction?.() ?? 0; W.template.material.uniforms.t.value = reduced ? 0 : now % 36000; }
  if (show.orbit) { place(W.template.orbit, [0, 0, 0]); W.template.orbit.rotation.y = earthAngle(); }
  W.gravity.object3D.visible = !!show.gravity; if (show.gravity) { if (dt) W.gravity.step(dt); place(W.gravity.object3D, [0, 0, 0]); W.gravity.materials[0].uniforms.px.value = px; }
  W.beams.object3D.visible = !!show.beams; if (show.beams) { const B = W.beams; B.set(V.norm(E), world.ground().pos, world.groundHour(), S.eclipse, NEAR.dist); place(B.object3D, E); B.material.uniforms.t.value = reduced ? 0.3 : now % 3600; B.dots.material.size = 11 * px; }
  if (W.relay) { const o = W.relay.object3D; o.visible = !!show.beams; if (o.visible) { const p = V.add(E, W.beams.relay); place(o, p); const z = new THREE.Vector3(...V.norm(V.mul(p, -1))), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z)); W.relay.update?.(ctx, { sunDirLocal: new THREE.Vector3(0, 0, 1) }); } }
  { const o = W.balance.object3D; o.visible = !!show.balance; if (o.visible) { if (dt) W.balance.step(dt); W.balance.moon(new THREE.Vector3(...V.sub(world.moon(), E)).applyAxisAngle(new THREE.Vector3(0, 1, 0), -earthAngle()).toArray()); place(o, E); o.rotation.y = earthAngle(); W.balance.points.material.size = 13 * px; } }
  if (W.field) { const o = W.field.object3D; o.visible = !!show.field; if (o.visible) { const f = world.ground(6), v = x => new THREE.Vector3(...x); place(o, V.add(E, f.pos)); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(v(f.east), v(f.up), v(f.north).negate())); W.field.update(ctx, { sunDirLocal: v(V.norm(V.mul(E, -1))).applyQuaternion(o.quaternion.clone().invert()) }); } }
  hud(dSun); labels(E);
}

// ---------- readings that hold at the camera, wherever it is ----------
let hudT = 0, hudAll = false; $('hud').onclick = () => { hudAll = !hudAll; hudT = 0; }; $('hud').title = 'More numbers';
function hud(d) {
  if (ctx.now - hudT < 0.15) return; hudT = ctx.now;
  const h = d - C.sun.R; $('hud').innerHTML = cur.closed ? '' : [['Height above the Sun', metres(h)], ['Sunlight here', watts(M.flux(d)) + '/m²'], ['Pull of the Sun', num(M.gSun(d)) + ' m/s²'], ['Speed to escape the Sun', num(M.vEsc(d) / 1e3) + ' km/s'], ['Light needs', seconds(d / C.c)]].slice(0, hudAll ? 5 : 1).map(([a, b]) => `<span>${a} <b>${b}</b></span>`).join('');
  ui.live();
}
const pool = [];
function labels(E) {
  const list = travel ? [] : (cur.labels?.(world, cam) ?? []); let n = 0; const v = new THREE.Vector3(), used = [];
  for (const [text, p, act] of list) {
    const d = V.sub(p, cam.pos), l = V.len(d); v.set(d[0] / l, d[1] / l, d[2] / l).applyMatrix4(camera.matrixWorldInverse); if (v.z > -0.01) continue;
    let hid = false; for (const [q, r] of [[[0, 0, 0], C.sun.R], [E, C.earth.R]]) { if (V.len(V.sub(p, q)) < r) continue;      /* the name of the body itself is never behind it */ const o = V.sub(q, cam.pos), u = V.mul(d, 1 / l), tca = V.dot(o, u), m2 = V.dot(o, o) - tca * tca; if (tca > 0 && m2 < r * r * 0.98 && tca - Math.sqrt(r * r - m2) < l * 0.999 && !(S.cutaway > 0.5)) hid = true; }
    if (hid) continue; v.applyMatrix4(camera.projectionMatrix); const x = (v.x * 0.5 + 0.5) * innerWidth; let y = (0.5 - v.y * 0.5) * innerHeight; if (x < 0 || x > innerWidth - 60 || y < 50 || y > innerHeight - 80) continue;
    const el = pool[n] ??= $('labels').appendChild(document.createElement('span')); if (el.textContent !== text || el.vw !== innerWidth) { el.textContent = text; el.vw = innerWidth; el.w = el.offsetWidth; el.h = el.offsetHeight; }
    if (el.act !== act) { el.act = act; el.className = act ? 'go' : ''; el.onclick = act ?? null; }
    const X = Math.max(4, Math.min(x, innerWidth - el.w - 6)); if (y > off.top - 8 && X < off.right) continue;                     // never under the panel
    for (let i = 0; i < 6; i++) { const u = used.find(([a, b, w, h]) => X < a + w + 6 && X + el.w + 6 > a && y < b + h + 2 && y + el.h + 2 > b); if (!u) break; y = u[1] + u[3] + 3; } used.push([X, y, el.w, el.h]);
    el.style.opacity = 1; el.style.transform = `translate(${X.toFixed(1)}px,${(y - 9).toFixed(1)}px)`; n++;
  }
  for (; n < pool.length; n++) { pool[n].style.opacity = 0; if (pool[n].act) { pool[n].act = null; pool[n].className = ''; pool[n].onclick = null; } }
}

// ---------- interface ----------
const ui = {
  outs: [], facts: [],
  show(sc, i) {
    if (!reduced) $('cardBody').animate?.([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.7,.2,1)' });
    $('title').textContent = sc.title; $('text').textContent = sc.text; $('note').textContent = sc.note ?? ''; this.extra(sc);
    $('controls').replaceChildren(...(sc.controls ?? []).map(c => this.control(c))); this.facts = sc.facts ?? [];
    $('facts').replaceChildren(...this.facts.flatMap(([k]) => [Object.assign(document.createElement('dt'), { textContent: k }), document.createElement('dd')]));
    const at = bar().findIndex(s => s.id === barId(sc)); [...$('rail').children].forEach((b, j) => b.setAttribute('aria-current', j === at)); $('rail').children[at]?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); $('card').scrollTop = 0; this.live();
  },
  // Short panels that open on a click, and the way to the next place.
  extra(sc) {
    const make = (t, p) => Object.assign(document.createElement(t), p), more = document.getElementById('more') ?? make('div', { id: 'more' }), next = document.getElementById('next') ?? make('div', { id: 'next', className: 'seg' });
    if (!more.parentNode) { $('facts').before(more); $('cardBody').append(next); }
    const real = document.getElementById('real') ?? make('p', { id: 'real' }); if (!real.parentNode) $('cardBody').prepend(real); real.textContent = sc.real ?? '';
    more.replaceChildren(...(sc.more ?? []).map(([t, p]) => { const d = document.createElement('details'); d.append(make('summary', { textContent: t }), ...[p].flat().map(x => make('p', { textContent: x }))); return d; }));
    const n = nextOf(sc), b = make('button', { type: 'button', textContent: sc.in ? 'Back to: ' + scenes.find(s => s.id === sc.in).short : n ? 'Next: ' + n.short : 'Again from the start: ' + scenes[0].short }); b.onclick = () => goId(sc.in ?? n?.id ?? scenes[0].id);
    next.replaceChildren(b);
  },
  control(c) {
    const box = document.createElement('div'); box.className = 'ctl';
    if (c.range) { const id = 'c-' + c.id; box.innerHTML = `<label for="${id}"><span></span><output for="${id}"></output></label><input id="${id}" type="range" min="${c.range[0]}" max="${c.range[1]}" step="${c.range[2]}">`; box.querySelector('span').textContent = c.label;
      const inp = box.querySelector('input'); inp.oninput = () => { c.set(+inp.value); this.live(true); }; c.sync = () => { if (document.activeElement !== inp || !inp.matches(':active')) inp.value = c.get(); const s = c.fmt(c.get()); const o = box.querySelector('output'); if (o.textContent !== s) o.textContent = s; inp.setAttribute('aria-valuetext', s); }; }
    if (c.seg) { if (c.label) { const l = document.createElement('label'); l.textContent = c.label; l.style.marginBottom = '4px'; box.append(l); } const s = document.createElement('div'); s.className = 'seg'; box.append(s);
      c.seg.forEach(([v, t]) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: t }); b.onclick = () => { c.set(v); this.live(true); }; b.dataset.v = v; s.append(b); }); c.sync = () => [...s.children].forEach(b => { b.setAttribute('aria-pressed', b.dataset.v === String(c.get())); }); }
    if (c.buttons) { const s = document.createElement('div'); s.className = 'seg'; box.append(s); c.buttons.forEach(([t, fn]) => { const b = document.createElement('button'); b.type = 'button'; b.onclick = () => { fn(); this.live(true); }; b.t = t; s.append(b); }); c.sync = () => [...s.children].forEach(b => { const t = typeof b.t === 'function' ? b.t() : b.t; if (b.textContent !== t) b.textContent = t; }); }
    if (c.html) { box.className = 'bars'; let last; c.sync = () => { const h = c.html(); if (h !== last) box.innerHTML = last = h; }; }
    c.sync?.(); return box;
  },
  live() { if (!cur) return; (cur.controls ?? []).forEach(c => c.sync?.()); const dd = $('facts').querySelectorAll('dd'); this.facts.forEach(([, f], i) => { const s = f(); if (dd[i] && dd[i].textContent !== s) dd[i].textContent = s; });
    if (cur.caption) { const s = cur.caption(cam.dist); if ($('text').textContent !== s) $('text').textContent = s; } },
};
world.travelling = () => !!travel; world.ui = ui; world.cam = cam; world.go = go; world.setDist = (d, w = 2.4) => { aim.dist = clamp(d, cam.min, cam.max); aim.w = w; if (reduced) cam.dist = aim.dist; }; world.putDist = d => { cam.dist = aim.dist = clamp(d, cam.min, cam.max); aim.v = 0; }; world.aimDist = () => aim.dist;

function setLevel(L) { level = L; window.__level = L; resize(); }
function resize() {
  const w = innerWidth, h = innerHeight; px = window.__manual ? Math.min(devicePixelRatio || 1, quality ? 1.75 : 1.5) : Math.sqrt(pixels(level) / (w * h)); window.__level = level;
  renderer.setPixelRatio(1); renderer.setSize(Math.round(w * px), Math.round(h * px), false); camera.aspect = w / h; ctx.width = Math.round(w * px); ctx.height = Math.round(h * px);
  post.size(ctx.width, ctx.height, quality ? LEVEL[level][2] : 0, level > 2);
}
// Keep the subject in the part of the window that the panel leaves free.
const off = { x: 0, y: 0, top: 1e9, right: 0 };
function frameSubject(rdt) {
  const c = $('card'), r = c.getBoundingClientRect(), folded = c.classList.contains('folded'), w = innerWidth, h = innerHeight, side = r.width < w * 0.6;
  const tx = !intro.hidden || tour?.on ? (tour?.on ? 0 : innerWidth > 760 ? -0.19 : 0) : folded || !side ? 0 : -(r.right) / 2 / w, ty = tour?.on ? 0.1 : !intro.hidden ? (innerWidth > 760 ? 0 : 0.2) : folded || side ? 0 : (h - r.top - 40) / 2 / h, k = rdt ? 1 - Math.exp(-rdt * 3.2) : 1;
  off.top = r.height ? r.top : 1e9; off.right = r.right; off.x = mix(off.x, tx, k); off.y = mix(off.y, ty, k);
  camera.setViewOffset(ctx.width, ctx.height, off.x * ctx.width, off.y * ctx.height, ctx.width, ctx.height);
}
function render(seed) { camera.updateProjectionMatrix(); focal = ctx.height / 2 / Math.tan(camera.fov * Math.PI / 360); renderer.info.reset(); W.sun?.draw(camera, ctx.width, ctx.height, LEVEL[level][0]); post.render(scene, camera, cam.ex, seed % 64); }

let pinch = 0;
const zoom = f => { if (!travel) { aim.dist = clamp(aim.dist * f, cam.min, cam.max); aim.w = 9; aim.rest = 0; } };
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; aim.vx = aim.vy = 0; aim.stamp = performance.now(); });
canvas.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 1) { const k = 0.0045 * Math.min(1, cur?.turn?.(cam.dist) ?? 1) * Math.min(1, camera.fov / 30); aim.az -= dx * k; aim.el = clamp(aim.el + dy * k, -1.6, 1.6); const t = performance.now(), h = Math.max(8, t - aim.stamp) / 1000; aim.stamp = t; aim.vx = mix(aim.vx, clamp(-dx * k / h, -3, 3), 0.35); aim.vy = mix(aim.vy, clamp(dy * k / h, -3, 3), 0.35); }
  else { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; } });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { ptr.delete(e.pointerId); pinch = 0; if (performance.now() - (aim.stamp ?? 0) > 90) aim.vx = aim.vy = 0; });
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 16 : 1), -240, 240) * 0.0022)); }, { passive: false });
canvas.addEventListener('keydown', e => { const k = e.key; if (k === 'ArrowLeft') aim.az -= 0.12; else if (k === 'ArrowRight') aim.az += 0.12; else if (k === 'ArrowUp') aim.el += 0.09; else if (k === 'ArrowDown') aim.el -= 0.09; else if (k === '+' || k === '=') zoom(0.85); else if (k === '-') zoom(1.18); else if (k === 'PageDown') turnPage(1); else if (k === 'PageUp') turnPage(-1); else return; e.preventDefault(); });
$('fold').onclick = () => { const f = $('card').classList.toggle('folded'); $('fold').textContent = f ? 'Show panel' : 'Hide panel'; $('fold').setAttribute('aria-expanded', !f); }; $('title').onclick = () => { if (innerWidth <= 760) $('fold').click(); };
addEventListener('resize', () => scenes.length && resize());
// ---------- the Back button of the browser: start page, places, research file and films each have their own step ----------
// A step is { n, place, plan, story, view }. place is null on the start page and 'tour' in the presentation. If a frame blocks the history, everything else still works.
let step0 = null, popping = false, coming = 0;
const nowAt = () => ({ place: !intro.hidden ? null : tour?.on ? 'tour' : wanted, plan: !$('plan').hidden, story: !$('story').hidden, view: views().some(v => v.isOpen) }), views = () => [...globalThis.__arcViews ?? []], same = (a, b) => !!a && !!b && a.place === b.place && !a.plan === !b.plan && !a.story === !b.story && !a.view === !b.view;
let filmAt = 'story'; const hashOf = a => a.story ? '#introduction/video' + (filmAt === 'story' ? '' : '/' + filmAt) : '#' + (a.place === null ? 'introduction' : a.place === 'tour' ? 'introduction' : a.place), write = (how, a) => { try { history[how](a, '', hashOf(a)); } catch {} };
function keep() { if (booting || !step0 || popping || coming) return; coming = 1; queueMicrotask(() => { coming = 0; const a = nowAt(), b = step0; if (popping || same(a, b)) return;
  const shut = a.place === b.place && (a.plan < b.plan || a.story < b.story || !a.view && b.view) && !(a.plan > b.plan || a.story > b.story || a.view && !b.view) || b.place === 'tour' && a.place === null;
  if (shut && b.n > 0) { step0 = { ...a, n: b.n - 1 }; popping = true; setTimeout(settle, 700); try { history.back(); } catch { settle(); } return; }     // closed with its own button: go back one step, so that no empty steps stay behind
  if (shut) { step0 = { ...a, n: b.n }; write('replaceState', step0); return; }
  if (!same(history.state, b)) write('replaceState', b); step0 = { ...a, n: b.n + 1 }; write('pushState', step0); }); }
function settle() { if (!popping) return; popping = false; const a = nowAt(); step0 = { ...a, n: history.state?.n ?? step0.n }; if (!same(history.state, a)) write('replaceState', step0); }
addEventListener('popstate', e => { if (booting || !step0) return; if (popping) return settle(); let t = e.state; if (!t || !('place' in t)) { const h = location.hash.slice(1); t = h === 'introduction' || !h ? { place: null } : scenes.some(s => s.id === h) ? { place: h } : FILM.test(h) ? { ...nowAt(), story: true } : null; if (!t) return; }
  popping = true; if (!t.view) views().forEach(v => v.isOpen && v.close()); if (!t.story) asked = 0; if (!t.story && story) $('story').querySelector('[data-a=close]')?.click(); if (!t.plan && !$('plan').hidden) $('closePlan').click();
  if (t.place === null || t.place === 'tour') { if (tour?.on) tour.stop(); else if (intro.hidden) openIntro(); } else { if (tour?.on) tour.stop(); if (!intro.hidden) closeIntro(); if (wanted !== t.place) goId(t.place); }
  if (t.plan && $('plan').hidden) openPlan(); if (t.story && !story) openSimple(FILM.exec(location.hash)?.[1]).catch(console.error); step0 = { ...nowAt(), plan: !!t.plan, story: !!t.story, view: !!t.view, n: t.n ?? step0.n + 1 }; setTimeout(settle, 60); });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fail('The graphics context was lost. Reload the page to continue.'); });

// The simple version is an animated picture book that covers the scene; the 3D view rests meanwhile.
let story = null;
const intro = $('intro'); let tour = null;
/* Launch, Deployment and First steps are one flight with its own picture. It lies over the 3D view, below the bar. */
let flight = null, flightAt = null, flightWas = null, flightBusy = false;
function syncFlight() { const f = !booting && !loading && intro.hidden && !tour?.on && !story ? cur?.flight : null; if (flight && f && f === flightAt) { if (!$('plan').hidden && innerWidth < 1100) flight.hide(); else flight.resume(); } /* under the research file on a small screen the flight waits */ if (f === flightAt || flightBusy) return; const host = $('flight'); flightAt = f ?? null; host.hidden = !f; canvas.tabIndex = f ? -1 : 0; document.body.classList.toggle('flying', !!f); if (!f) { flight?.hide(); return; }
  host.style.bottom = Math.round(innerHeight - $('rail').getBoundingClientRect().top) + 'px'; if (flight) { if (f === flightWas) flight.resume(); else flight.open(f); flightWas = f; return; } flightBusy = true; const say = host.appendChild(Object.assign(document.createElement('p'), { textContent: 'Rolling the rocket to the pad' }));
  setTimeout(() => import('../flight/launch.js').then(m => { say.remove(); const box = host.appendChild(document.createElement('div')); box.style.cssText = 'position:absolute;inset:0'; flight = m.mountFlight(box, { site: true, base: './', onStep: k => { if (cur?.flight && !cur.flight.mode) [...$('rail').children].forEach((b, j) => b.setAttribute('aria-current', scenes[j].id === (k < 5 ? 'launch' : 'deployment'))); } }); world.flight = flight; flightBusy = false; if (flightAt) { flight.open(flightAt); flightWas = flightAt; } else flight.hide(); }).catch(e => { console.error(e); flightBusy = false; say.textContent = 'The flight could not be loaded. Reload the page to try again.'; }), 30); }
new ResizeObserver(() => { const h = innerHeight - $('rail').getBoundingClientRect().top; if (h > 0 && h < 200) document.documentElement.style.setProperty('--bar', h + 'px'); }).observe($('rail'));
for (const n of ['gesturestart', 'gesturechange']) canvas.addEventListener(n, e => e.preventDefault());
addEventListener('resize', () => { if (flightAt) $('flight').style.bottom = Math.round(innerHeight - $('rail').getBoundingClientRect().top) + 'px'; });
const covered = () => booting || document.body.classList.contains('looking') || document.hidden || !!flightAt || !!story || (!$('plan').hidden && innerWidth < 1100) || (!intro.hidden && !!tour?.covered);
let introY = 0;
const closeIntro = () => { world.scrolling = false; if (nearPics) nearPics.visible = false; world.nearOff = null; document.body.classList.remove('near');      /* the small pictures of the trip belong to the start page only */ if (!intro.hidden) introY = intro.scrollTop; intro.hidden = true; document.body.classList.remove('intro'); };
const openIntro = () => { intro.hidden = false; document.body.classList.add('intro'); world.scrolling = true; intro.scrollTop = introY;      // back to the line where the reader was
  const sec = [...intro.querySelectorAll('.live')].find(x => { const r = x.getBoundingClientRect(); return r.top <= innerHeight * 0.45 && r.bottom > innerHeight * 0.45; }); goId(sec?.dataset.live ?? 'sun'); keep(); };
const goId = id => { const i = scenes.findIndex(s => s.id === id); if (i >= 0) go(i); else console.warn('No place called', id); }; world.goId = goId;
// The close view of one machine, from "Power to Earth"
world.look = (kind, view) => { hold.textContent = 'Getting the model ready'; import('./detail.js').then(m => m.api.open(kind, view, { weak: level > 2, collector: () => goId('collector') })).catch(e => console.error(e)); };
world.theory = id => import('./theory.js').then(m => m.api.open(id, { weak: level > 2 })).catch(e => console.error(e));
if (/^#theories/.test(location.hash)) world.theory(location.hash.split('/')[1]);
$('home').onclick = openIntro; nameInputs($('sheet')); nameInputs(intro);
let asked = 0;                                                            // a second press while the film still loads must not open two films; Back while it loads cancels it
async function openSimple(which) {
  if (story || asked) return; const me = asked = ++openSimple.n; try { const f = await import('./film.js'); if (asked !== me) return; const s = await f.openFilm($('story'), which, { ready: () => asked === me && (filmAt = f.filmId(which), true), reduced, onPick: n => openSimple(n).catch(console.error), onClose: () => { story = null; $('story').hidden = true; $('story').replaceChildren(); document.body.classList.remove('reading'); keep(); $('openStory').focus(); } });
    if (s) { story = s; document.body.classList.add('reading'); keep(); } } finally { if (asked === me) asked = 0; }
} openSimple.n = 0; const FILM = /^#?(?:simple|introduction\/video)(?:\/(\w+))?$/;
world.openSimple = w => openSimple(w).catch(console.error);
$('openStory').onclick = () => openSimple().catch(e => { console.error(e); fail('The simple story could not be loaded.'); });
if (FILM.test(location.hash)) openSimple(FILM.exec(location.hash)[1]).catch(console.error);
let pace = 0.016, tries = [], fixed = !!want, due = 0, owed = 0, seen = 0, since = 0, late = 0, rest = 0;
let calm = 0; const cost = ms => { const gl = renderer.getContext(), dot = new Uint8Array(4); let best = 1e9; for (let i = 0; i < 2; i++) { const t = performance.now(); render(ms); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); best = Math.min(best, performance.now() - t); } return best; };
// Every second: are the pictures late? Then go down one level or more. If two steps down did not help, the picture was not the reason: take it back and draw 30 a second, evenly.
function judge(ms) {
  if (document.hidden || travel || fixed || booting || working || ms - due > 3000) { seen = 0; since = ms; return; } seen++; if (ms - since < 900) return; const mean = (ms - since) / seen, most = LEVEL[level][3] > 20 ? 42 : 22; seen = 0; since = ms;
  if (mean < most) { late = 0; return; } if (ms < calm) return; if (++late < 2 && mean < most * 2.5) return; late = 0;
  if (cost(ms) < most * 0.6) { calm = ms + 8000; return; }                 // the picture itself is quick: the browser holds the page back (window covered, battery). Fewer points would not help
  tries.push([level, mean]); const was = tries.at(-3);
  if (was && mean > was[1] * 0.93) { fixed = true; if (mean > 28) rest = 33; setLevel(was[0]); } else if (level < 5) setLevel(Math.min(5, level + (mean > most * 3 ? 3 : mean > most * 1.8 ? 2 : 1))); else fixed = true; }
function frame(ms) {
  const raw = Math.min(0.1, (ms - last) / 1000 || 0.016); last = ms; pace = mix(pace, raw, raw > 0.09 ? 1 : 0.22); const rdt = pace; owed = Math.min(0.1, owed + rdt);   // even steps: one late frame must not make the motion lurch
  syncFlight(); if (!intro.hidden) tour?.scroll(rdt); else tour?.tick(rdt); const wait = holding(); if (!covered() && !wait && ms - due >= Math.max(rest, LEVEL[level][3]) - 5) { judge(ms); due = ms; const d = owed; owed = 0; frameSubject(d); update(ms / 1000, d); render(ms); } requestAnimationFrame(frame);
}
function start() {
  $('rail').replaceChildren(...bar().map((s, i) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: s.short }); b.onclick = () => { if (s === cur && s.flight) flightAt = flightWas = undefined; go(i); }; return b; })); dragbar($('rail'), { cls: 'dbrail' });
  const i = Math.max(0, scenes.findIndex(s => '#' + s.id === location.hash)); go(i, true); stepCamera(0.016);
  const named = i > 0 || location.hash === '#sun'; if (named) closeIntro(); else world.scrolling = true;
  if (!window.__manual) requestAnimationFrame(frame);
}
// Used by the project's own render tests: draws a chosen scene at a chosen time without the animation loop.
window.__sim = { get level() { return [level, quality, +power.toFixed(1)]; }, setLevel, syncFlight, get flight() { return flight; }, film(sec, dt = 1 / 30) { this.clock ??= 100; for (let k = 0, n = Math.round(sec / dt); k < n; k++) { this.clock += dt; tour?.on && tour.tick(dt); frameSubject(dt); update(this.clock, dt); } render(Math.round(this.clock * 60)); renderer.getContext().finish(); }, step(n) { for (let k = 0; k < n; k++) { tour?.scroll(0.1); travel && (travel.k = Math.min(1, travel.k + 0.2)); stepCamera(0.1); } hudT = 0; frameSubject(0); update(performance.now() / 1000, 0.05); render(1); renderer.getContext().finish(); }, closeIntro, openIntro, get tour() { return tour; }, S, W, M, world, cam, go, get scenes() { return scenes; }, get travel() { return travel; }, shot(i, set = {}, n = 2) { W.sun?.finish?.(quality); go(i, true); travel = null; for (const k in glide) { S[k] = glide[k].b; delete glide[k]; } Object.assign(S, set.S ?? {}); if (set.dist) world.putDist(set.dist); if (set.drag) { drag = set.drag; aim.az = drag.az; aim.el = drag.el; } for (let k = 0; k < n; k++) { cam.ex = typeof cur.exposure === 'function' ? cur.exposure(cam.dist, S) : cur.exposure; cam.sunGain = typeof cur.sunGain === 'function' ? cur.sunGain(cam.dist, S) : cur.sunGain; cam.coronaGain = cur.coronaGain ?? 1; hudT = 0; frameSubject(0); update(10 + k * 0.016, 0.016); render(k); } renderer.getContext().finish(); return renderer.info.render; }, renderer, camera };
const openPlan = initPlan(world, await isTeam()); $('openAsk').onclick = () => openPlan('Big questions'); world.openPlan = openPlan; world.scenes = () => scenes; world.tidy = () => views().forEach(v => v.isOpen && v.close()); world.leave = () => { world.tidy(); if (!$('plan').hidden) $('closePlan').click(); if (!intro.hidden) closeIntro(); }; world.find = () => import('./search.js').then(m => m.openSearch(world)).catch(e => console.error(e)); $('openFind').onclick = world.find;
addEventListener('keydown', e => { if ((e.key === '/' || e.key === 'k' && (e.ctrlKey || e.metaKey)) && !e.target.closest?.('input,textarea,select,[contenteditable]')) { e.preventDefault(); world.find(); } });
load().then(() => MANUAL ? window.__ready = true : makeAll()).catch(e => { console.error(e); document.body.classList.remove('booting'); LD?.finish(true, () => { loading = false; }); fail('The simulator could not start: ' + e.message); window.__ready = 'error'; });
