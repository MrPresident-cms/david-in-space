// Materials of the machine. Same recipes as the film (thermo/cinema/scene.py): crumpled foil, scratched metal, wound film.
import * as THREE from '../vendor/three.module.min.js';
export const U = { rot: { value: new THREE.Matrix3() }, sun: { value: new THREE.Vector3(0, 0, 1) }, sunC: { value: new THREE.Color(1, .95, .88) }, sunI: { value: 10 }, crum: { value: null }, metal: { value: null }, wrk: { value: null }, open: { value: 0 }, roll: { value: 1 }, ao: { value: 0 }, tip: { value: new THREE.Vector3(0, 0, 0) } };
// film look: AgX with a little more contrast and colour, the same curve as the grading of the film (thermo/cinema/plate.py)
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping(vec3 x){x*=toneMappingExposure;const mat3 A=mat3(.842479062,.0423282423,.0423756549,.0784336,.878468636,.0784336,.0792237451,.0791661275,.879142974);const mat3 B=mat3(1.196879005,-.0528968518,-.0529716355,-.0980208811,1.15190313,-.0980434501,-.0990297441,-.0989611768,1.151073673);x=A*max(x,0.);x=clamp((log2(max(x,1e-10))+12.47393)/16.5,0.,1.);vec3 y=x*x,z=y*y;x=15.5*z*y-40.14*z*x+31.96*z-6.868*y*x+.4298*y+.1191*x-.00232;x=pow(max(x,0.),vec3(1.30));float l=dot(x,vec3(.2126,.7152,.0722));x=B*(l+(x-l)*1.24);return pow(clamp(x,0.,1.),vec3(2.2));}`);
export const TEX = new URL('../tex/', import.meta.url).href;
const L = new THREE.TextureLoader(), rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
export const texture = (n, srgb) => new Promise((ok, no) => L.load(n, t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; ok(t); }, undefined, no));
export async function loadSurface() { const [a, b, c] = await Promise.all(['crum', 'metal', 'wrk'].map(n => texture(TEX + n + '.webp'))); U.crum.value = rep(a); U.metal.value = rep(b); U.wrk.value = rep(c); }

// ---- moving parts: every part can slide outwards and along the axis (exploded view), done on the graphics card so that shadows and clicks follow
const VHEAD = `attribute vec4 shade;uniform vec2 uSnap;uniform vec3 uEx;uniform float uRollS;uniform vec3 uTip;varying float vAO;varying vec3 vP;varying vec3 vM;varying float vK;
vec3 partOffset(vec3 h,out vec3 m,out float k){float a=atan(h.y,h.x),n=6.2831853/max(uSnap.x,.5);k=uSnap.x>0.?floor((a-uSnap.y)/n+.5):0.;float b=uSnap.x>0.?k*n+uSnap.y:a;vec2 d=vec2(cos(b),sin(b));m=vec3(dot(h.xy,d),dot(h.xy,vec2(-d.y,d.x)),h.z);vec3 o=vec3(d*uEx.x,uEx.y);
if(uRollS!=1.){vec2 q=vec2(m.x-1.285,m.z-.448);o+=vec3(d*q.x,q.y)*(uRollS-1.);}
if(uTip.x!=0.){float r=m.x+uTip.x,c=cos(b+uTip.y),s=sin(b+uTip.y);o+=vec3(vec2(c,s)*r+vec2(-s,c)*m.y,h.z+uTip.z)-h;}return o;}`;
const VBODY = `#include <begin_vertex>
{vec3 h;
#ifdef USE_INSTANCING
h=(instanceMatrix*vec4(position,1.)).xyz;h+=uOrg;
#else
h=position*uMS+uMP;
#endif
vec3 o=partOffset(h,vM,vK);vP=h;
#ifdef USE_INSTANCING
mat3 im=mat3(instanceMatrix);transformed+=(o*im)/dot(im[0],im[0]);
#else
transformed+=o/uMS;
#endif
vAO=shade.w;}`;
function patchV(s, u) { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uMS;uniform vec3 uMP,uOrg;\n' + VHEAD).replace('#include <begin_vertex>', VBODY); }
const FHEAD = `uniform sampler2D tCrum,tMetal,tWrk;uniform mat3 uRot;uniform vec4 uA;uniform vec3 uSun;uniform float uAO;varying float vAO;varying vec3 vP;varying vec3 vM;varying float vK;
vec2 pl(vec3 p,float s){return vec2(p.x+p.z*.83,p.y-p.z*.61)*s;}vec3 vw(vec3 q){return mat3(viewMatrix)*(uRot*q);}float h1(float x){return fract(sin(x*127.1)*43758.5453);}
float ln(float d,float w,float f){return max(0.,min(d+f*.5,w)-max(d-f*.5,-w))/f;}`;
const LOOK = {
  plain: ``,
  // rough = uA.x, scratches uA.y, dust uA.z, scale uA.w
  metal: `vec3 t=texture2D(tMetal,pl(vP,uA.w)).rgb;vec3 t2=texture2D(tMetal,pl(vP.yzx,uA.w*4.3)).rgb;float sc=max(t.g,t2.g*.6);roughnessFactor=clamp(uA.x-.08+t.r*.17-.12*uA.y*sc,.06,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.32,.29),smoothstep(.42,.75,t.b)*uA.z);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5+.05,sc*.45*uA.y);diffuseColor.rgb*=mix(1.,.80,smoothstep(.55,.25,t.r));`,
  brushed: `float rr=length(vP.xy);vec3 t=texture2D(tMetal,pl(vP,uA.w)).rgb;float br=texture2D(tMetal,vec2(rr*7.3+vP.z*3.,atan(vP.y,vP.x)*.31)).r*.6+texture2D(tMetal,vec2(rr*23.+vP.z*5.,atan(vP.y,vP.x)*.17)).r*.4;roughnessFactor=clamp(uA.x-.13+br*.28-.10*t.g,.08,1.);diffuseColor.rgb*=.80+.36*br;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.32,.29),smoothstep(.45,.75,t.b)*uA.z);qn=vec3(normalize(vP.xy+1e-5)*(br-.5),0.)*.22;`,
  foil: `float an=atan(vP.y,vP.x);vec2 uv=vec2(an*1.273,vP.z*1.15);vec3 q=texture2D(tCrum,uv).rgb-.5,q2=texture2D(tCrum,uv*3.1+.37).rgb-.5;qn=(q+q2*.22)*uA.x*2.;vec3 t=texture2D(tMetal,pl(vP,.7)).rgb;diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.66,.46),smoothstep(.3,.75,t.b));roughnessFactor=.20+t.r*.18;
