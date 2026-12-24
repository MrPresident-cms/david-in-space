// The fullscreen Sun: surface, chromosphere at the limb, corona and the cutaway.
// Lengths in solar radii. The ray is described by its point of closest approach to the Sun's centre,
// which stays near 1 in size at any distance, so 32-bit floats are enough from 1.002 radii to 40 AU.

export const VERT = /* glsl */`
varying vec2 vNdc;
void main(){ vNdc = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** Display colours. The EUV palettes follow the standard SDO AIA colour tables, turned into linear light. */
export const PALETTE = /* glsl */`
vec3 lin(vec3 c){ return pow(max(c, 0.0), vec3(2.2)); }
#if MODE == 1
vec3 pal(float i){ i = max(i, 0.0); return vec3(1.0, 0.11 + 0.17*min(i, 1.6), 0.010 + 0.034*min(i, 1.6))*pow(i, 1.75)*1.32 + vec3(0.5, 0.62, 0.26)*pow(max(i - 1.0, 0.0), 1.3); }
#elif MODE == 2
vec3 pal(float i){ i = max(i, 0.0); return 3.65*lin(vec3(i*1.45, i, max(i - 0.72, 0.0)*1.9 + i*0.16)); }
#elif MODE == 3
vec3 pal(float i){ i = max(i, 0.0); return 3.65*lin(vec3(i*1.45, max(i - 0.36, 0.0)*1.25 + i*0.10, max(i - 0.72, 0.0)*1.7 + i*0.03)); }
#else
vec3 pal(float i){ return vec3(i); }
#endif
`;

export const FRAG = `precision highp float; precision highp int; precision highp sampler2DArray;\n` + PALETTE + /* glsl */`
#define PI 3.14159265359
#define TAU 6.28318530718
#define PHI 1.61803398875
#define MM (1.0/695.7)
varying vec2 vNdc;
uniform int ZERO;            // always 0, see earth.js: keeps the loops short to translate
uniform vec4 uProj;          // x scale, y scale, x offset, y offset from the projection matrix
uniform vec3 uC;             // camera seen from the Sun's centre, in camera axes (right, up, forward)
uniform mat3 uM;             // camera axes to solar axes
uniform float uPix;          // size of a pixel at unit distance
uniform float uLogFC, uBig;
uniform float uSunGain, uCoronaGain, uFlat, uGranK;
uniform vec4 uGenA, uGenB;   // rotation angle, age in days, seed, weight
uniform float uSharpW;       // weight of generation A for the granulation
uniform float uGranT, uLayers, uTime, uAnim, uCorRot, uRefRate;
uniform vec4 uRegC[NREG]; uniform vec4 uRegX[NREG]; uniform vec4 uRegY[NREG];   // centre+strength, x axis+size, y axis+variant
uniform vec3 uCutA, uCutB; uniform float uDeep;   // the two upright walls of the opening, and how deep it goes: 1 is the surface, 0.2 the core. Its floor is the plane of the equator
uniform sampler2DArray tGran, tSpots, tField;
uniform sampler2D tChromo, tLimb, tBody, tInside;
uniform samplerCube tCube;

float sq(float x){ return x*x; }
float hashf(float n){ return fract(sin(n*12.9898 + 4.1)*43758.5453); }
vec3 rotZ(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c*p.x + s*p.y, -s*p.x + c*p.y, p.z); }

// ---- patches: the sphere is covered by overlapping flat patches centred on a Fibonacci lattice,
// each with its own turn and offset. No poles, no seams, no repeating grid.
float madfrac(float a, float b){ return a*b - floor(a*b); }
vec3 fib(float i, float n){ float p = TAU*madfrac(i, PHI - 1.0), z = 1.0 - (2.0*i + 1.0)/n; float s = sqrt(max(0.0, 1.0 - z*z)); return vec3(cos(p)*s, sin(p)*s, z); }
struct Near { vec3 a, b, c, id, w; };      // three nearest patch centres and their weights
Near nearest(vec3 p, float n, float soft){
  float phi = min(atan(p.y, p.x), PI), z = p.z;
  float k = max(2.0, floor(log(n*PI*2.2360679775*max(1e-6, 1.0 - z*z))/log(PHI*PHI)));
  float Fk = pow(PHI, k)/2.2360679775; float F0 = floor(Fk + 0.5), F1 = floor(Fk*PHI + 0.5);
  mat2 B = mat2(TAU*madfrac(F0 + 1.0, PHI - 1.0) - TAU*(PHI - 1.0), -2.0*F0/n, TAU*madfrac(F1 + 1.0, PHI - 1.0) - TAU*(PHI - 1.0), -2.0*F1/n);
  vec2 c = floor(inverse(B)*vec2(phi, z - (1.0 - 1.0/n)));
  vec3 d = vec3(9.0); float d4 = 9.0; Near r; r.id = vec3(-1.0); r.a = r.b = r.c = p;
  for (int s = 0; s < 16 + ZERO; s++){ vec2 uv = vec2(float(s & 3) - 1.0, float(s >> 2) - 1.0);
    float zz = dot(vec2(B[0].y, B[1].y), uv + c) + (1.0 - 1.0/n); zz = clamp(zz, -1.0, 1.0)*2.0 - zz;
    float i = clamp(floor(n*0.5 - zz*n*0.5), 0.0, n - 1.0); if (i == r.id.x || i == r.id.y || i == r.id.z) continue;
    vec3 q = fib(i, n); float l = length(q - p);
    if (l < d.z) d4 = d.z; else d4 = min(d4, l);
    if (l < d.x){ d = vec3(l, d.xy); r.c = r.b; r.b = r.a; r.a = q; r.id = vec3(i, r.id.xy); }
    else if (l < d.y){ d = vec3(d.x, l, d.y); r.c = r.b; r.b = q; r.id = vec3(r.id.x, i, r.id.y); }
    else if (l < d.z){ d.z = l; r.c = q; r.id.z = i; } }
  // a patch fades to nothing before another takes its place, so there is no line anywhere
  vec3 w = clamp(1.0 - (d - d.x)/max(min(soft, d4 - d.x), 1e-6), 0.0, 1.0); w *= w*(3.0 - 2.0*w); r.w = w/(w.x + w.y + w.z); return r; }
