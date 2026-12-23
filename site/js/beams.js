// The way of the power near Earth: laser light from the collectors to one relay, microwaves from the relay to one field. Both are invisible in reality and are drawn in.
// Everything is given relative to the centre of the Earth, in world directions.
import * as THREE from '../vendor/three.module.min.js';
import { C } from './model.js';
import { dotMap } from './gravity.js';
export const GEO = 4.2164e7, INCL = 20 * Math.PI / 180;        // one-day orbit, tilted 20 degrees, clear of the crowded ring above the equator
const len = v => Math.hypot(...v), nrm = v => { const l = len(v); return v.map(x => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mixv = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
/** Where the relay stands. out: direction away from the Sun; hour: solar time below it; eclipse: a day on which it passes right behind the Earth. */
export function relayAt(out, hour, eclipse) {
  const a = hour / 24 * 2 * Math.PI, side = nrm([out[2], 0, -out[0]]), i = eclipse ? 0 : INCL, c = Math.cos(a), s = Math.sin(a);   // hour 0 is midnight: behind the Earth
  return out.map((x, k) => GEO * (c * (x * Math.cos(i) + (k === 1 ? Math.sin(i) : 0)) + s * side[k]));
}
/** Is the Earth between the collectors and the relay? Gives the point where the light would hit the Earth, or null. */
export function blockedAt(relay, far) {
  const d = relay.map((x, i) => x - far[i]), L = len(d), u = d.map(x => x / L), t = -dot(far, u), m2 = dot(far, far) - t * t, R = C.earth.R;
  if (t < 0 || t > L || m2 > R * R) return null; const k = t - Math.sqrt(R * R - m2); return far.map((x, i) => x + u[i] * k);
}
export function createBeams() {
  const N = 220, s = [], kind = []; for (const k of [0, 1]) for (let j = 0; j < N; j++) s.push(j / N, (j + 1) / N), kind.push(k, k);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(s.length * 3), 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 1)); g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 1));
  const v = () => ({ value: new THREE.Vector3() }), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { t: { value: 0 }, k: { value: 1 }, down: { value: 1 }, A: v(), B: v(), D: v() },
    vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      attribute float s, kind; uniform vec3 A, B, D; varying float vS, vK; void main(){ float q = kind > 0.5 ? s : 1.0 - pow(1.0 - s, 3.0); vS=q; vK=kind; vec4 mvPosition=modelViewMatrix*vec4(kind > 0.5 ? mix(B,D,q) : mix(A,B,q),1.0); gl_Position=projectionMatrix*mvPosition;
      #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <logdepthbuf_pars_fragment>
      uniform float t,k,down; varying float vS,vK; void main(){
      #include <logdepthbuf_fragment>
      float f = fract(vS*(vK>0.5?2.0:46.0) - t*(vK>0.5?0.45:0.60)); float p = smoothstep(0.35, 0.90, f)*(1.0 - smoothstep(0.90, 1.0, f)); p *= p;
      vec3 c = vK>0.5 ? vec3(0.30,0.75,1.0)*down : vec3(1.0,0.22,0.10); gl_FragColor = vec4(c*k*(0.55+2.6*p),1.0); }` });
  const o = new THREE.Group(), l = new THREE.LineSegments(g, m); l.frustumCulled = false; o.add(l);
  const dots = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3)).setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 0.4, 0.8, 1], 3)), new THREE.PointsMaterial({ map: dotMap(), size: 7, sizeAttenuation: false, vertexColors: true, toneMapped: false, transparent: true })); dots.frustumCulled = false; dots.renderOrder = 60; o.add(dots);
  const api = { object3D: o, material: m, dots, relay: [GEO, 0, 0], field: [0, 0, 0], end: [GEO, 0, 0], far: [0, 0, 0], blocked: false,
    set(out, field, hour, eclipse, dist) {
      api.relay = relayAt(out, hour, eclipse); api.far = out.map(x => -x * dist); const hit = blockedAt(api.relay, api.far); api.blocked = !!hit; api.end = hit ?? api.relay; api.field = field;
      const u = m.uniforms; u.A.value.set(...api.far); u.B.value.set(...api.end); u.D.value.set(...field); u.down.value = hit ? 0 : 1;
      if (hit) u.D.value.copy(u.B.value); const p = dots.geometry.attributes.position; p.setXYZ(0, ...api.relay); p.setXYZ(1, ...field); p.needsUpdate = true; return api; },
    along: d => { const L = len(api.end.map((x, i) => x - api.far[i])); return mixv(api.end, api.far, Math.min(0.9, d / L)); } };                    // a point on the red line, d metres before its end
  return api;
}
