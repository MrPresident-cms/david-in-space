// Black hole that does not spin. Every light path is exact: the orbit of light u''=1.5u^2-u (u = horizon size / distance) is solved once for 256 aims and kept in a small table.
// The shader then needs one table read for every time a light path meets the thin disc. Disc: inner edge at 3 horizon sizes, blackbody colours, Doppler and gravity shift g.
import { THREE, GLSL, ball, texture, release, skyUniforms, starFallback, disposeAll, breathe } from './lib.js';
export const info = { radius: 1 };
const RS = .124, BC = 1.5 * Math.sqrt(3), W = 256, H = 128, E0 = 1e-4, E1 = 6;      // E1: widest aim in units of the critical one, minus 1
let table;
function paths() {
  if (table) return table; const d = new Float32Array(W * H * 2 * 2), h = .004, P = new Float64Array(8000);
  for (let j = 0; j < 2 * H; j++) { const out = j >= H, x = (j % H) / (H - 1), eps = out ? E0 * Math.pow(E1 / E0, x) : E0 * Math.pow(1 / E0, x), b = Math.max(1e-3, BC * (out ? 1 + eps : 1 - eps));
    let u = 0, v = 1 / b, n = 0, end = 0; P[0] = 0; const f = u => 1.5 * u * u - u;
    while (n < 7999) { const k1 = f(u), k2 = f(u + h / 2 * v), k3 = f(u + h / 2 * (v + h / 2 * k1)), k4 = f(u + h * (v + h / 2 * k2)), u1 = u + h * (v + h / 6 * (k1 + k2 + k3)), v1 = v + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); n++; P[n] = u1;
      if (u1 >= 1) { end = (n - 1 + (1 - u) / (u1 - u)) * h; break; } if (u1 <= 0) { end = (n - 1 + u / (u - u1)) * h; break; } u = u1; v = v1; }
    if (!end) end = n * h;
    for (let i = 0; i < W; i++) { const s = i / (W - 1) * end / h, a = Math.min(n - 1, Math.floor(s)), q = Math.min(1, Math.max(0, P[a] + (P[a + 1] - P[a]) * (s - a))), o = 2 * (j * W + i); d[o] = q; d[o + 1] = end; } }
  table = new THREE.DataTexture(d, W, 2 * H, THREE.RGFormat, THREE.FloatType); table.magFilter = table.minFilter = THREE.NearestFilter; table.needsUpdate = true; return table;
}
const FRAG = `precision highp float;varying vec3 vP,vO;uniform sampler2D paths,noise;uniform mat3 toWorld;uniform float T,t,heat,R;
${GLSL.planck}${GLSL.equirect}${GLSL.behind}
const float BC=2.5980762,RIN=3.,ROUT=7.9;
float path(float s,int j,float f){s*=255.;float a=min(floor(s),254.);int i=int(a);s-=a;return mix(mix(texelFetch(paths,ivec2(i,j),0).r,texelFetch(paths,ivec2(i+1,j),0).r,s),mix(texelFetch(paths,ivec2(i,j+1),0).r,texelFetch(paths,ivec2(i+1,j+1),0).r,s),f);}
vec3 tx(vec2 uv,vec2 k,vec2 gx,vec2 gy){return textureGrad(noise,uv,gx*k,gy*k).rgb;}
void main(){vec3 rd=normalize(vP-vO),ro=vO/${RS};float rc=length(ro);vec3 e1=ro/rc;float cs=dot(rd,e1);vec3 e2=normalize(rd-e1*cs);float bf=rc*sqrt(max(0.,1.-cs*cs)),lim=R/${RS};
float b=bf/sqrt(1.-1./rc),fb=max(fwidth(b),1e-5);if(bf>lim||cs>0.)discard;
bool cap=b<BC;float ep=max(abs(b/BC-1.),${E0}),x=cap?log(ep/${E0})/log(1./${E0}):log(ep/${E0})/log(${E1}./${E0});x=min(x,1.);
float rj=min(floor(x*127.),126.),jf=x*127.-rj;int j0=int(rj)+(cap?0:128);float end=mix(texelFetch(paths,ivec2(0,j0),0).g,texelFetch(paths,ivec2(0,j0+1),0).g,jf);
float uc=1./rc,ph=asin(min(1.,b*uc));for(int i=0;i<2;i++){float c=1.-cos(ph);ph=asin(clamp(b*(uc-.5/(b*b)*c*c),0.,1.));}
// ---- the disc, met at most four times
float a0=atan(-e1.y/(abs(e2.y)<1e-6?1e-6:e2.y));if(a0<0.)a0+=3.14159265;
float nz=cross(e1,e2).y;vec3 col=vec3(0.);float through=1.;
vec2 PA[NK],XA[NK],YA[NK];float rA[NK],fA[NK];bool iA[NK];
for(int k=0;k<NK;k++){float a=a0+3.14159265*float(k),p=a+ph;bool in_=p<end;float u=path(min(p/end,1.),j0,jf),r=1./max(in_?u:0.,1e-3);vec2 P=(cos(a)*e1+sin(a)*e2).xz*r;PA[k]=P;rA[k]=r;iA[k]=in_;fA[k]=max(fwidth(r),1e-4);XA[k]=dFdx(P);YA[k]=dFdy(P);}
for(int k=0;k<NK;k++){bool in_=iA[k];float r=rA[k],fr=fA[k];vec2 P=PA[k],Dx=XA[k],Dy=YA[k];float cover=clamp((min(r+fr*.5,ROUT)-max(r-fr*.5,RIN))/fr,0.,1.);if(k>0)cover*=1.-(k>1?1.:smoothstep(1.2,3.2,fr))*smoothstep(.010,.025,fb);
 if(!in_||cover<=0.||through<.004)continue;r=clamp(r,RIN+.01,ROUT);
 float om=sqrt(.5/(r*r*r)),g=sqrt(1.-1.5/r)*pow(1./(1.+om*b*nz),.42);
 float az=atan(P.y,P.x),lr=log(r),spin=1.15*pow(r/RIN,-1.5),sp0=.30,A=0.,B=0.,C=0.,D=0.;vec2 gx=vec2(P.x*Dx.y-P.y*Dx.x,dot(P,Dx))/(r*r),gy=vec2(P.x*Dy.y-P.y*Dy.x,dot(P,Dy))/(r*r);gx.x=gx.x*.15915494+gx.y*.55;gy.x=gy.x*.15915494+gy.y*.55;
 for(int j=0;j<2;j++){float q=T/26.+.5*float(j),id=floor(q),f=q-id,w=1.-abs(2.*f-1.),age=(f-.5)*26.,az2=(az+sp0*T+(spin-sp0)*age)*.15915494+lr*.55;vec2 o=vec2(.37,.61)*id+vec2(.0,.29)*float(j);
  float w0=tx(vec2(az2,lr*.55)+o.yx,vec2(1.,.55),gx,gy).r;vec2 wv=vec2(0.,(w0-.5)*.16);
  A+=w*tx(vec2(az2,lr*1.10)+wv+o,vec2(1.,1.1),gx,gy).r;B+=w*w0;C+=w*tx(vec2(az2*3.,lr*3.3)+wv*3.+o*3.,vec2(3.,3.3),gx,gy).g;D+=w*tx(vec2(az2*8.,lr*9.)+wv*9.+o*5.,vec2(8.,9.),gx,gy).r;}
 float cl=smoothstep(0.,1.,.5+(A-.5)*.62+(B-.5)*.30+(C-.5)*.40+(D-.5)*.30);
 float in1=1.-RIN/r,out1=smoothstep(ROUT,ROUT*.62,r+(.5-B)*1.5);
 float dens=smoothstep(0.,.10,in1)*out1*mix(.72,1.,cl);
 float temp=${(9000).toFixed(1)}*pow(r/RIN,-.75)*pow(max(1.-sqrt(RIN/r),1e-4),.25)*(.80+.32*cl)*(1.+.12*heat);
 vec3 c=planck(temp*g);float l=max(c.r,max(c.g,c.b));c=pow(c/max(l,1e-9),vec3(1.7,1.62,1.45))*pow(max(l,1e-6),.50);
 float al=clamp(dens*1.25,0.,.985)*cover;col+=through*al*c*(.60+1.5*cl*cl)*(2.5+.40*heat);through*=1.-al;}
// ---- the sky behind, bent
// The stars behind are taken at a finite distance: only the part far of the bend shifts their picture, so the ring of bent sky lies at 0.52 of the ball. At the rim the shift is zero.
float alpha=1.;vec3 s=vec3(0.);{float bend=max(end-3.14159265,0.),far=min(1.,.27/(2.*${RS}*${RS}*rc)),w=1.-smoothstep(.45*lim,.93*lim,bf),an=asin(min(1.,bf/rc))-bend*far*w;
 vec3 d=normalize(toWorld*(-cos(an)*e1+sin(an)*e2));float f=max(max(length(dFdx(d)),length(dFdy(d))),fwidth(an)*.6);s=behind(d,f)*clamp((b-BC)/fb+.5,0.,1.);alpha=1.-smoothstep(.86*lim,.985*lim,bf);}
if(cap&&(BC-b)/fb>.5)s=vec3(0.);
col+=through*s;alpha=max(alpha,1.-through);
gl_FragColor=vec4(col,alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export async function create({ quality = 1, sky = null, skyGain = 1, plate = null, plateSize = [.62, .40] } = {}) {
  const noise = await texture('noise.png'), group = new THREE.Group(), tilt = new THREE.Group(), u = { paths: { value: paths() }, noise: { value: noise }, ...skyUniforms(sky, skyGain, plate, plateSize), toWorld: { value: new THREE.Matrix3() }, T: { value: 0 }, t: { value: 0 }, heat: { value: 0 }, R: { value: 1.1 } };
  const m = ball(1.12, u, FRAG, { defines: { NK: quality ? 4 : 3 } }); tilt.add(m); group.add(tilt); const m4 = new THREE.Matrix4(); let extra = 0;
  const br = m.onBeforeRender; m.onBeforeRender = () => { br(); m4.extractRotation(m.matrixWorld); u.toWorld.value.setFromMatrix4(m4); };
  return { group, setSky(s, gain) { u.sky.value = s || starFallback(); if (gain != null) u.skyGain.value = gain; },
    update(t, dt, s) { const h = s?.hover || 0; extra += (dt || 0) * h * .8; u.T.value = 40 + t + extra; u.t.value = t; u.heat.value = h + .18 * breathe(t * 1.7, 4);
      tilt.rotation.set(.235 + .022 * breathe(t, 1) + .10 * h * (s?.py || 0), .1 * h * (s?.px || 0), -.23 + .025 * breathe(t, 3)); },
    dispose() { release('noise.png'); disposeAll(group); } };
}
