// Earth and Moon, traced per pixel so the limb is a true curve at any distance.
//
//   const earth = createEarth(THREE, { base: './img/' });  scene.add(earth.object3D);
//   each frame: earth.update(ctx, earthWorldPos)           // earthWorldPos: heliocentric doubles
//
// Shape: WGS84 ellipsoid. Tilt 23.4393 deg. World axes = (x_ecl, z_ecl, -y_ecl), x toward the March equinox point.
// Air: single scattering by molecules (scale height 8 km) and haze (1.2 km), absorption by ozone, plus a small
// constant term standing in for light scattered more than once.
//
// Not to scale in brightness or relief, on purpose (label these on the page):
//  - city lights are far brighter than real ones next to daylight (uCity)
//  - hills are shaded about 6 times steeper than they are (uRelief)
//  - clouds are generated, not today's weather, and the sky is kept mostly clear around the launch site
import { C } from './model.js';
import { loops } from './loops.js';
import { WGS, OMEGA, geodetic, enu, spin, vec } from './ascent.js';
const { add, mul, dot, len, unit, cross } = vec;
const rad = Math.PI / 180, cosE = Math.cos(C.earth.tilt * rad), sinE = Math.sin(C.earth.tilt * rad);

// equatorial inertial (x equinox, z north) <-> world
export const eqToWorld = q => [q[0], -q[1] * sinE + q[2] * cosE, -(q[1] * cosE + q[2] * sinE)];
export const worldToEq = w => [w[0], -w[1] * sinE - w[2] * cosE, w[1] * cosE - w[2] * sinE];
export const NORTH = eqToWorld([0, 0, 1]);
// Greenwich sidereal angle at simulation time 0 (the real value for 1 January 2000, 12:00 UT). Any value would do: launch times are found from the Sun
const THETA0 = 280.46062 * rad;
export const earthAngle = t => THETA0 + OMEGA * t;

export const NOISE = /* glsl */`
uniform int ZERO;   // always 0. Windows does not know that, so it keeps the loops as loops. Written out in full they took it a minute on a first visit
uvec3 pcg3(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 h33(ivec3 p){ return vec3(pcg3(uvec3(p)) >> 8u) * (1./16777215.); }
float gnoise(vec3 x){ ivec3 i=ivec3(floor(x)); vec3 f=fract(x), u=f*f*f*(f*(f*6.-15.)+10.);
  #define G(a) dot(h33(i+ivec3 a)*2.-1., f-vec3 a)
  return 1.15*mix(mix(mix(G((0,0,0)),G((1,0,0)),u.x),mix(G((0,1,0)),G((1,1,0)),u.x),u.y),mix(mix(G((0,0,1)),G((1,0,1)),u.x),mix(G((0,1,1)),G((1,1,1)),u.x),u.y),u.z); }
float fbm(vec3 p,int n){ float a=.5,s=0.; for(int i=0;i<n + ZERO;i++){ s+=a*gnoise(p); p=p*2.03+vec3(17.3,9.1,4.7); a*=.5; } return s; }
// octaves fade out before they get smaller than a pixel. w = pixel size in noise units
float fbmF(vec3 p,float w,int n){ float a=.5,s=0.; for(int i=0;i<n + ZERO;i++){ float k=1.-smoothstep(.25,.6,w); if(k<=0.)break; s+=a*k*gnoise(p); p=p*2.03+vec3(17.3,9.1,4.7); w*=2.03; a*=.5; } return s; }
float worley(vec3 x){ ivec3 i=ivec3(floor(x)); vec3 f=fract(x); float d=9.; for(int a=-1;a<=1 + ZERO;a++)for(int b=-1;b<=1 + ZERO;b++)for(int c=-1;c<=1 + ZERO;c++){ ivec3 g=ivec3(a,b,c); vec3 r=vec3(g)+h33(i+g)-f; d=min(d,dot(r,r)); } return sqrt(d); }
`;

export const ATMO = /* glsl */`
const float RE=${WGS.a.toFixed(1)}, HATM=1.0e5, HR=8000., HM=1200., HO=25000.;
const vec3 bR=vec3(5.802e-6,13.558e-6,33.1e-6), bO=vec3(.650e-6,1.881e-6,.085e-6)*15000.;
const float bM=3.996e-6, bMx=4.44e-6;
float cork(float X,float c){ float k=sqrt(1.5707963*X); return k/((k-1.)*c+1.); }
// air mass (in metres of sea-level air) from height h toward a direction with cosine c, after Schueler 2012
float column(float h,float c,float H){ float X=(RE+h)/H, d=exp(-h/H)*H; if(c>=0.) return d*cork(X,c);
  float x0=sqrt(max(0.,1.-c*c))*X; return 2.*H*exp(min(60.,-h/H+X-x0))*sqrt(1.5707963*x0) - d*cork(X,-c); }
float ozone(float h,float c){ float r=(RE+h)/(RE+HO), s=sqrt(max(.004,1.-r*r*(1.-c*c))); if(h<HO) return 1./s; return c>0.||r*sqrt(1.-c*c)>1.?0.:2./s; }
vec3 sunT(float h,float c){ h=max(h,0.); return exp(-(bR*column(h,c,HR)+bMx*column(h,c,HM)+bO*ozone(h,c))); }
// diffuse light from the whole sky on level ground, white = 1. Fit to clear-sky measurements, twilight included.
vec3 skyLight(float c){ return vec3(.075,.115,.19)*smoothstep(-.16,.55,c)*(.25+.75*smoothstep(-.05,.35,c)); }
// ray: point = o + d*s, |o|^2-RE^2 = cc, dot(o,d) = b
float hAt(float cc,float b,float s){ float q=cc+(2.*b+s)*s; return q/(RE+sqrt(max(1.,RE*RE+q))); }
void scatter(vec3 o,vec3 d,float cc,float b,float s0,float s1,vec3 sun,out vec3 S,out vec3 T){
  float mu=dot(d,sun), pR=.0596831*(1.+mu*mu), g=.80, pM=.1193662*(1.-g*g)/(2.+g*g)*(1.+mu*mu)/pow(1.+g*g-2.*g*mu,1.5);
  float sc=clamp(-b,s0,s1), A=sqrt(max(0.,sc-s0)), B=sqrt(max(0.,s1-sc)), n=float(STEPS); vec3 od=vec3(0.); S=vec3(0.);
  // samples bunch up where the ray is lowest
  for(int i=0;i<STEPS + ZERO;i++){ float u=(float(i)+.5)/n*(A+B)-A, ds=2.*abs(u)*(A+B)/n, s=sc+sign(u)*u*u, h=max(0.,hAt(cc,b,s));
    vec3 p=o+d*s; float c=dot(p,sun)/(RE+h), eR=exp(-h/HR), eM=exp(-h/HM), oz=max(0.,1.-abs(h-HO)/15000.);
    vec3 dod=(bR*eR+bMx*eM+bO/15000.*oz)*ds; vec3 Tv=exp(-(od+dod*.5)); od+=dod;
    vec3 Ts=sunT(h,c), ms=skyLight(c)*1.8;
    S+=Tv*ds*(bR*eR*(Ts*pR*3.14159265+ms)+bM*eM*(Ts*pM*3.14159265+ms)); }
  T=exp(-od); }
`;

