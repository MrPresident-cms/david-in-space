// Free particles under the Sun's gravity alone. Same equation as a planet: a = -GM r / r^3.
import * as THREE from '../vendor/three.module.min.js';
import { C } from './model.js';
const R = C.sun.R, GMR = C.sun.GM / R ** 3;             // in solar radii: r'' = -GMR r/r^3

export function createGravity(count = 1500) {
  const p = new Float64Array(count * 3), v = new Float64Array(count * 3), out = new Float32Array(count * 3), sp = new Float32Array(count);
  const TRAIL = 14, trail = new Float32Array(count * TRAIL * 6), ta = new Float32Array(count * TRAIL * 2), hist = new Float32Array(count * (TRAIL + 1) * 3);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function spawn(i, fresh) {
    const a = rnd() * 6.2832, r = 2.2 + 7 * rnd() ** 1.4, tilt = (rnd() - 0.5) * 0.9, node = rnd() * 6.2832;
    const kind = i % 10, k = kind < 6 ? 0.92 + 0.16 * rnd() : kind < 9 ? 0.25 + 0.5 * rnd() : 1.42; // near-circular, falling, escaping
    const vc = Math.sqrt(GMR / r) * k, ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(tilt), st = Math.sin(tilt), cn = Math.cos(node), sn = Math.sin(node);
    const place = (x, y) => { const Y = y * st, Z = -y * ct; return [x * cn + Z * sn, Y, -x * sn + Z * cn]; };
    const q = place(r * ca, r * sa), w = place(-vc * sa, vc * ca);
    for (let j = 0; j < 3; j++) { p[i * 3 + j] = q[j]; v[i * 3 + j] = w[j]; for (let h = 0; h <= TRAIL; h++) hist[(i * (TRAIL + 1) + h) * 3 + j] = q[j]; }
  }
  for (let i = 0; i < count; i++) spawn(i);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(out, 3)); g.setAttribute('sp', new THREE.BufferAttribute(sp, 1));
  const common = '#include <common>\n#include <logdepthbuf_pars_vertex>\n', fcommon = '#include <common>\n#include <logdepthbuf_pars_fragment>\n';
  const ramp = 'vec3 ramp(float s){ return s<0.5 ? mix(vec3(0.25,0.45,1.0),vec3(1.0,0.95,0.9),s*2.0) : mix(vec3(1.0,0.95,0.9),vec3(1.0,0.28,0.12),s*2.0-1.0); }';
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { k: { value: 1 }, px: { value: 1 } },
    vertexShader: common + ramp + 'attribute float sp; uniform float px; varying vec3 vC; void main(){ vC=ramp(sp); vec4 mvPosition=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mvPosition; gl_PointSize=3.4*px;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: fcommon + 'uniform float k; varying vec3 vC; void main(){\n#include <logdepthbuf_fragment>\nfloat d=length(gl_PointCoord-0.5)*2.0; gl_FragColor=vec4(vC*k*1.6*smoothstep(1.0,0.0,d),1.0); }' }));
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(trail, 3)); lg.setAttribute('a', new THREE.BufferAttribute(ta, 1));
  const lsp = new Float32Array(count * TRAIL * 2); lg.setAttribute('sp', new THREE.BufferAttribute(lsp, 1));
  for (let i = 0; i < count; i++) for (let h = 0; h < TRAIL; h++) { ta[(i * TRAIL + h) * 2] = 1 - h / TRAIL; ta[(i * TRAIL + h) * 2 + 1] = 1 - (h + 1) / TRAIL; }
  const lines = new THREE.LineSegments(lg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { k: { value: 1 } },
    vertexShader: common + ramp + 'attribute float a; attribute float sp; varying vec4 vC; void main(){ vC=vec4(ramp(sp),a); vec4 mvPosition=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mvPosition;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: fcommon + 'uniform float k; varying vec4 vC; void main(){\n#include <logdepthbuf_fragment>\ngl_FragColor=vec4(vC.rgb*k*0.42*vC.a*vC.a,1.0); }' }));
  const o = new THREE.Group(); o.add(lines, pts); o.scale.setScalar(R); pts.frustumCulled = lines.frustumCulled = false;
  let acc = 0;
  return {
    object3D: o, materials: [pts.material, lines.material],
    energyOf(i) { const r = Math.hypot(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); return 0.5 * (v[i * 3] ** 2 + v[i * 3 + 1] ** 2 + v[i * 3 + 2] ** 2) - GMR / r; },
    step(dt) {                                                        // kick-drift-kick, adaptive sub-steps by local free-fall time
      dt = Math.min(dt, 1500); acc += dt; const push = acc > 260; if (push) acc = 0;
      for (let i = 0; i < count; i++) {
        const a = i * 3; let r = Math.hypot(p[a], p[a + 1], p[a + 2]);
        const n = Math.max(1, Math.min(40, Math.ceil(dt / (0.04 * Math.sqrt(r * r * r / GMR))))), h = dt / n, mu = GMR;
        for (let s = 0; s < n; s++) { let k = -mu / (r * r * r) * h / 2; v[a] += p[a] * k; v[a + 1] += p[a + 1] * k; v[a + 2] += p[a + 2] * k;
          p[a] += v[a] * h; p[a + 1] += v[a + 1] * h; p[a + 2] += v[a + 2] * h; r = Math.hypot(p[a], p[a + 1], p[a + 2]);
          k = -mu / (r * r * r) * h / 2; v[a] += p[a] * k; v[a + 1] += p[a + 1] * k; v[a + 2] += p[a + 2] * k; }
        if (r < 1.0 || r > 26) { spawn(i); }
        out[a] = p[a]; out[a + 1] = p[a + 1]; out[a + 2] = p[a + 2];
        const speed = Math.hypot(v[a], v[a + 1], v[a + 2]) * R; sp[i] = Math.min(1, Math.max(0, (speed - 90e3) / 330e3));
        const b = i * (TRAIL + 1) * 3; hist[b] = out[a]; hist[b + 1] = out[a + 1]; hist[b + 2] = out[a + 2];
        if (push) for (let q = TRAIL * 3 + 2; q >= 3; q--) hist[b + q] = hist[b + q - 3];
        for (let q = 0; q < TRAIL; q++) { const d = (i * TRAIL + q) * 6; for (let j = 0; j < 6; j++) trail[d + j] = hist[b + q * 3 + j]; lsp[(i * TRAIL + q) * 2] = lsp[(i * TRAIL + q) * 2 + 1] = sp[i]; }
      }
      g.attributes.position.needsUpdate = g.attributes.sp.needsUpdate = lg.attributes.position.needsUpdate = lg.attributes.sp.needsUpdate = true;
    },
  };
}

// The balance point: Sun and Earth pull on one collector, seen from a frame that turns with the Earth. x points away from the Sun, y along the path of the Earth. Metres from the centre of the Earth.
const { AU } = C, GS = C.sun.GM, GE = C.earth.GM, n2 = (GS + GE) / AU ** 3, n = Math.sqrt(n2), bary = AU * GE / (GS + GE);
const pull = (x, y, vx, vy) => { const X = x + AU, rs = Math.hypot(X, y) ** 3, re = Math.max(Math.hypot(x, y), C.earth.R) ** 3; return [-GS * X / rs - GE * x / re + n2 * (X - bary) + 2 * n * vy, -GS * y / rs - GE * y / re + n2 * y - 2 * n * vx]; };
export const BALANCE = (() => { let a = -2e9, b = -1e9; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (pull(m, 0, 0, 0)[0] < 0) a = m; else b = m; } return -(a + b) / 2; })();
// A round, soft point for marks.
export const dotMap = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.45, '#fff'); q.addColorStop(0.6, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return t = new THREE.CanvasTexture(c); }; })();
export function createBalance() {
  const K = 1e6, MAX = 900, tail = new Float32Array(MAX * 3), o = new THREE.Group(), st = { x: -BALANCE, y: 0, vx: 0, vy: 0, t: 0, on: true, sign: 1, n: 0, last: 0 };
  const lg = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(tail, 3)), line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0x8fb0ff, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })); line.frustumCulled = false;
  const pts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, -BALANCE / K, 0, 0, 0, 0, 0], 3)).setAttribute('color', new THREE.Float32BufferAttribute([0.35, 0.65, 1.6, 0.6, 0.6, 0.6, 1.8, 0.45, 0.2, 2, 2, 2], 3)), new THREE.PointsMaterial({ map: dotMap(), size: 8, sizeAttenuation: false, vertexColors: true, depthWrite: false, toneMapped: false, transparent: true })); pts.frustumCulled = false;
  o.scale.setScalar(K); o.add(line, pts);
  const put = () => { const p = pts.geometry.attributes.position; p.setXYZ(3, st.x / K, 0, -st.y / K); p.needsUpdate = true; };
  const api = { object3D: o, state: st, points: pts, get off() { return Math.hypot(st.x + BALANCE, st.y); }, pos: () => [st.x, 0, -st.y],
    let(on) { if (!on && api.off < 3e7) { st.sign = -st.sign; st.x = -BALANCE + st.sign * 2e7; st.y = 0; st.vx = st.vy = 0; st.t = 0; st.n = 0; } st.on = on; if (on) st.t = 0; lg.setDrawRange(0, st.n); put(); },
    /** dt in seconds of real time. Engines give at most 1 mm/s2, about what 15 N give to 15 t. */
    step(dt) { if (!st.on && (Math.hypot(st.x, st.y) < 7e8 || api.off > 1.2e9)) return; const N = Math.min(60, Math.max(1, Math.ceil(dt / 1500))), h = dt / N; st.t += dt;
      for (let i = 0; i < N; i++) { let [ax, ay] = pull(st.x, st.y, st.vx, st.vy); if (st.on) { const w = 1.6e-6; let ux = -ax - w * w * (st.x + BALANCE) - 2 * w * st.vx, uy = -ay - w * w * st.y - 2 * w * st.vy; const u = Math.hypot(ux, uy), k = Math.min(1, 1e-3 / (u || 1)); ax += ux * k; ay += uy * k; } st.vx += ax * h; st.vy += ay * h; st.x += st.vx * h; st.y += st.vy * h; }
      if (st.t - st.last > 86400 * 0.5 || st.t < st.last) { st.last = st.t; if (!st.on && st.n < MAX) { tail.set([st.x / K, 0, -st.y / K], st.n * 3); st.n++; lg.attributes.position.needsUpdate = true; } lg.setDrawRange(0, st.n); } put(); },
    moon(p) { const q = pts.geometry.attributes.position; q.setXYZ(1, p[0] / K, p[1] / K, p[2] / K); q.needsUpdate = true; } };
  put(); return api;
}
