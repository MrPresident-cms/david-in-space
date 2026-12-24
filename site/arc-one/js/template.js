// The full sphere as physics allows it: a weave of great-circle rings. Every collector must orbit the Sun's centre,
// so a ring can be tilted but never shifted off-centre. Rings sit at slightly different radii and so never meet.
import * as THREE from '../vendor/three.module.min.js';
import { C, FULL_R } from './model.js';
export const RINGS = 144;

export function createTemplate() {
  const seg = 240, pos = [], uv = [], id = [], idx = [], ghost = [], gid = [];
  const half = 2 / RINGS * 1.18;                                       // half width in radians: together the ribbons cover the sphere about once
  for (let i = 0; i < RINGS; i++) {
    const z = 1 - (i + 0.5) / RINGS, a = i * 2.399963, s = Math.sqrt(1 - z * z);          // evenly spread orbit normals over a hemisphere
    const n = new THREE.Vector3(s * Math.cos(a), z, s * Math.sin(a)), u = new THREE.Vector3().crossVectors(n, Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize(), v = new THREE.Vector3().crossVectors(n, u);
    const r = 1 + (((i * 89) % RINGS) / RINGS - 0.5) * 0.035, base = pos.length / 3, order = ((i * 55) % RINGS + 0.5) / RINGS;
    for (let k = 0; k <= seg; k++) { const t = k / seg * 2 * Math.PI, p = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t));
      for (const e of [-1, 1]) { const q = p.clone().addScaledVector(n, e * half).normalize().multiplyScalar(r); pos.push(q.x, q.y, q.z); uv.push(k / seg, e); id.push(order); }
      if (k < seg) { const b = base + k * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); const p2 = u.clone().multiplyScalar(Math.cos((k + 1) / seg * 2 * Math.PI)).addScaledVector(v, Math.sin((k + 1) / seg * 2 * Math.PI)); if (i % 4 === 0) ghost.push(p.x * r, p.y * r, p.z * r, p2.x * r, p2.y * r, p2.z * r); if (i % 4 === 0) gid.push(order, order); } }
  }
  const lib = '#include <common>\n#include <logdepthbuf_pars_vertex>\n', flib = '#include <common>\n#include <logdepthbuf_pars_fragment>\n';
  const uniforms = { fill: { value: 0 }, show: { value: 1 }, t: { value: 0 } };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('ord', new THREE.Float32BufferAttribute(id, 1)); g.setIndex(idx);
  const ribbon = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms,
    vertexShader: lib + 'attribute vec2 q; attribute float ord; varying vec2 vQ; varying float vO; varying float vS; void main(){ vQ=q; vO=ord; vS=-dot((modelMatrix*vec4(position,1.0)).xyz, mat3(modelMatrix)*position); vec4 mvPosition=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mvPosition;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: flib + `uniform float fill, t; varying vec2 vQ; varying float vO; varying float vS;
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){
        #include <logdepthbuf_fragment>
        float k = clamp((fill*1.02 - vO)*${RINGS}.0 + 1.0, 0.0, 1.0);          // this ring grows round its orbit, then the next starts
        if (vQ.x > k || k <= 0.0) discard;
        float way = fract(vO*72.0) < 0.5 ? 1.0 : -1.0, run = vQ.x + way*t*0.0016;            // collectors move along their orbit, half the rings each way
        vec2 cell = vec2(run*560.0, (vQ.y*0.5+0.5)*3.0), f = fract(cell), w = fwidth(cell);
        float near = clamp(1.4 - 2.0*max(w.x, w.y), 0.0, 1.0);              // single segments show only when they are wider than a pixel
        float r = mix(0.5, h(floor(cell)+vO*97.0), near);
        float gap = smoothstep(0.02, 0.03+w.x*1.5, f.x)*smoothstep(0.02, 0.03+w.y*1.5, f.y); if (near > 0.5 && gap < 0.3) discard; gap = mix(0.92, gap, near);
        bool sunSide = vS < 0.0;                                             // the camera is at the origin: are we looking at the inner, sunlit face?
        float tone = 0.80 + 0.40*h(vec2(vO*311.0, 7.0)), edge = pow(abs(vQ.y), 6.0);
        vec3 c = sunSide ? vec3(1.00,0.60,0.26)*(0.34+0.30*r)*tone : mix(vec3(0.020,0.030,0.062), vec3(0.055,0.075,0.14), r)*tone + vec3(0.42,0.17,0.05)*edge*0.55;
        float glint = pow(0.5 + 0.5*sin(6.2831853*(run*3.0*1.0 + vO*17.0) + way*t*0.22), 14.0); c *= 1.0 + (sunSide ? 0.55 : 1.5)*glint;
        c += vec3(1.0, 0.62, 0.30)*0.9*exp(-(k - vQ.x)*70.0)*step(k, 0.9999);                       // the growing end of the ring under construction
        gl_FragColor = vec4(c*gap, 1.0); }` }));
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(ghost, 3)); lg.setAttribute('ord', new THREE.Float32BufferAttribute(gid, 1));
  const lines = new THREE.LineSegments(lg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, uniforms,
    vertexShader: lib + 'attribute float ord; varying float vO; void main(){ vO=ord; vec4 mvPosition=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mvPosition;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: flib + 'uniform float fill; varying float vO; void main(){\n#include <logdepthbuf_fragment>\nif(vO<fill) discard; gl_FragColor=vec4(vec3(0.10,0.19,0.42)*0.30,1.0); }' }));
  const o = new THREE.Group(); o.add(ribbon, lines); o.scale.setScalar(FULL_R); ribbon.frustumCulled = lines.frustumCulled = false; lines.renderOrder = 4;
  const ring = new THREE.BufferGeometry(), p = []; for (let i = 0; i <= 720; i++) { const a = i / 720 * 2 * Math.PI; p.push(Math.cos(a), 0, Math.sin(a)); }
  ring.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const orbit = new THREE.Line(ring, new THREE.LineBasicMaterial({ color: 0x5b78b8, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
  orbit.scale.setScalar(C.AU); orbit.frustumCulled = false;
  return { object3D: o, orbit, material: { uniforms } };
}