const VERT = /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec4 vClip;
void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); vClip=gl_Position;
#include <logdepthbuf_vertex>
}`;
// exact view ray from clip position, so nothing depends on large vertex coordinates
const RAY = /* glsl */`
varying vec4 vClip; uniform vec4 uProj; uniform mat3 uCamRot;
vec3 rayWorld(out float fwd){ vec2 n=vClip.xy/vClip.w; vec3 v=normalize(vec3((n.x+uProj.z)/uProj.x,(n.y+uProj.w)/uProj.y,-1.)); fwd=-v.z; return uCamRot*v; }
void writeDepth(float t,float fwd){
#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
  gl_FragDepth=log2(1.+max(0.,t*fwd))*logDepthBufFC*.5;
#endif
}`;

const HEAD = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
#include <common>
#include <logdepthbuf_pars_fragment>
${RAY}
uniform mat3 uToFixed;      // world -> Earth-fixed
uniform vec3 uO; uniform float uCC,uH,uFar,uPix,uTime; uniform vec3 uSun;
uniform sampler2D uDay,uNight,uTopo,uWater,uCloud; uniform float uCity,uRelief,uCloudRot,uCloudOn;
uniform vec3 uCamSite; uniform mat3 uToSite; uniform vec3 uSunSite; uniform float uSite; uniform vec3 uPad;
uniform vec4 uOccA[4]; uniform vec4 uOccB[4]; uniform vec4 uGlow; uniform vec3 uGlowCol;
const float HC=6000.;
${NOISE}
${ATMO}
const float AB=${(WGS.a / WGS.b).toFixed(12)};
vec2 toUV(vec3 g){ return vec2(atan(g.y,g.x)*.15915494+.5, asin(clamp(g.z,-1.,1.))*.31830989+.5); }
vec4 texG(sampler2D t,vec2 uv,vec2 dx,vec2 dy){ return textureGrad(t,uv,dx,dy); }
// ray set-up shared by ground and sky passes. s runs in stretched space, metres = s/L
struct Ray{ vec3 dW,d,o; float cc,b,L,fwd,off; };
Ray setup(){ Ray r; r.dW=rayWorld(r.fwd); vec3 e=uToFixed*r.dW; e.z*=AB; r.L=length(e); r.d=e/r.L; r.o=uO; r.cc=uCC; r.b=dot(uO,r.d); r.off=0.;
  if(uFar>.5){ r.off=-r.b; r.o=uO-r.d*r.b; r.b=0.; r.cc=dot(r.o,r.o)-RE*RE; } return r; }
// nearest crossing in front of the camera with the shell at height hs; NONE when there is none
const float NONE=-1e30;
float shell(Ray r,float hs,bool inner){ float c=r.cc-hs*(2.*RE+hs), q=r.b*r.b-c; if(q<0.) return NONE; q=sqrt(q); float s0=-r.off;
  float a=r.b<0.? c/(-r.b+q) : -r.b-q, b2=r.b<0.? -r.b+q : -c/(r.b+q); if(r.b==0.){ a=-q; b2=q; }
  if(inner) return b2>s0?b2:NONE; return a>s0?a:NONE; }
// cloud amount 0..1 at a direction from the centre (stretched frame)
float cloudMap(vec3 n,vec2 dx,vec2 dy,float px){ float c=cos(uCloudRot),s=sin(uCloudRot); vec3 m=vec3(c*n.x+s*n.y,-s*n.x+c*n.y,n.z);
  vec2 uv=toUV(m); float k=texG(uCloud,uv,dx,dy).r;
  if(px<9000. && k>.002 && k<.998){ vec3 q=m*RE/21000.; float w=px/21000., f=fbmF(q+.6*vec3(gnoise(q*.7),gnoise(q*.7+7.),0.),w,6); k=clamp(k+f*2.7*sqrt(k*(1.-k))*(1.-smoothstep(3500.,9000.,px)),0.,1.); }
  vec3 w=n-uPad; k*=1.-.93*exp(-dot(w,w)*RE*RE/(2.*3.2e5*3.2e5))*uSite; return k*uCloudOn; }
vec3 cloudLight(vec3 n,float k,float kSun,vec3 V){ float c=dot(n,uSun); vec3 E=sunT(HC,c); float rel=clamp(.45+3.4*(k-kSun)+.35*(k-.5),0.,1.);
  float lam=smoothstep(-.03,.10,c)*(.18+.82*pow(max(c,0.),.75)); float fw=pow(max(0.,dot(-V,uSun)),6.);   // thin edges glow toward the Sun
  return .92*E*lam*(.50+.62*rel)*(1.+.8*fw*(1.-k)) + .85*skyLight(c); }
float occlude(vec3 g){ float sh=1.; for(int i=0;i<4 + ZERO;i++){ if(uOccB[i].w<=0.) continue; vec3 a=uOccA[i].xyz,ax=uOccB[i].xyz; float Ls=uOccA[i].w,r=uOccB[i].w; vec3 w=g-a;
    float bb=dot(uSunSite,ax),d1=dot(uSunSite,w),e=dot(ax,w),D=1.-bb*bb; float ta=clamp(D>1e-4?(e-bb*d1)/D:e,0.,Ls), ts=max(0.,bb*ta-d1);
    float dist=length(w+uSunSite*ts-ax*ta), pen=ts*.00465+.05; sh*=mix(1.,smoothstep(r-pen,r+pen,dist),step(1e-3,ts)); } return sh; }
`;