void frame(vec3 c, float id, out vec3 T, out vec3 B){ vec3 t = normalize(cross(c, abs(c.z) < 0.9 ? vec3(0,0,1) : vec3(1,0,0))), b = cross(c, t); float a = hashf(id)*TAU; T = cos(a)*t + sin(a)*b; B = cross(c, T); }

vec2 granTap(vec2 uv, vec2 gx, vec2 gy, float id){
  float l = fract(uGranT + hashf(id + 3.7))*uLayers, l0 = floor(l), f = l - l0; f = f*f*(3.0 - 2.0*f);
  vec2 a = textureGrad(tGran, vec3(uv, l0), gx, gy).rg, b = textureGrad(tGran, vec3(uv, mod(l0 + 1.0, uLayers)), gx, gy).rg;
  vec2 m = mix(a, b, f); m.r = GMEAN + (m.r - GMEAN)/sqrt(sq(1.0 - f) + f*f + 1.4*f*(1.0 - f)); return m; }
// x: brightness 0..1, y: bright points, z: slope toward the viewer
vec3 granPatch(vec3 n, vec3 dx, vec3 dy, vec3 view, vec3 c, float id, float px){
  const float K = 21.74; vec3 T, B; frame(c, id, T, B); vec2 off = vec2(hashf(id + 1.3), hashf(id + 2.1));
  vec2 uv = vec2(dot(n, T), dot(n, B))*K + off, gx = vec2(dot(dx, T), dot(dx, B))*K, gy = vec2(dot(dy, T), dot(dy, B))*K;
  vec3 r = vec3(granTap(uv, gx, gy, id), 0.0);
  #if QUALITY >= 1
  float near = 1.0 - smoothstep(0.10, 0.22, px*695.7);
  if (near > 0.01){ vec2 e = vec2(dot(view, T), dot(view, B))*K*0.13*MM;                 // relief: far walls of granules face us near the limb
    r.z = near*(granTap(uv - e, gx, gy, id).r - r.x); }
  float fine = 1.0 - smoothstep(0.02, 0.07, px*695.7);
  if (fine > 0.01) r.x += fine*0.16*(granTap(uv*4.3 + 0.37, gx*4.3, gy*4.3, id + 9.0).r - GMEAN);
  #endif
  return r; }
vec3 granulation(vec3 n, vec3 dx, vec3 dy, vec3 view, float px, float seed){
  if (px > 1.3*MM) return vec3(GMEAN, 0.12, 0.0);
  Near p = nearest(n, 5200.0, 1.3*MM); vec3 r = granPatch(n, dx, dy, view, p.a, p.id.x + seed, px)*p.w.x;
  if (p.w.y > 0.01) r += granPatch(n, dx, dy, view, p.b, p.id.y + seed, px)*p.w.y;
  if (p.w.z > 0.01) r += granPatch(n, dx, dy, view, p.c, p.id.z + seed, px)*p.w.z;
  r.x = GMEAN + (r.x - GMEAN)/sqrt(dot(p.w, p.w));
  float far = smoothstep(0.55, 1.3, px*695.7); return mix(r, vec3(GMEAN, 0.12, 0.0), far); }

vec4 chromoPatch(vec3 n, vec3 dx, vec3 dy, vec3 c, float id){ const float K = 2.899; vec3 T, B; frame(c, id, T, B);
  return textureGrad(tChromo, vec2(dot(n, T), dot(n, B))*K + vec2(hashf(id + 1.3), hashf(id + 2.1)), vec2(dot(dx, T), dot(dx, B))*K, vec2(dot(dy, T), dot(dy, B))*K); }
