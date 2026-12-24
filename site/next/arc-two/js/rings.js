// The rings. Every ring is a chain of wheels on its own oval, drawn on the graphics card from five numbers: axis, side where it climbs, how oval.
// Few rings: solid, with bigger wheels. Many rings: a fine silk where every ring covers exactly its true share of a pixel.
import * as THREE from '../vendor/three.module.min.js';
export const TRUE_W = 50000 / (0.565 * 149597870.7), SPACE = 1.25;                    // width of a wheel in units of p (50,000 km); 80% of the places are filled

const VS = /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 iN, iX; attribute vec3 iV; // iV: how oval, number, tint
uniform float uOval, uWid, uMin, uFoc, uCells, uGo, uOpen, uSpin, uLift; uniform vec3 uCam;
varying vec3 vW; varying float vS, vC, vLen, vPx, vA, vK, vClimb, vT, vF;
void main(){
  float f = position.x*PI, e = iV.x*uOval, cf = cos(f), sf = sin(f), r = 1.0/(1.0 + e*cf); vec3 y = cross(iN, iX), w = r*(iX*cf + y*sf);
  float open = clamp(uOpen*(1.0 + 0.6*0.0) , 0.0, 1.0); w *= mix(uLift, 1.0, open);
  vec4 c = modelViewMatrix*vec4(w, 1.0); float dist = max(length(w - uCam), 1e-5), wide = uWid, pw = wide*uFoc/dist, k = max(1.0, uMin/pw); vA = 1.0/k; vPx = pw;
  vec3 p = w + iN*position.y*wide*0.5*k;
  float a2 = 1.0/(1.0 - e*e), E = 2.0*atan(sqrt((1.0 - e)/(1.0 + e))*sin(f*0.5), cos(f*0.5)), M = (E - e*sin(E))/(2.0*PI), dm = r*r/(2.0*PI*a2*a2*sqrt(1.0 - e*e)), ds = r*sqrt(1.0 + r*r*e*e*sf*sf);
  vC = M*uCells - uGo + iV.y*0.618; vLen = ds/dm/uCells/wide; vS = position.y*k; vW = p; vK = iV.y; vT = iV.z; vClimb = iN.y > 0.9999 ? 0.0 : cf*sqrt(max(0.0, 1.0 - iN.y*iN.y)); vF = f;
  gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.0);
  #include <logdepthbuf_vertex>
}`;
const FS = /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uGain, uFade, uSide, uTint, uLine, uTime, uPick, uThin; uniform vec3 uCam, uAxis; varying vec3 vW; varying float vS, vC, vLen, vPx, vA, vK, vClimb, vT, vF;
float h1(float n){ return fract(sin(n*12.9898 + 4.1)*43758.5453); }
void main(){
  #ifdef SILK
  if (dot(vW, uAxis)*uSide < 0.0) discard;                              // first the far half, then the near half
  #endif
  vec3 n = normalize(vW), v = normalize(uCam - vW); float r = length(vW), nv = dot(n, v); bool sunny = nv < 0.0; float f = abs(nv), th = 0.5 + 0.5*sin(vK*2.399);
  float cell = fract(vC) - 0.5, x = cell*vLen*2.0, q = length(vec2(x, vS)), aa = 2.4/max(vPx, 0.5), near = smoothstep(4.0, 9.0, vPx);
  float disc = 1.0 - smoothstep(1.0 - aa, 1.0 + aa*0.4, q), line = uLine*(1.0 - smoothstep(0.035, 0.035 + aa*1.2, abs(vS))), alpha = mix(1.0, max(disc, line), near)*vA*uFade*mix(uThin, 1.0, smoothstep(2.0, 6.0, vPx))*smoothstep(0.0004, 0.003, length(uCam - vW));
  // light: the Sun side carries dark cells and sees the Sun; the back is copper film that glows with the light that comes through
  float sun = 1.0/(r*r), rough = h1(floor(vC) + vK*7.0); vec3 key = normalize(vec3(-0.45, 0.75, 0.55)); float kl = 0.5 + 0.5*dot(n, key), sp = pow(max(0.0, dot(n, normalize(v + key))), 42.0);
  float spokes = 0.5 + 0.5*cos(atan(vS, x)*24.0), fine = smoothstep(13.0, 34.0, vPx), hub = 1.0 - smoothstep(0.03, 0.05, q), rim = smoothstep(0.90, 0.97, q)*(1.0 - smoothstep(1.0, 1.02, q));
  vec3 cop = mix(vec3(0.42, 0.13, 0.055), vec3(1.05, 0.50, 0.23), kl)*mix(vec3(0.42, 0.30, 0.52), vec3(1.10), smoothstep(0.86, 1.18, r))*(0.74 + 0.42*th);
  vec3 vio = mix(vec3(0.060, 0.036, 0.26), vec3(0.22, 0.060, 0.42), th)*(0.45 + 0.75*f)*sun + vec3(1.0, 0.74, 0.48)*(pow(f, 30.0)*0.20 + 0.010)*sun;
  vec3 back = cop*(0.30 + 0.80*kl) + vec3(1.0, 0.74, 0.52)*sp*0.55 + vec3(1.0, 0.42, 0.22)*pow(1.0 - f, 3.0)*0.34, c = sunny ? vio : back;
  float mu = max(0.0, dot(normalize(vW - uCam), normalize(-uCam))), one = h1(vK); // light of the Sun that comes through the film, strongest close to the Sun in the picture
  #ifdef SILK
  c *= sunny ? 0.55 + 1.55*one*one : 0.50 + 1.15*one*one;
  if (!sunny) c += vec3(1.0, 0.42, 0.13)*(1.7*pow(mu, 900.0) + 0.55*pow(mu, 90.0))*(0.35 + one);
  #else
  if (!sunny && vT < 0.5) c += vec3(1.0, 0.42, 0.13)*0.55*pow(mu, 120.0)*step(vPx, 14.0);
  #endif
  float body = near*(1.0 - 0.5*fine); c *= 1.0 + near*(0.16*(rough - 0.5)); c *= mix(1.0, 0.72 + 0.42*(1.0 - q*q), body); c *= mix(1.0, 0.80 + 0.32*spokes, fine); c += near*rim*(sunny ? vec3(0.30, 0.20, 0.50) : vec3(0.95, 0.52, 0.24))*0.55; c = mix(c, vec3(0.9, 0.8, 0.66), hub*fine);
  vec3 warm = vec3(1.25, 0.52, 0.16), cold = vec3(0.20, 0.24, 1.05), cl = mix(cold, warm, smoothstep(-0.75, 0.75, vClimb)); c = mix(c, cl*(0.18 + 0.75*max(max(c.r, c.g), c.b)), uTint);
  
  if (vT > 0.5) { vec3 t = vT < 1.5 ? vec3(1.25, 0.50, 0.17) : vec3(0.44, 0.25, 1.30); float L = (sunny ? 0.30 + 0.85*pow(f, 1.6)*sun : 0.10 + 0.55*kl*kl + 0.9*sp + 0.30*pow(1.0 - f, 3.0)); L *= mix(1.0, 0.70 + 0.55*spokes*smoothstep(0.08, 0.3, q), fine)*(1.0 + 0.5*(rough - 0.5))*(1.0 - 0.35*q*q*(1.0 - rim)); c = t*L + (sunny ? vec3(1.0, 0.85, 0.65)*pow(f, 26.0)*0.35 : vec3(0.0)) + rim*near*t*0.35; c = mix(c, vec3(1.0, 0.88, 0.72), hub*fine); }
  c = mix(c, (vT > 1.5 ? vec3(0.55, 0.42, 1.0) : vec3(1.0, 0.62, 0.36))*0.55, line*(1.0 - disc)*near);
  #ifndef SILK
  if (alpha < 0.02) discard;
  #endif
  gl_FragColor = vec4(c*uGain, alpha);
  #include <logdepthbuf_fragment>
}`;