const GROUND = HEAD + /* glsl */`
float D_GGX(float nh,float a){ float k=nh*nh*(a*a-1.)+1.; return a*a/(3.14159265*k*k); }
#ifdef SITE
// the few kilometres around the pad: x east, y north, z up, metres
vec3 siteGround(vec3 g,float px,out float sea,out float rough,out float e){
  vec2 p=g.xy; float w=px; rough=1.;
  // open ocean to the west and south. e = metres seaward of the waterline
  float west=-p.x-455.-420.*gnoise(vec3(p.y/5200.,8.3,0.))*smoothstep(900.,5000.,abs(p.y))-60.*gnoise(vec3(p.y/900.,1.3,0.)), south=-p.y-1300.-330.*gnoise(vec3(p.x/3100.,5.3,0.));
  float k=clamp(.5+.5*(west-south)/420.,0.,1.); e=mix(south,west,k)+420.*k*(1.-k)-18.*gnoise(vec3(p/170.,4.3))-4.*gnoise(vec3(p/31.,2.3));
  float n1=fbmF(vec3(p/240.,2.),w/240.,7), n2=fbmF(vec3(p/23.,5.),w/23.,6), n3=fbmF(vec3(p/1500.,8.),w/1500.,5), n4=fbmF(vec3(p/3.1,3.),w/3.1,5), tuft=smoothstep(-.02,.30,n4+.35*n2);
  float swash=3.*sin(uTime*.55+(p.x+p.y)*.012)+2.*gnoise(vec3(p/40.,uTime*.12));
  sea=smoothstep(-1.5-w,1.5+w,e+swash);
  vec3 sand=vec3(.45,.375,.27)*(1.+.35*n2+.2*n1+.45*n4), wet=sand*.42;
  vec3 col=mix(sand,wet,smoothstep(-26.,-3.,e+4.*n2));
  // dune ridge, then salt grass and mud flat inland
  float veg=smoothstep(.02,.30,n1+.75*n2+.55*n4+.18)*smoothstep(-60.,-95.,e+30.*n1);
  vec3 grass=mix(vec3(.105,.115,.045),vec3(.20,.175,.085),clamp(.5+1.6*n2,0.,1.))*(1.+.5*n2)*mix(1.25,.62,tuft);
  float flat1=smoothstep(.02,.16,n3)*smoothstep(-260.,-520.,e);
  vec3 mud=mix(vec3(.30,.265,.205),vec3(.17,.155,.125),smoothstep(-.1,.3,n1));
  col=mix(col,grass,veg*.92); col=mix(col,mud,flat1);
  float pool=smoothstep(.20,.24,n3)*smoothstep(-300.,-560.,e); sea=max(sea,pool*.96);
  col=mix(col,vec3(.175,.165,.105)*(1.+.5*n3),.85*smoothstep(8.,45.,px));
  // hardstanding: apron, road, tank farm yard
  float r=length(p), box=max(abs(p.x+60.)-165.,abs(p.y+5.)-92.), yard=max(abs(p.x+182.)-62.,abs(p.y-118.)-58.), road=max(abs(p.y+38.+.02*p.x)-6.,90.-p.x), pav=min(min(box,yard),road);
  float con=1.-smoothstep(-.4-w,.4+w,pav), gravel=1.-smoothstep(0.,9.+w,pav+3.*n2);
  vec2 j=abs(fract(p/7.5)-.5)*7.5; float joint=(1.-smoothstep(.0,.05+w*.7,3.75-max(j.x,j.y)))*smoothstep(1.2,.1,w);
  float stain=fbmF(vec3(p/14.,9.),w/14.,6), burn=exp(-pow(max(0.,r-8.)/26.,1.4));
  vec3 cc=vec3(.36,.345,.32)*(1.+.30*stain+.12*n2+.22*n4)*(1.-.35*joint); cc=mix(cc,vec3(.10,.09,.08)*(1.+.6*stain),burn*.75);
  float wetc=.7*smoothstep(-.10,.45,stain+.45*exp(-r*r/3600.))*con; cc*=1.-.38*wetc; rough=mix(1.,.28,wetc);
  col=mix(col,vec3(.30,.265,.21)*(1.+.4*n2),gravel); col=mix(col,cc,con);
  float mark=(1.-smoothstep(.12,.18+w,abs(abs(p.y+38.+.02*p.x)-5.4)))*step(110.,p.x); col=mix(col,vec3(.5),mark*con*.6);
  float keep=1.-max(con,gravel); sea*=keep;
  return max(col,0.); }
vec3 waves(vec2 p,float w){ // ripples from three noise bands, in metres
  vec2 g=vec2(0.); float a=1.,l=38.; vec2 dir=vec2(1.,.45); for(int i=0;i<6 + ZERO;i++){ float k=1.-smoothstep(.2,.6,w/l); if(k<=0.)break; vec3 q=vec3((p-dir*uTime*sqrt(1.56*l)*.5)/l*vec2(1.,.55),uTime*.22+float(i)*7.); float e=.12;
    float c=gnoise(q); g+=a*k*vec2(gnoise(q+vec3(e,0,0))-c,gnoise(q+vec3(0,e,0))-c)/e; l*=.46; a*=.92; dir=vec2(dir.x*.8-dir.y*.6,dir.x*.6+dir.y*.8); } return vec3(-g*.085,1.); }
#endif

void main(){
  Ray r=setup(); float s=shell(r,0.,false); vec3 n=normalize(r.o+r.d*(s==NONE?0.:s)); vec3 g=normalize(vec3(n.xy,n.z*AB));
  vec2 uv=toUV(g), dx=dFdx(uv), dy=dFdy(uv); dx.x-=floor(dx.x+.5); dy.x-=floor(dy.x+.5);
  vec2 lim=vec2(.02); dx=clamp(dx,-lim,lim); dy=clamp(dy,-lim,lim);
  if(s==NONE) discard;
  float t=(s+r.off)/r.L; writeDepth(t,r.fwd);
  vec3 V=-normalize(uToFixed*r.dW); float nv=max(.02,dot(g,V)), px=t*uPix/sqrt(nv);
  float c0=dot(g,uSun); vec3 sunE=sunT(0.,c0), N=g;
  vec3 day=texG(uDay,uv,dx,dy).rgb; vec3 wt=texG(uWater,uv,dx,dy).rgb; float ice=smoothstep(.25,.6,min(day.r,day.b));
  float sea=smoothstep(.35,.65,wt.r)*(1.-ice), rough=1.;
  vec3 land=pow(day,vec3(.90,.92,.95))*1.12; 
  // detail below the 10 km grain of the picture
  if(px<14000.){ vec3 q=n*RE/9000.; float f=fbmF(q,px/9000.,8); land*=1.+f*1.1*(1.-smoothstep(4000.,14000.,px)); }
  // relief from the height map
  { vec3 E=normalize(vec3(-g.y,g.x,1e-6)), No=cross(g,E); vec2 st=vec2(1./2048.,1./1024.); float cl=max(.15,sqrt(1.-g.z*g.z)), h0=texG(uTopo,uv,dx,dy).r;
    float hx=texG(uTopo,uv+vec2(st.x,0),dx,dy).r-h0, hy=texG(uTopo,uv+vec2(0,st.y),dx,dy).r-h0; N=normalize(g-uRelief*(1.-sea)*7500./19570.*(E*hx/cl+No*hy)); }
  // open sea: deep water is nearly black-blue, shelves a little lighter
  float shelf=smoothstep(.02,.16,day.b); vec3 water=mix(vec3(.003,.010,.024),vec3(.007,.034,.058),shelf*.8);
  vec3 alb=mix(land,water,sea); float a=.24; vec3 Ng=g; float occ=1., near=0.; vec3 glow=vec3(0.);
#ifdef SITE
  if(uSite>.5 && t<4.5e5){ vec3 e=uCamSite+uToSite*(r.dW*t); float R=length(e.xy); near=1.-smoothstep(9000.,26000.,R);
    if(near>0.){ float sz,rg,ed; vec3 col=siteGround(e,px,sz,rg,ed); alb=mix(alb,mix(col,vec3(.010,.032,.040),sz),near); sea=mix(sea,sz,near); a=mix(a,.11,near); rough=mix(1.,rg,near);
      if(sz>0.){ vec3 wv=waves(e.xy,px); vec3 ns=normalize(wv); vec3 east=normalize(vec3(-g.y,g.x,0.)), nor=cross(g,east); Ng=normalize(east*ns.x+nor*ns.y+g*ns.z);
        float br=smoothstep(-20.,10.,ed)*smoothstep(150.,30.,ed), fo=smoothstep(.12,.42,fbmF(vec3((e.xy-vec2(uTime*1.6,0.))/vec2(16.,60.),uTime*.05),px/16.,6)+.22*br*sin(ed*.11+uTime*.5)-.02)*br; alb=mix(alb,vec3(.7),fo*near*.85); }
      if(R<6000.) occ=occlude(vec3(e.xy,0.));
      if(uGlow.w>0.){ vec3 L=uGlow.xyz-vec3(e.xy,0.); float d2=dot(L,L)+uGlow.w*uGlow.w; glow=uGlowCol*max(0.,L.z/sqrt(d2))/d2*alb; } } }
#endif
  // cloud shadow
  float hs=HC/max(.12,c0); vec3 ns=normalize(n+uSun*hs/RE*smoothstep(-.02,.1,c0)); float ksh=cloudMap(ns,dx,dy,max(px,2500.)), shade=(1.-.78*smoothstep(.08,.8,ksh))*occ;
  float nl=max(0.,dot(N,uSun)), nlg=max(0.,c0); float term=smoothstep(-.006,.012,c0);
  vec3 direct=sunE*mix(nl,nlg,sea)*shade*term, amb=skyLight(c0)*(.55+.45*shade);
  vec3 col=alb*(direct+amb)+glow;
  { // sea (and wet concrete) reflection: sun glitter plus sky
    float wetK=max(sea,(1.-rough)*.8); if(wetK>.01){ vec3 H=normalize(V+uSun); float nh=max(0.,dot(Ng,H)), vh=max(0.,dot(V,H)), nvw=max(.03,dot(Ng,V)), nls=max(0.,dot(Ng,uSun)); float al=mix(max(a,.02),.16,1.-sea);
      float F=.02+.98*pow(1.-vh,5.), k=al*.5, G=1./((nvw*(1.-k)+k)*(max(nls,.02)*(1.-k)+k)*4.);
      col+=wetK*sunE*shade*term*min(60.,3.14159265*D_GGX(nh,max(.02,al*al))*F*G)*nls;
      float Fv=.02+.98*pow(1.-nvw,5.)*.72; vec3 sky=skyLight(c0)*vec3(1.05,1.05,1.)*(1.+1.2*pow(1.-nvw,3.)); col=mix(col,col*(1.-Fv)+sky*Fv,wetK); } }
  // city lights, only after dusk
  vec3 nt=texG(uNight,uv,dx,dy).rgb; float li=max(0.,nt.r-.55*nt.b-.004); float ng=1.-smoothstep(-.12,.02,c0);
  col+=uCity*ng*pow(li,1.15)*mix(vec3(1.,.76,.46),vec3(1.,.92,.78),smoothstep(.03,.3,li));
  float s0=-r.off; float top=shell(r,HATM,false); if(top>s0) s0=top; vec3 S,T;
  // clouds seen from above
  float sc=uH>HC? shell(r,HC,false):NONE;
  if(sc!=NONE){ vec3 nc=normalize(r.o+r.d*sc); float k=cloudMap(nc,dx,dy,px); if(k>.003){ vec3 tn=uSun-nc*dot(uSun,nc); float ks=cloudMap(normalize(nc+tn*max(.0016,px*2./RE)),dx,dy,max(px,2500.)); float cv=max(.12,dot(nc,V)), al=1.-exp(-3.4*k*k*(.55+.45/cv)-.9*k);
      col=mix(col,cloudLight(nc,k,ks,V),al); } }
  scatter(r.o,r.d,r.cc,r.b,s0,s,uSun,S,T);
  gl_FragColor=vec4(col*T+S,1.); }`;