vec4 chromoGen(vec3 n, vec3 dx, vec3 dy, vec4 gen, float shear){ float a = gen.x + shear*gen.y; n = rotZ(n, a); dx = rotZ(dx, a); dy = rotZ(dy, a);
  Near p = nearest(n, 190.0, 0.075); vec4 r = (chromoPatch(n, dx, dy, p.a, p.id.x + gen.z) - 0.45)*p.w.x;
  if (p.w.y > 0.01) r += (chromoPatch(n, dx, dy, p.b, p.id.y + gen.z) - 0.45)*p.w.y;
  if (p.w.z > 0.01) r += (chromoPatch(n, dx, dy, p.c, p.id.z + gen.z) - 0.45)*p.w.z;
  return 0.45 + r/sqrt(dot(p.w, p.w)); }
// ---- slow visible motion, on a clock of its own (uAnim, real seconds) so that it stays smooth at any simulated rate
vec3 churn(vec3 n){                                                   // a turbulent sideways drift of the whole pattern, always smooth and never resetting
  float t = uAnim*0.55; vec3 p = n*7.0, w = sin(p.yzx + vec3(0.0, 2.1, 4.2) + t*vec3(0.21, 0.17, 0.24));
  p = p.zxy*1.9 + w*1.3; w += 0.55*sin(p.yzx - t*vec3(0.31, 0.37, 0.28)); p = p.yzx*2.1 + w*1.1; w += 0.30*sin(p.zxy + t*vec3(0.53, 0.46, 0.58));
  return w - n*dot(w, n); }
vec4 tri(vec3 p, vec3 dx, vec3 dy, float k, vec2 o){ vec3 a = pow(abs(p), vec3(6.0)); a /= a.x + a.y + a.z; vec4 r = vec4(0.0);
  if (a.x > 0.01) r += a.x*textureGrad(tChromo, p.yz*k + o, dx.yz*k, dy.yz*k); if (a.y > 0.01) r += a.y*textureGrad(tChromo, p.zx*k + o.yx, dx.zx*k, dy.zx*k); if (a.z > 0.01) r += a.z*textureGrad(tChromo, p.xy*k - o, dx.xy*k, dy.xy*k); return r; }
vec4 boil(vec3 n, vec3 dx, vec3 dy, vec3 w){                          // fine structure that wells up, spreads and dissolves: two overlapping lives
  float a = uAnim/11.0, fa = fract(a), fb = fract(a + 0.5), wa = sq(sin(PI*fa)), wb = 1.0 - wa;
  vec4 A = tri(n + w*0.030*(fa - 0.5), dx, dy, 4.3, vec2(0.37, 0.61)*mod(floor(a), 89.0)), B = tri(n + w*0.030*(fb - 0.5), dx, dy, 4.3, vec2(0.53, 0.29)*(mod(floor(a + 0.5), 89.0) + 0.5));
  return ((A - 0.45)*wa + (B - 0.45)*wb)/sqrt(wa*wa + wb*wb); }
vec4 chromo(vec3 n, vec3 dx, vec3 dy, float shear){ vec3 w = churn(n), m = normalize(n + w*0.0085); vec4 a = chromoGen(m, dx, dy, uGenA, shear), b = chromoGen(m, dx, dy, uGenB, shear);
  vec4 c = ((a - 0.45)*uGenA.w + (b - 0.45)*uGenB.w)/sqrt(sq(uGenA.w) + sq(uGenB.w)), f = boil(rotZ(n, uGenA.x), dx, dy, w);
  float spark = pow(0.5 + 0.5*sin(uAnim*0.85 + 38.0*f.a + 9.0*w.x), 9.0);  // brief brightenings, strongest on the bright network
  return 0.45 + c*0.88 + f*0.52 + max(c.g, 0.0)*spark*vec4(0.35, 1.1, 0.9, 0.6); }

// ---- coronal structure
vec3 corFrame(vec3 d){ return rotZ(d, uCorRot); }
float holeMask(vec3 d){  // 1 inside a coronal hole
  vec3 q = corFrame(d); float lo = textureLod(tCube, q, 1.0).r; float pole = smoothstep(0.80, 0.93, abs(q.z) + 0.22*(lo - 0.5));
  float ext = smoothstep(0.66, 0.80, lo)*smoothstep(0.30, 0.75, abs(q.z + 0.25)); return clamp(pole + ext, 0.0, 1.0); }
float activity(vec3 d){ float s = 0.0; for (int i = 0; i < NREG + ZERO; i++){ float a = 1.0 - dot(d, uRegC[i].xyz); s += uRegC[i].w*uRegX[i].w*exp(-a*95.0/(0.6 + uRegX[i].w*0.6)); } return s; }

