// The Sun at true size and true position (origin of the world). See CONTRACT.md for conventions.
//   const sun = createSun(THREE, renderer); scene.add(sun.object3D); each frame: sun.update(ctx, opts)
// object3D stays at (0,0,0): everything inside places itself relative to ctx.cam.
import { C } from './model.js';
import { R, ROT, CORONA_LIMB, blackbodyRGB, discRGB, interiorT, solarAxes, layers as LAYERS } from './sun-data.js';
import { regionsAt } from './sun-field.js';
import { bakeSteps } from './sun-bake.js';
import { VERT, FRAG } from './sun-shader.js';
import { loops } from './loops.js';
import { createPlasma } from './sun-plasma.js';

export const MODES = ['white', 'halpha', 'euv171', 'euv304'];
export const MODE_LABEL = {
  white: 'White light, true colour',
  halpha: 'H-alpha, 656.28 nm (false colour)',
  euv171: 'Extreme ultraviolet, 17.1 nm, iron IX at 600,000 K (false colour)',
  euv304: 'Extreme ultraviolet, 30.4 nm, helium II at 50,000 K (false colour)',
};
/** sunGain that puts the disc at the level of a surface facing the Sun at 1 AU with radiance 1. */
export const PHYSICAL_SUN_GAIN = 1 / (1 - Math.sqrt(1 - (R / C.AU) ** 2)) / 2;
/** Corona radiance just above the limb that matches nature for a given sunGain (use coronaFlatten 0 with it). */
export const physicalCoronaGain = sunGain => CORONA_LIMB * 1e-6 * sunGain;