const SKY = HEAD + /* glsl */`
void main(){
  Ray r=setup(); float e1=shell(r,HATM,true); if(e1==NONE||shell(r,0.,false)!=NONE) discard;
  float s0=max(-r.off,shell(r,HATM,false));
  writeDepth((e1+r.off)/r.L,r.fwd); vec3 S,T; scatter(r.o,r.d,r.cc,r.b,s0,e1,uSun,S,T);
  float al=0.; vec3 cc=vec3(0.);
  float sc=shell(r,HC,uH<HC); if(sc!=NONE){ vec3 n=normalize(r.o+r.d*sc); float t=(sc+r.off)/r.L, cv=max(.03,abs(dot(n,r.d))), px=t*uPix/sqrt(cv); vec2 g=vec2(px/4.0e7); 
    float k=cloudMap(n,vec2(g.x,0.),vec2(0.,g.y),px); if(k>.003){ vec3 tn=uSun-n*dot(uSun,n); float ks=cloudMap(normalize(n+tn*max(.0004,px*2./RE)),vec2(g.x,0.),vec2(0.,g.y),px);
      al=1.-exp(-3.4*k*k*(.55+.45/max(cv,.12))-.9*k); vec3 V=-normalize(uToFixed*r.dW); cc=cloudLight(n,k,ks,V)*(uH<HC?mix(1.,.62,k):1.);
      float od=t*exp(-min(uH,HC)*.5/HR); vec3 Tc=exp(-(bR*min(od,3.0e5)+bMx*min(t,8.0e4)*exp(-uH/HM))); cc=cc*Tc; al*=max(Tc.g,.0); cc/=max(Tc.g,1e-3); } }
  S=S*(1.-.85*al)+cc*al; float a=1.-(1.-al)*dot(T,vec3(.3,.5,.2));
  gl_FragColor=vec4(S,a); }`;