// streamer belt, polar plumes: electron density relative to its average
float streamers(vec3 d, float r){
  vec3 q = corFrame(d); float ph = atan(q.y, q.x);
  float zs = 0.30*sin(ph - 0.7) + 0.15*sin(2.0*ph + 1.1) + 0.05*sin(5.0*ph), x = q.z - zs;
  float w = 0.052 + 0.40*exp(-(r - 1.0)*1.15);
  vec3 eq = normalize(vec3(q.xy, zs)); float blob = smoothstep(0.30, 0.72, textureLod(tCube, eq, 2.0).r);
  float belt = exp(-sq(x/w))*(0.35 + blob);
  float x2 = q.z + 0.60*sin(ph + 2.2), w2 = 0.04 + 0.16*exp(-(r - 1.0)*1.6); float b2 = smoothstep(0.52, 0.75, textureLod(tCube, normalize(vec3(-q.y, q.x, q.z*0.4)), 2.0).g)*exp(-sq(x2/w2))*0.55;
  // field lines fan out from the poles up to 2.5 radii: follow one down to where it starts
  float F = pow(min(r, 2.5), -0.5), rho = length(q.xy); vec3 f = vec3(q.xy*F, sign(x)*sqrt(max(0.0, 1.0 - sq(rho*F))));
  float ray = textureLod(tCube, f, 0.0).b*0.65 + textureLod(tCube, f.yzx, 0.0).a*0.55, polar = smoothstep(0.35, 0.85, abs(f.z)); ray = mix(0.5, ray, smoothstep(0.0, 0.16, abs(x)));
  float open = 0.17 + 0.16*exp(-(r - 1.0)*2.0);
  return (open + 2.9*belt + 2.0*b2)*mix(0.45 + ray, 0.12 + 1.75*ray*ray, polar); }

vec3 whiteCorona(vec3 pc, float h, float tca, vec3 dir){
  float K = 1.425*pow(h, -7.0) + 2.565*pow(h, -17.0) + 0.2*pow(h, -3.0), Fc = 0.0532*pow(h, -2.5);
  float a0 = atan(-tca, h), num = 0.0, den = 0.0; const float A = 1.15; vec3 u = pc/h;
  for (int i = 0; i < CSTEPS + ZERO; i++){ float a = (float(i) + 0.5)/float(CSTEPS)*2.0*A - A, ca = cos(a), sa = sin(a), r = h/ca;
    float n = 2.99*pow(r, -16.0) + 1.55*pow(r, -6.0) + 0.036*pow(r, -2.0), W = 0.5*(1.0 - sqrt(max(0.0, 1.0 - 1.0/(r*r))));
    float w = n*W*(1.0 + sa*sa)*h/(ca*ca); den += w; float vis = smoothstep(a0 - 0.06, a0 + 0.06, a);
    if (vis > 1e-3) num += vis*w*streamers(uM*(u*ca + dir*sa), r); }
  float I = (K*num/max(den, 1e-30)*0.95 + Fc*mix(1.0, 0.3, uFlat))/CLIMB;
  I = pow(max(I, 1e-9), 1.0 - 0.5*uFlat);
  return I*vec3(1.0, 0.985, 0.965); }

// light from the 1 to 2 million K corona along the ray, for the EUV pictures. t0..t1 measured from the closest point
float euvCorona(vec3 pc, float h2, vec3 dir, float t0, float t1){
  float s = 0.0, dt = (t1 - t0)/float(ESTEPS); if (dt <= 0.0) return 0.0;
  for (int i = 0; i < ESTEPS + ZERO; i++){ float t = t0 + (float(i) + 0.5)*dt, r = sqrt(h2 + t*t), z = max(r - 1.0, 0.0); if (z > 0.75) continue;
    vec3 d = uM*((pc + dir*t)/r), q = corFrame(d); float act = activity(d);
    vec4 c = textureLod(tCube, q, 0.0); float F = pow(r, -0.8); vec3 f = normalize(vec3(q.xy*F, q.z)); vec4 cf = textureLod(tCube, f, 0.0);
    #if MODE == 2
    float e = exp(-z/0.078)*(0.20 + 0.95*c.r)*(0.25 + 1.05*cf.b + 0.5*(cf.a - 0.5)) + act*1.35*exp(-z/0.10)*(0.30 + 0.9*cf.b);
    e *= 1.0 - 0.80*holeMask(d)*(1.0 - 0.45*cf.b);
    #else
    float e = 0.40*exp(-z/0.018)*(0.5 + c.g) + 0.055*exp(-z/0.075)*(0.3 + cf.b) + act*0.16*exp(-z/0.06);
    #endif
    e *= 0.86 + 0.28*sin(uAnim*0.42 - z*34.0 + 16.0*cf.b + 7.0*c.g)*smoothstep(0.0, 0.03, z) + 0.14;   // faint waves of brightness climbing away
    s += e*dt; }
  return s; }

// spicules: thin jets standing up from the chromosphere, seen against the sky. foot is the point of the limb below
// the pixel; it depends only on the position angle, so a jet stays one jet along its whole height.
float spicules(vec3 foot, float z, float px, vec3 along, vec3 axis, float tall){
  float s = 0.0, lod = log2(max(1.0, px*2.899*2.0*1024.0));
  for (int k = 0; k < SPIC + ZERO; k++){ float fk = float(k), H = tall*(0.55 + 0.30*fk);
    vec3 f0 = normalize(foot + (fk - 0.5*float(SPIC - 1))*0.021*axis); float lean = 0.9*(hashf(fk + 2.0) - 0.5) + 1.3*(textureLod(tCube, rotZ(f0, uGenA.x + fk), 0.0).g - 0.5);
    vec3 q = rotZ(normalize(f0 + along*lean*(z + 25.0*z*z)), uGenA.x), T, B; Near p = nearest(q, 190.0, 0.03); frame(p.a, p.id.x + fk*31.0, T, B);
    vec2 uv = vec2(dot(q, T), dot(q, B))*2.899*(1.35 + 0.35*fk); float a = textureLod(tChromo, uv + 0.13*fk, lod).a, b = textureLod(tChromo, uv*0.27 + 0.5, lod).a, c = textureLod(tChromo, uv*0.5, lod + 1.0).g;
    float beat = 0.72 + 0.28*sin(uTime + 40.0*b + fk*2.0), hgt = H*beat*(0.22 + 1.9*smoothstep(0.45, 0.95, a)*(0.35 + b))*(0.55 + 1.1*c), y = z/hgt;
    s += (1.0 - smoothstep(0.35, 1.0, y))*(0.30 + 1.1*smoothstep(0.35, 0.8, a))/float(SPIC); }
  return s; }

