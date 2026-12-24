// Textures for the Sun, painted once on the GPU at start. No image files.
//  gran   : granulation, 32,000 km tile, layers are moments 90 s apart in a repeating loop
//  chromo : quiet chromosphere and corona, 240,000 km tile
//  spots  : sunspot groups, 120,000 x 60,000 km, R temperature, G coverage
//  field  : surroundings of a spot group, 300,000 km square: fibrils, plage, coverage, hot moss
//  cube   : smooth noise over all directions, for large structure and the corona
import { VARIANTS } from './sun-field.js';
import { loops } from './loops.js';

export const GRAN_TILE = 32e6, CHROMO_TILE = 240e6, SPOT_W = 120e6, SPOT_H = 60e6, FIELD_W = 300e6, GRAN_DT = 90;

const COMMON = /* glsl */`
precision highp float; precision highp int;
uniform int ZERO;   // always 0, see earth.js: keeps the loops short to translate
varying vec2 vUv;
uint h1(uvec3 v){ v = v*1664525u + 1013904223u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; v ^= v >> 16u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; return v.x ^ v.z; }
uvec3 h3u(uvec3 v){ v = v*1664525u + 1013904223u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; v ^= v >> 16u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; return v; }
vec3 hash3(ivec3 c){ return vec3(h3u(uvec3(c + 4096)))/4294967295.0; }
float hash1(ivec3 c){ return float(h1(uvec3(c + 4096)))/4294967295.0; }
ivec3 wrap(ivec3 c, ivec3 m){ return ((c % m) + m) % m; }
float sq(float x){ return x*x; }
float vnoise(vec3 p, ivec3 per){ vec3 i = floor(p), f = p - i; f = f*f*f*(f*(f*6.0-15.0)+10.0); ivec3 c = ivec3(i); float r = 0.0;
  for (int k = 0; k < 8 + ZERO; k++){ ivec3 o = ivec3(k & 1, (k >> 1) & 1, k >> 2); vec3 w = mix(1.0 - f, f, vec3(o)); r += w.x*w.y*w.z*hash1(wrap(c + o, per)); } return r; }
float fbm(vec3 p, ivec3 per, int oct){ float s = 0.0, a = 0.5, n = 0.0; for (int i = 0; i < oct + ZERO; i++){ s += a*vnoise(p, per); n += a; a *= 0.5; p *= 2.0; p.z += 3.0; per *= 2; } return s/n; }
`;