float a12=(fract(an/6.2831853*12.)-.5)*rr12;float seam=1.-smoothstep(.010,.016,abs(abs(a12)-rr12*.5));seam=max(seam,1.-smoothstep(.009,.014,abs(vP.z+.38)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.74,.36),seam*.7);roughnessFactor=mix(roughnessFactor,.34,seam);qn*=1.-seam*.65;float st=abs(fract((abs(vP.z+.38)<.02?an*1.17:vP.z)*70.)-.5);qn+=seam*vec3(0.,0.,st-.25)*.5;`,
  silver: `vec2 uv=vP.xy*1.5;vec3 q=texture2D(tCrum,uv).rgb-.5,q2=texture2D(tCrum,uv*3.3+.2).rgb-.5;qn=(q+q2*.4)*uA.x*2.;vec3 t=texture2D(tMetal,uv*.6).rgb;roughnessFactor=.27+t.r*.16;`,
  // wound film: fine shining layers on the end faces, folds and wrinkles on the outside
  roll: `vec3 q=vec3(vM.x-1.285,vM.y,vM.z-.448);float rr=length(q.xz),an=atan(q.z,q.x),rnd=h1(vK+3.);vec3 t=texture2D(tWrk,vec2(q.y*2.2+rnd,an*.159+rnd)).rgb,t2=texture2D(tWrk,vec2(q.y*9.+rnd,an*.64)).rgb;float side=smoothstep(.1265,.1275,abs(q.y));float ff=fwidth(q.y*25.)+1e-4,fx=fract(q.y*25.+t.b*.16),fold=abs(fx-.5),seam=smoothstep(.36,.48-min(.1,ff*.3),fold);