// ---- inside
#if CUTAWAY
float vh(vec2 p){ p = fract(p*vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y)*p.x*7.13 + p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*f*(f*(f*6.0 - 15.0) + 10.0); return mix(mix(vh(i), vh(i + vec2(1,0)), f.x), mix(vh(i + vec2(0,1)), vh(i + vec2(1,1)), f.x), f.y); }
float vf(vec2 p){ return 0.5*vn(p) + 0.27*vn(p*2.03 + 17.1) + 0.15*vn(p*4.1 + 5.3) + 0.08*vn(p*8.3 + 9.7); }
vec3 heatColour(float r){
  // Colour goes with log temperature: red at the surface, blue-white at the centre.
  float x = (texture2D(tInside, vec2(r, 0.5)).r - 3.76)/3.44, t = uAnim; vec3 c;       // 0 at 5,772 K, 1 at 15.7 million K
  c = mix(vec3(0.34, 0.022, 0.003), vec3(0.85, 0.10, 0.008), smoothstep(0.0, 0.40, x));
  c = mix(c, vec3(1.02, 0.27, 0.022), smoothstep(0.38, 0.60, x)); c = mix(c, vec3(1.10, 0.44, 0.055), smoothstep(0.58, 0.76, x)); c = mix(c, vec3(1.35, 0.80, 0.20), smoothstep(0.75, 0.84, x));
  c = mix(c, vec3(1.55, 1.24, 0.62), smoothstep(0.82, 0.92, x)); c = mix(c, vec3(1.75, 1.95, 2.35), smoothstep(0.91, 1.0, x)); return c; }
// looking straight down on a layer: rising cells with dark lanes in the boiling part, smooth below it
vec3 layerTop(float r, vec3 n){
  vec3 c = heatColour(min(r, 0.985)); float on = smoothstep(0.700, 0.745, r), k = mix(5.0, 11.0, smoothstep(0.72, 1.0, r)), t = uAnim; vec3 c0 = normalize(uCutA + uCutB), e = vec3(-c0.y, c0.x, 0.0), m = normalize(c0 + vec3(0.0, 0.0, 0.7)), e2 = cross(m, e); vec2 p = vec2(dot(n, e), dot(n, e2))/(0.55 + 0.45*max(dot(n, m), 0.0))*k + 50.0;   // flat map around the middle of the opening, so nothing is pinched
  vec2 w = vec2(vf(p*0.9 + vec2(0.0, t*0.03)), vf(p*0.9 + vec2(9.2, -t*0.035))) - 0.5, w2 = vec2(vf(p*2.1 + w*3.0 + 3.7), vf(p*2.1 + w*3.0 + 8.1)) - 0.5;
  float a = vf(p + w*2.4 + w2*0.9), b = vf(p*2.6 + w*3.0 + w2*2.0 + 17.0), lane = 1.0 - smoothstep(0.0, 0.16, abs(a - 0.5)), hot = smoothstep(0.22, 0.80, a*0.6 + b*0.4);
  vec3 boil = c*mix(vec3(0.66, 0.50, 0.42), vec3(1.40, 1.60, 1.75), hot)*(1.0 - 0.42*lane);
  return mix(c*(1.0 + 0.10*(b - 0.5)), boil, on) + vec3(0.9, 1.05, 1.35)*exp(-sq(r/0.105))*1.3; }
