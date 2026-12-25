// David on a project page. He has his own small, clear canvas that moves with him; the page keeps its own picture and its own clock.
//   const d = await companion({ scene, THREE, quality, size, button })      -> { mod, mind, show(yes), stop() } or null (no WebGL, hidden, or not possible)
//   scene() -> { things: [{name, x, y, r, core, glow, sun}], avoid: [{x0, y0, x1, y1}], play: name of a role in roles.js or null, sun: [x, y] or nothing }
//     window pixels; things[0] is the main thing, he comes out of it. core: radius of a bright ball that hides him when he swims behind it.
//     A big box at a side of the window (the column of text) is taken away from his room. Small boxes he only keeps clear of.
//     Also possible: corner: {x, y} = the middle of a beach chair (chair.js, play 'lounge'); play: a list, one after the other, the last one stays; place: a name, a new one starts the list again;
//     away: true = nothing is drawn and nothing is worked out; mount: an element that carries him (then all pixels count from its corner, and he scrolls with it); busy: the page itself has a lot to do just now.
//   THREE: the copy that the page already has. size(W, H) -> his height in pixels. button: an element, or nothing = top right. z: his layer. base: milliseconds per picture of the page without him; if it gets much slower, he goes first.
// Hidden by the visitor: remembered in localStorage 'david' = 'off', and then nothing of him is loaded.
// For tests: ?force (software graphics), ?still (the clock stands, window.__david.step(seconds) and .draw() move him), ?nomascot
const Q = new URLSearchParams(location.search), root = document.documentElement, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} } };
const ACES = `vec3 film(vec3 x){x=mat3(0.59719,0.07600,0.02840,0.35458,0.90834,0.13383,0.04823,0.01566,0.83777)*x;x=(x*(x+0.0245786)-0.000090537)/(x*(0.983729*x+0.4329510)+0.238081);return clamp(mat3(1.60475,-0.10208,-0.00327,-0.53108,1.10813,-0.07276,-0.07367,-0.00605,1.07602)*x,0.,1.);}`;   // the curve of js/post.js

export async function companion(opt) {
  if (Q.has('nomascot')) return null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), still = Q.has('still'), force = still || Q.has('force'); if (!force && !hardware()) return null;
  const btn = opt.button || document.createElement('button'), css = document.createElement('style'); let pal = null, on = store.get('david') !== 'off', starting = null;
  css.textContent = `.david-box{position:fixed;left:0;top:0;z-index:2;pointer-events:none;touch-action:none;contain:strict;will-change:transform}.david-box canvas{display:block;position:static;width:100%;height:100%;cursor:inherit}.david-btn{position:fixed;z-index:3;top:14px;right:clamp(20px,5vw,84px);min-height:44px;padding:0 2px;background:none;border:0;color:#b8b0bf;font:400 15px/1 Figtree,system-ui,sans-serif;cursor:pointer;text-shadow:0 0 8px #000,0 0 3px #000;transition:color .2s}.david-btn:hover{color:#f3effa}.on-david,.on-david *{cursor:grab!important}.david-held,.david-held *{cursor:grabbing!important;user-select:none!important;-webkit-user-select:none!important}@media print{.david-box,.david-btn{display:none}}`; document.head.append(css);
  const label = () => { btn.textContent = on ? 'Hide David' : 'Show David'; };
  if (!opt.button) { btn.type = 'button'; btn.className = 'david-btn'; document.body.append(btn); } label();
  const drop = () => { pal?.end(); pal = null; btn.remove(); css.remove(); };
  const bring = () => starting ||= make(opt, btn, calm, still, force, drop).then(p => { pal = p; if (!on) p.show(false); return p; }).catch(e => { console.warn('David', e); drop(); });
  const show = yes => { on = yes; store.set('david', on ? null : 'off'); label(); if (pal) pal.show(on); else if (on) return bring(); };
  btn.addEventListener('click', () => show(!on));
  if (on) await bring(); return { get mod() { return pal?.mod; }, get mind() { return pal?.mod.mind; }, show, stop: drop };
}
function hardware() { try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return false; const i = g.getExtension('WEBGL_debug_renderer_info'), n = i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); return !/swiftshader|llvmpipe|software|basic render/i.test(n); } catch { return false; } }