// one-off picture of the world's cloud cover, equirectangular, drawn by the GPU on first use
const CLOUD_BAKE = /* glsl */`
precision highp float; precision highp int; varying vec2 vUv; ${NOISE}
vec3 rot(vec3 p,vec3 k,float a){ float c=cos(a); return p*c+cross(k,p)*sin(a)+k*dot(k,p)*(1.-c); }
vec3 at(float la,float lo){ la*=.01745329; lo*=.01745329; return vec3(cos(la)*cos(lo),cos(la)*sin(lo),sin(la)); }
void main(){ float lo=(vUv.x-.5)*6.2831853, la=(vUv.y-.5)*3.14159265; vec3 p=vec3(cos(la)*cos(lo),cos(la)*sin(lo),sin(la)); float L=la*57.29578;
  // winding of the mid-latitude storms: turn the sample point about each storm centre, more the closer it is
  vec3 q=p; float eye=0., arm=0.;
  for(int i=0;i<22 + ZERO;i++){ vec3 h=h33(ivec3(i,7,3)), h2=h33(ivec3(i,2,9)); float s=i<11?1.:-1., lat=s*(38.+24.*h.x); vec3 k=at(lat,h.y*360.); float d=acos(clamp(dot(p,k),-1.,1.)), R=.09+.13*h.z; float w=exp(-d*d/(R*R));
    q=rot(q,k,-s*w*(2.6+2.2*h2.x)*(1.-.55*smoothstep(0.,R*.4,d))); arm+=w; }
  for(int i=0;i<4 + ZERO;i++){ vec3 h=h33(ivec3(i,17,5)); float s=i<2?1.:-1.; vec3 k=at(s*(13.+8.*h.x),40.+h.y*280.); float d=acos(clamp(dot(p,k),-1.,1.)), R=.05+.03*h.z, w=exp(-d*d/(R*R)); q=rot(q,k,-s*w*5.); eye+=w*.55*smoothstep(.0,.006,d); }
  vec3 st=vec3(1.,1.,1.55); // bands run east-west
  vec3 w1=vec3(fbm(q*2.1*st+3.1,4),fbm(q*2.1*st+11.7,4),fbm(q*2.1*st+23.5,4)); vec3 u=q+w1*.34;
  vec3 w2=vec3(fbm(u*6.*st+5.,4),fbm(u*6.*st+15.,4),fbm(u*6.*st+27.,4)); vec3 v=u+w2*.05;
  float big=fbm(v*3.2*st,5), fine=fbm(v*13.*st+9.,6), hf=fbm(v*52.+31.,5);
  float itcz=exp(-pow((L-5.-4.*sin(lo*2.+1.))/6.5,2.)), storm=exp(-pow((abs(L)-52.)/15.,2.)), dryb=exp(-pow((abs(L)-23.)/9.,2.)), pol=smoothstep(66.,82.,abs(L));
  float cover=-.10+.20*itcz+.27*storm-.17*dryb+.06*pol+.20*min(arm,1.2)+eye;
  float x=big*1.25+fine*.75+hf*.32+cover; float k=pow(smoothstep(-.02,.86,x),.85);
  // tropical cells: many small bright towers
  float cell=1.-worley(v*34.); k=max(k,smoothstep(.25,.75,cell*.9+fine*.9+hf*.5)*smoothstep(.25,.9,itcz+big*1.4)*.95);
  // low cloud decks off the west coasts, broken into cells
  float deck=0.; deck=max(deck,1.-smoothstep(.02,.34,length(p-at(-18.,-84.)))); deck=max(deck,1.-smoothstep(.02,.30,length(p-at(-16.,3.)))); deck=max(deck,1.-smoothstep(.02,.26,length(p-at(28.,-125.)))); deck=max(deck,1.-smoothstep(.02,.27,length(p-at(-28.,100.))));
  deck=smoothstep(.12,.75,deck+big*1.3+fine*.7-.12); float wo=worley(v*46.+fine*1.2); k=max(k,deck*smoothstep(.78,.35,wo+big*.4-.05)*.62*smoothstep(-.35,.15,big+fine+.1));
  // thin high streaks
  vec3 sw=rot(v,normalize(vec3(.2,.1,1.)),.9*big); float ci=fbm(sw*vec3(9.,9.,42.)+w2*2.,6); k=max(k,.42*smoothstep(.02,.42,ci+big*.55-.08));
  gl_FragColor=vec4(clamp(k,0.,1.),0.,0.,1.); }`;