vec3 inside(float r, float ang0){
  vec3 c = heatColour(r); float t = uAnim, g = 1.0;
  if (r > 0.700){ // convection: large slow cells deep down, small ones near the top, size follows depth
    float dep = max(1.0 - r, 0.0012), lv = -log2(dep/0.30)*0.9, l0 = floor(lv), f = smoothstep(0.0, 1.0, lv - l0), hot = 0.0, sink = 0.0;
    for (int k = 0; k < 2 + ZERO; k++){ float L = l0 + float(k), s = exp2(L/0.9), w = k == 0 ? 1.0 - f : f; vec2 p = vec2(ang0*s*4.2 + L*37.0, dep*s*5.5 + L*11.0);
      vec2 wr = vec2(vf(p*0.9 + vec2(0.0, t*0.03)), vf(p*0.9 + vec2(9.2, -t*0.035))) - 0.5, wr2 = vec2(vf(p*1.7 + wr*3.0 + 3.7), vf(p*1.7 + wr*3.0 + vec2(8.1, t*0.05))) - 0.5;
      float up = vf(p*vec2(1.0, 0.55) + wr*2.6 + wr2*1.1 + vec2(0.0, t*0.05)); hot += w*up;
      float ln = 1.0 - abs(2.0*vf(p*vec2(1.3, 0.34) + wr*1.5 + vec2(40.0, -t*0.06)) - 1.0)*3.4; sink += w*clamp(ln, 0.0, 1.0)*smoothstep(0.0, 0.25, dep*s); }
    hot = smoothstep(0.36, 0.64, hot); float on = smoothstep(0.708, 0.745, r);
    g = mix(1.0, mix(0.50, 1.65, hot)*(1.0 - 0.60*sink), on); c *= mix(vec3(1.0), mix(vec3(1.0, 0.70, 0.55), vec3(1.0, 1.20, 1.45), hot), on);
  } else { // radiation carries the heat: smooth, with a faint grain
    g = 1.0 + 0.10*(vf(vec2(ang0*14.0, r*26.0 - t*0.05)) - 0.5) + 0.10*(vf(vec2(ang0*50.0, r*7.0 - t*0.03)) - 0.5); }
  g *= 1.0 - 0.38*exp(-sq((r - 0.713)/0.008));                       // tachocline
  c += vec3(0.9, 1.05, 1.35)*exp(-sq(r/0.105))*1.3;                  // where the energy is made
  return c*g*(1.0 - 0.22*exp(-sq((r - 0.25)/0.0035))); }
#endif

float depthOf(float w){
  #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
  return w > 0.0 ? min(log2(1.0 + w)*uLogFC*0.5, 1.0) : 1.0;
  #else
  return 1.0;
  #endif
}