// Cells from a weighted 3D Voronoi pattern cut by a moving plane: they appear, grow, split and die.
// The weights make sizes uneven and the borders curved.
const GRAN = COMMON + /* glsl */`
uniform float uLayer, uLayers;
// x: how far inside the cell (0 on the border), y: cell random, z: distance to the cell centre, w: second random
vec4 cells(vec2 p, float z, ivec3 per, float kz, float uneven){
  vec3 q = vec3(p, z), ip = floor(q), f = q - ip; ivec3 c = ivec3(ip); float d1 = 1e9, d2 = 1e9, l1 = 0.0; ivec3 m = ivec3(0);
  for (int k = -1; k <= 1 + ZERO; k++) for (int j = -1; j <= 1 + ZERO; j++) for (int i = -1; i <= 1 + ZERO; i++){ ivec3 o = ivec3(i,j,k), cc = wrap(c + o, per); vec3 h = hash3(cc);
    vec3 r = (vec3(o) + 0.08 + 0.84*h - f)*vec3(1.0, 1.0, kz); float l = length(r), d = l - uneven*fract(h.x*7.31 + h.y*3.17 + h.z*5.77); if (d < d1){ d2 = d1; d1 = d; l1 = l; m = cc; } else d2 = min(d2, d); }
  vec3 h = hash3(m + 77); return vec4((d2 - d1)*0.5, h.x, l1, h.y); }
void main(){
  vec2 p = vUv*32.0; float z = uLayer/uLayers*3.0; ivec3 P = ivec3(32, 32, 3);
  vec2 w = vec2(vnoise(vec3(p*1.25, z*2.0), ivec3(40,40,6)), vnoise(vec3(p*1.25 + 7.3, z*2.0 + 1.0), ivec3(40,40,6))) - 0.5;
  vec2 w2 = vec2(vnoise(vec3(p*4.0, z*3.0), ivec3(128,128,9)), vnoise(vec3(p*4.0 + 3.1, z*3.0), ivec3(128,128,9))) - 0.5;
  vec2 w3 = vec2(vnoise(vec3(p*9.0, z*3.0), ivec3(288,288,9)), vnoise(vec3(p*9.0 + 4.7, z*3.0), ivec3(288,288,9))) - 0.5;
  vec2 q = p + w*0.66 + w2*0.34 + w3*0.09;
  vec4 a = cells(q, z, P, 0.75, 0.42), b = cells(q*2.0 + 9.0, z*2.0, ivec3(64, 64, 6), 0.7, 0.3);
  float mott = fbm(vec3(p*3.0, z*3.0), ivec3(96,96,9), 4) - 0.5, meso = vnoise(vec3(p*0.1875, z), ivec3(6,6,3))*0.6 + vnoise(vec3(p*0.375 + 5.0, z), ivec3(12,12,3))*0.4 - 0.5;
  float deep = 0.45 + 0.55*smoothstep(0.30, 0.62, vnoise(vec3(p*1.875 + 2.0, z*2.0), ivec3(60,60,6)));     // some lanes are shallow, so neighbours merge into irregular shapes
  float body = 1.0 - deep*(0.62*exp(-sq(max(a.x, 0.0)/0.060)) + 0.38*exp(-sq(max(a.x, 0.0)/0.17)));     // bright middle, soft shoulders, dark lane
  float g = mix(0.0, 0.70 + 0.10*(a.y - 0.5), body) + 0.20*meso*(0.35 + body);
  float boom = smoothstep(0.80, 0.90, a.w)*body, ang = 0.5 + 0.5*sin(6.0*atan(q.y - floor(q.y) - 0.5, q.x - floor(q.x) - 0.5) + a.y*20.0);
  g -= boom*(0.40*exp(-sq(a.z/0.15)) + 0.12*ang*exp(-sq((a.z - 0.28)/0.12)));    // exploding granules: dark centre, broken ring
  g -= (1.0 - boom)*body*0.13*(1.0 - smoothstep(0.0, 0.07, b.x))*smoothstep(0.15, 0.32, a.x)*smoothstep(0.35, 0.8, a.y);
  g += (0.10 + 0.20*body)*mott*1.6;
  float net = smoothstep(0.50, 0.72, vnoise(vec3(p*0.5, z), ivec3(16,16,3)));     // magnetic bright points sit in the dark lanes
  float bp = exp(-sq(a.x/0.045))*smoothstep(0.62, 0.84, vnoise(vec3(p*6.0, z*2.0), ivec3(192,192,6)));
  gl_FragColor = vec4(clamp(g, 0.0, 1.0), bp*(0.35 + 0.65*net), 0.0, 1.0);
}`;

// Chromosphere tile in two passes. First: supergranule network and a smooth potential. Second: threads along both.
const CHROMO_A = COMMON + /* glsl */`
const ivec3 P = ivec3(8, 8, 1);
vec2 warp(vec2 p){ return p + 0.55*(vec2(fbm(vec3(p*2.0, 0.0), ivec3(16,16,64), 3), fbm(vec3(p*2.0, 5.0), ivec3(16,16,64), 3)) - 0.5); }
void main(){ vec2 p = warp(vUv*8.0), ip = floor(p), f = p - ip; ivec3 c = ivec3(ip, 0); float d1 = 1e9, d2 = 1e9, d3 = 1e9;
  for (int j = -2; j <= 2 + ZERO; j++) for (int i = -2; i <= 2 + ZERO; i++){ ivec3 o = ivec3(i,j,0); vec3 h = hash3(wrap(c + o, P)); float d = length(vec2(o.xy) + 0.1 + 0.8*h.xy - f) - 0.25*h.z; if (d < d1){ d3 = d2; d2 = d1; d1 = d; } else if (d < d2){ d3 = d2; d2 = d; } else d3 = min(d3, d); }
  float ex = d2 - d1, ey = d3 - d1; gl_FragColor = vec4(0.55*exp(-ex*ex/0.012) + 0.70*exp(-ey*ey/0.040), exp(-ex*ex/0.06), fbm(vec3(vUv*8.0*1.5, 6.0), ivec3(12,12,64), 3), 1.0); }`;
