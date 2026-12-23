// Dyson bubble (Colin McInnes, 2026): mirrors that hang still on sunlight. Each mirror stays on its own line from the Sun.
// Units: outer edge = 1, GM = 1, so one year is 2 pi when the edge is at the Earth's distance. a = (beta e^(-shade) - 1) / r^2. Shade = all mirrors of the same direction that stand in front, each counts as w / r^2.
// Two laws. 'fade': blocked light vanishes, as in the paper (visions/scout1_check/bubble_core.py). 'mirror': no light is lost, what one patch of sky sends back is shared by all patches: push = T / mean of T, T = 1 / (1 + shade) (visions/hunter/bubble/bubble.c, law 2).
// Test: node test/bubble.mjs
const IN = .3, TAU = 1, TWO = 2 * Math.PI, { exp, sqrt, min, max, abs, sin, cos, random, PI } = Math;
export function bubbleSim(M = 420, n = 48) {
  const N = M * n, dr = (1 - IN) / n, r0 = new Float64Array(N), r = new Float64Array(N), v = new Float64Array(N), a = new Float64Array(N), b = new Float64Array(N), k = new Float64Array(N), id = new Int32Array(N), one = { on: false, r: 0, v: 0, r0: 0, b: 0, c: 0 };
  const mu = TAU / (1 - IN), s = { N, M, n, r, v, r0, one, t: 0, steer: 0, gone: 0, frozen: false, law: 'fade', T: new Float64Array(M) };
  function set(off = 0, noise = 0, law = 'fade') {
    s.law = law; s.t = 0; one.on = false; s.frozen = false;
    for (let j = 0; j < M; j++) { let t = 0; for (let i = 0; i < n; i++) { const q = j * n + i, x = IN + (i + .5) * dr; id[q] = q; r0[q] = x; k[q] = mu * dr * x * x; const d = mu * dr; b[q] = exp(t + d / 2); t += d; let g = 0; if (noise) for (let z = 0; z < 6; z++) g += random() - .5; r[q] = x * (1 + off + noise * g * 1.414); v[q] = 0; } } acc();
  }
  function acc() {
    const p = s.steer; let gone = 0;
    if (s.law === 'mirror') {
      let m = 0; for (let j = 0; j < M; j++) { let t = 0; for (let q = j * n, e = q + n; q < e; q++) if (r[q] > .031) t += k[q] / (r[q] * r[q]); m += s.T[j] = 1 / (1 + t); } m /= M;
      for (let j = 0; j < M; j++) { const L0 = s.T[j] / m; for (let q = j * n, e = q + n; q < e; q++) { const x = r[q]; if (x <= .031) { a[q] = 0; v[q] = 0; gone++; continue; } let u = 0; if (p) { u = -4 * (x - r0[q]) - 4 * v[q]; u = u > p ? p : u < -p ? -p : u; } a[q] = (L0 - 1 + u) / (x * x); } }
      s.gone = gone; return;
    }
    for (let j = 0; j < M; j++) {
      const o = j * n; for (let i = 1; i < n; i++) { const x = id[o + i]; let h = i - 1; while (h >= 0 && r[id[o + h]] > r[x]) { id[o + h + 1] = id[o + h]; h--; } id[o + h + 1] = x; }
      let t = 0; const w1 = one.on && one.c === j; let shade1 = 0;
      for (let i = 0; i < n; i++) { const q = id[o + i], x = r[q]; if (x <= .031) { a[q] = 0; v[q] = 0; gone++; continue; } const i2 = 1 / (x * x), d = k[q] * i2; let L = b[q] * exp(-(t + d / 2)); if (p) { let u = -4 * (x - r0[q]) / r0[q] - 3 * v[q]; u = u > p ? p : u < -p ? -p : u; L *= 1 + u; } a[q] = (L - 1) * i2; t += d; if (w1) shade1 += d * min(1, max(0, (one.r - x) / dr + .5)); }
      if (w1) one.a = (one.b * exp(-shade1) - 1) / (one.r * one.r);
    }
    s.gone = gone;
  }
  function step(dt) {
    const F = s.frozen; if (!F) for (let q = 0; q < N; q++) { v[q] += dt / 2 * a[q]; r[q] += dt * v[q]; if (r[q] < .03) r[q] = .03; } if (one.on) { one.v += dt / 2 * one.a; one.r += dt * one.v; }
    acc(); if (!F) for (let q = 0; q < N; q++) v[q] += dt / 2 * a[q]; if (one.on) one.v += dt / 2 * one.a; s.t += dt;
  }
  // one single mirror without a shade of its own, so that it cannot disturb the others
  function push1(by, c = 0) { one.on = true; one.c = c; one.r0 = .72; let t = 0; for (let i = 0; i < n; i++) t += mu * dr * min(1, max(0, (one.r0 - r0[c * n + i]) / dr + .5)); one.b = exp(t); one.r = one.r0 * (1 + by); one.v = 0; s.frozen = true; acc(); }          // the paper's case: the cloud stands still, one mirror moves
  // every patch of sky gets its own small push in or out, vel = typical speed (1 = 30 km/s); neighbours get nearly the same
  function kick(vel, dir) { const W = Array.from({ length: 14 }, () => [random() - .5, random() - .5, random() - .5].map(x => x * 9).concat(random() * TWO)); let e = 0; const g = new Float64Array(M); for (let j = 0; j < M; j++) { const d = dir(j); for (const w of W) g[j] += sin(w[0] * d[0] + w[1] * d[1] + w[2] * d[2] + w[3]); g[j] += 1.2 * (random() - .5); e += g[j] * g[j]; } e = sqrt(e / M); for (let j = 0; j < M; j++) for (let i = 0; i < n; i++) v[j * n + i] = vel * g[j] / e; }
  const size = () => { let e = 0; for (let q = 0; q < N; q++) { const d = (r[q] - r0[q]) / r0[q]; e += d * d; } return sqrt(e / N); };
  set(); return Object.assign(s, { set, step, push1, kick, size });
}
const N1 = 'https://arxiv.org/abs/2603.00203';
export const bubble = {
  id: 'bubble', name: 'Dyson bubble', who: 'Colin McInnes, 2026', title: 'The bubble that needs a pilot',
  line: 'Mirrors can hang still on sunlight. Push one, then let them all go.',
  more: ['A mirror of 1.5 g for each m² is so light that sunlight carries it. Colin McInnes, University of Glasgow, showed that one lost mirror in a dense cloud finds its place again: the mirrors in front dim the light, and that brings it back.', 'His sum moves one mirror, and all the others stand still. We asked what happens when all may move.', 'In our runs a thin spot gets more push for each mirror. It moves out, spreads, and gets thinner still. Within months the bubble breaks up. We tried six kinds of film, and thin spots ran away in all of them.', 'A little steering holds it: here 0.1% of the light, because the first errors are small. Larger errors need more.', 'Gas clouds pushed by light break up in a similar way, and that is long known. For Dyson bubbles we did not find it. A second AI team tried to break our result and could not. No human expert has checked it. Left out: motion to the side, crashes, planets.'],
  facts: [['Growth of a weak spot', '2.7 times in 58 days, with one layer at the Earth’s distance'], ['Our formula, for films that mirror on both sides', 'rate = Ω √(2τ / (1 + τ)), τ = layers of cover, Ω = 2π a year']], src: [['McInnes 2026, the paper', N1]],
  create(THREE, { weak } = {}) {
    const S = bubbleSim(weak ? 260 : 420, 48), g = new THREE.Group(), N = S.N, pos = new Float32Array(N * 3), dir = new Float32Array(N * 3), col = new Float32Array(N * 3), up = [];
    for (let j = 0; j < S.M; j++) { const y = 1 - 2 * (j + .5) / S.M, f = j * PI * (3 - sqrt(5)), l = sqrt(1 - y * y), w = 3.6 / sqrt(S.M); for (let i = 0; i < S.n; i++) { const q = (j * S.n + i) * 3, d = [l * cos(f), y, l * sin(f)].map(x => x + w * (random() - .5)), h = Math.hypot(...d); dir[q] = d[0] / h; dir[q + 1] = d[1] / h; dir[q + 2] = d[2] / h; } }      // each mirror stands somewhere in its own patch of sky
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 99);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: { value: 1 }, t: { value: 0 }, dim: { value: 1 } }, vertexShader: `attribute vec3 aCol; varying vec3 c; uniform float px, t, dim; float h(float x){ return fract(sin(x*91.7)*4375.5); }
void main(){ vec4 p = modelViewMatrix*vec4(position, 1.0); gl_Position = projectionMatrix*p; float s = h(float(gl_VertexID)), tw = pow(max(0.0, sin(t*(0.5 + s) + s*40.0)), 24.0); gl_PointSize = clamp(px*(0.0085 + 0.010*tw)/max(0.05, -p.z), 1.3, 14.0); c = aCol*(0.42 + 1.6*tw)*dim; }`, fragmentShader: `varying vec3 c; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(c*smoothstep(0.5, 0.15, d), 1.0); }` });
    g.add(new THREE.Points(geo, mat)); const sun = new THREE.Mesh(new THREE.SphereGeometry(.03, 32, 16), new THREE.MeshBasicMaterial({ color: 0xfff6dc })); g.add(sun);
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,240,205,1)'); gr.addColorStop(.12, 'rgba(255,205,120,.55)'); gr.addColorStop(.4, 'rgba(255,150,50,.13)'); gr.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const tx = new THREE.CanvasTexture(cv), glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.setScalar(.75); g.add(glow);
    const home = new THREE.Mesh(new THREE.RingGeometry(.040, .045, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: .7 })), solo = new THREE.Mesh(new THREE.CircleGeometry(.028, 32), new THREE.MeshBasicMaterial({ color: 0x7fe3ff, side: THREE.DoubleSide, depthTest: false })), line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), new THREE.LineBasicMaterial({ color: 0x7fe3ff, transparent: true, opacity: .5, depthTest: false })); for (const o of [home, solo, line]) { o.renderOrder = 5; o.frustumCulled = false; g.add(o); }
    let mode = 'rest', acc = 0; const D = [.70, .42, -.62], dl = Math.hypot(...D);
    const paint = () => { for (let q = 0; q < N; q++) { const R = S.r[q], o = q * 3, d = (R - S.r0[q]) / S.r0[q], u = min(1, max(0, d * 5)), w = min(1, max(0, -d * 5)), f = R <= .031 ? 0 : R > 2 ? max(0, 1 - (R - 2) * .7) : 1; pos[o] = dir[o] * R; pos[o + 1] = dir[o + 1] * R; pos[o + 2] = dir[o + 2] * R; col[o] = f * (1 - .72 * u); col[o + 1] = f * (.74 - .18 * u - .54 * w); col[o + 2] = f * (.36 + .64 * u - .30 * w); } geo.attributes.position.needsUpdate = geo.attributes.aCol.needsUpdate = true;
      const on = mode === 'one'; home.visible = solo.visible = line.visible = on; if (on) { const h = S.one.r0 / dl, z = S.one.r / dl; home.position.set(D[0] * h, D[1] * h, D[2] * h); solo.position.set(D[0] * z, D[1] * z, D[2] * z); const p = line.geometry.attributes.position; p.setXYZ(0, D[0] * .4, D[1] * .4, D[2] * .4); p.setXYZ(1, D[0] * 1.1, D[1] * 1.1, D[2] * 1.1); p.needsUpdate = true; } };
    const start = m => { mode = m; S.set(0, 0, m === 'one' ? 'fade' : 'mirror'); if (m === 'one') S.push1(.16); else S.kick(3.3e-4, j => [dir[(j * S.n + 20) * 3], dir[(j * S.n + 20) * 3 + 1], dir[(j * S.n + 20) * 3 + 2]]); paint(); };
    paint();
    return { object3D: g, view: { r: 3.1, az: .75, el: .3, min: .6, max: 9 },
      buttons: [['Push one mirror', () => start('one')], ['Let them all go', () => start('all')]],
      sliders: [{ label: 'How much each mirror may steer', min: 0, max: .003, step: .0001, value: 0, fmt: v => v ? (v * 100).toFixed(2) + '% of its light' : 'not at all', set: v => { S.steer = v; } }],
      step(dt, cam) { mat.uniforms.t.value += dt; mat.uniforms.dim.value += ((mode === 'one' ? .22 : 1) - mat.uniforms.dim.value) * min(1, dt * 4); if (mode !== 'rest') { acc = min(acc + dt * TWO / 18, .12); while (acc > .01) { S.step(.01); acc -= .01; } } paint(); home.quaternion.copy(cam.quaternion); solo.quaternion.copy(cam.quaternion); },
      size: (h, fov) => { mat.uniforms.px.value = h / 2 / Math.tan(fov * PI / 360); },
      stat() { const y = (S.t / TWO).toFixed(1), d = S.size() * 100; if (mode === 'rest') return 'All mirrors hang still'; if (mode === 'one') return `Year ${y}: one mirror swings ${abs(S.one.r / S.one.r0 - 1) < .03 ? 'through' : 'around'} its place`; return `Year ${y}: ` + (d < .3 ? (S.steer && S.t > 9 ? 'steering holds it together' : 'nothing to see yet') : d < 2 ? 'weak spots are growing' : d < 20 ? 'it bulges' : S.gone > N * .02 ? `broken, ${Math.round(S.gone / N * 100)}% fell into the Sun` : 'it breaks open'); },
      dispose() { geo.dispose(); mat.dispose(); tx.dispose(); g.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); } };
  },
};
