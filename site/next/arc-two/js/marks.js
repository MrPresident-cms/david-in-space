// Small glowing signs: points where rings cross, and a bright line between two points.
import * as THREE from '../vendor/three.module.min.js';
export function createMarks(max = 512) {
  const group = new THREE.Group(), pos = new THREE.BufferAttribute(new Float32Array(max * 3), 3), col = new THREE.BufferAttribute(new Float32Array(max * 3), 3), g = new THREE.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('color', col); g.setDrawRange(0, 0);
  const U = { px: { value: 1 }, size: { value: 13 }, t: { value: 0 } };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, vertexColors: true, toneMapped: false, uniforms: U,
    vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nuniform float px, size, t; varying vec3 c; void main(){ c = color; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); gl_PointSize = size*px*(1.0 + 0.10*sin(t*2.6 + position.x*9.0));\n#include <logdepthbuf_vertex>\n vFragDepth *= 0.985; }`,
    fragmentShader: `#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying vec3 c; void main(){ float d = length(gl_PointCoord - 0.5)*2.0; float a = smoothstep(0.42, 0.30, d)*1.6 + 0.55*exp(-d*d*5.0)*step(d, 1.0); gl_FragColor = vec4(c*a, 1.0);\n#include <logdepthbuf_fragment>\n}` })); pts.frustumCulled = false; pts.renderOrder = 20;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.1, 1.5), toneMapped: false, depthTest: false, transparent: true })); rod.frustumCulled = false; rod.renderOrder = 19; rod.visible = false; group.add(pts, rod);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  return { object3D: group, U, points(list, colour = [3, 0.42, 0.16]) { const n = Math.min(max, list.length); for (let i = 0; i < n; i++) { pos.array.set(list[i], i * 3); col.array.set(list[i][3] ?? colour, i * 3); } pos.needsUpdate = col.needsUpdate = true; g.setDrawRange(0, n); },
    line(p, q, w = 0.004) { rod.visible = !!p; if (!p) return; a.set(...p); b.set(...q); const l = a.distanceTo(b); rod.position.copy(a).add(b).multiplyScalar(0.5); rod.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); rod.scale.set(w, Math.max(l, 1e-4), w); } };
}
