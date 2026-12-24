// 3D plasma around the Sun: coronal loops, coronal rain, prominences, one eruption cycle, solar wind, and the
// photon tracks of the cutaway. Everything is placed in local coordinates relative to the camera.
import { VARIANTS, LINE_N, traceVariant, fallTable, rnd } from './sun-field.js';
import { windSpeed, omega, G_SURF } from './sun-data.js';
import { PALETTE } from './sun-shader.js';

const TAU = 2 * Math.PI, ROWS = 220, NV = VARIANTS.length, DAY = 86400, TRACKS = 40, TRACK_N = 256, D2R = Math.PI / 180;
const mod = (a, b) => a - b * Math.floor(a / b), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

const PRE = /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
uniform float uPix;
`;
// Ribbon that always faces the camera. Never thinner than about a pixel: below that it gets dimmer, not thinner.
const RIBBON = /* glsl */`
void ribbon(vec3 p, vec3 dp, float side, float width, out float dim){
  vec3 v = (modelViewMatrix*vec4(p, 1.0)).xyz, t = mat3(modelViewMatrix)*dp; float dist = length(v), px = uPix*dist, w = max(width, 0.75*px); dim = width/w;
  vec3 s = cross(t, v); s /= max(length(s), 1e-9); v += s*side*w; gl_Position = projectionMatrix*vec4(v, 1.0); }