const CHROMO_B = COMMON + /* glsl */`
uniform sampler2D tA; const float E = 0.004;
vec2 grad(vec2 u, int k){ return vec2(textureLod(tA, u + vec2(E,0), 0.0)[k] - textureLod(tA, u - vec2(E,0), 0.0)[k], textureLod(tA, u + vec2(0,E), 0.0)[k] - textureLod(tA, u - vec2(0,E), 0.0)[k]); }
void main(){
  vec2 p = vUv*8.0, h = vec2(vnoise(vec3(p*3.0, 2.0), ivec3(24,24,64)), vnoise(vec3(p*3.0, 9.0), ivec3(24,24,64))) - 0.5; vec4 A = textureLod(tA, vUv, 0.0); float lic = 0.0, w1 = 0.0, arc = 0.0;
  for (int s = 0; s < 2 + ZERO; s++){ float sg = s == 0 ? 1.0 : -1.0; vec2 q = vUv, r = vUv, lg = vec2(0.0);
    for (int i = 0; i < 13 + ZERO; i++){ float w = exp(-float(i*i)/55.0); w1 += w;
      vec2 g = normalize(grad(q, 0) + 0.03*h + 1e-6)*sg; if (i > 0 && dot(g, lg) < 0.0) g = -g; lg = g; lic += w*vnoise(vec3(q*336.0, 0.0), ivec3(336,336,64)); q += g*0.0015;
      vec2 c = grad(r, 2); c = normalize(vec2(-c.y, c.x) + 0.004*h + 1e-6)*sg; arc += w*vnoise(vec3(r*176.0, 3.0), ivec3(176,176,64)); r += c*0.0021; } }
  lic = (lic/w1 - 0.5)*3.4; arc = (arc/w1 - 0.5)*3.0;
  float patchy = fbm(vec3(p*3.0, 1.0), ivec3(24,24,64), 4), fine = fbm(vec3(p*14.0, 2.0), ivec3(112,112,64), 3), big = fbm(vec3(p*0.75, 8.0), ivec3(6,6,64), 3);
  float N = A.x*smoothstep(0.30, 0.64, patchy)*1.2, soft = A.y*smoothstep(0.25, 0.7, patchy);
  float ha = 0.47 + lic*(0.30 + 0.70*smoothstep(0.03, 0.35, A.x)) + 0.40*N*smoothstep(0.35, 0.7, fine) - 0.17*smoothstep(0.04, 0.28, A.x)*(1.0 - N) + 0.46*(fine - 0.5) + 0.16*(patchy - 0.5) + 0.08*(big - 0.5);
  float he = 0.27 + 0.30*N + 0.26*soft + 0.30*arc*(0.45 + soft) + 0.36*(fine - 0.5) + 0.24*(patchy - 0.5) + 0.20*(big - 0.5);
  float co = 0.42 + 0.32*arc*(0.5 + patchy) + 0.70*(patchy - 0.5) + 0.35*(fine - 0.5) + 0.20*soft + 0.55*(big - 0.5);
  gl_FragColor = vec4(ha, he, co, vnoise(vec3(p*56.0, 4.0), ivec3(448,448,64)));
}`;

const spotGlsl = v => { const s = v.spots; return `const int NS = ${s.length}; const vec4 SP[NS] = vec4[NS](${s.map(a => `vec4(${a.map(x => x.toFixed(3)).join(',')})`).join(',')});\n`; };