export function createEarth(THREE, { base = './img/', steps = 16, cloudSize = 4096, site = { lat: 34.6, lon: -120.6 } } = {}) {
  const object3D = new THREE.Group(); object3D.name = 'earth';
  const loader = new THREE.TextureLoader(); const waits = [];
  const tex = (file, srgb) => { let ok; waits.push(new Promise(r => ok = r)); const t = loader.load(base + file, () => ok(true), undefined, () => { console.warn('missing texture', file); ok(false); });
    t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; };
  const cloudRT = new THREE.WebGLRenderTarget(cloudSize, cloudSize / 2, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, anisotropy: 8 });
  const v4s = () => [0, 1, 2, 3].map(() => new THREE.Vector4());
  const U = {
    uProj: { value: new THREE.Vector4() }, uCamRot: { value: new THREE.Matrix3() }, uToFixed: { value: new THREE.Matrix3() }, uO: { value: new THREE.Vector3() }, uCC: { value: 0 }, uH: { value: 0 }, uFar: { value: 0 }, uPix: { value: .001 }, uTime: { value: 0 }, uSun: { value: new THREE.Vector3(1, 0, 0) },
    uDay: { value: tex('earth-blue-marble.webp', true) }, uNight: { value: tex('earth-night.webp', true) }, uTopo: { value: tex('earth-topology.webp') }, uWater: { value: tex('earth-water.webp') }, uCloud: { value: cloudRT.texture },
    uCity: { value: 9 }, uRelief: { value: 6 }, uCloudRot: { value: 0 }, uCloudOn: { value: 1 },
    uSite: { value: 1 }, uCamSite: { value: new THREE.Vector3() }, uToSite: { value: new THREE.Matrix3() }, uSunSite: { value: new THREE.Vector3(0, 0, 1) }, uPad: { value: new THREE.Vector3() },
    uOccA: { value: v4s() }, uOccB: { value: v4s() }, uGlow: { value: new THREE.Vector4() }, uGlowCol: { value: new THREE.Color(0, 0, 0) },
  };
  const geo = new THREE.SphereGeometry((WGS.a + 1e5) * 1.006, 64, 40);
  const mk = (frag, extra) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: loops(frag), defines: { STEPS: steps }, side: THREE.BackSide, toneMapped: false, ...extra })); m.frustumCulled = false; object3D.add(m); return m; };
  const ground = mk(GROUND); ground.name = 'earth-ground';
  // The beach around the launch pad is only calculated while the rocket stands there. It makes the program much longer.
  const plain = ground.material, beach = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: loops(GROUND), defines: { STEPS: steps, SITE: 1 }, side: THREE.BackSide, toneMapped: false });
  const site2 = on => { ground.material = on ? beach : plain; }, beachMesh = () => { const m = new THREE.Mesh(geo, beach); m.frustumCulled = false; return m; };
  const sky = mk(SKY, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); sky.renderOrder = 50; sky.name = 'earth-sky';

  // The cloud map was painted once with the code above (CLOUD_BAKE) and is kept as a picture. Painting it on every visitor's computer took 13 seconds. If the picture is missing, it is painted after all.
  let baked = false, map = null, there = null; waits.push(new Promise(ok => { map = loader.load(base + (cloudSize > 2048 ? 'clouds.webp' : 'clouds-small.webp'), () => { there = true; ok(true); }, undefined, () => { there = false; ok(true); }); map.colorSpace = THREE.NoColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; }));
  function prepare(renderer) {                 // runs by itself on the first frame if not called
    if (baked || there === null) return; baked = true;
    const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: there ? 'varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor=vec4(texture2D(t,vUv).r,0.,0.,1.); }' : loops(CLOUD_BAKE), uniforms: { t: { value: map } }, depthTest: false, depthWrite: false, toneMapped: false }));
    q.frustumCulled = false; sc.add(q); const old = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(cloudRT); renderer.render(sc, cam); renderer.setRenderTarget(old); renderer.autoClear = ac; q.geometry.dispose(); q.material.dispose(); map.dispose();
  }
  ground.onBeforeRender = renderer => prepare(renderer);

  // --- coordinates. ECEF: x Greenwich, z north. "local" = Earth-centred, world axis directions.
  const ecefToLocal = (e, t) => eqToWorld(spin(e, earthAngle(t)));
  const localToEcef = (w, t) => spin(worldToEq(w), -earthAngle(t));
  function siteFrame(lat, lon, t, h = 0) { const f = enu(lat, lon); return { pos: ecefToLocal(geodetic(lat, lon, h), t), east: ecefToLocal(f.east, t), north: ecefToLocal(f.north, t), up: ecefToLocal(f.up, t), vel: (() => { const p = geodetic(lat, lon, h); return ecefToLocal([-OMEGA * p[1], OMEGA * p[0], 0], t); })() }; }
  // local solar time in hours at a longitude, for Earth at heliocentric world position `e`
  function solarHour(lon, t, e) { const s = worldToEq(unit(mul(e, -1))); let h = 12 + (lon * rad + earthAngle(t) - Math.atan2(s[1], s[0])) / rad / 15; return ((h % 24) + 24) % 24; }
  const setMat3 = (m, a, b, c) => m.set(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  const padE = geodetic(site.lat, site.lon, 0), padN = unit([padE[0], padE[1], padE[2] * WGS.a / WGS.b]); U.uPad.value.set(...padN);
  const m4 = new THREE.Matrix4();

  const api = {
    object3D, ground, sky, uniforms: U, prepare, showSite: site2, beachMesh, siteFrame, ecefToLocal, localToEcef, solarHour, cloudTexture: cloudRT.texture, sunDir: [1, 0, 0],
    ready: Promise.all(waits).then(r => r.every(Boolean)),
    // shadows of tall things at the launch site: up to 4 capsules {base:[e,n,u], axis:[e,n,u], length, radius}
    setSiteShadows(list) { for (let i = 0; i < 4; i++) { const o = list[i]; if (o) { U.uOccA.value[i].set(...o.base, o.length); U.uOccB.value[i].set(...o.axis, o.radius); } else U.uOccB.value[i].w = 0; } },
    setSiteGlow(pos, size, color) { U.uGlow.value.set(...(pos || [0, 0, 0]), size || 0); if (color) U.uGlowCol.value.setRGB(...color); },
    update(ctx, earthPos) {
      const cam = [ctx.cam[0] - earthPos[0], ctx.cam[1] - earthPos[1], ctx.cam[2] - earthPos[2]], t = ctx.t;
      object3D.position.set(-cam[0], -cam[1], -cam[2]);
      const sun = unit(mul(earthPos, -1)); api.sunDir = sun; U.uSun.value.set(...localToEcef(sun, t));
      setMat3(U.uToFixed.value, ecefToLocal([1, 0, 0], t), ecefToLocal([0, 1, 0], t), ecefToLocal([0, 0, 1], t));
      const e = localToEcef(cam, t), o = [e[0], e[1], e[2] * WGS.a / WGS.b], r = len(o), h = r - WGS.a;
      U.uO.value.set(...o); U.uCC.value = h * (r + WGS.a); U.uH.value = h; U.uFar.value = h > 2e6 ? 1 : 0;
      const c = ctx.camera; c.updateMatrixWorld(); const P = c.projectionMatrix.elements; U.uProj.value.set(P[0], P[5], P[8], P[9]); U.uCamRot.value.setFromMatrix4(m4.extractRotation(c.matrixWorld)); U.uPix.value = 2 / (P[5] * (ctx.height || 800));
      U.uTime.value = t % 86400; U.uCloudRot.value = (1.3e-6 * t) % (2 * Math.PI);
      const f = enu(site.lat, site.lon), dl = add(e, padE, -1); U.uCamSite.value.set(dot(dl, f.east), dot(dl, f.north), dot(dl, f.up));
      const s = siteFrame(site.lat, site.lon, t); setMat3(U.uToSite.value, s.east, s.north, s.up); U.uSunSite.value.set(dot(sun, s.east), dot(sun, s.north), dot(sun, s.up));
    },
  };
  return api;
}