`;
// 1 where there is sky behind a point, 0 where the bright disc is behind it
const OFFDISC = /* glsl */`
uniform vec3 uSunV;
float offDisc(vec3 v){ vec3 d = normalize(v), c = -uSunV; float t = dot(d, uSunV); return t < 0.0 || dot(v, d) > t ? 1.0 : smoothstep(0.985, 1.004, length(c + d*t)); }
`;
const LOOP_V = PRE + /* glsl */`
precision highp sampler2D;
attribute vec4 aRnd; attribute vec4 aInfo; attribute float aRow;
uniform sampler2D tLines; uniform float uRow0, uR, uT, uWidth; varying vec4 vA; varying vec4 vB; varying float vOff; ` + OFFDISC + RIBBON + /* glsl */`
vec4 P(float i){ return texelFetch(tLines, ivec2(int(i), int(aRow + uRow0)), 0); }
void main(){ float i = position.x; vec4 a = P(i), b = P(min(i + 1.0, 63.0)), c = P(max(i - 1.0, 0.0)); vec3 d = normalize(b.xyz - c.xyz);
  vec3 n1 = normalize(cross(d, vec3(0.31, 0.77, 0.55))), n2 = cross(d, n1); float hgt = max(a.w, 0.0), spread = 0.0010 + 0.048*hgt;   // strands spread as the field weakens with height
  vec3 p = a.xyz + (n1*(aRnd.x - 0.5) + n2*(aRnd.y - 0.5))*spread;
  float dim; ribbon(p, d, position.y, uWidth*uR*(0.6 + 0.8*aRnd.z)*(1.0 + 5.0*hgt), dim);
  vA = vec4(position.y, i/63.0, hgt, dim); float lot = fract(sin((aRow + uRow0)*12.9898)*43758.5453); vB = vec4(aRnd.z*(0.25 + 1.25*lot*lot*lot), aRnd.w, aInfo.x, aInfo.y); vOff = MODE == 0 ? offDisc((modelViewMatrix*vec4(p, 1.0)).xyz/uR) : 1.0;
  #include <logdepthbuf_vertex>
}`;
const LOOP_F = /* glsl */`
#include <logdepthbuf_pars_fragment>
uniform float uGain, uEnv, uT; varying vec4 vA; varying vec4 vB; varying float vOff;
void main(){
  #include <logdepthbuf_fragment>
  float x = vA.x, core = exp(-x*x*3.2) - 0.04, s = vA.y, foot = min(s, 1.0 - s*vB.w);
  float I = core*vA.w*(0.10 + 2.3*vB.x)*(0.18 + 0.95*exp(-vA.z/0.085))*(1.0 + 0.9*exp(-foot*16.0));
  I *= 0.72 + 0.28*sin(uT*(0.5 + vB.x) + vB.y*40.0) + 0.22*sin(s*vB.z*160.0 - uT*2.0 + vB.y*60.0);   // slow brightening, faint blobs moving along
  I *= smoothstep(0.0, 0.03, s)*mix(1.0 - smoothstep(0.55, 1.0, s), smoothstep(0.0, 0.03, 1.0 - s), vB.w);
  vec3 c = MODE == 2 ? mix(vec3(1.0, 0.44, 0.06), vec3(1.0, 0.80, 0.42), smoothstep(0.1, 0.9, I)) : MODE == 0 ? vec3(1.0, 0.93, 0.80) : vec3(1.0, 0.17, 0.02);
  gl_FragColor = vec4(max(c*I*uGain*uEnv*vOff, 0.0), 0.0); }`;

const PT_F = /* glsl */`
#include <logdepthbuf_pars_fragment>
varying vec4 vC;
void main(){
  #include <logdepthbuf_fragment>
  vec2 q = gl_PointCoord*2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard; gl_FragColor = vec4(vC.rgb*vC.a*exp(-r2*3.0), 0.0); }`;
const POINT = /* glsl */`
void dot3(vec3 v, float size, float bright, vec3 c){ gl_Position = projectionMatrix*vec4(v, 1.0); float px = uPix*max(-v.z, 1.0), w = size/px, k = clamp(w, 1.5, 28.0); gl_PointSize = k*2.0; vC = vec4(c, bright*min(1.0, w*w/(k*k))*(k > 27.9 ? 0.6 : 1.0)); }
void hide(){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; vC = vec4(0.0); }
`;
const FLOW_V = PRE + /* glsl */`
precision highp sampler2D;
attribute vec4 aRnd; attribute vec4 aInfo; attribute float aRow; uniform sampler2D tLines, tFall; uniform float uRow0, uR, uTs, uEnv; uniform vec4 uCol; uniform vec4 uRain; varying vec4 vC; ` + OFFDISC + POINT + /* glsl */`
vec4 P(float x){ float i = min(floor(x), 62.0); int y = int(aRow + uRow0); return mix(texelFetch(tLines, ivec2(int(i), y), 0), texelFetch(tLines, ivec2(int(i) + 1, y), 0), x - i); }
void main(){ float s, b, size = 0.55e6; vec4 c = uCol; bool off = false;
  if (aRnd.w < 0.4 && aInfo.y > 0.5){ // coronal rain: condenses at the top, falls along the field line at the speed gravity gives it
    float ph = fract(uTs/(aInfo.z*1.5) + aRnd.x)*1.5; off = ph > 1.0; ph = min(ph, 1.0);
    float k = ph*63.0, i = min(floor(k), 62.0); int y = int(aRow + uRow0); s = mix(texelFetch(tFall, ivec2(int(i), y), 0).r, texelFetch(tFall, ivec2(int(i) + 1, y), 0).r, k - i); b = smoothstep(0.0, 0.25, ph)*smoothstep(1.0, 0.97, ph)*1.4; c = uRain; size = 0.40e6;
  } else { s = fract(aRnd.x + uTs*(0.02e6 + 0.08e6*aRnd.y)/(aInfo.x*uR)); b = smoothstep(0.0, 0.08, s)*smoothstep(1.0, 0.85, s)*(0.3 + 0.9*aRnd.z); }     // 20 to 100 km/s
  vec4 a = P(s*63.0); vec3 p = a.xyz + (vec3(aRnd.y, aRnd.z, 0.5) - 0.5)*(0.0007 + 0.03*max(a.w, 0.0));
  vec3 q = (modelViewMatrix*vec4(p, 1.0)).xyz; if (off) hide(); else dot3(q, size, b*uEnv*c.a*(MODE == 0 ? offDisc(q/uR) : 1.0), c.rgb);
  #include <logdepthbuf_vertex>
}`;

// Prominence: a curtain of cool gas held up by the field. It absorbs the light behind it and re-emits its own,
// so the same object is a dark filament on the disc and a bright prominence at the limb.
const PROM_V = PRE + /* glsl */`
uniform vec4 uShape; uniform float uSeed; uniform vec3 uCamL; varying vec4 vP; varying vec3 vW;
float n1(float x){ float i = floor(x), f = x - i; f = f*f*(3.0 - 2.0*f); return mix(fract(sin(i*17.3 + uSeed)*4375.5), fract(sin((i + 1.0)*17.3 + uSeed)*4375.5), f); }
vec3 at(float u, float v, float k){ float w = u - 0.5, x = uShape.x*w, wig = uShape.w*uShape.x*(4.0*w*w - 0.4) + 0.040*(n1(u*3.0) - 0.5) + 0.016*(n1(u*9.0 + 40.0) - 0.5);
  float prof = pow(max(sin(PI*u), 0.0), 0.45)*(0.45 + 0.75*n1(u*5.0 + 80.0)), z = uShape.y*v*prof; float lean = 0.35*z*(n1(u*4.0 + 20.0) - 0.5) + k*uShape.z*(1.15 - v)*(0.45 + 1.1*n1(u*uShape.x*60.0 + 7.0));
  vec3 d = vec3(x + 0.25*z*(n1(u*6.0 + 60.0) - 0.5), wig + lean, 1.0); float l = length(d); return vec3(d.xy/l*(1.0 + z), (1.0 + z)/l - 1.0); }