const SPOT = v => COMMON + spotGlsl(v) + /* glsl */`
uniform float uSeed;
float N(vec2 p, float z){ return vnoise(vec3(p + 700.0, z + uSeed*17.0), ivec3(4096)); }
float F(vec2 p, float z){ return fbm(vec3(p + 700.0, z + uSeed*17.0), ivec3(4096), 4); }
// x: smooth normalised distance (1 at the outer penumbra edge), y: umbra share, zw: outward direction
vec4 spot(vec2 p){ float d = 9.0, W = 0.0, u = 0.0; vec2 g = vec2(0.0);
  for (int i = 0; i < NS + ZERO; i++){ vec2 r = p - SP[i].xy; float l = length(r), rp = max(SP[i].w, SP[i].z*1.12), a = l/rp, w = exp(-7.0*min(a, 8.0));
    d = min(d, 9.0); W += w; u += w*(SP[i].z/rp); g += w*r/(l + 0.05); }
  return vec4(-log(W + 1e-24)/7.0, u/max(W, 1e-30), g/(length(g) + 1e-5)); }
vec2 bend(vec2 p){ return p + 8.0*(vec2(F(p*0.075, 0.0), F(p*0.075, 5.0)) - 0.5) + 2.6*(vec2(F(p*0.35, 1.0), F(p*0.35, 6.0)) - 0.5); }
void main(){
  vec2 p = (vUv - 0.5)*vec2(120.0, 60.0); vec4 s = spot(bend(p));
  if (s.x > 1.9){ gl_FragColor = vec4(0.75, 0.0, 0.0, 1.0); return; }
  float pen = smoothstep(0.86, 0.72, s.y);                                 // pores have no penumbra
  float lic = 0.0, wsum = 0.0, fat = 0.0;
  vec2 bnd = bend(p) - p; float tw = 0.5*(F(p*0.05, 3.0) - 0.5);
  for (int k = 0; k < 2 + ZERO; k++){ vec2 q = p; for (int i = 0; i < 14 + ZERO; i++){ vec2 g = spot(q + bnd).zw; g = vec2(g.x - tw*g.y, g.y + tw*g.x);
      float w = exp(-float(i*i)/80.0); lic += w*N(q*7.5, 11.0); fat += w*N(q*2.2, 14.0); wsum += w; q += g*(k == 0 ? 0.215 : -0.215); } }
  lic = clamp((lic/wsum - 0.5)*4.2, -1.0, 1.0); fat = clamp((fat/wsum - 0.5)*3.2, -1.0, 1.0);
  float rag = lic*0.6 + fat*0.7;
  float outer = mix(1.0, 1.0 + 0.13*rag, pen), inner = s.y*(1.0 - 0.13*rag*pen);
  float cover = 1.0 - smoothstep(outer - 0.035, outer + 0.03, s.x + (1.0 - pen)*0.22*(F(p*1.6, 8.0) - 0.5));
  float umb = 1.0 - smoothstep(inner - 0.05, inner + 0.045, s.x);
  float rel = clamp((s.x - inner)/max(outer - inner, 0.05), 0.0, 1.0);
  float Tp = 5330.0 + 400.0*lic + 230.0*fat + 150.0*rel - 170.0*exp(-rel*8.0) + 330.0*exp(-rel*rel*12.0)*smoothstep(0.1, 0.8, lic);
  float deep = smoothstep(0.0, 0.9, 1.0 - s.x/max(inner, 0.02));
  float dots = smoothstep(0.70, 0.88, N(p*3.6, 21.0))*smoothstep(0.35, 0.7, N(p*0.5, 24.0));
  float Tu = 4330.0 - 560.0*deep + 260.0*(F(p*1.1, 19.0) - 0.5) + 620.0*dots*(1.0 - 0.55*deep);
  ${v.bridge ? `vec2 b = p - vec2(${v.bridge[0].toFixed(2)}, ${v.bridge[1].toFixed(2)}); float an = ${v.bridge[2].toFixed(3)}; b = mat2(cos(an), -sin(an), sin(an), cos(an))*b; b.y += 2.2*(F(vec2(b.x*0.22, 1.0), 31.0) - 0.5);
  float br = (1.0 - smoothstep(0.25, 0.75, abs(b.y) + 0.25*(N(b*2.4, 33.0) - 0.5)))*smoothstep(${v.bridge[3].toFixed(1)}, ${(v.bridge[3] * 0.75).toFixed(1)}, abs(b.x)); Tu = mix(Tu, 5250.0 + 700.0*(N(b*2.8, 35.0) - 0.5) - 500.0*exp(-b.y*b.y*60.0), br);` : ''}
  float T = mix(mix(4700.0, Tp, pen), Tu, umb);
  gl_FragColor = vec4((T - 3000.0)/4000.0, cover, 0.0, 1.0);
}`;

