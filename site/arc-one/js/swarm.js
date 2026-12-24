// The Arc: every Leaf of the programme, at its true place on Earth's orbit.
import * as THREE from '../vendor/three.module.min.js';
import { C, LEAF } from './model.js';

export const HERO = { };                                  // filled by createSwarm: the Leaf that Adam's ship is docked to
const bitrev = (i, n) => { let r = 0; for (let b = 0; b < n; b++) { r = r * 2 + (i & 1); i >>>= 1; } return r; };

export function createSwarm(total, inner, outer) {        // angles in degrees from Earth, half the Leaves ahead, half behind
  const span = (outer - inner) * Math.PI / 180, i0 = inner * Math.PI / 180, half = Math.ceil(total / 2), step = span / half;
  const heroSlot = Math.floor(half * 0.43), hero = i0 + (heroSlot + 0.5) * step;
  Object.assign(HERO, { angle: hero, spacing: step * C.AU, deg: hero * 180 / Math.PI });
  const pos = new Float32Array(total * 3), ord = new Float32Array(total), bits = Math.ceil(Math.log2(half)), size = 2 ** bits;
  for (let i = 0; i < total; i++) {
    const ahead = i % 2 === 0, slot = i >> 1, a = (ahead ? 1 : -1) * (i0 + (slot + 0.5) * step);
    // exact difference of two points on the circle: 2 sin((a-h)/2) times the half-angle direction, no cancellation
    const d = a - hero, m = (a + hero) / 2, s = 2 * Math.sin(d / 2) * C.AU;
    pos[i * 3] = -Math.sin(m) * s; pos[i * 3 + 2] = -Math.cos(m) * s;
    ord[i] = ahead && slot === heroSlot ? 2 : (bitrev(slot, bits) + 0.5) / size;   // fills in evenly; the hero is drawn as a full model instead
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('ord', new THREE.BufferAttribute(ord, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
    uniforms: { built: { value: 0 }, focal: { value: 1000 }, marker: { value: 0 }, px: { value: 1 }, ghost: { value: 0 }, t: { value: 0 }, gap: { value: step * C.AU }, accent: { value: new THREE.Color(1, 0.23, 0.12) }, sunDir: { value: new THREE.Vector3(-1, 0, 0) } },
    vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      attribute float ord; uniform float built, focal, marker, px, ghost, gap, t; uniform vec3 accent, sunDir; varying vec4 vC; varying float vS;
      void main(){ vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); float d = length(mvPosition.xyz);
        float on = step(ord, built); vec3 toCam = normalize((viewMatrix * vec4(sunDir, 0.0)).xyz); float c = dot(normalize(-mvPosition.xyz), toCam);
        float s = ${LEAF.side.toFixed(1)} / d * focal;                       // true size on screen, pixels
        float sq = s * sqrt(max(abs(c), 0.02)); float shown = max(sq, 1.5 * px); float flux = min(1.0, sq * sq / (shown * shown));
        vec3 real = (c > 0.0 ? vec3(0.05, 0.07, 0.16) : vec3(0.16, 0.17, 0.19)) * flux;       // sunlit film, or light leaking to the back
        float mk = marker * smoothstep(3.0, 1.0, sq) * clamp(gap / d * focal * 1.6, 0.006, 1.0);   // dimmer where many markers share a pixel
        float tw = 0.78 + 0.34 * sin(t * 0.7 + ord * 611.0) + 0.55 * pow(0.5 + 0.5 * sin(t * 0.33 + ord * 2741.0), 24.0), fresh = on * smoothstep(0.045, 0.0, built - ord) * step(built, 0.999);
        vC = vec4(real * on + (accent * tw + vec3(1.0, 0.75, 0.55) * fresh * 1.6) * mk * (on * 0.55 + (1.0 - on) * ghost * 0.10), 1.0);
        vS = shown; gl_PointSize = max(shown, marker * smoothstep(3.0, 1.0, sq) * 2.0 * px); gl_Position = projectionMatrix * mvPosition;
        if (on < 0.5 && ghost * marker < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <logdepthbuf_pars_fragment>
      varying vec4 vC; void main(){
        #include <logdepthbuf_fragment>
        gl_FragColor = vC; }`,
  });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5;
  // Spacecraft on their way from Earth: to get ahead they drop slightly inside Earth's orbit, to fall behind they climb slightly outside it.
  const N = 220, rnd = new Float32Array(N * 3); for (let i = 0; i < N; i++) { rnd[i * 3] = i % 2 ? 1 : -1; rnd[i * 3 + 1] = (i * 0.618034) % 1; rnd[i * 3 + 2] = (i * 0.754878) % 1; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(rnd, 3));
  const stream = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, px: { value: 1 }, on: { value: 1 } },
    vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      uniform float t, px, on; varying vec3 vC; void main(){ float s = fract(position.y + t / 34.0), side = position.x, e = s * s * (3.0 - 2.0 * s);
        float a = side * e * (${i0.toFixed(6)} + ${span.toFixed(6)} * position.z), h = sin(3.14159265 * s), b = -side * 0.017 * h * (0.75 + 0.5 * position.z);
        float s2 = sin(a * 0.5); vec3 p = ${C.AU.toExponential(8)} * vec3(b * cos(a) - 2.0 * s2 * s2, 0.0022 * h * (position.z - 0.5), -(1.0 + b) * sin(a));
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition; gl_PointSize = 2.4 * px;
        vC = vec3(0.62, 0.78, 1.0) * on * smoothstep(0.0, 0.08, s) * smoothstep(1.0, 0.9, s) * 0.9;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <logdepthbuf_pars_fragment>
      varying vec3 vC; void main(){
        #include <logdepthbuf_fragment>
        float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vC * smoothstep(0.5, 0.15, r), 1.0); }` }));
  stream.frustumCulled = false; stream.renderOrder = 6; stream.visible = false;
  return { object3D: o, stream, material: m, spacing: step * C.AU, hero };
}