void main(){ float u = position.x, v = position.y, k = position.z; vec3 p = at(u, v, k), du = at(min(u + 0.01, 1.0), v, k) - at(max(u - 0.01, 0.0), v, k), dv = at(u, v + 0.03, k) - at(u, v - 0.03, k);
  vec3 n = normalize(cross(du, dv + vec3(0.0, 0.0, 1e-6))); vW = p - uCamL; vP = vec4(u, v, k, abs(dot(n, normalize(vW)))); gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.0);
  #include <logdepthbuf_vertex>
}`;
const PROM_F = PALETTE + /* glsl */`
#include <logdepthbuf_pars_fragment>
uniform sampler2D tNoise; uniform vec4 uShape; uniform float uGain, uEnv, uT, uSeed; uniform vec3 uCamL; varying vec4 vP; varying vec3 vW;
void main(){
  #include <logdepthbuf_fragment>
  float u = vP.x, v = vP.y, k = vP.z, L = uShape.x, x = u*L + 0.02*k; vec3 dir = normalize(vW), c0 = uCamL + vec3(0.0, 0.0, 1.0), pc = c0 - dir*dot(c0, dir);
  float off = dot(dir, c0) > 0.0 ? 1.0 : smoothstep(0.965, 1.003, length(pc));            // 1 with sky behind, 0 over the disc
  // threads hang between pillars that stand on the surface; they lean toward the nearest pillar as they come down
  float sway = texture2D(tNoise, vec2(x*0.30 + 0.21*k, v*0.05 + uT*0.009 + uSeed*0.07)).a - 0.5, pil = texture2D(tNoise, vec2(x*0.42 + uSeed*0.31 + 0.13*k, 0.3)).a, bend = (texture2D(tNoise, vec2(x*0.42 + uSeed*0.31 + 0.13*k + 0.003, 0.3)).a - pil)*30.0;
  float xx = x + 0.010*sway + 0.0035*bend*(1.0 - v)*(1.0 - v); vec2 q = vec2(xx*2.6 + uSeed*0.137 + k*0.31, v*0.020 - uT*0.0042);
  float a = texture2D(tNoise, q, 0.4).a, b = texture2D(tNoise, q*vec2(0.36, 0.7) + 0.4, 0.4).a, ridge = 1.0 - abs(2.0*a - 1.0), fine = pow(clamp(ridge*1.02, 0.0, 1.0), 3.5)*(0.35 + 1.3*b);
  float pillar = smoothstep(0.44, 0.68, pil), body = mix(pillar, 0.35 + 0.65*pillar, smoothstep(0.12, 0.55, v)), soft = smoothstep(0.30, 0.62, 0.45*a + 0.55*b)*mix(0.45 + 0.55*pillar, 1.0, smoothstep(0.1, 0.4, v));
  float dens = mix(soft*(0.30 + 1.5*fine), fine*body, off)*smoothstep(1.0, 0.25, v + 0.7*(b - 0.45))*smoothstep(0.0, 0.08, u)*smoothstep(1.0, 0.92, u);
  float al = 1.0 - exp(-dens*uEnv*mix(3.0, 1.6, off)/max(vP.w, 0.42));
  #if MODE == 0
  gl_FragColor = vec4(vec3(1.0, 0.20, 0.27)*1.5*al*uGain*off, 0.0);
  #elif MODE == 1
  gl_FragColor = vec4(pal(mix(0.33, 0.86, off))*al*uGain, al*mix(0.95, 1.0, off));
  #elif MODE == 2
  gl_FragColor = vec4(pal(0.10)*al*uGain, al*0.60);
  #else
  gl_FragColor = vec4(pal(mix(0.17, 0.66, off))*al*uGain, al*mix(0.85, 0.6, off));
  #endif
}`;

// Erupting flux rope: twisted threads on an arch that rises, speeds up and leaves
const ROPE_V = PRE + /* glsl */`
attribute vec4 aRnd; uniform float uH, uR, uT, uWidth, uTwist; varying vec4 vA; varying vec4 vB; ` + OFFDISC + RIBBON + /* glsl */`
vec3 at(float s){ float th = PI*s, sn = max(sin(th), 0.0), a = 0.075 + 0.30*uH*sn; vec3 c = vec3(-a*cos(th), 0.10*uH*sn*sin(TAU_*s), uH*pow(sn, 0.8));
  vec3 n = normalize(vec3(-cos(th)*0.8, 0.0, sn + 0.15)); float rr = (0.0035 + 0.20*uH*pow(sn, 1.3))*(0.10 + 0.90*sqrt(aRnd.y)), ps = TAU_*(aRnd.x + uTwist*(s - 0.5));
  return c + rr*(cos(ps)*n + sin(ps)*vec3(0.0, 1.0, 0.0)) - vec3(0.0, 0.0, 0.004); }