export function createRings(max = 10000, S1 = 160, S2 = 96) {
  const band = S => { const geo = new THREE.InstancedBufferGeometry(), P = new Float32Array((S + 1) * 6), I = new Uint16Array(S * 6); for (let i = 0; i <= S; i++) { const x = 2 * i / S - 1; P.set([x, -1, 0, x, 1, 0], i * 6); if (i < S) { const a = i * 2; I.set([a, a + 1, a + 2, a + 2, a + 1, a + 3], i * 6); } } geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setIndex(new THREE.BufferAttribute(I, 1)); return geo; };
  const group = new THREE.Group(), geo = band(S1), fine = band(S2);
  const N = new Float32Array(max * 3), X = new Float32Array(max * 3), V = new Float32Array(max * 3), iN = new THREE.InstancedBufferAttribute(N, 3), iX = new THREE.InstancedBufferAttribute(X, 3), iV = new THREE.InstancedBufferAttribute(V, 3);
  for (const a of [iN, iX, iV]) a.setUsage(THREE.DynamicDrawUsage); for (const g of [geo, fine]) { g.setAttribute('iN', iN); g.setAttribute('iX', iX); g.setAttribute('iV', iV); g.instanceCount = 0; }
  const U = { uOval: { value: 1 }, uWid: { value: 0.05 }, uMin: { value: 1.5 }, uFoc: { value: 900 }, uCells: { value: 100 }, uGo: { value: 0 }, uOpen: { value: 1 }, uSpin: { value: 0 }, uLift: { value: 0.2 }, uGain: { value: 1 }, uFade: { value: 1 }, uTint: { value: 0 }, uLine: { value: 1 }, uTime: { value: 0 }, uPick: { value: -1 }, uThin: { value: 1 }, uCam: { value: new THREE.Vector3() }, uAxis: { value: new THREE.Vector3(0, 0, 1) } };
  const mk = (o, side) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...U, uSide: { value: side } }, side: THREE.DoubleSide, toneMapped: false, ...o });
  const solid = new THREE.Mesh(geo, mk({ alphaToCoverage: true }, 0)), far = new THREE.Mesh(fine, mk({ transparent: true, depthWrite: false, defines: { SILK: 1 } }, -1)), near = new THREE.Mesh(fine, mk({ transparent: true, depthWrite: false, defines: { SILK: 1 } }, 1));
  far.renderOrder = 5; near.renderOrder = 6; for (const m of [solid, far, near]) { m.frustumCulled = false; group.add(m); }
  let count = 0, wid = 0.05;
  return {
    object3D: group, U, get count() { return count; }, get width() { return wid; },
    // O: rings, D: width of a wheel, o.tints: 1 copper, 2 violet
    set(O, D, tints) { count = Math.min(max, O.length); for (let k = 0; k < count; k++) { const o = O[k], i = k * 3; N[i] = o.n[0]; N[i + 1] = o.n[1]; N[i + 2] = o.n[2]; X[i] = o.x[0]; X[i + 1] = o.x[1]; X[i + 2] = o.x[2]; V[i] = o.e; V[i + 1] = o.k ?? k; V[i + 2] = tints?.[k] ?? 0; } for (const a of [iN, iX, iV]) { a.clearUpdateRanges(); a.addUpdateRange(0, count * 3); a.needsUpdate = true; } geo.instanceCount = fine.instanceCount = count; this.wheel(D); },
    wheel(D) { wid = D; U.uWid.value = D; U.uCells.value = Math.round(2 * Math.PI / (D * SPACE)); const silk = D < 0.0085; solid.visible = !silk; far.visible = near.visible = silk; },
    show(n) { geo.instanceCount = fine.instanceCount = Math.min(count, Math.max(0, Math.round(n))); },
    update(camP, foc, go) { U.uCam.value.set(...camP); U.uAxis.value.set(...camP).normalize(); U.uFoc.value = foc; const c = go * U.uCells.value; U.uGo.value = c - Math.floor(c); },
  };
}