const FIELD = v => COMMON + spotGlsl(v) + /* glsl */`
const int NQ = ${v.charges.length}; const vec4 Q[NQ] = vec4[NQ](${v.charges.map(a => `vec4(${a.map(x => x.toFixed(3)).join(',')})`).join(',')});
uniform float uSeed;
float N(vec2 p, float z){ return vnoise(vec3(p + 900.0, z + uSeed*17.0), ivec3(4096)); }
float F(vec2 p, float z, int o){ return fbm(vec3(p + 900.0, z + uSeed*17.0), ivec3(4096), o); }
vec3 B(vec2 p){ vec3 b = vec3(0.0); for (int i = 0; i < NQ + ZERO; i++){ vec3 r = vec3(p - Q[i].xy, Q[i].w); float l2 = dot(r, r) + 4.0; b += Q[i].z*r/(l2*sqrt(l2)); } return b; }
void main(){
  vec2 p = (vUv - 0.5)*300.0; vec3 b0 = B(p); vec2 nb = 0.0007*(vec2(F(p*0.05, 1.0, 3), F(p*0.05, 4.0, 3)) - 0.5); float lic = 0.0, fat = 0.0, wsum = 0.0;
  for (int k = 0; k < 2 + ZERO; k++){ vec2 q = p, last = vec2(0.0); for (int i = 0; i < 16 + ZERO; i++){ vec2 g = B(q).xy + nb; float a = 0.42; g = mat2(cos(a), sin(a), -sin(a), cos(a))*g; g /= length(g) + 1e-7;
      if (k == 1) g = -g; if (i > 0 && dot(g, last) < 0.0) g = -g; last = g; float w = exp(-float(i*i)/100.0); lic += w*N(q*1.25, 7.0); fat += w*N(q*0.45, 9.0); wsum += w; q += g*1.0; } }
  lic = (lic/wsum - 0.5)*4.4; fat = (fat/wsum - 0.5)*3.0;
  float ds = 9.0; for (int i = 0; i < NS + ZERO; i++) ds = min(ds, length(p - SP[i].xy)/max(SP[i].w, SP[i].z));
  float str = 0.0; for (int i = 0; i < NQ + ZERO; i++){ vec2 r = p - Q[i].xy*vec2(1.12, 1.25); str += (Q[i].z < 0.0 ? 1.5 : 1.0)*sqrt(abs(Q[i].z))*exp(-dot(r, r)/(2.0*sq(23.0))); } str = smoothstep(0.10, 0.95, str);
  float web = smoothstep(0.38, 0.66, F(p*0.085, 12.0, 5) + 0.14*str - 0.04)*(0.35 + 0.65*smoothstep(0.30, 0.68, F(p*0.42, 15.0, 4)));
  float plage = str*web*smoothstep(0.95, 1.35, ds);
  float r = length(p)/150.0, fade = 1.0 - smoothstep(0.45, 0.97, r + 0.35*(F(p*0.02, 18.0, 3) - 0.5));
  float moss = str*smoothstep(0.3, 0.7, F(p*0.16, 21.0, 4))*(0.65 + 0.5*fat);
  gl_FragColor = vec4(0.45 + 0.42*lic + 0.30*fat, plage, fade, clamp(moss, 0.0, 1.0));
}`;

const CUBE = COMMON + /* glsl */`
uniform mat3 uFace;
float N(vec3 p){ return vnoise(p + 300.0, ivec3(4096)); }
float F(vec3 p, int o){ return fbm(p + 300.0, ivec3(4096), o); }
void main(){ vec3 d = normalize(uFace*vec3(vUv*2.0 - 1.0, 1.0));
  float lo = F(d*1.7, 4), mid = F(d*6.0 + 40.0, 4);
  float ridge = 1.0 - abs(2.0*F(d*11.0 + 80.0 + 1.5*(lo - 0.5), 3) - 1.0)*2.4;
  gl_FragColor = vec4(clamp((lo - 0.5)*1.9 + 0.5, 0.0, 1.0), clamp((mid - 0.5)*1.9 + 0.5, 0.0, 1.0), clamp(ridge, 0.0, 1.0), clamp((F(d*26.0 + 120.0, 2) - 0.5)*1.8 + 0.5, 0.0, 1.0));
}`;

