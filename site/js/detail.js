// "Look inside": a close view of one machine, from the whole down to its smallest part. Opened from the place "Power to Earth".
// A model gives an ordered list of views (far to near). This file only draws, moves the camera and shows the words.
import * as THREE from '../vendor/three.module.min.js';
import { dragbar } from './dragbar.js';
const { PI, sin, cos, min, max, exp, log, hypot } = Math, cl = (x, a, b) => min(b, max(a, x)), $ = s => host.querySelector(s), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const KIND = { relay: ['Relay station', () => import('./craft-relay.js').then(m => m.createRelay)], field: ['Ground station', () => import('./craft-field.js').then(m => m.createField)] }, ORDER = ['collector', 'relay', 'field'], NAME = { collector: 'First collectors', relay: 'Relay station', field: 'Ground station' };
const READY = { 'flies today': 'ok', 'sold today': 'ok', 'tested on the ground': 'mid', 'must be invented': 'bad' };
const size = v => v >= 1000 ? (v / 1000) + ' km' : v >= 1 ? v + ' m' : v >= .01 ? Math.round(v * 100) + ' cm' : v >= .001 ? Math.round(v * 1000) + ' mm' : +(v * 1000).toFixed(2) + ' mm';
let host, R, scene, cam, model, kind = null, views = [], at = 0, raf = 0, lastT = 0, want, now, fly = null, pool = [], opts = {}, token = 0, dirty = 0, explode = 0, ctx = { quality: 1, t: 0, dt: 0, width: 1, height: 1 }, back = null;
const HTML = `<canvas tabindex="0" aria-label="Close view. Drag to turn it, scroll or pinch to come closer."></canvas><div class="dtag" aria-hidden="true"></div>
<div class="dt"><button type="button" class="dx">Back to: Power to Earth</button><div class="dk" role="group" aria-label="Which station"></div></div>
<section class="dc"><p class="dr"></p><h2></h2><p class="dw"></p><div class="dctl"></div><details class="dm"><summary>More</summary><p class="dn"></p><dl></dl></details><div class="ds"><button type="button" class="df">Farther</button><span></span><button type="button" class="di">Closer</button></div></section>
<nav class="dv" aria-label="Parts, from large to small"></nav><p class="dscale" aria-hidden="true"><i></i><span></span></p><p class="dp" role="status" hidden>Getting the model ready</p>`;
const CSS = `#detail{position:fixed;inset:0;z-index:4;background:#000}#detail[hidden]{display:none}#detail canvas{position:absolute;inset:0;width:100%;height:100%;outline:0}#detail .dtag{position:absolute;inset:0;overflow:hidden;pointer-events:none}
#detail .dtag button{position:absolute;left:0;top:0;min-height:0;padding:6px 10px 6px 12px;font-size:14px;line-height:1.25;text-align:left;width:max-content;max-width:min(260px,44vw);border-left:1px solid #ffffffa0;text-shadow:0 0 6px #000,0 0 2px #000;will-change:transform;transition:none;pointer-events:none;background:#05070d80}#detail .dtag button.go{pointer-events:auto;background:#05070dc8;border-left:2px solid var(--ha)}#detail .dtag button.go:hover{background:#1a2136}
#detail .dt{position:absolute;left:0;right:0;top:0;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;padding:10px 20px;background:linear-gradient(#000c,#0000);pointer-events:none}#detail .dt>*{pointer-events:auto}#detail .dx{font-weight:600;padding:0 16px;background:var(--pale);color:#05070d;border-radius:4px}#detail .dk{display:flex;gap:2px;margin-left:auto}#detail .dk button{padding:0 14px;background:#05070dc8;font-size:15px}#detail .dk button[aria-pressed=true]{background:var(--film);font-weight:600}
#detail .dc{position:absolute;left:20px;bottom:76px;width:min(400px,calc(100vw - 32px));max-height:calc(100dvh - 160px);overflow:auto;padding:16px 20px;background:#05070ddb;border-radius:6px;overscroll-behavior:contain}#detail h2{font-size:32px}#detail .dc p{margin:8px 0 12px;color:#d3dbea}#detail .dc .dr{margin:0 0 4px;font-size:14px;color:var(--dim)}#detail .dc .dn{font-size:15px;color:#d3dbea}#detail .dn:empty{display:none}
#detail dl{margin:0;display:grid;grid-template-columns:minmax(96px,auto) 1fr;gap:6px 14px;font-size:15px}#detail dt{color:var(--dim)}#detail dd{margin:0}#detail dd i{display:block;font-style:normal;font-size:13px;color:var(--dim)}#detail dd i::before{content:"";display:inline-block;width:8px;height:8px;margin-right:6px;background:var(--dim)}#detail dd i.ok::before{background:#59c98b}#detail dd i.mid::before{background:#e8c65a}#detail dd i.bad::before{background:var(--ha)}
#detail .dm summary{cursor:pointer;min-height:40px;display:flex;align-items:center;gap:10px;font-weight:600;font-size:15px;list-style:none;border-top:1px solid #ffffff26}#detail .dm summary::-webkit-details-marker{display:none}#detail .dm summary::before{content:"+";color:var(--ha);width:12px}#detail .dm[open] summary::before{content:"\\2212"}#detail .dctl label{display:flex;justify-content:space-between;gap:12px;font-size:15px}#detail .dctl input{width:100%;margin:4px 0 10px}#detail .ds{display:flex;align-items:center;gap:10px;margin-top:14px}#detail .ds span{flex:1;text-align:center;font-size:14px;color:var(--dim)}#detail .ds button{background:var(--pale);color:#05070d;font-weight:600;padding:0 16px;border-radius:4px}#detail .ds button:disabled{opacity:.35;cursor:default}
#detail .dbdetail{position:absolute;left:0;right:0;bottom:0}#detail .dbdetail .dba{position:absolute;top:0;bottom:0;width:44px;z-index:2;background:#05070de8;color:var(--pale)}#detail .dbdetail .dba.r{right:0}#detail .dbdetail .dba.l{left:0}#detail .dv{display:flex;overflow-x:auto;background:#05070d;scrollbar-width:none}#detail .dv::-webkit-scrollbar{display:none}#detail .dv button{flex:1 0 auto;padding:8px 14px;font-size:15px;color:var(--dim);white-space:nowrap;border-top:2px solid #ffffff20}#detail .dv button[aria-current=true]{color:var(--pale);border-top-color:var(--ha)}
#detail .dscale{position:absolute;right:20px;bottom:76px;margin:0;font-size:14px;text-align:right;text-shadow:0 0 6px #000}#detail .dscale i{display:block;height:6px;border:1px solid var(--pale);border-top:0;margin-bottom:4px}#detail .dp{position:absolute;left:0;right:0;top:45%;text-align:center;color:var(--dim)}
@media(max-width:760px){#detail .dt{padding:8px 12px}#detail .dk{margin-left:0;width:100%}#detail .dk button{flex:1;padding:0 6px;font-size:14px}#detail .dc{left:0;right:0;width:auto;bottom:59px;max-height:40dvh;border-radius:12px 12px 0 0;padding:12px 16px}#detail h2{font-size:24px}#detail .dscale{bottom:auto;top:116px;right:12px}#detail .dtag button{font-size:13px}}`;
const cutAt = s => { const i = s.search(/[.?!] (?=[A-Z0-9])/); return i < 0 ? [s, ''] : [s.slice(0, i + 1), s.slice(i + 2)]; };       // the first sentence is shown, the rest comes with a click
const len = v => hypot(...v), sub = (a, b) => a.map((x, i) => x - b[i]);
// camera state: target, direction as two angles round the view's own "up", distance
function stateOf(v) {
  const up = new THREE.Vector3(...(v.up ?? [0, 1, 0])).normalize(), d = new THREE.Vector3(...sub(v.pos, v.target)), r = d.length(); d.normalize();
  const f = (Math.abs(up.z) > .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1)).projectOnPlane(up).normalize(), s = new THREE.Vector3().crossVectors(up, f), el = Math.asin(cl(d.dot(up), -1, 1));
  return { t: [...v.target], r, az: Math.atan2(d.dot(s), d.dot(f)), el, fov: v.fov ?? 40, up, f, s };
}
const dirOf = q => q.f.clone().multiplyScalar(cos(q.el) * cos(q.az)).addScaledVector(q.s, cos(q.el) * sin(q.az)).addScaledVector(q.up, sin(q.el));
function go(i, jump) {
  if (i < 0 || i >= views.length) return; const from = at; at = i; const v = views[i]; want = stateOf(v); explode = 0; model.setExplode?.(v.controls?.includes('explode') ? .85 : 0); explode = v.controls?.includes('explode') ? .85 : 0; model.setTurn?.(0);
  const same = now && now.up.dot(want.up) > .999; if (jump || !same || reduced) { model.showView?.(v.id, views[from]?.id); prep(); now = { ...want, t: [...want.t] }; fly = null; fade(); }
  else { const a = { ...now, t: [...now.t] }; while (want.az - a.az > PI) a.az += 2 * PI; while (want.az - a.az < -PI) a.az -= 2 * PI; now.az = a.az; const din = want.r < a.r; if (din) { model.showView?.(v.id, views[from]?.id); prep(); } fly = { a, k: 0, s: cl(.9 + .35 * Math.abs(log(want.r / a.r)), 1.2, 3), din, id: v.id, from: views[from]?.id }; }
  words(); dirty = 40;
}
function fade() { $('canvas').animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? 1 : 450 }); }
const prep = () => model.object3D.traverse(o => { for (const m of [o.material].flat()) if (m && m.toneMapped === false && !m.userData.raw) { m.toneMapped = true; m.needsUpdate = true; } });
function words() {
  const v = views[at]; $('.dr').textContent = v.real ?? 'Planned, not built'; $('h2').textContent = v.title ?? v.name; const [first, rest] = cutAt(v.text); $('.dw').textContent = first; $('.dn').textContent = [rest, v.note].filter(Boolean).join(' '); $('.dc').scrollTop = 0;
  $('.dm').hidden = !v.facts?.length && !v.note; $('dl').innerHTML = (v.facts ?? []).map(([n, x, r]) => `<dt>${esc(n)}</dt><dd>${esc(x)}${r ? `<i class="${READY[r] ?? ''}">${esc(r)}</i>` : ''}</dd>`).join('');
  $('.ds span').textContent = `${at + 1} of ${views.length}`; $('.df').disabled = at === 0; $('.di').disabled = at === views.length - 1;
  [...$('.dv').children].forEach((b, i) => { b.setAttribute('aria-current', i === at); if (i === at) b.parentNode.scrollTo({ left: b.offsetLeft - (b.parentNode.clientWidth - b.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' }); });
  const c = v.controls ?? [], out = $('.dctl'); out.replaceChildren(); const slide = (label, a, b, s, val, fmt, set) => { const id = 'dz' + out.children.length, d = document.createElement('div'); d.innerHTML = `<label for="${id}">${label}<output></output></label><input id="${id}" type="range" min="${a}" max="${b}" step="${s}" value="${val}">`; const inp = d.querySelector('input'), o = d.querySelector('output'), run = () => { o.textContent = fmt(+inp.value); inp.setAttribute('aria-valuetext', o.textContent); set(+inp.value); dirty = 40; }; inp.oninput = run; out.append(d); o.textContent = fmt(+val); };
  if (c.includes('explode')) slide('Take it apart', 0, 1, .01, explode, x => x < .02 ? 'together' : Math.round(x * 100) + '%', x => model.setExplode(explode = x));
  if (c.includes('build')) slide('Panels that are there', 1, 9, 1, 9, x => x + ' of 9', x => model.setBuild(x));
  if (c.includes('tilt')) { const [a, b, st, x0] = v.place ?? [35, 45, 1, 45]; slide('Place of the field', a, b, st, x0, x => x + '° north', x => model.setTilt(x)); }
  if (c.includes('turn')) slide('Quarter turn, twice a day', 0, 1, .01, 0, x => x < .02 ? 'faces the Sun' : x > .98 ? 'edge to the Sun' : Math.round(x * 90) + '°', x => model.setTurn(x * PI / 2));
}
function frame(t) {
  raf = requestAnimationFrame(frame); const dt = min(.05, (t - lastT) / 1000 || .016); lastT = t; if (!model || document.hidden) return;
  if (fly) { fly.k += dt / fly.s; const k = min(1, fly.k), e = k * k * k * (k * (6 * k - 15) + 10), a = fly.a, r = exp(log(a.r) + (log(want.r) - log(a.r)) * e), q = Math.abs(a.r - want.r) < 1e-9 ? e : (a.r - r) / (a.r - want.r); now.r = r; now.t = a.t.map((x, i) => x + (want.t[i] - x) * q); now.az = a.az + (want.az - a.az) * e; now.el = a.el + (want.el - a.el) * e; now.fov = a.fov + (want.fov - a.fov) * e; dirty = 4; if (k === 1) { if (!fly.din) { model.showView?.(fly.id, fly.from); prep(); } fly = null; } }
  else { const f = 1 - exp(-dt * 10); let mv = 0; for (const p of ['r', 'az', 'el']) { const d = want[p] - now[p]; now[p] += d * f; mv += Math.abs(d) / (p === 'r' ? want.r : 1); } if (mv > 1e-4) dirty = 4; }
  if (dirty <= 0) return; dirty--; draw(t / 1000, dt);
}
function draw(t, dt) {
  const d = dirOf(now), w = innerWidth, h = innerHeight, p = [now.t[0] + d.x * now.r, now.t[1] + d.y * now.r, now.t[2] + d.z * now.r], card = $('.dc').getBoundingClientRect(), side = card.width < w * .6;
  cam.up.copy(now.up); cam.position.set(0, 0, 0); cam.lookAt(-d.x, -d.y, -d.z); cam.fov = now.fov * (w < h ? 1.5 : 1); cam.aspect = w / h; cam.near = now.r / 300; cam.far = now.r * 4000 + 5000; const ox = side ? -card.right / 2 / w : 0, oy = side ? 0 : (h - card.top - 30) / 2 / h; cam.setViewOffset(w, h, ox * w, oy * h, w, h); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  model.object3D.position.set(-p[0], -p[1], -p[2]); Object.assign(ctx, { t, dt, now: t, rdt: dt, cam: p, camera: cam, width: R.domElement.width, height: R.domElement.height, reduced }); model.update?.(ctx, { sunDirLocal: new THREE.Vector3(...(model.sun ?? [.25, .2, 1])).normalize() }); R.render(scene, cam);
  const V = views[at], L = fly ? [] : V.labels ?? [], used = [], v = new THREE.Vector3(); let n = 0;
  for (const [text, q, to] of L) {
    v.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).project(cam); if (v.z > 1) continue; const el = pool[n] ??= $('.dtag').appendChild(Object.assign(document.createElement('button'), { type: 'button', tabIndex: -1 })); if (el.t !== text) { el.textContent = el.t = text; } el.className = to ? 'go' : ''; el.onclick = to ? () => go(views.findIndex(x => x.id === to)) : null;
    const W = el.offsetWidth, H = el.offsetHeight; let x = cl((v.x * .5 + .5) * w, 6, w - W - 6), y = cl((.5 - v.y * .5) * h - H / 2, w < 760 ? 112 : 64, h - H - 66); if (side ? x < card.right + 6 && y + H > card.top : y + H > card.top) { if (side && card.right + 10 + W < w) x = card.right + 10; else continue; }
    for (let i = 0; i < 8; i++) { const u = used.find(([a, b, c, e]) => x < a + c + 5 && x + W + 5 > a && y < b + e + 3 && y + H + 3 > b); if (!u) break; y = u[1] + u[3] + 4; } if (y > h - 90) continue; used.push([x, y, W, H]); el.style.visibility = ''; el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; n++;
  }
  for (; n < pool.length; n++) pool[n].style.visibility = 'hidden';
  const px = h / 2 / Math.tan(cam.fov * PI / 360) / now.r, raw = 110 / px, e = 10 ** Math.floor(Math.log10(raw)), s = e * (raw / e > 5 ? 5 : raw / e > 2 ? 2 : 1), b = $('.dscale'); b.children[0].style.width = (s * px).toFixed(0) + 'px'; const st = size(+s.toPrecision(2)); if (b.children[1].textContent !== st) b.children[1].textContent = st;
}
function fit() { if (!R) return; const w = innerWidth, h = innerHeight, k = min(devicePixelRatio || 1, 1.5, Math.sqrt((opts.weak ? 1.1e6 : 2.6e6) / (w * h))); R.setPixelRatio(k); R.setSize(w, h, false); dirty = 10; }
function input(c) {
  const P = new Map(); let pinch = 0;
  const zoom = k => { const v = views[at]; if (fly) return; const r = want.r * k, lo = v.min ?? stateOf(v).r * .3, hi = v.max ?? stateOf(v).r * 2.6; if (r < lo && k < 1 && at < views.length - 1 && want.r <= lo * 1.02) return go(at + 1); if (r > hi && k > 1 && at > 0 && want.r >= hi * .98) return go(at - 1); want.r = cl(r, lo, hi); dirty = 40; };
  c.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture(e.pointerId); pinch = 0; });
  c.addEventListener('pointermove', e => { const q = P.get(e.pointerId); if (!q || !want) return; if (P.size === 1) { want.az -= (e.clientX - q[0]) * .006; want.el = cl(want.el + (e.clientY - q[1]) * .006, -1.5, 1.5); dirty = 40; } q[0] = e.clientX; q[1] = e.clientY; if (P.size === 2) { const [a, b] = [...P.values()], d = hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; } });
  for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => { P.delete(e.pointerId); pinch = 0; });
  let wheelAt = 0; c.addEventListener('wheel', e => { e.preventDefault(); const t = performance.now(), v = at; if (t < wheelAt) return; zoom(exp(cl(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * .0016)); if (at !== v) wheelAt = t + 900; }, { passive: false });
  host.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); api.close(); return; } if (e.target.matches('input')) return; const k = { ArrowLeft: () => { want.az -= .15; }, ArrowRight: () => { want.az += .15; }, ArrowUp: () => { want.el = min(1.5, want.el + .1); }, ArrowDown: () => { want.el = max(-1.5, want.el - .1); }, '+': () => zoom(.8), '=': () => zoom(.8), '-': () => zoom(1.25) }[e.key]; if (k && e.target === c) { e.preventDefault(); k(); dirty = 40; } });
}
function mount() {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); host = Object.assign(document.createElement('div'), { id: 'detail', hidden: true, innerHTML: HTML }); host.setAttribute('role', 'dialog'); host.setAttribute('aria-modal', 'true'); host.setAttribute('aria-label', 'Look inside'); document.body.append(host);
  R = new THREE.WebGLRenderer({ canvas: $('canvas'), antialias: !opts.weak, logarithmicDepthBuffer: true, powerPreference: 'high-performance' }); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(); R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); api.close(); });
  input($('canvas')); $('.dx').onclick = () => api.close(); $('.df').onclick = () => go(at - 1); $('.di').onclick = () => go(at + 1); addEventListener('resize', fit); dragbar($('.dv'), { cls: 'dbdetail' });
  $('.dk').replaceChildren(...ORDER.map(k => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: NAME[k] }); b.k = k; b.onclick = () => k === 'collector' ? (api.close(), opts.collector?.()) : k !== kind && api.open(k); return b; }));
}
export const api = {
  isOpen: false,
  async open(k, view, o) {
    if (o) opts = o; if (!KIND[k]) return; back ??= document.activeElement; if (!host) mount(); const my = ++token; host.hidden = false; api.isOpen = true; document.body.classList.add('looking'); globalThis.dispatchEvent(new Event('arc-view')); fit(); [...$('.dk').children].forEach(b => b.setAttribute('aria-pressed', b.k === k));
    if (kind !== k) {
      $('.dp').hidden = false; $('.dc').style.visibility = 'hidden'; $('.dv').replaceChildren(); pool.forEach(b => { b.style.visibility = 'hidden'; }); cancelAnimationFrame(raf); if (model) { scene.remove(model.object3D); model.dispose?.(); model = null; } kind = null; now = null; R.clear();
      try { const make = await KIND[k][1](); await new Promise(r => setTimeout(r, 30)); if (my !== token) return; model = make(THREE, { quality: opts.weak ? 0 : 1, shape: 'rect' }); } catch (e) { console.error(e); if (my === token) { $('.dp').textContent = 'This view could not be loaded. Please close it and try again.'; } return; }
      kind = k; views = model.views; scene.add(model.object3D); $('.dp').hidden = true; $('.dc').style.visibility = ''; $('.dv').replaceChildren(...views.map((v, i) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: v.name }); b.onclick = () => go(i); return b; })); at = 0; go(max(0, views.findIndex(v => v.id === view)), true);
    } else if (view) go(max(0, views.findIndex(v => v.id === view)));
    cancelAnimationFrame(raf); lastT = performance.now(); raf = requestAnimationFrame(frame); $('canvas').focus({ preventScroll: true });
  },
  close() { if (!api.isOpen) return; token++; api.isOpen = false; host.hidden = true; cancelAnimationFrame(raf); document.body.classList.remove('looking'); globalThis.dispatchEvent(new Event('arc-view')); if (back?.isConnected) back.focus?.({ preventScroll: true }); back = null; opts.closed?.(); },
  state: () => ({ kind, view: views[at]?.id, r: now?.r, info: R?.info.render }), go: id => go(views.findIndex(v => v.id === id)), still: () => { while (fly) { fly.k = 1; frame(performance.now()); } cancelAnimationFrame(raf); Object.assign(now, { r: want.r, az: want.az, el: want.el }); draw(1, .016); },
};
(globalThis.__arcViews ??= new Set()).add(api);
