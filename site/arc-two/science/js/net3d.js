// The net round the Sun. Lengths in au. "film": every knot flies x = Re(e^{-iWt} c). "plain" and "wrong" are calculated step by step or by the same formula.
import * as THREE from '../vendor/three.module.min.js';
const { PI, sin, cos, sqrt, abs, max, min, hypot } = Math, cl = (x, a, b) => min(b, max(a, x));
export const GM = 39.478, B0 = .806, W = sqrt(GM * (1 - B0)), YEAR = 2 * PI / W;       // beta 0.806: 1.63 g/m2 with the real flap film
export const SHAPE = { e: .45, r0: .95, r1: 1.10 };
// null curve: Enneper type, two waves. returns [Re c, Im c]
export function soap(rho, f, e) { const a = rho * cos(f), b = rho * sin(f), k = e * e / 3 * rho ** 3, c3 = cos(3 * f) * k, s3 = sin(3 * f) * k, q = e * rho * rho;
  return [a - c3, -(b + s3), q * cos(2 * f), b - s3, a + c3, q * sin(2 * f)]; }          // z = rho e^{if}; c1 = z - z3, c2 = i(z + z3), c3 = e z^2
export function flatish(rho, f, e) { const a = rho * cos(f), b = rho * sin(f); return [a, -b, e * rho * rho * cos(2 * f), b, a, 0]; }  // same height at the start, but no soap film
export function makeNet(NR = 14, NF = 420) {
  const N = NR * (NF + 1), pos = new Float32Array(N * 3), uv = new Float32Array(N * 2), st = new Float32Array(N), C = new Float32Array(N * 6), P = new Float64Array(N * 3), V = new Float64Array(N * 3), idx = [];
  for (let i = 0; i < NR; i++) for (let j = 0; j <= NF; j++) { const n = i * (NF + 1) + j; uv[2 * n] = i / (NR - 1); uv[2 * n + 1] = j / NF; if (i && j) { const a = n, b = n - 1, c = n - NF - 1, d = c - 1; idx.push(d, c, a, d, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('st', new THREE.BufferAttribute(st, 1).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30);
  let mode = 'film', t = 0, tp = 0, L0 = null, worst = 0;
  const E = []; for (let i = 0; i < NR; i++) for (let j = 0; j < NF; j++) { const n = i * (NF + 1) + j; E.push(n, n + 1); if (i) { E.push(n, n - NF - 1); E.push(n + 1, n - NF - 1); } }
  const len = k => { const a = E[2 * k] * 3, b = E[2 * k + 1] * 3; return hypot(pos[a] - pos[b], pos[a + 1] - pos[b + 1], pos[a + 2] - pos[b + 2]); };
  const put = th => { const c = cos(th), s = sin(th); for (let n = 0; n < N; n++) { const q = 6 * n; pos[3 * n] = C[q] * c + C[q + 3] * s; pos[3 * n + 1] = C[q + 2] * c + C[q + 5] * s; pos[3 * n + 2] = -(C[q + 1] * c + C[q + 4] * s); } };
  function reset(m, e = SHAPE.e) { mode = m; t = tp = 0; const f = m === 'wrong' ? flatish : soap; for (let i = 0; i < NR; i++) for (let j = 0; j <= NF; j++) { const n = i * (NF + 1) + j; C.set(f(SHAPE.r0 + (SHAPE.r1 - SHAPE.r0) * i / (NR - 1), 2 * PI * j / NF, e), 6 * n); }
    put(0); for (let n = 0; n < N; n++) { const q = 6 * n; P[3 * n] = C[q]; P[3 * n + 1] = C[q + 2]; P[3 * n + 2] = -C[q + 1]; V[3 * n] = W * C[q + 3]; V[3 * n + 1] = W * C[q + 5]; V[3 * n + 2] = -W * C[q + 4]; }
    L0 = new Float32Array(E.length / 2); for (let k = 0; k < L0.length; k++) L0[k] = len(k); measure(); }
  function plain(dt) { const k = GM * (1 - B0), m = Math.ceil(abs(dt) / .004), h = dt / m; for (let s = 0; s < m; s++) for (let n = 0; n < N * 3; n += 3) { P[n] += .5 * h * V[n]; P[n + 1] += .5 * h * V[n + 1]; P[n + 2] += .5 * h * V[n + 2]; const r2 = P[n] ** 2 + P[n + 1] ** 2 + P[n + 2] ** 2, a = -k * h / (r2 * sqrt(r2)); V[n] += a * P[n]; V[n + 1] += a * P[n + 1]; V[n + 2] += a * P[n + 2]; P[n] += .5 * h * V[n]; P[n + 1] += .5 * h * V[n + 1]; P[n + 2] += .5 * h * V[n + 2]; } pos.set(P); }
  function measure() { st.fill(0); worst = 0; for (let k = 0; k < L0.length; k++) { const s = abs(len(k) / L0[k] - 1), a = E[2 * k], b = E[2 * k + 1]; if (s > worst) worst = s; if (s > st[a]) st[a] = s; if (s > st[b]) st[b] = s; } for (let i = 0; i < NR; i++) { const a = i * (NF + 1), b = a + NF, m = max(st[a], st[b]); st[a] = st[b] = m; } g.attributes.position.needsUpdate = g.attributes.st.needsUpdate = true; }
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: true, uniforms: { nr: { value: 26 }, nf: { value: 840 }, glow: { value: 1 } },
    vertexShader: `attribute float st;varying vec2 u;varying float s;varying vec3 w;void main(){u=uv;s=st;w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `precision highp float;varying vec2 u;varying float s;varying vec3 w;uniform float nr,nf,glow;
vec3 film(float d){return .5+.5*cos(6.2832*(d*vec3(1.,1.22,1.48)+vec3(.0,.08,.25)));}
float line(float x){float f=fwidth(x),d=abs(fract(x-.5)-.5);return (1.-smoothstep(0.,1.2,d/max(f,1e-5)))*clamp(1.3-f*1.6,.0,1.);}
void main(){vec3 n=normalize(cross(dFdx(w),dFdy(w))),v=normalize(cameraPosition-w),l=normalize(-w);float c=abs(dot(n,v)),li=abs(dot(n,l));
float tear=smoothstep(.12,.9,s);if(fract(sin(dot(floor(u*vec2(nr,nf)),vec2(12.99,78.23)))*43758.5)<tear*.93)discard;
float th=max(line(u.x*nr),line(u.y*nf));float rim=1.-c;vec3 ir=film(1.1+1.5*sqrt(1.-.56*(1.-c*c))+.25*u.x);
vec3 col=ir*(.16+.55*pow(rim,1.6))+vec3(1.,.86,.72)*pow(1.-li,3.)*.10+ir*pow(li,2.)*.3;col=mix(col,vec3(.93,.96,1.),th*.62);
float hot=smoothstep(.004,.12,s);col=mix(col,vec3(1.,.16,.10)*(.6+.6*th),hot);float edge=smoothstep(.0,.02,u.x)*smoothstep(.0,.02,1.-u.x);col+=(1.-edge)*vec3(.6,.7,.9)*.5*(1.-hot);
gl_FragColor=vec4(col*glow,mix(.50+.4*rim,1.,max(th*.8,hot*.6)));
#include <colorspace_fragment>
}` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false;
  const dots = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: `attribute float st;varying float s;void main(){s=st;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=2.6;}`, fragmentShader: `varying float s;void main(){if(s<.05)discard;gl_FragColor=vec4(1.,.42,.33,min(.95,s*3.));}` })); dots.frustumCulled = false; mesh.add(dots); reset('film');
  return { mesh, reset, get worst() { return worst; }, get mode() { return mode; }, get t() { return t; }, set(lap) { t = lap * YEAR; if (mode === 'plain') { let d = t - tp; if (d < 0) { reset('plain'); t = lap * YEAR; d = t; } plain(d); tp = t; } else put(W * t); measure(); },
    range() { let a = 9, b = 0; for (let n = 0; n < N * 3; n += 3) { const r = hypot(pos[n], pos[n + 1], pos[n + 2]); if (r < a) a = r; if (r > b) b = r; } return [a, b]; } };
}
export function makeSun(R = .034) {     // drawn 7 times too large, the page says so
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: `varying vec3 n,p;void main(){n=normalize(normalMatrix*normal);p=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `precision highp float;varying vec3 n,p;uniform float t;float h(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5);}float ns(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){float c=max(n.z,0.),g=ns(p*26.+t*.2)*.5+ns(p*60.-t*.3)*.3+ns(p*9.)*.35;vec3 k=mix(vec3(1.,.36,.08),vec3(1.,.93,.78),pow(c,.55))*(.75+.5*g);gl_FragColor=vec4(k,1.);
#include <colorspace_fragment>
}` });
  const o = new THREE.Group(), s = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 40), m); o.add(s);
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'), gr = x.createRadialGradient(128, 128, 8, 128, 128, 128); gr.addColorStop(0, 'rgba(255,226,190,.95)'); gr.addColorStop(.16, 'rgba(255,170,110,.38)'); gr.addColorStop(.45, 'rgba(255,120,90,.09)'); gr.addColorStop(1, 'rgba(255,100,90,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); gl.scale.setScalar(R * 15); o.add(gl); o.tick = t => { m.uniforms.t.value = t; }; return o;
}
export function makeSky(n = 2200) { const p = new Float32Array(n * 3), c = new Float32Array(n * 3); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const z = 2 * R() - 1, f = R() * 2 * PI, l = sqrt(1 - z * z), b = .15 + .75 * R() ** 6; p.set([80 * l * cos(f), 80 * z, 80 * l * sin(f)], 3 * i); c.set([b, b * .96, b * 1.06], 3 * i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true })); }
export { THREE };