float fr=fwidth(rr),lay=h1(floor(rr*5200.)),lay2=h1(floor(rr*900.));lay=mix(lay2*.6+lay*.4,.5,smoothstep(.0006,.003,fr));vec3 vio=mix(vec3(.014,.015,.070),vec3(.045,.016,.085),smoothstep(.3,.7,t.b));
float fy=fwidth(an*rr);float cel=ln(fract(an*rr/.021+.5)*.021-.0105,.0004,max(fy,1e-6))*(1.-smoothstep(.004,.012,fy));vio=mix(vio,vec3(.55,.42,.32),cel*.55);
diffuseColor.rgb=mix(mix(vio,vec3(.62,.33,.10),seam),mix(vec3(.10,.055,.06),vec3(.82,.52,.25),lay),side);roughnessFactor=mix(.22+t2.b*.12,.38,side);metalnessFactor=mix(.45,.9,max(side,seam));vec3 ax=vec3(0.,1.,0.);vec3 qb=ax*((t.r-.5)*.9+(t2.r-.5)*.5+(fx-.5)*seam*1.2)*(1.-side);vec3 tn=vec3(-sin(an),0.,cos(an));qb+=tn*(t.g-.5)*.7*(1.-side);if(side>.5)qb=vec3(cos(an),0.,sin(an))*(lay-.5)*.35;float ka=atan(vP.y,vP.x)-atan(vM.y,vM.x);qn=vec3(cos(ka)*qb.x-sin(ka)*qb.y,sin(ka)*qb.x+cos(ka)*qb.y,qb.z);`,
  // fibre wound tank
  tank: `float a=atan(vM.y,vM.x-.755),z=vP.z*22.;float w1=abs(fract(z+a*3.)-.5),w2=abs(fract(z-a*3.)-.5);float w=min(w1,w2);diffuseColor.rgb=mix(vec3(.016,.016,.018),vec3(.075,.070,.068),smoothstep(.04,.22,w));roughnessFactor=.26+.16*step(w1,w2);`,
  cloth: ``,
};
const DEF = {   // colour, metal, look, uA (rough, scratches, dust, scale)
  mli: [[1, .56, .16], .93, 'foil', [.24, 0, 0, 1]], mli2: [[.80, .80, .82], .93, 'silver', [.24, 0, 0, 1]], alu: [[.74, .74, .75], 1, 'metal', [.36, .5, .06, 2.3]], deck: [[.72, .72, .73], 1, 'brushed', [.36, .5, .06, 2.3]], ti: [[.52, .49, .46], 1, 'metal', [.34, .8, .06, 3]], steel: [[.62, .62, .64], 1, 'metal', [.25, .4, .01, 5]], dark: [[.055, .055, .06], .2, 'metal', [.42, .4, .06, 3]], black: [[.02, .02, .022], 0, 'metal', [.5, .3, .05, 3]], white: [[.72, .71, .68], 0, 'metal', [.55, .1, .10, 2]], carbon: [[.030, .031, .035], .15, 'metal', [.34, .2, .05, 4]], gold: [[.86, .58, .24], 1, 'metal', [.26, .2, .03, 4]], bronze: [[.62, .36, .17], 1, 'metal', [.30, .3, .05, 4]], orange: [[.80, .16, .03], 0, 'metal', [.45, .3, .05, 5]], copper: [[.78, .44, .24], 1, 'metal', [.28, .08, 0, 4]], gtape: [[.95, .60, .22], 1, 'metal', [.24, .2, .05, 6]], tank: [[.03, .03, .034], .1, 'tank', [.3, 0, 0, 1]], roll: [[.05, .03, .12], .5, 'roll', [.3, 0, 0, 1]], stroll: [[.03, .02, .10], .5, 'metal', [.3, .3, .02, 1]], amber: [[.72, .30, .05], .25, 'plain', [.22, 0, 0, 1]], glass: [[.010, .005, .026], 0, 'plain', [.05, 0, 0, 1]], tape: [[.86, .80, .66], 1, 'metal', [.28, .2, .03, 3]], cordm: [[.42, .30, .16], .1, 'metal', [.4, 0, 0, 4]], grass: [[.1, .2, .04], 0, 'plain', [.8, 0, 0, 1]],
};
export function makeMat(name, part = {}, scale = 1) {
  const d = DEF[name] || DEF.alu, ph = name === 'glass', m = ph ? new THREE.MeshPhysicalMaterial({ iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [260, 260], clearcoat: 1, clearcoatRoughness: .03 }) : new THREE.MeshStandardMaterial();
  m.color.setRGB(...d[0]); m.metalness = d[1]; m.roughness = d[3][0]; m.envMapIntensity = 1; if (['mli', 'mli2', 'roll', 'amber', 'gold', 'black', 'dark', 'carbon'].includes(name)) m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide;
  const u = { tCrum: U.crum, tMetal: U.metal, tWrk: U.wrk, uRot: U.rot, uSun: U.sun, uAO: U.ao, uA: { value: new THREE.Vector4(d[3][0], d[3][1], d[3][2], d[3][3] * scale) }, ...part }; m.userData.u = u; const look = LOOK[d[2]];
  m.onBeforeCompile = s => { patchV(s, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FHEAD).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\nvec3 qn=vec3(0.);float rr12=.62;{${look}}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+vw(qn));')
      .replace('#include <aomap_fragment>', 'float ao_=mix(vAO,1.,uAO);reflectedLight.indirectDiffuse*=ao_;reflectedLight.indirectSpecular*=mix(ao_*ao_,1.,.12);reflectedLight.directSpecular*=mix(.45,1.,ao_);reflectedLight.directDiffuse*=mix(.7,1.,ao_);'); };
  m.customProgramCacheKey = () => 'part-' + d[2] + ph; return m;
}
export function depthMat(part) { const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = s => patchV(s, part); m.customProgramCacheKey = () => 'partdepth'; return m; }
// colour = number of the part, and how far away it is: for clicks
export const PICKF = `uniform float uId,uFar;varying float vZ;void main(){float d=clamp(vZ/uFar,0.,.9999);gl_FragColor=vec4(mod(uId,256.)/255.,floor(d*255.)/255.,fract(d*255.),(1.+floor(uId/256.))/255.);}`;
export function pickMat(part, id) { return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...part, uId: { value: id }, uFar: PICK.far }, vertexShader: `varying float vZ;uniform float uMS;uniform vec3 uMP,uOrg;\n` + VHEAD + `void main(){${VBODY.replace('#include <begin_vertex>', 'vec3 transformed=position;')}vec4 q=vec4(transformed,1.);
#ifdef USE_INSTANCING
q=instanceMatrix*q;
#endif
q=modelViewMatrix*q;vZ=-q.z;gl_Position=projectionMatrix*q;}`, fragmentShader: PICKF }); }
export const PICK = { far: { value: 100 } };
export { THREE };