// ---------------------------------------------------------------------------------------------------------------------
// Moon: real radius and distance, always the same face to Earth, invented craters and maria (no map file).
export function createMoon(THREE) {
  const R = C.moon.R, period = 27.321661 * 86400, inc = 5.145 * rad;
  const U = { uProj: { value: new THREE.Vector4() }, uCamRot: { value: new THREE.Matrix3() }, uToFixed: { value: new THREE.Matrix3() }, uO: { value: new THREE.Vector3() }, uCC: { value: 0 }, uFar: { value: 0 }, uPix: { value: .001 }, uSun: { value: new THREE.Vector3(1, 0, 0) }, uEarth: { value: new THREE.Vector3(1, 0, 0) }, uShine: { value: 0 } };
  const frag = /* glsl */`
precision highp float; precision highp int;
#include <common>
#include <logdepthbuf_pars_fragment>
${RAY}
uniform mat3 uToFixed; uniform vec3 uO,uSun,uEarth; uniform float uCC,uFar,uPix,uShine; const float RM=${R.toFixed(1)};
${NOISE}
vec3 at(float la,float lo){ la*=.01745329; lo*=.01745329; return vec3(cos(la)*cos(lo),cos(la)*sin(lo),sin(la)); }
// height in km and brightness change from one size class of craters
vec2 craters(vec3 p,float f,float dens,float fresh){ vec3 x=p*f; ivec3 i=ivec3(floor(x)); vec3 fr=fract(x); vec2 o=vec2(0.); for(int a=-1;a<=1 + ZERO;a++)for(int b=-1;b<=1 + ZERO;b++)for(int c=-1;c<=1 + ZERO;c++){ ivec3 g=ivec3(a,b,c); vec3 h=h33(i+g), h2=h33(i+g+91); if(h2.x>dens) continue; vec3 r=vec3(g)+.2+.6*h-fr; float R=.14+.34*h2.y*h2.y, d=length(r)/R; if(d>2.6) continue;
    float bowl=d<1.? mix(-.55,-1.,smoothstep(.8,.35,d))+1.35*smoothstep(.55,1.,d) : .8*exp(-(d-1.)*3.2); o.x+=bowl*R/f*(d<2.6?1.-smoothstep(2.,2.6,d):0.); float fr2=step(1.-fresh,h2.z); o.y+=fr2*exp(-d*1.1)*(.7+.9*gnoise(normalize(r+1e-4)*7.))*(1.-smoothstep(1.8,2.6,d)); } return o; }
float maria(vec3 p){ vec3 q=p+.10*vec3(fbm(p*3.+1.,4),fbm(p*3.+9.,4),fbm(p*3.+17.,4))*2.; float m=-1.; // rough positions of the real seas, longitude 0 faces Earth
  #define S(la,lo,r) m=max(m,1.-length(q-at(la,lo))/(r));
  S(33.,-16.,.33) S(28.,18.,.21) S(8.,31.,.24) S(-8.,51.,.23) S(17.,59.,.13) S(18.,-57.,.42) S(-5.,-45.,.34) S(-21.,-17.,.21) S(-24.,-39.,.12) S(-15.,35.,.10) S(2.,3.,.12) S(56.,-5.,.15) S(-1.,-20.,.22)
  return smoothstep(-.03,.24,m+.42*fbm(p*7.,5))*(.82+.5*fbm(p*5.+40.,4)); }
float rays(vec3 p,vec3 c,float r){ vec3 v=p-c; float d=length(v); vec3 a=normalize(cross(c,vec3(.1,.2,1.))), b=cross(c,a); float an=atan(dot(v,a),dot(v,b)); vec3 q=vec3(cos(an),sin(an),0.); float k=pow(max(0.,.5+1.3*gnoise(q*5.+c*9.)),2.5)+.5*exp(-d*d/(r*r*.02)); return k*exp(-d/r*2.4)*smoothstep(.004,.03,d)+.8*exp(-pow(d/(.05*r+.012),2.)); }
void main(){ float fwd; vec3 dW=rayWorld(fwd), d=normalize(uToFixed*dW), o=uO; float b=dot(o,d), off=0., cc=uCC; if(uFar>.5){ off=-b; o=o-d*b; b=0.; cc=dot(o,o)-RM*RM; }
  float q=b*b-cc; if(q<0.) discard; q=sqrt(q); float s=uFar>.5?-q:cc/(-b+q); if(s<-off||(uFar<.5&&b>0.)) discard; float t=s+off; gl_FragDepth=0.; writeDepth(t,fwd);
  vec3 n=normalize(o+d*s); float nv=max(.03,-dot(n,d)), px=t*uPix/sqrt(nv)/RM; float mr=maria(n);
  vec2 k=vec2(0.); vec3 e1=normalize(cross(n,vec3(.31,.2,.93))), e2=cross(n,e1); float f=3.1; vec2 sl=vec2(0.); float dens=.30; float ry=0.;
  for(int i=0;i<7 + ZERO;i++){ if(px*f>.35) break; float w=(1.-smoothstep(.12,.35,px*f))*(i<2?.55:.85), ep=max(.015/f,px*.7), dn=min(.8,dens*pow(1.32,float(i)))*(i<4?mix(1.,.12,mr):.7); vec2 h0=craters(n,f,dn,i<2?.10:.16); sl+=w*vec2(craters(n+e1*ep,f,dn,0.).x-h0.x,craters(n+e2*ep,f,dn,0.).x-h0.x)/ep; ry+=w*h0.y*(i<3?1.:.4); f*=2.35; }
  { float w=px*9.; vec3 q=n*9.; float r0=fbmF(q,w,7), ep=max(.004,px); sl+=.055*(1.-.8*mr)*vec2(fbmF(q+e1*ep*9.,w,7)-r0,fbmF(q+e2*ep*9.,w,7)-r0)/ep; }
  vec3 N=normalize(n-(e1*sl.x+e2*sl.y)*.55);
  float alb=mix(.150,.072,mr)*(1.+.35*fbmF(n*12.,px*12.,6))+.05*min(ry,1.2)+.075*rays(n,at(-43.3,-11.2),.75)+.05*rays(n,at(9.6,-20.1),.32)+.045*rays(n,at(8.1,-38.),.22);
  float nl=max(0.,dot(N,uSun))*smoothstep(-.02,.03,dot(n,uSun)), nvv=max(.05,dot(N,-d)); float ph=dot(-d,uSun), opp=1.+.6*exp(-acos(clamp(ph,-1.,1.))*9.);
  float ls=2.*nl/(nl+nvv+1e-3); vec3 col=vec3(1.04,1.,.93)*alb*mix(nl,ls*.62,.7)*1.25*opp;     // Moon dust: flat disc, no limb darkening
  col+=vec3(.75,.9,1.15)*alb*uShine*max(0.,dot(N,uEarth)); gl_FragColor=vec4(col,1.); }`;
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(R * 1.012, 48, 32), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: loops(frag), side: THREE.BackSide, toneMapped: false })); mesh.frustumCulled = false; mesh.name = 'moon';
  const object3D = new THREE.Group(); object3D.add(mesh); const m4 = new THREE.Matrix4();
  // circular orbit about Earth, 5.145 deg to the ecliptic; starting longitudes are the J2000 values
  const relPos = t => { const L = 218.316 * rad + 2 * Math.PI * t / period, node = 125.08 * rad - 2 * Math.PI * t / (6798.38 * 86400), u = L - node, a = C.moon.a, x = Math.cos(u), y = Math.sin(u) * Math.cos(inc), z = Math.sin(u) * Math.sin(inc), X = x * Math.cos(node) - y * Math.sin(node), Y = x * Math.sin(node) + y * Math.cos(node); return [a * X, a * z, -a * Y]; };
  return { object3D, uniforms: U, relPos, positionAt: (t, earthPos) => add(earthPos, relPos(t)),
    update(ctx, moonPos, earthPos) {
      earthPos = earthPos || add(moonPos, relPos(ctx.t), -1); const cam = add(ctx.cam, moonPos, -1); object3D.position.set(-cam[0], -cam[1], -cam[2]);
      const toE = unit(add(earthPos, moonPos, -1)), z0 = [0, 1, 0], y = unit(cross(z0, toE)), z = cross(toE, y), F = w => [dot(w, toE), dot(w, y), dot(w, z)];   // fixed frame: x to Earth, z north
      U.uToFixed.value.set(toE[0], toE[1], toE[2], y[0], y[1], y[2], z[0], z[1], z[2]); const o = F(cam), r = len(o), h = r - R; U.uO.value.set(...o); U.uCC.value = h * (r + R); U.uFar.value = h > 1e6 ? 1 : 0;
      const sun = unit(mul(moonPos, -1)); U.uSun.value.set(...F(sun)); U.uEarth.value.set(1, 0, 0); const full = .5 * (1 + dot(unit(mul(earthPos, -1)), mul(toE, -1))) ; U.uShine.value = .30 * (C.earth.R / C.moon.a) ** 2 * full * 2 / 3;
      const c = ctx.camera; c.updateMatrixWorld(); const P = c.projectionMatrix.elements; U.uProj.value.set(P[0], P[5], P[8], P[9]); U.uCamRot.value.setFromMatrix4(m4.extractRotation(c.matrixWorld)); U.uPix.value = 2 / (P[5] * (ctx.height || 800));
    } };
}