vec3 surface(vec3 nc, vec3 n, vec3 dx, vec3 dy, vec3 dir, float mu, float px){
  vec3 view = uM*(-dir - mu*nc); float sl = n.z;
  float gl = max(length(dx), length(dy)), lim = px/max(mu, 0.05)*1.5; if (gl > lim){ dx *= lim/gl; dy *= lim/gl; }   // keep footprints finite where the surface turns away
  float shear = (14.713 - 2.396*sl*sl - 1.787*sl*sl*sl*sl - uRefRate)*PI/180.0;
  // active regions
  float cover = 0.0, spotT = 0.0, plage = 0.0, fade = 0.0, fib = 0.5, moss = 0.0;
  for (int i = 0; i < NREG + ZERO; i++){ vec4 rc = uRegC[i]; if (rc.w <= 0.0 || dot(n, rc.xyz) < 0.955) continue; float sz = uRegX[i].w, v = uRegY[i].w, k7 = 695.7/sz;
    vec2 L = vec2(dot(n, uRegX[i].xyz), dot(n, uRegY[i].xyz))*k7, gx = vec2(dot(dx, uRegX[i].xyz), dot(dx, uRegY[i].xyz))*k7, gy = vec2(dot(dy, uRegX[i].xyz), dot(dy, uRegY[i].xyz))*k7;
    if (max(abs(L.x), abs(L.y)) < 150.0){ vec4 f = textureGrad(tField, vec3(L/300.0 + 0.5, v), gx/300.0, gy/300.0); float e = f.b*rc.w; plage += f.g*e; moss += f.a*e; fib = mix(fib, f.r, e); fade = max(fade, e); }
    if (abs(L.x) < 60.0 && abs(L.y) < 30.0){ vec2 g0 = vec2(1.0/120.0, 1.0/60.0), uv = L*g0 + 0.5, s;
      #if QUALITY >= 1 && MODE == 0
      vec2 vL = vec2(dot(view, uRegX[i].xyz), dot(view, uRegY[i].xyz))/max(mu, 0.18); s = textureGrad(tSpots, vec3(uv, v), gx*g0, gy*g0).rg;  // the dark centre lies about 600 km deep
      uv -= vL*g0/sz*0.6*s.g*smoothstep(0.62, 0.35, s.r);
      #endif
      s = textureGrad(tSpots, vec3(uv, v), gx*g0, gy*g0).rg; float k = s.g*smoothstep(0.0, 0.5, rc.w); if (k > cover){ cover = k; spotT = s.r*4000.0 + 3000.0; } } }

  #if MODE == 0
  float ga = uSharpW; vec3 v2 = normalize(view + 1e-6)*sqrt(max(0.0, 1.0 - mu*mu)), g;
  { vec4 G = ga > 0.5 ? uGenA : uGenB; float a = G.x + shear*G.y; g = granulation(rotZ(n, a), rotZ(dx, a), rotZ(dy, a), rotZ(v2, a), px, G.z); }
  if (ga > 0.01 && ga < 0.99){ vec4 G = ga > 0.5 ? uGenB : uGenA; float a = G.x + shear*G.y; g = mix(granulation(rotZ(n, a), rotZ(dx, a), rotZ(dy, a), rotZ(v2, a), px, G.z), g, max(ga, 1.0 - ga)); }
  bool useA = uGenA.w > uGenB.w; vec4 c = chromoGen(n, dx, dy, useA ? uGenA : uGenB, shear); float net = smoothstep(0.42, 0.95, c.g)*smoothstep(0.0, 0.3, abs(uGenA.w - uGenB.w));
  float mag = clamp(plage*1.15 + 0.22*net, 0.0, 1.2), edge = 1.0 - mu;
  float T = 5772.0 + (g.x - GMEAN)*uGranK*mix(1.0, 0.72, edge)*(1.0 - 0.35*min(plage, 1.0)) + g.y*mag*620.0*(0.45 + 0.8*edge) + g.z*900.0*edge*(1.0 + 1.6*mag);
  T += 175.0*mag*smoothstep(0.12, 0.75, edge)*(0.55 + 0.9*g.x) + 14.0*(net - 0.2);       // faculae stand out toward the limb
  T = mix(T, spotT + 90.0*(g.x - GMEAN), cover);
  vec3 body = texture2D(tBody, vec2((T - 2500.0)/5500.0, 0.5)).rgb/BODY0;
  return texture2D(tLimb, vec2(mu*(127.0/128.0) + 0.5/128.0, 0.5)).rgb*body;
  #else
  vec4 c = chromo(n, dx, dy, shear), far = textureLod(tCube, corFrame(n), 0.0);
  float umb = cover*smoothstep(5000.0, 4100.0, spotT);
  #if MODE == 1
  // H-alpha line centre: flatter limb darkening than white light, fibrils, bright plage
  float I = 0.28 + 0.66*mu, q = mix(c.r, fib, fade*0.95), haze = smoothstep(0.0, 0.5, activity(n));
  I *= 0.94 + 1.30*(q - 0.47) + 0.13*(far.g - 0.5) + 0.06*(far.r - 0.5); I *= 1.0 - 0.22*haze*(1.0 - plage);
  I += (plage*0.95*(0.45 + 0.9*c.a)*(0.75 + 0.9*(fib - 0.45)) + 0.16*moss)*(0.55 + 0.45*mu)*(1.0 - 0.8*cover) + 0.10*max(c.g - 0.55, 0.0);
  return pal(max(I, 0.02)*(1.0 - 0.42*cover - 0.36*umb));
  #elif MODE == 2
  float I = (0.13 + 0.36*max(c.b, 0.0) + 0.24*(far.g - 0.4))*(1.0 + 0.5*(far.r - 0.5));
  I += moss*0.42*(0.4 + c.b) + plage*0.18 + activity(n)*0.11*(0.3 + c.b); I *= (1.0 - 0.62*holeMask(n))*(1.0 - 0.45*cover);
  return vec3(max(I, 0.015), 0.0, 0.0);
  #else
  float I = 0.05 + 0.80*max(c.g, 0.0) + 0.10*(c.r - 0.45) + 0.14*(far.g - 0.5) + 0.10*(far.r - 0.5);
  I += plage*0.62*(0.55 + 0.9*c.a) + moss*0.22 + activity(n)*0.07; I *= (1.0 + 0.20*(fib - 0.5)*fade)*(1.0 + 0.34*pow(1.0 - mu, 3.0))*(1.0 - 0.42*holeMask(n)*(0.4 + 0.6*c.a))*(1.0 - 0.40*umb);
  return vec3(max(I, 0.01), 0.0, 0.0);
  #endif
  #endif
}

