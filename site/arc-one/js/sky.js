// Real stars. Brightness follows catalogue magnitude, colour follows B-V.
import * as THREE from '../vendor/three.module.min.js';
import { STARS } from './stars.js';

const bvToT = bv => 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));   // Ballesteros 2012
export function kelvinRGB(T) {                                                 // fit to blackbody chromaticity, linear, max = 1
  const t = Math.min(40000, Math.max(1000, T));
  const xc = t < 4000 ? -0.2661239e9 / t ** 3 - 0.2343589e6 / t ** 2 + 0.8776956e3 / t + 0.179910
                      : -3.0258469e9 / t ** 3 + 2.1070379e6 / t ** 2 + 0.2226347e3 / t + 0.240390;
  const yc = t < 2222 ? -1.1063814 * xc ** 3 - 1.34811020 * xc ** 2 + 2.18555832 * xc - 0.20219683
           : t < 4000 ? -0.9549476 * xc ** 3 - 1.37418593 * xc ** 2 + 2.09137015 * xc - 0.16748867
                      :  3.0817580 * xc ** 3 - 5.87338670 * xc ** 2 + 3.75112997 * xc - 0.37001483;
  const X = xc / yc, Z = (1 - xc - yc) / yc;
  const c = [3.2406 * X - 1.5372 - 0.4986 * Z, -0.9689 * X + 1.8758 + 0.0415 * Z, 0.0557 * X - 0.2040 + 1.0570 * Z].map(v => Math.max(0, v));
  const m = Math.max(...c); return c.map(v => v / m);
}

export function createSky() {
  const n = STARS.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), amp = new Float32Array(n);
  STARS.forEach(([x, y, z, mag, bv], i) => {
    pos.set([x, y, z], i * 3); col.set(kelvinRGB(bvToT(Math.max(-0.35, bv))), i * 3); amp[i] = 10 ** (-0.4 * mag);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('amp', new THREE.BufferAttribute(amp, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, toneMapped: false, vertexColors: true,
    uniforms: { gain: { value: 1 }, px: { value: 1 } },
    vertexShader: `attribute float amp; uniform float gain, px; varying vec3 vC; varying float vR;
      void main(){ vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 0.0);
        float e = pow(amp, 0.55) * gain; float r = clamp(0.9 + 0.75 * sqrt(e), 1.0, 3.4) * px; vR = r;
        vC = color * e / (0.45 * r * r / (px*px)); gl_PointSize = 2.0 * r + 1.0; gl_Position = vec4(p.xy, p.w * 0.9999999, p.w); }`,
    fragmentShader: `varying vec3 vC; varying float vR;
      void main(){ float d = length(gl_PointCoord - 0.5) * (2.0 * vR + 1.0); gl_FragColor = vec4(vC * exp(-2.2 * d * d / (vR * vR)), 1.0); }`,
  });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = -200;
  return { object3D: o, material: m };
}