void main(){ float s = position.x/63.0; vec3 p = at(s), d = normalize(at(min(s + 0.004, 1.0)) - at(max(s - 0.004, 0.0))); float dim; ribbon(p, d, position.y, uWidth*uR*(0.5 + aRnd.z)*(1.0 + 4.0*uH), dim); vA = vec4(position.y, s, 0.0, dim); vB = vec4(aRnd.zw, MODE == 0 ? offDisc((modelViewMatrix*vec4(p, 1.0)).xyz/uR) : 1.0, 1.0);
  #include <logdepthbuf_vertex>
}`;
const ROPE_F = /* glsl */`
#include <logdepthbuf_pars_fragment>
uniform vec3 uTint; uniform float uT, uOpen; varying vec4 vA; varying vec4 vB;
void main(){
  #include <logdepthbuf_fragment>
  float s = vA.y, I = (exp(-vA.x*vA.x*3.0) - 0.05)*vA.w*(0.3 + vB.x)*(0.55 + 0.45*sin(s*(9.0 + 20.0*vB.y) + vB.y*50.0 - uT*0.6))*(0.7 + 0.3*sin(s*41.0 + vB.x*30.0)); I *= mix(1.0, pow(max(sin(3.14159*s), 0.0), 2.2), uOpen); gl_FragColor = vec4(max(uTint*I*vB.z, 0.0), 0.0); }`;
const EJECTA_V = PRE + /* glsl */`
attribute vec4 aRnd; uniform float uSince, uR, uEnv; uniform vec4 uCol; varying vec4 vC; ` + POINT + /* glsl */`
void main(){ float t = uSince - aRnd.w*900.0, v = 7.0e4 + 2.5e5*aRnd.x*aRnd.x, z = v*t - 0.5*GSURF*t*t, a = aRnd.y*6.2831853, h = (0.05 + 0.25*aRnd.z)*v*t; // ballistic under solar gravity
  vec3 p = vec3(cos(a)*h/uR, sin(a)*h*0.6/uR, z/uR + 0.012); if (t < 0.0 || z < 0.0) hide(); else dot3((modelViewMatrix*vec4(p, 1.0)).xyz, 0.7e6, uEnv*uCol.a*(0.4 + aRnd.x), uCol.rgb);
  #include <logdepthbuf_vertex>
}`;

// Solar wind. Each parcel leaves a fixed place on the turning Sun and then moves straight out, so parcels
// from one place line up on a Parker spiral.
const WIND_V = PRE + /* glsl */`
precision highp sampler2D;
attribute vec4 aRnd; attribute vec2 aSrc; uniform sampler2D tWind; uniform float uR, uPhase, uRot, uAmt; uniform vec3 uCamS; uniform mat3 uView; varying vec4 vA; ` + OFFDISC + /* glsl */`
void main(){ float f = fract(uPhase + aRnd.x), x = f*511.0, i = min(floor(x), 510.0); vec2 q = mix(texelFetch(tWind, ivec2(int(i), 0), 0).rg, texelFetch(tWind, ivec2(int(i) + 1, 0), 0).rg, x - i);
  float lon = aSrc.x + uRot - q.y, cl = cos(aSrc.y); vec3 u = vec3(cl*cos(lon), cl*sin(lon), sin(aSrc.y)); float r0 = q.x, len = (0.07 + 0.16*aRnd.z)*r0;
  vec3 v = uView*((u*(r0 - position.x*len) - uCamS)*uR), t = uView*u; float dist = length(v), px = uPix*dist, w = 0.9*px; vec3 s = cross(t, v); s /= max(length(s), 1e-9); 
  float fade = smoothstep(0.0, 0.03, f)*smoothstep(1.0, 0.9, f), short_ = clamp(len*uR*length(cross(t, v/dist))/(3.0*px), 0.0, 1.0);
  vA = vec4(position.y, position.x, uAmt*fade*(0.15 + 0.85*aRnd.y*aRnd.y)*short_*offDisc(v/uR)*smoothstep(0.02, 0.2, dist/(uR*max(r0, 1.0))), 1.0); v += s*position.y*w; gl_Position = projectionMatrix*vec4(v, 1.0);
  #include <logdepthbuf_vertex>
}`;
const WIND_F = /* glsl */`
#include <logdepthbuf_pars_fragment>
uniform vec4 uCol; varying vec4 vA;
void main(){
  #include <logdepthbuf_fragment>
  gl_FragColor = vec4(uCol.rgb*uCol.a*vA.z*(1.0 - vA.y)*(1.0 - vA.y)*max(0.0, 1.0 - vA.x*vA.x), 0.0); }`;

const PHOTON_V = PRE + /* glsl */`
precision highp sampler2D;
attribute vec4 aRnd; attribute float aRow; uniform sampler2D tTracks; uniform float uR, uT, uWidth; uniform vec3 uFaceA, uFaceB, uNA, uNB; varying vec4 vA; varying vec3 vCol; varying float vEnd, vIn; uniform float uDeep; ` + RIBBON + /* glsl */`
vec3 P(float i){ vec4 a = texelFetch(tTracks, ivec2(int(i), int(aRow)), 0); vec3 f = a.z < 0.5 ? uFaceA : uFaceB, n = a.z < 0.5 ? uNA : uNB; return f*a.x + vec3(0.0, 0.0, 1.0)*a.y + n*0.006; }
void main(){ float i = position.x; vec3 p = P(i), d = P(min(i + 1.0, 255.0)) - P(max(i - 1.0, 0.0)); float dim; ribbon(p, normalize(d + 1e-7), position.y, uWidth*uR, dim); float r = length(p);
  vCol = r < 0.25 ? vec3(0.55, 0.75, 2.2) : r < 0.713 ? mix(vec3(0.55, 0.85, 2.2), vec3(0.6, 1.7, 1.5), (r - 0.25)/0.463) : mix(vec3(1.6, 1.5, 1.0), vec3(1.9, 1.7, 1.3), smoothstep(0.7, 1.0, r));
  vIn = min(p.z - 0.004, r - uDeep); vEnd = 1.0 - smoothstep(1.02, 1.30, r); float head = fract(uT/26.0 + aRnd.x)*340.0; vA = vec4(position.y, i, head, dim);
  #include <logdepthbuf_vertex>
}`;
const PHOTON_F = /* glsl */`
#include <logdepthbuf_pars_fragment>
uniform float uGain; varying vec4 vA; varying vec3 vCol; varying float vEnd, vIn;
void main(){
  #include <logdepthbuf_fragment>
  float b = vA.z - vA.y; if (b < 0.0 || vIn < 0.0) discard; float tr = exp(-b/26.0)*0.75 + 0.16*exp(-b/120.0) + 2.6*exp(-b*b/2.0), a = max(exp(-vA.x*vA.x*3.0) - 0.05, 0.0)*vA.w*tr*vEnd; gl_FragColor = vec4(vCol*a*uGain*2.2, clamp(a*0.9, 0.0, 0.92)); }`;

export function createPlasma(THREE, { R, AX, toWorld, dot }) {
  const object3D = new THREE.Group(); object3D.name = 'Sun plasma';
  let built = null, sets = null;
  const tex = (d, w, h) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
  const I = (a, n) => new THREE.InstancedBufferAttribute(new Float32Array(a), n), B = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);

  // ---- shared data, made once
  const lines = [], fall = [], info = [];
  for (let v = 0; v < NV; v++) { const rows = traceVariant(v, ROWS); for (let k = 0; k < ROWS; k++) { const r = rows[k % rows.length], f = fallTable(r);
    r.pts.forEach(p => lines.push(p[0], p[1], p[2], Math.max(0, Math.hypot(p[0], p[1], 1 + p[2]) - 1))); f.s.forEach(s => fall.push(s, 0, 0, 1)); info.push([r.len, r.closed ? 1 : 0, Math.max(120, f.time), r.top]); } }
  const tLines = tex(new Float32Array(lines), LINE_N, ROWS * NV), tFall = tex(new Float32Array(fall), LINE_N, ROWS * NV);
  // wind: distance and rotation lag against equal steps of travel time, 1.6 to 18 solar radii
  const windTable = (r0, r1) => { const N = 6000, k = (r1 / r0) ** (1 / N), rs = [r0], ts = [0]; for (let i = 1; i <= N; i++) { const a = rs[i - 1], b = a * k; rs.push(b); ts.push(ts[i - 1] + (b - a) * R / windSpeed((a + b) / 2 * R)); }
    const T = ts[N], d = new Float32Array(512 * 4); let j = 1; for (let i = 0; i < 512; i++) { const q = T * i / 511; while (j < N && ts[j] < q) j++; const f = (q - ts[j - 1]) / (ts[j] - ts[j - 1]); d.set([rs[j - 1] + (rs[j] - rs[j - 1]) * f, q * omega(0.2), 0, 1], i * 4); } return { T, t: tex(d, 512, 1) }; };
  const windNear = windTable(1.6, 18);
  // photon random walks on the cut faces
  const tracks = new Float32Array(TRACKS * TRACK_N * 4);
  for (let k = 0; k < TRACKS; k++) {
    let best = null;
    for (let tr = 0; tr < 60 && !best; tr++) {
      let n = 0; const g = () => rnd(k, tr, n++), a0 = (g() - 0.5) * 2.6, r0 = 0.12 * Math.sqrt(g()); let x = r0 * Math.cos(a0), y = r0 * Math.sin(a0); const P = [[x, y]];
      while (P.length < 205) { const a = g() * TAU, s = 0.052 * (0.5 + g()), q = Math.hypot(x, y) + 0.01; let X = x + Math.cos(a) * s + 0.0016 * x / q; const Y = y + Math.sin(a) * s; if (X < 0.004) X = 0.008 - X; x = X; y = Y; P.push([x, y]); if (Math.hypot(x, y) > 0.713) break; }
      if ((Math.hypot(x, y) > 0.713 && P.length > 90 && Math.abs(y / x) < 2.2) || tr === 59) best = P;
    }
    const [x, y] = best[best.length - 1], r = Math.hypot(x, y), a = Math.atan2(y, x), up = Math.min(26, (TRACK_N - best.length) >> 1);
    for (let i = 1; i <= up; i++) { const u = i / up, rr = r + (1 - r) * u, aa = a + 0.30 * Math.sin(u * 5 + k) * (1 - u) * u; best.push([rr * Math.cos(aa), rr * Math.sin(aa)]); }     // carried up by convection
    for (let i = 1; best.length < TRACK_N; i++) best.push([(1 + i * 0.016) * Math.cos(a), (1 + i * 0.016) * Math.sin(a)]);                                                          // free flight
    best.forEach((p, j) => tracks.set([p[0], p[1], k % 2, 0], (k * TRACK_N + j) * 4));
  }
  const tTracks = tex(tracks, TRACK_N, TRACKS);

  const strip = n => { const p = [], ix = []; for (let i = 0; i < n; i++) { p.push(i, -1, 0, i, 1, 0); if (i < n - 1) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); } const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', B(p, 3)); g.setIndex(ix); return g; };
  const ADD = { transparent: true, depthWrite: false, depthTest: true, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const mk = (vertexShader, fragmentShader, uniforms, mode) => new THREE.ShaderMaterial({ ...ADD, vertexShader, fragmentShader, uniforms, defines: { MODE: mode, TAU_: '6.2831853', GSURF: G_SURF.toFixed(3) } });
  const uPix = { value: 1 }, uSunV = { value: new THREE.Vector3() }, camW = [0, 0, 0], uT = { value: 0 }, uTs = { value: 0 }, uTr = { value: 0 }, val = x => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, { value: v }]));
  const V3 = () => new THREE.Vector3(), V4 = () => new THREE.Vector4();
  const add = (geo, mat, order, points) => { const m = points ? new THREE.Points(geo, mat) : new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; m.matrixAutoUpdate = false; m.visible = false; object3D.add(m); built.push(m); return m; };
  const rnds = (n, ...k) => { const r = []; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) r.push(rnd(i, j, ...k)); return r; };
  // latitude, longitude, length, height, direction of the axis, curvature. First set placed by hand; positions in solar radii and degrees.
  const PROM0 = [[37, -26, 0.36, 0.045, 0.25, 0.10], [-37, 24, 0.40, 0.042, -0.3, -0.12], [30, 86, 0.22, 0.085, 1.1, 0.05], [-31, -88, 0.24, 0.075, 0.9, 0], [58, 40, 0.34, 0.05, 0.1, 0.08], [33, 34, 0.34, 0.045, -0.25, -0.16], [-9, 8, 0.24, 0.035, 0.55, 0.20], [12, 128, 0.26, 0.07, 0.7, 0.1], [-1, 47, 0.20, 0.035, -0.8, -0.14], [48, -78, 0.26, 0.065, 0.5, 0.05], [-50, 100, 0.28, 0.07, -0.4, 0.1], [-24, 178, 0.3, 0.06, 0.3, 0.1]];

  function build(q, mode) {
    built?.forEach(m => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }); built = []; sets = { q, mode };
    const nLine = [100, 170, 220][q], strands = [2, 3, 4][q], nFlow = [160, 500, 1100][q], loopGeo = [], flowGeo = [], zeros = n => B(new Float32Array(n * 3), 3);
    for (let v = 0; v < NV; v++) {
      const g = strip(LINE_N), r = [], f = [], w = []; for (let k = 0; k < nLine; k++) for (let s = 0; s < strands; s++) { r.push(rnd(v, k, s, 1), rnd(v, k, s, 2), rnd(v, k, s, 3), rnd(v, k, s, 4)); f.push(...info[v * ROWS + k]); w.push(k); }
      g.setAttribute('aRnd', I(r, 4)); g.setAttribute('aInfo', I(f, 4)); g.setAttribute('aRow', I(w, 1)); g.instanceCount = w.length; loopGeo.push(g);
      const h = new THREE.BufferGeometry(), f2 = [], w2 = []; for (let k = 0; k < nFlow; k++) { const row = Math.floor(rnd(v, k, 7) * nLine); f2.push(...info[v * ROWS + row]); w2.push(row); }
      h.setAttribute('position', zeros(nFlow)); h.setAttribute('aRnd', B(rnds(nFlow, v), 4)); h.setAttribute('aInfo', B(f2, 4)); h.setAttribute('aRow', B(w2, 1)); flowGeo.push(h);
    }
    const U = x => ({ uPix, uSunV, uT, uTs, ...val({ uR: R, ...x }) }), eight = f => Array.from({ length: 8 }, f);
    sets.loops = eight(() => add(loopGeo[0], mk(LOOP_V, LOOP_F, U({ tLines, uRow0: 0, uWidth: 0.00048, uGain: 1, uEnv: 1 }), mode), 11)); sets.loopGeo = loopGeo;
    sets.flow = eight(() => add(flowGeo[0], mk(FLOW_V, PT_F, U({ tLines, tFall, uRow0: 0, uEnv: 1, uCol: V4(), uRain: V4() }), mode), 12, true)); sets.flowGeo = flowGeo;
    { const nl = [2, 3, 5][q], g = new THREE.BufferGeometry(), pp = [], ix = [], NU = 72, NW = 10; for (let k = 0; k < nl; k++) for (let i = 0; i <= NU; i++) for (let j = 0; j <= NW; j++) { const b = k * (NU + 1) * (NW + 1) + i * (NW + 1) + j; pp.push(i / NU, j / NW, k / (nl - 1) * 2 - 1); if (i < NU && j < NW) ix.push(b, b + 1, b + NW + 1, b + 1, b + NW + 2, b + NW + 1); }
      g.setAttribute('position', B(pp, 3)); g.setIndex(ix); sets.promK = 1.3 / Math.sqrt(nl); sets.prom = PROM0.map(() => add(g, mk(PROM_V, PROM_F, U({ uShape: V4(), uSeed: 0, uCamL: V3(), tNoise: null, uGain: 1, uEnv: 1 }), mode), 10)); }
    { const n = [90, 200, 380][q], g = strip(LINE_N); g.setAttribute('aRnd', I(rnds(n, 31), 4)); g.instanceCount = n; sets.ropeN = n; sets.rope = add(g, mk(ROPE_V, ROPE_F, U({ uH: 0.05, uWidth: 0.0006, uTwist: 1.6, uOpen: 0, uTint: V3() }), mode), 11); }
    { const n = [200, 600, 1500][q], g = new THREE.BufferGeometry(); g.setAttribute('position', zeros(n)); g.setAttribute('aRnd', B(rnds(n, 41), 4)); sets.ejecta = add(g, mk(EJECTA_V, PT_F, U({ uSince: 0, uEnv: 1, uCol: V4() }), mode), 12, true); }
    sets.wind = [windNear].map((w, j) => { const n = [2500, 6000, 14000][q], g = strip(2), s = [], SRC = 72; for (let k = 0; k < n; k++) { const c = Math.floor(rnd(k, j, 51) * SRC), wide = rnd(k, j, 59) < 0.35 ? 0.5 : 0.09; s.push(c * 2.39996 + wide * (rnd(k, j, 56) + rnd(k, j, 57) - 1), Math.asin(1.9 * (rnd(c, 55) - 0.5)) + wide * (rnd(k, j, 58) + rnd(k, j, 60) - 1)); }
      g.setAttribute('aRnd', I(rnds(n, 52, j), 4)); g.setAttribute('aSrc', I(s, 2)); g.instanceCount = n; return add(g, mk(WIND_V, WIND_F, U({ tWind: w.t, uPhase: 0, uRot: 0, uAmt: 1, uCamS: V3(), uView: new THREE.Matrix3(), uCol: V4() }), mode), 13); });
    { const n = [16, 28, 40][q], g = strip(TRACK_N); g.setAttribute('aRnd', I(rnds(n, 61), 4)); g.setAttribute('aRow', I(Array.from({ length: n }, (_, k) => k), 1)); g.instanceCount = n;
      sets.photon = add(g, mk(PHOTON_V, PHOTON_F, { uPix, uT: uTr, ...val({ uR: R, uWidth: 0.0030, uGain: 1, tTracks, uFaceA: V3(), uFaceB: V3(), uNA: V3(), uNB: V3(), uDeep: 1 }) }, mode), 14); }
    built.forEach(m => { m.onBeforeRender = (r, s, camera) => { const rt = r.getRenderTarget(), u = m.material.uniforms; uPix.value = 2 / camera.projectionMatrix.elements[5] / (rt ? rt.height : r.domElement.height); const e = camera.matrixWorldInverse.elements; uSunV.value.set(...[0, 1, 2].map(i => -(e[i] * camW[0] + e[i + 4] * camW[1] + e[i + 8] * camW[2]) / R));
      if (u.uView) { const M = [AX.X, AX.Y, AX.Z].map(a => [0, 1, 2].map(i => e[i] * a[0] + e[i + 4] * a[1] + e[i + 8] * a[2])); u.uView.value.set(M[0][0], M[1][0], M[2][0], M[0][1], M[1][1], M[2][1], M[0][2], M[1][2], M[2][2]); } m.material.uniformsNeedUpdate = true; }; });
  }

  // local frame (x, y, up) at direction c on the Sun, as a matrix relative to the camera, in metres
  const place = (mesh, c, ex, ey, cam, k = 1) => { const X = toWorld(ex), Y = toWorld(ey), Z = toWorld(c); mesh.matrix.set(...[0, 1, 2].flatMap(i => [X[i] * R * k, Y[i] * R * k, Z[i] * R * k, Z[i] * R - cam[i]]), 0, 0, 0, 1); mesh.matrixWorldNeedsUpdate = true; return [X, Y, Z]; };
  const basis = (lat, lon, ang) => { const cl = Math.cos(lat), sl = Math.sin(lat), c = [cl * Math.cos(lon), cl * Math.sin(lon), sl], e = [-Math.sin(lon), Math.cos(lon), 0], n = [-sl * Math.cos(lon), -sl * Math.sin(lon), cl], ca = Math.cos(ang), sa = Math.sin(ang); return [c, e.map((v, i) => v * ca + n[i] * sa), n.map((v, i) => v * ca - e[i] * sa)]; };
  const CYCLE = 43200, SITE = basis(0.36, 1.32, 0.9), state = { erupting: false, eruptionHeight: 0, eruptionSpeed: 0 };
  // Height (solar radii) and speed (m/s) of the erupting arch: hours at rest, a slow rise, then 120 m/s2 up to 600 km/s
  function eruption(t) {
    const u = mod(t + CYCLE * 0.62, CYCLE), t1 = 0.60 * CYCLE, h0 = 0.045; if (u < t1) return { H: h0 * (0.35 + 0.65 * ss(0, 0.2 * CYCLE, u)), v: 0, since: -1, fade: ss(0, 0.12 * CYCLE, u) };
    const s = u - t1, a = 120, vm = 6e5, ta = vm / a, d = s < ta ? 0.5 * a * s * s : 0.5 * a * ta * ta + vm * (s - ta), H = h0 + 0.02 * Math.min(1, s / 3000) + d / R;
    return { H, v: Math.min(vm, a * s), since: s, fade: (1 - ss(7, 14, H)) * (1 - ss(0.985 * CYCLE, CYCLE, u)) };
  }

  function update(ctx, o, { mode, q, regions, cam, cutPhi, cut, deep = 1, S, noise }) {
    if (!sets || sets.q !== q) build(q, mode);
    if (sets.mode !== mode) { sets.mode = mode; built.forEach(m => { m.material.defines.MODE = mode; m.material.needsUpdate = true; }); }
    for (let i = 0; i < 3; i++) camW[i] = cam[i];
    uT.value = mod(S.plasma, 1e5) / 60; uTs.value = mod(S.plasma, 1e5); uTr.value = mod(S.real, 26000);
    const d = Math.hypot(...cam), cu = [dot(AX.X, cam) / d, dot(AX.Y, cam) / d, dot(AX.Z, cam) / d], horizon = R / d, loops = o.loops, base = mode === 0 ? o.coronaGain : o.sunGain;
    const seen = (c, m) => dot(c, cu) > horizon - m, inCut = c => cut > 0 && deep < 0.985 && c[2] > -0.12 && Math.cos(Math.atan2(c[1], c[0]) - cutPhi) > Math.cos(cut + 0.16), on = loops > 0 && base > 0;
    const lg = [0.28, 0, 0.85, 0.15][mode];
    for (let i = 0; i < 8; i++) {
      const g = regions[i], m = sets.loops[i], f = sets.flow[i], vis = on && !!g && g.env > 0.01 && seen(g.c, 0.42) && !inCut(g.c); m.visible = vis && lg > 0; f.visible = vis; if (!vis) continue;
      for (const k of [m, f]) { place(k, g.c, g.ex, g.ey, cam, g.size); k.material.uniforms.uRow0.value = g.variant * ROWS; k.material.uniforms.uEnv.value = g.env * loops; }
      m.geometry = sets.loopGeo[g.variant]; f.geometry = sets.flowGeo[g.variant]; m.material.uniforms.uGain.value = base * lg;
      const P = f.material.uniforms, set = (a, b) => { P.uCol.value.set(a[0], a[1], a[2], a[3] * base); P.uRain.value.set(b[0], b[1], b[2], b[3] * base); };
      if (mode === 0) set([1, 0.95, 0.85, 1.2], [1, 0.25, 0.32, 2.2]); else if (mode === 1) set([1, 0.3, 0.05, 0], [1, 0.24, 0.04, 1.1]); else if (mode === 2) set([1, 0.7, 0.3, 1.7], [1, 0.5, 0.1, 0.5]); else set([1, 0.2, 0.03, 0.5], [1, 0.32, 0.06, 2.6]);
    }
    // prominences and filaments
    sets.prom.forEach((m, i) => {
      const Pd = (26 + 3 * i) * DAY, off = Pd * (0.2 + 0.05 * i), e = Math.floor((S.ts + off) / Pd), age = S.ts + off - e * Pd, u = age / Pd; let [la, lo, L, H, an, bend] = PROM0[i]; la *= D2R; lo *= D2R;
      if (e !== 0) { la = (rnd(i, e, 71) < 0.5 ? -1 : 1) * (0.30 + 0.70 * rnd(i, e, 72)); lo = rnd(i, e, 73) * TAU; L = 0.18 + 0.2 * rnd(i, e, 74); H = 0.04 + 0.045 * rnd(i, e, 75); an = 1.2 * (rnd(i, e, 76) - 0.5); bend = 0.3 * (rnd(i, e, 77) - 0.5); }
      const w = omega(Math.sin(la)); lo += (w * (e === 0 ? age - off : age)) % TAU; const [c, ex, ey] = basis(la, lo, an), env = Math.min(1, u / 0.08) * Math.min(1, (1 - u) / 0.12);
      m.visible = on && env > 0.01 && seen(c, 0.40) && !inCut(c); if (!m.visible) return; const [X, Y, Z] = place(m, c, ex, ey, cam), r = [0, 1, 2].map(k => (cam[k] - Z[k] * R) / R), P = m.material.uniforms;
      P.uCamL.value.set(dot(r, X), dot(r, Y), dot(r, Z)); P.uShape.value.set(L*1.1, H, 0.010, bend); P.uSeed.value = i * 7.1 + mod(e, 50) * 3.3; P.tNoise.value = noise; P.uGain.value = base; P.uEnv.value = env * loops * sets.promK; });
    { // eruption
      const E = eruption(S.erupt), show = on && seen(SITE[0], 0.2 + Math.min(1, E.H)) && !inCut(SITE[0]) && E.fade > 0.01, r = sets.rope, P = r.material.uniforms, near = Math.min(1, 0.35 / E.H + 0.02);
      Object.assign(state, { erupting: E.since >= 0 && E.H < 14, eruptionHeight: E.H, eruptionSpeed: E.v }); r.visible = show; sets.ejecta.visible = show && E.since > 0 && E.since < 3600;
      if (show) { place(r, ...SITE, cam); place(sets.ejecta, ...SITE, cam); P.uH.value = E.H; P.uOpen.value = ss(0.12, 0.9, E.H); const t = [[1, 0.42, 0.42], [1, 0.22, 0.035], [1, 0.5, 0.1], [1, 0.22, 0.03]][mode];
        P.uTint.value.set(...t).multiplyScalar(E.fade * loops * base * [0.75 * near ** 0.7, 0.34 * near * near, 0.16 * near, 0.55 * near][mode] * Math.sqrt(200 / sets.ropeN));
        const J = sets.ejecta.material.uniforms; J.uSince.value = E.since; J.uEnv.value = loops * base; J.uCol.value.set(...t, [1.6, 0.8, 0.3, 1.6][mode]); } }
    // wind
    sets.wind.forEach((m, j) => { const w = windNear, a = o.wind * (1 - ss(40, 90, d / R)); m.visible = a > 0.005; if (!m.visible) return; const P = m.material.uniforms;
      P.uPhase.value = mod(S.wind, w.T) / w.T; P.uRot.value = mod(S.wind * omega(0.2), TAU); P.uAmt.value = a; P.uCamS.value.set(...cu).multiplyScalar(d / R); P.uCol.value.set(0.62, 0.80, 1.0, 0.10 * Math.max(0.15, Math.min(1.5, mode === 0 ? o.coronaGain : 0.8))); });
    { // photons
      const m = sets.photon; m.visible = cut > 0 && deep < 0.72 && o.photons > 0; if (m.visible) { m.matrix.set(...[0, 1, 2].flatMap(i => [AX.X[i] * R, AX.Y[i] * R, AX.Z[i] * R, -cam[i]]), 0, 0, 0, 1); m.matrixWorldNeedsUpdate = true;
        const A = cutPhi + cut, Bb = cutPhi - cut, P = m.material.uniforms; P.uFaceA.value.set(Math.cos(A), Math.sin(A), 0); P.uFaceB.value.set(Math.cos(Bb), Math.sin(Bb), 0); P.uNA.value.set(Math.sin(A), -Math.cos(A), 0); P.uNB.value.set(-Math.sin(Bb), Math.cos(Bb), 0); P.uDeep.value = deep; P.uGain.value = o.photons * o.sunGain * Math.min(1, (0.72 - deep) / 0.2); } }
  }
  return { object3D, update, state, dispose() { built?.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); [tLines, tFall, tTracks, windNear.t].forEach(t => t.dispose()); } };
}