/** Generator: each next() paints one texture layer, so the page can breathe between steps. Returns the textures. */
export function* bakeSteps(THREE, renderer, quality) {
  // All programs are sent to the graphics driver at once, so that it can translate them side by side.
  const scene = new THREE.Scene(), cam = new THREE.Camera();
  const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new THREE.Mesh(tri); mesh.frustumCulled = false; scene.add(mesh);
  const mk = (frag, uniforms = {}) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, uniforms,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy*0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: loops(frag) });
  const aniso = Math.min(renderer.capabilities.getMaxAnisotropy(), quality ? 8 : 4), Rep = THREE.RepeatWrapping, Cl = THREE.ClampToEdgeWrapping;
  const opt = (format, wrap) => ({ format, type: THREE.UnsignedByteType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: wrap, wrapT: wrap, depthBuffer: false, generateMipmaps: false, anisotropy: aniso });
  const arr = (w, h, n, format, wrap) => { const t = new THREE.WebGLArrayRenderTarget(w, h, n, opt(format, wrap)); Object.assign(t.texture, opt(format, wrap)); return t; };
  const draw = (rt, layer, mat, last) => {
    const keep = [renderer.getRenderTarget(), renderer.getActiveCubeFace(), renderer.getActiveMipmapLevel(), renderer.autoClear, renderer.toneMapping, renderer.xr?.enabled];
    renderer.autoClear = false; renderer.toneMapping = THREE.NoToneMapping; if (renderer.xr) renderer.xr.enabled = false;
    rt.texture.generateMipmaps = last; mesh.material = mat; renderer.setRenderTarget(rt, layer); renderer.render(scene, cam);
    renderer.setRenderTarget(keep[0], keep[1], keep[2]); renderer.autoClear = keep[3]; renderer.toneMapping = keep[4]; if (renderer.xr) renderer.xr.enabled = keep[5]; };
  const out = { targets: [], quality }, done = (name, rt) => { out[name] = rt.texture; out.targets.push(rt); };
  const L = quality ? 16 : 8, NV = VARIANTS.length; let n = 0; const total = L + 2 + 2 * NV + 1, tick = () => 0.3 + 0.7 * ++n / total;

  const M = { cube: mk(CUBE, { uFace: { value: new THREE.Matrix3() } }), a: mk(CHROMO_A), b: mk(CHROMO_B, { tA: { value: null } }), spot: VARIANTS.map((v, i) => mk(SPOT(v), { uSeed: { value: i } })), field: VARIANTS.map((v, i) => mk(FIELD(v), { uSeed: { value: i } })), gran: mk(GRAN, { uLayer: { value: 0 }, uLayers: { value: L } }) };
  { const all = Object.values(M).flat(), rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), keep = [renderer.getRenderTarget(), renderer.toneMapping], more = all.map(m => { const x = new THREE.Mesh(tri, m); x.frustumCulled = false; return x; }); mesh.visible = false; scene.add(...more); renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(rt); renderer.compile(scene, cam); renderer.setRenderTarget(keep[0]); renderer.toneMapping = keep[1]; scene.remove(...more); mesh.visible = true; rt.dispose();
    const done = () => all.filter(m => renderer.properties.get(m).currentProgram?.isReady() ?? true).length; for (let k = 0, d; (d = done()) < all.length && k < 4000; k++) yield 0.3 * d / all.length; }

  { const s = quality ? 256 : 128, rt = new THREE.WebGLCubeRenderTarget(s, opt(THREE.RGBAFormat, Cl)), m = M.cube;
    const F = [[0, 0, -1, 0, -1, 0, 1, 0, 0], [0, 0, 1, 0, -1, 0, -1, 0, 0], [1, 0, 0, 0, 0, 1, 0, 1, 0], [1, 0, 0, 0, 0, -1, 0, -1, 0], [1, 0, 0, 0, -1, 0, 0, 0, 1], [-1, 0, 0, 0, -1, 0, 0, 0, -1]];
    for (let i = 0; i < 6; i++) { m.uniforms.uFace.value.fromArray(F[i]); draw(rt, i, m, i === 5); } m.dispose(); done('cube', rt); yield tick(); }
  { const s = quality ? 1024 : 512, ra = new THREE.WebGLRenderTarget(512, 512, { ...opt(THREE.RGBAFormat, Rep), type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, anisotropy: 1 }), ma = M.a; draw(ra, 0, ma, false); ma.dispose(); yield tick();
    const rt = new THREE.WebGLRenderTarget(s, s, opt(THREE.RGBAFormat, Rep)), m = M.b; m.uniforms.tA.value = ra.texture; draw(rt, 0, m, true); m.dispose(); ra.dispose(); done('chromo', rt); yield tick(); }
  { const w = quality > 1 ? 4096 : quality ? 2048 : 1024, rt = arr(w, w / 2, NV, THREE.RGFormat, Cl);
    for (let i = 0; i < NV; i++) { const m = M.spot[i]; draw(rt, i, m, i === NV - 1); m.dispose(); yield tick(); } done('spots', rt); }
  { const s = quality ? 1024 : 512, rt = arr(s, s, NV, THREE.RGBAFormat, Cl);
    for (let i = 0; i < NV; i++) { const m = M.field[i]; draw(rt, i, m, i === NV - 1); m.dispose(); yield tick(); } done('field', rt); }
  { const s = quality ? 1024 : 512, rt = arr(s, s, L, THREE.RGFormat, Rep), m = M.gran;
    for (let i = 0; i < L; i++) { m.uniforms.uLayer.value = i; draw(rt, i, m, i === L - 1); yield tick(); } m.dispose(); done('gran', rt); out.granLayers = L; out.granLoop = 1440; }
  tri.dispose(); out.dispose = () => out.targets.forEach(t => t.dispose());
  return out;
}
