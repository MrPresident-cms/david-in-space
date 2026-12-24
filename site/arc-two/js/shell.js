// The old picture: one solid ball round the Sun, made of plates. uFall 0..1: the plates fall freely, 64.6 days from the path of the Earth. uOff: the whole ball drifts.
import * as THREE from '../vendor/three.module.min.js';
const LOG_V = '#include <common>\n#include <logdepthbuf_pars_vertex>\n', LOG_F = '#include <common>\n#include <logdepthbuf_pars_fragment>\n';
export function createShell(R = 1.77, small = false) {
  // plates: the points of a finely divided icosahedron, each with the middle of its neighbour triangles as corners
  const ico = new THREE.IcosahedronGeometry(1, small ? 9 : 13), p = ico.attributes.position, key = (x, y, z) => [x, y, z].map(v => Math.round(v * 1e4)).join(), cells = new Map(), v = i => [p.getX(i), p.getY(i), p.getZ(i)];
  for (let i = 0; i < p.count; i += 3) { const T = [v(i), v(i + 1), v(i + 2)], m = [0, 1, 2].map(k => (T[0][k] + T[1][k] + T[2][k]) / 3), l = Math.hypot(...m); for (const q of T) { const k = key(...q); (cells.get(k) ?? cells.set(k, { c: q, f: [] }).get(k)).f.push(m.map(x => x / l)); } }
  const P = [], Cc = [], Q = [], I = []; let sd = 11; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, open = new THREE.Vector3(0.62, 0.42, 0.66).normalize(); let n = 0;
  for (const { c, f } of cells.values()) { const N = new THREE.Vector3(...c), ang = Math.acos(Math.min(1, N.dot(open))), edge = 0.80 + 0.10 * Math.sin(N.y * 9 + N.x * 5) + 0.09 * rnd(); if (ang < edge || (ang < edge + 0.30 && rnd() < 0.45 * (1 - (ang - edge) / 0.30))) continue;
    const t = new THREE.Vector3(0, 1, 0).cross(N); if (t.length() < 0.01) t.set(1, 0, 0); t.normalize(); const b = N.clone().cross(t), s = f.map(q => { const w = new THREE.Vector3(...q); return [Math.atan2(w.dot(b), w.dot(t)), w]; }).sort((a, b) => a[0] - b[0]).map(a => a[1]), r = [rnd(), rnd(), rnd(), n++], base = P.length / 3, m = s.length;
    const put = (w, k, h, e) => { const q = N.clone().lerp(w, k).multiplyScalar(h); P.push(q.x, q.y, q.z); Cc.push(N.x, N.y, N.z, e); Q.push(...r); };
    for (const [h, side] of [[1.006, 1], [0.994, -1]]) { put(w0(N), 0, h, 0); for (const w of s) put(w, 0.955, h, 1); const o = side > 0 ? base : base + m + 1; for (let j = 0; j < m; j++) { const a = o + 1 + j, d = o + 1 + (j + 1) % m; side > 0 ? I.push(o, a, d) : I.push(o, d, a); } }
    for (let j = 0; j < m; j++) { const a = base + 1 + j, d = base + 1 + (j + 1) % m; I.push(a, a + m + 1, d, d, a + m + 1, d + m + 1); } }
  function w0(N) { return N; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('cc', new THREE.Float32BufferAttribute(Cc, 4)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 4)); g.setIndex(I);
  const U = { uR: { value: R }, uFall: { value: 0 }, uOff: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() }, uFade: { value: 1 }, uSunR: { value: 0.05 }, uGain: { value: 1 } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: LOG_V + /* glsl */`attribute vec4 cc, q; uniform float uR, uFall, uSunR; uniform vec3 uOff; varying vec3 vW, vN; varying vec4 vQ; varying float vE, vIn, vT;
    void main(){ vec3 N = cc.xyz, l = position - N; float late = q.x*0.10, t = clamp((uFall - late)/(1.0 - late*0.6), 0.0, 1.0), k = pow(max(0.0, 1.0 - t*t), 0.6667), an = t*(2.0 + 9.0*q.y), ca = cos(an), sa = sin(an); vec3 ax = normalize(cross(N, vec3(q.z - 0.5, q.y - 0.5, q.x - 0.4))); 
      vec3 l2 = l*ca + cross(ax, l)*sa + ax*dot(ax, l)*(1.0 - ca), nn = N*ca + cross(ax, N)*sa + ax*dot(ax, N)*(1.0 - ca); vec3 w = uR*(N*k*(1.0 + 0.05*(q.z - 0.5)*t) + l2) + uOff; if (length(w - 0.0*uOff) < uSunR*1.05 && t > 0.5) w = vec3(0.0);
      vW = w; vN = nn; vQ = q; vE = cc.w; vIn = dot(position, N) - length(N) > 0.0 ? 1.0 : 0.0; vT = t; gl_Position = projectionMatrix*modelViewMatrix*vec4(w, 1.0);
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: LOG_F + /* glsl */`uniform vec3 uCam; uniform float uFade, uFall; varying vec3 vW, vN; varying vec4 vQ; varying float vE, vIn, vT; float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
    void main(){ if (uFade < 0.99 && h2(gl_FragCoord.xy) > uFade) discard; vec3 n = normalize(vN), v = normalize(uCam - vW), s = normalize(-vW); float r = length(vW); bool front = dot(n, v) > 0.0; vec3 m = front ? n : -n; float sun = max(dot(m, s), 0.0)*min(3.1/(r*r)*0.42, 6.0), key = max(dot(m, normalize(vec3(-0.5, 0.7, 0.5))), 0.0), f = 1.0 - abs(dot(m, v));
      vec3 base = mix(vec3(0.20, 0.19, 0.21), vec3(0.34, 0.31, 0.31), vQ.y)*(0.8 + 0.4*vQ.z); float seam = smoothstep(0.80, 0.985, vE); vec3 H = normalize(m == n ? normalize(vec3(-0.5, 0.7, 0.5)) + v : s + v); float sp = pow(max(dot(m, H), 0.0), 30.0);
      vec3 c = base*(vec3(1.0, 0.86, 0.68)*sun*0.95 + vec3(0.62, 0.68, 0.95)*key*1.05 + vec3(0.035, 0.030, 0.045)) + vec3(0.9, 0.85, 1.0)*sp*0.12; c *= 1.0 - 0.70*seam; c += vec3(1.0, 0.55, 0.22)*seam*smoothstep(0.5, 0.0, uFall)*0.42*(sun > 0.0 ? 1.0 : 0.6); c += vec3(0.6, 0.5, 0.8)*pow(f, 4.0)*0.10; c += vec3(1.5, 0.35, 0.06)*vT*exp(-(r - 0.2)*3.0)*1.4;
      gl_FragColor = vec4(c, 1.0);
      #include <logdepthbuf_fragment>
    }` })); mesh.frustumCulled = false; const group = new THREE.Group(); group.add(mesh); return { object3D: group, U, plates: n };
}