const TAU = 2 * Math.PI, DAY = 86400, GEN = 1.6 * DAY, mod = (a, b) => a - b * Math.floor(a / b);
const DEFAULTS = { mode: 'white', cutaway: 0, sunGain: 1, coronaGain: 1, wind: 0, loops: 1, photons: 0, coronaFlatten: 0.6, granuleContrast: 1 };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function createSun(THREE, renderer) {
  const object3D = new THREE.Group(); object3D.name = 'Sun';
  const AX = solarAxes(), layers = LAYERS.map(l => ({ ...l, anchor: [0, 0, 0] }));
  const V4 = () => new THREE.Vector4(), NR = 8;

  // ---- small lookup textures
  const lut = (n, f) => { const d = new Float32Array(n * 4); for (let i = 0; i < n; i++) d.set(f(i / (n - 1)), i * 4);
    const h = new Uint16Array(n * 4); for (let i = 0; i < d.length; i++) h[i] = THREE.DataUtils.toHalfFloat(d[i]);
    const t = new THREE.DataTexture(h, n, 1, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const tLimb = lut(128, x => [...discRGB(x), 1]);
  const tBody = lut(256, x => [...blackbodyRGB(2500 + 5500 * x), 1]);
  const tInside = lut(512, x => [Math.log10(interiorT(x)), 0, 0, 1]);

  let tex = null, texQ = -1;
  const uniforms = {
    uProj: { value: V4() }, uC: { value: new THREE.Vector3() }, uM: { value: new THREE.Matrix3() }, uPix: { value: 1 }, uBig: { value: 1 }, uLogFC: { value: 1 },
    uSunGain: { value: 1 }, uCoronaGain: { value: 1 }, uFlat: { value: 0.5 }, uGranK: { value: 1 },
    uGenA: { value: V4() }, uGenB: { value: V4() }, uSharpW: { value: 1 }, uGranT: { value: 0 }, uLayers: { value: 16 },
    uTime: { value: 0 }, uAnim: { value: 0 }, uCorRot: { value: 0 }, uRefRate: { value: 0 },
    uRegC: { value: Array.from({ length: NR }, V4) }, uRegX: { value: Array.from({ length: NR }, V4) }, uRegY: { value: Array.from({ length: NR }, V4) },
    uCutA: { value: new THREE.Vector3() }, uCutB: { value: new THREE.Vector3() }, uDeep: { value: 1 },
    tGran: { value: null }, tSpots: { value: null }, tField: { value: null }, tChromo: { value: null }, tCube: { value: null },
    tLimb: { value: tLimb }, tBody: { value: tBody }, tInside: { value: tInside },
  };
  const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mats = new Map();
  const material = (mode, q, cut) => {
    const key = `${mode}|${q}|${cut}`; let m = mats.get(key);
    if (!m) {
      const f = x => x.toFixed(6), b0 = blackbodyRGB(C.sun.Teff);
      m = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: loops(FRAG), toneMapped: false, depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true, blending: THREE.NoBlending, transparent: false,
        defines: { MODE: mode, QUALITY: q, CUTAWAY: cut ? 1 : 0, NREG: q ? NR : 6, CSTEPS: [9, 15, 26][q], ESTEPS: [7, 11, 18][q], SPIC: [2, 3, 4][q],
          GMEAN: '0.425', RSUN: R.toFixed(1), CLIMB: f(CORONA_LIMB), BODY0: `vec3(${b0.map(f).join(', ')})` } });
      mats.set(key, m);
    }
    return m;
  };
  const pass = new THREE.Mesh(tri, material(0, 1, false)); pass.frustumCulled = false; pass.renderOrder = -100; pass.name = 'Sun disc and corona'; object3D.add(pass);

  // The Sun is by far the most expensive thing on the screen, and mostly soft light. On slow devices it is drawn in a smaller picture first and then laid behind everything else.
  let now = pass.material, small = null, room = null; const back = new THREE.ShaderMaterial({ vertexShader: VERT, toneMapped: false, depthFunc: THREE.AlwaysDepth, depthWrite: true, blending: THREE.NoBlending, uniforms: { t: { value: null } },
    fragmentShader: 'varying vec2 vNdc; uniform sampler2D t; void main(){ vec2 u = vNdc*0.5 + 0.5; gl_FragColor = vec4(texture2D(t, u).rgb, 1.0); gl_FragDepth = texelFetch(t, ivec2(u*vec2(textureSize(t, 0))), 0).a; }' });
  function draw(camera, w, h, share) {
    if (!(share < 1)) { pass.material = now; if (small) { small.dispose(); small = null; } return; }
    const W = Math.max(2, Math.round(w * share)), H = Math.max(2, Math.round(h * share)), old = renderer.getRenderTarget();
    if (!small) small = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); else if (small.width !== W || small.height !== H) small.setSize(W, H);
    if (!room) { room = new THREE.Scene(); const m = new THREE.Mesh(tri, now); m.frustumCulled = false; m.onBeforeRender = pass.onBeforeRender; room.add(m); }
    room.children[0].material = now; renderer.setRenderTarget(small); renderer.render(room, camera); renderer.setRenderTarget(old); back.uniforms.t.value = small.texture; pass.material = back;
  }

  // Textures are painted one layer per frame. Until they are ready the disc shows its limb darkening without detail.
  const blank = new THREE.DataTexture(new Uint8Array([115, 88, 115, 128]), 1, 1), blank3 = new THREE.DataArrayTexture(new Uint8Array([104, 0, 0, 0]), 1, 1, 1), face = new THREE.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1), blankC = new THREE.CubeTexture([face, face, face, face, face, face]);
  [blank, blank3, face, blankC].forEach(t => { t.needsUpdate = true; });
  Object.assign(uniforms.tGran, { value: blank3 }); uniforms.tSpots.value = uniforms.tField.value = blank3; uniforms.tChromo.value = blank; uniforms.tCube.value = blankC; uniforms.uLayers.value = 1;
  let job = null, jobQ = -1;
  function use(t) { tex?.dispose(); tex = t; texQ = t.quality; for (const [u, k] of [['tGran', 'gran'], ['tSpots', 'spots'], ['tField', 'field'], ['tChromo', 'chromo'], ['tCube', 'cube']]) uniforms[u].value = t[k]; uniforms.uLayers.value = t.granLayers; }
  function paint(q) { if (jobQ !== q) { job = bakeSteps(THREE, renderer, q); jobQ = q; } const r = job.next(); if (r.done) { use(r.value); job = null; jobQ = -1; state.progress = 1; } else if (!tex) state.progress = r.value; return r.done; }

  // ---- clocks. Rotation follows simulated time. Fast patterns have a top speed in real time so that they
  // never flicker when the simulation runs at days or months a second.
  const S = { ts: null, tPrev: 0, gran: 0, plasma: 0, wind: 0, erupt: 0, real: 0, genPhase: 0, genBirth: [0, 0], slowed: false };
  const RATE = { spin: 3e5, gran: 120, plasma: 240, wind: 2e4, erupt: 1500 };      // simulated seconds per real second, at most
  const cap = (dt, rdt, k) => Math.sign(dt) * Math.min(Math.abs(dt), k * rdt);
  function clocks(ctx) {
    const rdt = Math.min(0.1, Math.max(0, ctx.rdt ?? 1 / 60)), t = ctx.t || 0;
    if (S.ts === null) { S.ts = S.tPrev = t; S.gran = S.plasma = S.wind = S.erupt = t; S.genPhase = mod(t / GEN, 2e6); const p = mod(S.genPhase, 1), p2 = mod(S.genPhase + 0.5, 1); S.genBirth = [t - p * GEN, t - p2 * GEN]; }
    const dt = t - S.tPrev; S.tPrev = t; const calm = ctx.reduced ? 0.15 : 1;
    const step = cap(dt, rdt, RATE.spin * calm); S.slowed = Math.abs(step - dt) > 1e-6 * Math.abs(dt); S.ts += step;
    S.gran += cap(dt, rdt, RATE.gran * calm); S.plasma += cap(dt, rdt, RATE.plasma * calm); S.wind += cap(dt, rdt, RATE.wind * calm); S.erupt += cap(dt, rdt, RATE.erupt * calm);
    if (!ctx.reduced) S.real += rdt;
    const p0 = S.genPhase, p1 = p0 + cap(dt / GEN, rdt, 0.35); S.genPhase = p1;
    if (Math.floor(p1) !== Math.floor(p0)) S.genBirth[0] = S.ts; if (Math.floor(p1 + 0.5) !== Math.floor(p0 + 0.5)) S.genBirth[1] = S.ts;
  }
  const REF = ROT[0] + ROT[1] * 0.12 + ROT[2] * 0.0144;                              // degrees a day, reference frame for the patterns

  // ---- cutaway
  // A corner is taken out of the northern half, 100 degrees wide. Then the opening goes down, layer by layer, until the core lies free as a ball.
  let cutPhi = null, cutNow = 0, deep = 1; const WIDE = 50 * Math.PI / 180, CORE = 0.2;
  const toWorld = v => [0, 1, 2].map(k => AX.X[k] * v[0] + AX.Y[k] * v[1] + AX.Z[k] * v[2]);
  const toSun = v => [dot(AX.X, v), dot(AX.Y, v), dot(AX.Z, v)];
  function setCut(cam, a, dir) {
    if (a > 0 && (cutPhi === null || dir)) { const c = toSun(dir ?? cam); cutPhi = Math.atan2(c[1], c[0]) + 0.10; }
    if (a <= 0) { cutPhi = null; cutNow = 0; deep = 1; return; }
    const b = cutNow = WIDE, A = cutPhi + b, B = cutPhi - b; uniforms.uDeep.value = deep = 1 - (1 - CORE) * a;
    uniforms.uCutA.value.set(Math.sin(A), -Math.cos(A), 0); uniforms.uCutB.value.set(-Math.sin(B), Math.cos(B), 0);
    // where the names point to: [height over the floor in degrees, distance from the middle, wall A, wall B or the ball in the middle]
    const at = [[30, CORE, 2], [34, 0.46, 0], [26, 0.713, 1], [44, 0.86, 0], [62, 1, 1], [30, 1.0015, 0], [18, 1.30, 0]];
    layers.forEach((l, i) => { const [la, r, w] = at[i] ?? [40, 1, 0], L = la * Math.PI / 180, ph = w === 2 ? cutPhi : w ? B : A; l.anchor = toWorld([Math.cos(L) * Math.cos(ph) * r, Math.cos(L) * Math.sin(ph) * r, Math.sin(L) * r]); l.reached = i > 3 || deep <= r + 0.01; });
  }

  const cam = [0, 0, 0]; let regions = [];
  pass.onBeforeRender = (r, scene, camera) => {
    const e = camera.matrixWorld.elements, P = camera.projectionMatrix.elements, rt = r.getRenderTarget();
    const rr = [e[0], e[1], e[2]], uu = [e[4], e[5], e[6]], ff = [-e[8], -e[9], -e[10]];
    uniforms.uProj.value.set(1 / P[0], 1 / P[5], P[8], P[9]);
    uniforms.uC.value.set(dot(cam, rr) / R, dot(cam, uu) / R, dot(cam, ff) / R);
    uniforms.uM.value.set(dot(AX.X, rr), dot(AX.X, uu), dot(AX.X, ff), dot(AX.Y, rr), dot(AX.Y, uu), dot(AX.Y, ff), dot(AX.Z, rr), dot(AX.Z, uu), dot(AX.Z, ff));
    uniforms.uPix.value = 2 / P[5] / (rt ? rt.height : r.domElement.height);
    uniforms.uLogFC.value = 2 / Math.log2(camera.far + 1);
    now.uniformsNeedUpdate = true;
  };

  const plasma = createPlasma(THREE, { R, AX, toWorld, dot }); object3D.add(plasma.object3D);

  function update(ctx, options = {}) {
    const o = { ...DEFAULTS, ...options }, q = Math.max(0, Math.min(2, ctx.quality ?? 1)) | 0, mode = Math.max(0, MODES.indexOf(o.mode));
    if (texQ !== q) paint(q);
    clocks(ctx); cam[0] = ctx.cam[0]; cam[1] = ctx.cam[1]; cam[2] = ctx.cam[2];
    const u = uniforms, cut = Math.max(0, Math.min(1, o.cutaway)); setCut(cam, cut, o.cutDir);
    pass.material = now = material(mode, q, cut > 0);
    u.uSunGain.value = o.sunGain; u.uCoronaGain.value = o.coronaGain; u.uFlat.value = o.coronaFlatten;
    u.uGranK.value = 900 * o.granuleContrast;
    const rate = REF * Math.PI / 180 / DAY, seed = k => mod(k, 997) * 13;
    const gen = (v, ph, birth) => { const f = mod(ph, 1), age = S.ts - birth - GEN / 2; v.set(mod(S.ts * rate, TAU), age / DAY, seed(Math.floor(ph)), Math.sin(Math.PI * f) ** 2); };
    gen(u.uGenA.value, S.genPhase, S.genBirth[0]); gen(u.uGenB.value, S.genPhase + 0.5, S.genBirth[1]); u.uGenB.value.z += 5003;
    u.uSharpW.value = Math.max(0, Math.min(1, (u.uGenA.value.w - 0.5) / 0.05 + 0.5)); u.uRefRate.value = REF;
    u.uGranT.value = mod(S.gran, 1440) / 1440; u.uTime.value = mod(S.plasma, 1080) / 1080 * TAU; u.uAnim.value = mod(S.real, 1e5);
    u.uCorRot.value = mod(S.ts * rate, TAU);
    regions = regionsAt(S.ts, NR);
    regions.forEach((g, i) => { u.uRegC.value[i].set(...g.c, g.env); u.uRegX.value[i].set(...g.ex, g.size); u.uRegY.value[i].set(...g.ey, g.variant); });
    plasma.update(ctx, o, { mode, q, regions, cam, cutPhi, cut: cutNow, deep, S, noise: tex ? tex.chromo : blank });
    Object.assign(state, plasma.state);
    state.slowed = S.slowed; state.regions = regions; state.modeLabel = MODE_LABEL[MODES[mode]];
  }

  const state = { progress: 0, slowed: false, regions, modeLabel: MODE_LABEL.white, clocks: S };
  return { object3D, update, layers, uniforms, state, axes: AX, targets: () => tex?.targets ?? [], paint, draw,
    /** The pictures of the Sun that are needed first, as things to translate ahead of time. */
    ahead: (q, list) => { const g = new THREE.Group(); for (const [mode, cut] of list) { const m = new THREE.Mesh(tri, material(MODES.indexOf(mode), q, cut)); m.frustumCulled = false; g.add(m); } return g; },
    /** Compile a mode ahead of time to avoid a pause when switching. */
    prewarm(mode, quality = 1, camera) { const keep = pass.material; pass.material = material(MODES.indexOf(mode), quality, false); const s = new THREE.Scene(); s.add(new THREE.Mesh(tri, pass.material)); renderer.compile(s, camera || new THREE.PerspectiveCamera()); pass.material = keep; },
    /** Repaint the textures, for use after a lost WebGL context. */
    rebake() { texQ = -1; },
    /** Paint everything now (tests, or behind a loading screen). */
    finish(quality = 1) { while (!paint(quality)); },
    dispose() { tex?.dispose(); [blank, blank3, face, blankC, tLimb, tBody, tInside].forEach(t => t.dispose()); mats.forEach(m => m.dispose()); tri.dispose(); plasma.dispose(); object3D.removeFromParent(); } };
}