void main(){
  vec2 X = (vNdc + uProj.zw)*uProj.xy; float q = 1.0 + dot(X, X), iq = 1.0/q, s = dot(uC.xy, X) + uC.z, vl = sqrt(q);
  vec3 pc = vec3(uC.x - X.x*s*iq, uC.y - X.y*s*iq, (uC.z*dot(X, X) - dot(uC.xy, X))*iq), dir = vec3(X, 1.0)/vl;
  float h2 = dot(pc, pc), h = sqrt(h2), tca = -s/vl, px = uPix*max(tca, 0.002)/vl;
  float mu = sqrt(max(1.0 - h2, 1e-7)), cov = tca > 0.0 ? clamp((1.0 - h)/px + 0.5, 0.0, 1.0) : 0.0, tHit = tca - mu, w = -1.0;
  vec3 nc = normalize(pc - dir*mu), n = uM*nc, dx = dFdx(n), dy = dFdy(n), sky = vec3(0.0), surf = vec3(0.0);   // derivatives before any branch
  float pxs = px*max((tca - mu)/max(tca, 1e-6), 0.02);              // pixel size at the surface, not at the closest point
  bool cut = false, open = false;

  #if CUTAWAY
  float early = 0.0;                                                 // 1 while the opening has not left the surface yet
  if (cov > 0.0){ vec3 pS = uM*pc, dS = uM*dir, e = pS - dS*mu; float eA = dot(e, uCutA), eB = dot(e, uCutB);
    if (eA > 0.0 && eB > 0.0 && e.z > 0.0){ float da = dot(dS, uCutA), db = dot(dS, uCutB);
      float ta = da < 0.0 ? -dot(pS, uCutA)/da : 1e9, tb = db < 0.0 ? -dot(pS, uCutB)/db : 1e9, tz = dS.z < 0.0 ? -pS.z/dS.z : 1e9, tr = h2 < uDeep*uDeep ? -sqrt(uDeep*uDeep - h2) : 1e9, t = min(min(ta, tb), min(tz, tr));
      if (t < mu){ cut = true; vec3 hit = pS + dS*t, nf = t == tr ? hit/uDeep : t == ta ? uCutA : t == tb ? uCutB : vec3(0.0, 0.0, 1.0); float r = length(hit), lon = atan(hit.y, hit.x), la = atan(hit.z, length(hit.xy)), up = abs(dot(dS, nf));
        if (t == tr){ surf = layerTop(uDeep, nf)*(0.50 + 0.70*up); }                     // the round floor of the opening
        else { surf = inside(r, t == ta ? la : t == tb ? la + 3.0 : lon + 6.0)*(0.80 + 0.35*up); surf *= 1.0 - 0.45*exp(-(r - uDeep)/0.03)*step(uDeep, r)*smoothstep(1.0, 0.9, uDeep);          // a soft shade where the wall meets the floor
          float m1 = min(min(abs(dot(hit, uCutA)), abs(dot(hit, uCutB))), hit.z), m2 = max(max(min(abs(dot(hit, uCutA)), abs(dot(hit, uCutB))), min(abs(dot(hit, uCutA)), hit.z)), min(abs(dot(hit, uCutB)), hit.z)); surf *= 0.72 + 0.28*smoothstep(0.0, 0.05, m2); }
        tHit = tca + t; float ap = length(pS + dS*clamp(0.0, -mu, t)), lit = smoothstep(1.0, 0.25, uDeep);
        surf += vec3(1.0, 0.86, 0.66)*0.30*lit*exp(-max(ap - 0.10, 0.0)*5.5) + vec3(1.0, 0.7, 0.4)*0.8*(1.0 - smoothstep(0.0, 0.004 + px*1.5, 1.0 - r))*step(0.001, 1.0 - uDeep);   // glow of the core in the open space, bright rim
        early = smoothstep(0.93, 0.999, uDeep)*smoothstep(0.0, 0.12, min(min(eA, eB), e.z) + 0.12*smoothstep(0.97, 1.0, uDeep)); }
      else { open = true; cov = 0.0; } } }
  vec3 dug = surf; bool skin = cov > 0.0 && (!cut || early > 0.0);
  #else
  bool skin = cov > 0.0;
  #endif

  if (skin){ surf = surface(nc, n, dx, dy, dir, mu, pxs);
    #if MODE == 2
    surf = pal(surf.x*0.80 + 1.25*euvCorona(pc, h2, dir, max(-0.95, -tca), -mu));
    #elif MODE == 3
    surf = pal(surf.x + 0.9*euvCorona(pc, h2, dir, max(-0.95, -tca), -mu));
    #endif
  }
  #if CUTAWAY
  if (cut) surf = mix(dug, surf, early);
  #endif

  if (cov < 1.0){ float hh = max(h, 1.0), z = hh - 1.0; vec3 up = uM*(pc/max(h, 1e-6)), ax = uM*dir, along = normalize(cross(ax, up)); float D = length(uC); vec3 ec = uC/D, ep = normalize(pc - ec*dot(pc, ec) + 1e-9), foot = uM*(ec/D + ep*sqrt(max(0.0, 1.0 - 1.0/(D*D)))); bool rim = tca > 0.0 && !open;
    #if MODE == 0
    if (uCoronaGain > 0.0){ sky = whiteCorona(pc*(hh/h), hh, tca, dir);
      if (z < 0.02 && rim) sky += vec3(1.25, 0.24, 0.30)*1.1*spicules(foot, z, px, along, ax, 0.0070);  // red rim of the chromosphere
      sky *= uCoronaGain; }
    #elif MODE == 1
    if (z < 0.03 && rim) sky = pal(1.15*spicules(foot, z, px, along, ax, 0.0085)*exp(-z/0.012))*uSunGain;
    #else
    if (h < 1.75 && tca > -0.8){ float L = min(0.95, sqrt(max(0.0, 3.0625 - h2)));
      float e = euvCorona(pc, h2, dir, max(-L, -tca), L);
      #if MODE == 2
      sky = pal(e*1.55)*uSunGain;
      #else
      if (z < 0.05 && rim) e += 0.62*spicules(foot, z, px, along, ax, 0.0125)*exp(-z/0.02);
      sky = pal(e)*uSunGain;
      #endif
    }
    #endif
  }
  vec3 col = mix(sky, surf*uSunGain, cov);
  if (cov > 0.5) w = max(tHit, 1e-6)/vl*RSUN;
  float deep = depthOf(w*uBig); gl_FragDepth = deep;                     // the depth also goes into the alpha channel, for the small picture of the Sun on slow devices
  if (!(col.r >= 0.0 && col.g >= 0.0 && col.b >= 0.0)) col = vec3(0.0);
  gl_FragColor = vec4(min(col, vec3(6.0e4)), deep);
}`;