async function make({ scene, THREE, quality = 0, size = (w, h) => clamp(Math.min(h * .15, w * .25), 78, 190), z = 2, base = 0 }, btn, calm, still, force, drop) {
  THREE ||= await import('../vendor/three.module.min.js'); const [{ create }, { ROLES, rush, leave }] = await Promise.all([import('./mascot.js'), import('./roles.js')]);
  const box = document.createElement('div'), canvas = document.createElement('canvas'); box.className = 'david-box'; box.setAttribute('aria-hidden', 'true'); box.append(canvas); box.style.zIndex = z;
  const R = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, stencil: false, depth: false, premultipliedAlpha: true, powerPreference: 'high-performance' }); R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.setPixelRatio(1); R.setClearColor(0, 0);
  let S = scene(), W = innerWidth, H = innerHeight, raf = 0, last = 0, side = 0, dpr = 1, judge = !force || Q.has('judge'), over = false, id = null, took = -1e9, ended = false, shown = true, slow = 0, frames = 0, key = null, since = 0, rest = 0, was = false, sy = scrollY, rushed = 0, front = 0, gone = false, turn = 0, list_ = [], K = null, cupOf = null, chairJob = null, settle = 0, sx = 0, sy_ = 0, asleep = false, strikes = 0, tired = null, naps = 0;
  const px = () => size(innerWidth, innerHeight), W3 = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 200), at = [0, 0];
  const mod = await create({ THREE, renderer: R, quality, base: undefined, things: () => S.things, size: () => ({ W: innerWidth, H: innerHeight, px: px(), names: avoid() }) }), m = mod.mind, L = mod.fig.light; W3.add(mod.group);

  /* ---- his room: the window without the column of text ---- */
  let list = [], bb = null, bbAt = -1e9;
  function avoid() { const t = performance.now(); if (t - bbAt > 400) { bbAt = t; const r = btn.getBoundingClientRect(); bb = r.width ? { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom } : null; } list = S.avoid.slice(); if (bb) list.push(bb); if (K && S.corner && !(m.mode === 'play' && m.pl?.kind === 'lounge')) { const q = m.ppm, c = S.corner; list.push({ x0: c.x - 1.0 * q, y0: c.y - .8 * q, x1: c.x + .95 * q, y1: c.y + .6 * q }); } return list; }      // the empty chair is no place to play
  const room = () => { const r = { x0: 0, y0: 0, x1: W, y1: H }; for (const b of S.avoid) { const w = b.x1 - b.x0, h = b.y1 - b.y0; if (h > .55 * H && w < .7 * W) { if (b.x0 < W - b.x1) r.x0 = Math.max(r.x0, b.x1); else r.x1 = Math.min(r.x1, b.x0); } else if (w > .7 * W) { if (H - b.y1 < b.y0) r.y1 = Math.min(r.y1, b.y0); else r.y0 = Math.max(r.y0, b.y1); } } return r; };
  /** a free place in the room; score says what he likes */
  const find = (score, n = 30) => { const r = room(), q = m.ppm, mx = .62 * q, my = .95 * q, w = Math.max(0, r.x1 - r.x0 - 2 * mx), h = Math.max(0, r.y1 - r.y0 - 2 * my), cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2; let best = -1e9, g = m.goal; for (let i = 0; i < n; i++) { const p = m.world(cx + (Math.random() - .5) * w, cy + (Math.random() - .5) * h, 0), v = score(p) - 5 * m.blocked(p); if (v > best) { best = v; g = p; } } return g; };
  m.newGoal = far => { if (m.still) { const o = m.world(S.things[0].x, S.things[0].y); m.goal = find(p => 2 * p[1] / m.b.wall.hh + Math.min(2, Math.hypot(p[0] - o[0], p[1] - o[1]) / (S.things[0].r / m.ppm + .8)) * 2 - 20 * m.blocked([p[0], p[1] + .3, 0]), 80); return; } m.goal = find(p => { const d = Math.hypot(p[0] - m.c[0], p[1] - m.c[1]); return Math.random() * 1.6 - (far ? d * .25 : Math.abs(d - 3) * .08); }); m.goalT = 6 + 7 * Math.random(); };
  m.across = () => { m.goal = find(p => Math.min(7, Math.hypot(p[0] - m.c[0], p[1] - m.c[1])) + Math.random()); m.goalT = 14; };

  /* ---- what he plays ---- */
  function direct(dt) {
    const r = room(), y = scrollY, v = clamp((y - sy) / H / Math.max(dt, .008), -8, 8); sy = y; rushed += (v - rushed) * (1 - Math.exp(-dt * 7)); if (Math.abs(rushed) < .01) rushed = 0;
    m.home = [...m.world((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2).slice(0, 2), Math.max(.1, (r.y1 - r.y0) / 2 / m.ppm - 1)]; m.rush = rushed; m.idle = Math.max(m.idle, 6);
    const small = m.pl?.kind === 'rush' || m.pl?.kind === 'leave', role = m.mode === 'play' && (m.pl?.run || m.pl?.kind === 'hot') && !small, playing = m.mode === 'play' || m.mode === 'pop' || m.mode === 'suck';
    if (!playing || role && !m.pl.lap) { m.scale += (1 - m.scale) * .12; if (Math.abs(m.scale - 1) < .002) { m.scale = 1; m.pull = m.swirl = 0; } } if (!role) m.occ = 0;
    list_ = [].concat(S.play || []); const want = (S.place || '') + '|' + list_.join(); if (want !== key) { const same = role && m.pl.kind === 'lounge' && list_[0] === 'lounge'; key = want; since = 0; rest = 0; turn = 0; if (!same) { was = false; if (role) { m.occ = 0; m.after('drift'); } } } since += dt; rest -= dt;
    if (was && !role && m.mode !== 'play') { rest = turn < list_.length - 1 ? (turn++, .6) : list_[turn] === 'lounge' ? 4 : 9 + 8 * Math.random(); if (K && !K.C.calm && m.name !== 'drift') K.kick(Math.random() < .5 ? .24 : -.24); } if (m.mode !== 'play' || m.pl?.kind !== 'lounge') m.lying = m.cupOn = false; was = m.mode === 'play' && role; if (m.drag || m.mode === 'held' || m.mode === 'thrown' || m.mode === 'hit') rest = Math.max(rest, 5);
    if (m.still && list_.includes('lounge')) turn = list_.indexOf('lounge'); const a = ROLES[list_[turn]]; if (m.still && !role && a && list_[turn] === 'lounge' && K && !m.drag) { const p = { pt: 0 }; a.start(m, S.things[0], p); p.ph = 'lie'; m.body_ = 1; mod.body.place(K.at([.2, .1, 0]), K.C.q); m.enact('lounge', S.things[0], a.run); Object.assign(m.pl, p); was = true; settle = 90; return; }
    if (m.still && !m.pl?.run) { if (!m.drag && m.covers() && !K) { m.newGoal(); mod.body.place(m.goal); frames = 0; } return; } if (m.drag) return;
    front = (m.mode === 'free' || m.mode === 'thrown') && m.covers() && !(list_[turn] === 'lounge' && m.chair && m.mode === 'free') ? front + dt : 0;      // on the way to his chair he leaves the words anyway
    if (front > (m.mode === 'free' ? .35 : 1.3)) { front = 0; m.newGoal(true); m.enact('leave', S.things[0], leave); m.pl.to = m.goal; return; }
    if (m.mode !== 'free') return; if (Math.abs(rushed) > .75) { m.enact('rush', S.things[0], rush); return; }
    if (!a || since < .8 || rest > 0 || m.dizzy > .3 || m.name === 'wave' && m.at < 1.7) return; const p = { pt: 0 }, o = S.things[0]; if (a.start(m, o, p) === false) { if (turn < list_.length - 1) turn++; else rest = 4; return; } m.enact(list_[turn], p.o || o, a.run); Object.assign(m.pl, p, { o: p.o || o }); was = true;
  }
  const place = { x: 0, y: 0, z: 0, u: 1 }, s = { fly: null, on: null, calm: false, mouse: null, place: () => place }; let mouse = null;
  function step(dt) {
    S = scene(); W = innerWidth; H = innerHeight; if (!S.things.length) return; s.calm = calm.matches; s.mouse = mouse; s.fly = shown ? null : { name: S.things[0].name, e: 0, back: false }; m.things = S.things; seat(dt); place.u = 1 / m.ppm; m.only = s.calm ? 'drift' : null; if (mod.group.visible) direct(dt); mod.update(dt, s);
    const q = S.sun || [S.things[0].x, S.things[0].y], p = m.world(q[0], q[1], -.8); if (S.things[0].sun !== false) L.uSunP.value.set(p[0], p[1], S.sun ? 7 : 2.6); if (!s.calm && s.fly && !mod.group.visible) gone = true;
  }

  /* ---- the beach chair: together with him in one picture while he lies on it, else a still picture of its own that the browser moves ---- */
  const cbox = document.createElement('div'), cv = document.createElement('canvas'); cbox.className = 'david-box'; cbox.setAttribute('aria-hidden', 'true'); cbox.append(cv); cbox.style.cssText = `z-index:${z};opacity:0;transition:opacity .5s`; let snap = null, slide = 0, there = false, seatW = 0, seatH = 0;
  const getChair = () => chairJob ||= import('./chair.js').then(x => { K = x.createChair(THREE, L); ROLES.lounge = x.LOUNGE; cupOf = x.cup; W3.add(K.group); });
  function seat(dt) {
    if (S.corner && !K) getChair().catch(e => console.warn('David', e)); m.chair = K && S.corner ? K : null; if (!m.chair) { slide = 0; there = false; return; } const g = m.world(S.corner.x, S.corner.y), C = K.C; C.calm = calm.matches; slide = C.calm ? 1 : Math.min(1, slide + dt / 2.2); const u = 1 - (1 - slide) ** 3, to = [g[0] + 2.6 * (1 - u), g[1] - .5 * (1 - u), 0];
    // a new place in the same window: it glides there with him; another window: both are there at once
    if (there && slide >= 1) { const d = [to[0] - C.goal[0], to[1] - C.goal[1], 0]; if (seatW === W && seatH === H && !C.calm) { const k = 1 - Math.exp(-dt * 2.6); to[0] = C.goal[0] + d[0] * k; to[1] = C.goal[1] + d[1] * k; } else if (m.lying) mod.body.shift(d); } C.goal = to; there = true; seatW = W; seatH = H; K.step(dt);
  }
  /* ---- the picture: only the square round him ---- */
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, samples: 4, depthBuffer: true }), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const out = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false, uniforms: { t: { value: target.texture }, occ: { value: new THREE.Vector4(0, 0, 0, 1) } }, vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D t;uniform vec4 occ;${ACES}
void main(){vec4 q=texture2D(t,u);vec3 c=film(max(q.rgb,0.)*1.25);c=mix(c*12.92,1.055*pow(max(c,1e-6),vec3(1./2.4))-.055,step(.0031308,c));float a=clamp(q.a,0.,1.);if(occ.z>0.){float k=smoothstep(occ.z-occ.w,occ.z+occ.w,distance(gl_FragCoord.xy,occ.xy));c*=k;a*=k;}gl_FragColor=vec4(c,a);}` }), quad = new THREE.Mesh(tri, out), flat = new THREE.Scene(), ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; flat.add(quad);
  const aim = (x, y, n, free) => { at[0] = Math.round(free ? x - n / 2 : clamp(x - n / 2, 0, W - n)); at[1] = Math.round(free ? y - n / 2 : clamp(y - n / 2, 0, H - n)); cam.aspect = W / H; cam.position.z = mod.body.wall.D; cam.setViewOffset(W, H, at[0], at[1], n, n); cam.updateMatrixWorld(); }, shoot = () => { R.setRenderTarget(target); R.clear(); R.render(W3, cam); R.setRenderTarget(null); R.render(flat, ortho); };
  function mount() { const to = S.mount || document.body; if (box.parentNode !== to || K && cbox.parentNode !== to) { for (const b of K ? [cbox, box] : [box]) { b.style.position = to === document.body ? 'fixed' : 'absolute'; to.append(b); } } if (S.mount) { const r = to.getBoundingClientRect(); sx = r.left; sy_ = r.top; } else sx = sy_ = 0; }
  function draw() {
    mount(); const seen = mod.group.visible, on = K && m.lying && m.mode === 'play', chair = !!(K && S.corner); if (!seen && !chair) { if (box.style.visibility !== 'hidden') box.style.visibility = 'hidden'; if (cbox.style.opacity !== '0') cbox.style.opacity = 0; return; }
    const d = Math.min(devicePixelRatio || 1, +Q.get('dpr') || 1.5), n = Math.min(Math.ceil(3.1 * m.ppm), W, H); if (n !== side || d !== dpr) { side = n; dpr = d; snap = null; box.style.width = box.style.height = cbox.style.width = cbox.style.height = n + 'px'; const q = Math.round(n * d); R.setSize(q, q, false); target.setSize(q, q); }
    const e = R.domElement.width / n, occ = out.uniforms.occ.value;
    if (K) {
      const q = chair ? m.pixel(K.middle()) : null; if (chair && !on && !snap && slide > 0) { occ.z = 0; mod.group.visible = false; K.group.visible = true; K.show(null, null); aim(q[0], q[1], n, true); const off = [q[0] - at[0] - n / 2, q[1] - at[1] - n / 2]; shoot(); cv.width = cv.height = R.domElement.width; cv.getContext('2d').drawImage(R.domElement, 0, 0); mod.group.visible = seen; snap = { a: K.C.z, off }; }
      K.group.visible = !!on; if (on) K.show(mod.body.rods(), m.cupOn ? cupOf(m, K) : null); const o = chair ? 1 : 0; if (cbox.style.opacity !== String(o)) cbox.style.opacity = o; cbox.style.visibility = on ? 'hidden' : ''; if (chair && snap && !on) cbox.style.transform = `translate(${(q[0] - n / 2 - snap.off[0]).toFixed(2)}px,${(q[1] - n / 2 - snap.off[1]).toFixed(2)}px) rotate(${(snap.a - K.C.z).toFixed(4)}rad)`;
    }
    if (!seen) { box.style.visibility = 'hidden'; return; } if (box.style.visibility) box.style.visibility = '';
    const c = m.pixel(m.c), h = m.pixel(m.hole), k = m.mode === 'pop' || m.mode === 'suck' ? m.scale : 1; if (on) { const q = m.pixel(K.middle()); aim(q[0], q[1], n); } else aim(h[0] + (c[0] - h[0]) * k, h[1] + (c[1] - h[1]) * k, n);
    if (finger) { const b = list.some(q => q.x0 < at[0] + n && q.x1 > at[0] && q.y0 < at[1] + n && q.y1 > at[1]) && id === null ? 'none' : 'auto'; if (box.style.pointerEvents !== b) box.style.pointerEvents = b; }      // never between a finger and a link
    const o = S.things[0]; occ.set((o.x - at[0]) * e, (n - (o.y - at[1])) * e, m.occ && o.core ? o.core * e : 0, 1.6 * e); box.style.transform = `translate(${at[0]}px,${at[1]}px)`; shoot();
  }

  /* ---- the clock: only while he is there and the tab is seen ---- */
  function tick(now) {
    raf = 0; if (ended) return; const raw = now - last; if (m.lying && !m.pl?.near && id === null && raw < 30 && !calm.matches) { raf = requestAnimationFrame(tick); count++; return; }      // while he only lies there, 30 pictures a second
    if (base && judge && raw < 300) { slow += raw; frames += 1 + count; if (frames >= 45) { const mean = slow / frames; strikes = !S.busy && mean > Math.max(25, base * 1.5) ? strikes + 1 : 0; slow = frames = 0; if (strikes > 1) { strikes = 0; if (++naps > 2) return drop(); tired = S.place || ''; } } } count = 0;
    const dt = Math.min(.05, raw / 1000 || .016); last = now; const N = scene(); if (N.place !== undefined && N.place !== tired) tired = null; if (N.away || tired !== null) return sleep(true); if (asleep) sleep(false); step(dt); for (; settle > 0; settle--) step(1 / 60); draw();
    if (!base && raw < 300 && judge) { slow += raw; if (++frames === 90) { if (slow / frames > 70) return drop(); slow = frames = 0; } } else if (!base || !judge) frames++;      // too much work for this machine: he goes, the page stays
    if (gone) { mod.group.visible = false; draw(); if (K) cbox.style.opacity = 0; return; } if (!document.hidden && (!calm.matches || mod.busy() || frames < 3)) raf = requestAnimationFrame(tick);
  }
  let count = 0; const sleep = yes => { asleep = yes; for (const b of [box, cbox]) b.style.display = yes ? 'none' : ''; };
  const poll = setInterval(() => { if (!raf && asleep && shown && !ended && !document.hidden) { const N = scene(); if (!N.away && (tired === null || N.place !== tired)) wake(); } }, 250);
  const wake = () => { if (!raf && !still && !ended && !(gone && !shown) && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const seen = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); };

  /* ---- the pointer: he comes first, but only where he really is ---- */
  const mine = ev => { ev.preventDefault(); ev.stopImmediatePropagation(); }, finger = matchMedia('(any-pointer: coarse)').matches;
  const down = ev => { if (ev.button || id !== null || !shown || asleep || ev.target.closest?.('a,button,summary') && ev.pointerType !== 'mouse') return; if (!mod.down(ev.clientX - sx, ev.clientY - sy_, ev.timeStamp, ev.pointerType !== 'mouse' ? 10 : 2)) return; mine(ev); id = ev.pointerId; try { root.setPointerCapture(id); } catch {} root.classList.add('david-held'); wake(); };
  const move = ev => { if (ev.pointerType === 'mouse') mouse = [ev.clientX - sx, ev.clientY - sy_]; if (id === ev.pointerId) { mine(ev); mod.move(ev.clientX - sx, ev.clientY - sy_, ev.timeStamp); wake(); } else if (id === null && ev.pointerType === 'mouse' && !ev.buttons) { const h = shown && !asleep && mod.hit(ev.clientX - sx, ev.clientY - sy_, 2); if (h !== over) root.classList.toggle('on-david', over = h); } };
  const up = ev => { if (id !== ev.pointerId) return; mine(ev); id = null; took = performance.now(); root.classList.remove('david-held'); if (m.pl?.kind === 'lounge' && m.lying && m.mode === 'play' && (m.drag?.moved ?? 9) < 7) { m.pl.act = 'up'; m.pl.at = 0; } mod.up(); wake(); };
  const click = ev => { if (ev.detail && performance.now() - took < 350) mine(ev); }, away = () => { mouse = null; };
  const hold = ev => { if (id !== null) ev.preventDefault(); };                       // a finger on him does not scroll the page; only the small square listens, so scrolling stays quick everywhere else
  const E = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['click', click]]; for (const [n, f] of E) addEventListener(n, f, true); root.addEventListener('pointerleave', away); document.addEventListener('visibilitychange', seen); addEventListener('resize', wake); addEventListener('scroll', wake, { passive: true }); calm.addEventListener('change', wake);
  if (finger) { box.style.touchAction = 'pan-y pinch-zoom'; box.addEventListener('touchstart', hold, { passive: false }); box.addEventListener('touchmove', hold, { passive: false }); }
  function end() { if (ended) return; ended = true; cancelAnimationFrame(raf); clearInterval(poll); for (const [n, f] of E) removeEventListener(n, f, true); root.removeEventListener('pointerleave', away); document.removeEventListener('visibilitychange', seen); removeEventListener('resize', wake); removeEventListener('scroll', wake); calm.removeEventListener('change', wake); root.classList.remove('on-david', 'david-held'); box.remove(); cbox.remove(); try { K?.dispose(); mod.dispose(); target.dispose(); tri.dispose(); out.dispose(); R.dispose(); } catch {} }
  canvas.addEventListener('webglcontextlost', ev => { ev.preventDefault(); drop(); });

  if (S.corner) await getChair(); step(0); if (R.compileAsync) { if (K) K.group.visible = true; await R.compileAsync(W3, cam); if (K) K.group.visible = false; } const api = { mod, end, draw, step, show(yes) { shown = yes; if (yes) gone = false; else if (calm.matches) gone = true; if (yes && calm.matches) mod.group.visible = true; frames = 0; wake(); if (still) draw(); }, get state() { return { at, side, key, room: room(), S }; } };
  if (still || Q.has('force')) window.__david = { ...api, mind: m, body: mod.body, tick1() { step(1 / 60); }, tick10() { for (let i = 0; i < 6; i++) step(1 / 60); }, step(sec) { for (let i = 0; i < Math.round(sec * 60); i++) step(1 / 60); draw(); }, get state() { return api.state; } }; wake(); return api;
}
