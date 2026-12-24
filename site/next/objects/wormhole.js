// Wormhole of the Ellis kind: distance to the middle r^2 = l^2 + a^2. A light path with aim b turns by 2K(k) in total, k = b/a if it goes through (b < a), a/b if it stays with us.
// K is the complete elliptic integral. The shader gets it exactly from the arithmetic-geometric mean, so no steps along the ray are needed.
import { THREE, GLSL, ball, texture, release, starFallback, disposeAll, breathe } from './lib.js';
export const info = { radius: 1 };
const FRAG = `precision highp float;varying vec3 vP,vO;uniform sampler2D sky,far;uniform mat3 toWorld,toFar;uniform vec3 star;uniform float a,t,skyGain,deep,R;
${GLSL.hash}${GLSL.equirect}
float K(float k2){float x=1.,y=sqrt(max(1.-k2,1e-9));for(int i=0;i<4;i++){float n=.5*(x+y);y=sqrt(x*y);x=n;}return 1.57079633/x;}
vec3 look(sampler2D s,vec3 d,float bias,float fa){float f=max(max(length(dFdx(d)),length(dFdy(d))),fa),lod=log2(max(1e-5,f*float(textureSize(s,0).x)*.15915494));return textureLod(s,eqUv(d),clamp(lod+bias,0.,9.)).rgb;}
void main(){vec3 rd=normalize(vP-vO),ro=vO;float rc=length(ro);vec3 e1=ro/rc;float cs=dot(rd,e1);if(cs>0.)discard;vec3 e2=normalize(rd-e1*cs);float b=rc*sqrt(max(0.,1.-cs*cs)),fb=max(fwidth(b),1e-6);if(b>R)discard;
float x=asin(min(1.,b/rc)),ph=x+a*a/(2.*b*b+1e-9)*(x*.5-sin(2.*x)*.25);if(b<.01)ph=x;
float k=b<a?b/a:a/b,kk=K(k*k),turn=2.*kk*(b<a?k:1.);
// our side
float al=turn-ph;vec3 d1=cos(al)*e1+sin(al)*e2;float w=smoothstep(.72*R,.97*R,b);d1=normalize(toWorld*normalize(mix(d1,rd,w)));
// the other side
float be=al*mix(1.,.70,deep);vec3 d2=toFar*(cos(be)*e1+sin(be)*e2);
float fal=fwidth(al)*.7;vec3 ours=look(sky,d1,-.3,fal)*skyGain,n=look(far,d2,-.35,fal);float l=max(n.r,max(n.g,n.b));n=n*(.85+3.2*l*l*l);
float c=dot(d2,star),an=acos(clamp(c,-1.,1.)),fa=max(fal,fwidth(b)*1.5);n+=vec3(1.,.93,.82)*(26.*min(1.,.030/fa)*(1.-smoothstep(.030-fa,.030+fa,an))+.9*exp(-an*11.)*min(1.,.25/fa)+.10*exp(-an*3.2))+vec3(1.,.8,.6)*min(1.,.2/fa)*.004/(an*an+.004);
n*=1.+.22*deep;
float in_=clamp((a-b)/fb+.5,0.,1.),alpha=1.-smoothstep(.84*R,R,b);
gl_FragColor=vec4(mix(ours,n,in_),alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export async function create({ quality = 1, sky = null, skyGain = 1 } = {}) {
  const far = await texture('nebula.webp', { srgb: true, wrapT: false }), group = new THREE.Group(), u = { sky: { value: sky || starFallback() }, far: { value: far }, toWorld: { value: new THREE.Matrix3() }, toFar: { value: new THREE.Matrix3() }, star: { value: new THREE.Vector3(.62, .38, .69).normalize() }, a: { value: .74 }, t: { value: 0 }, skyGain: { value: skyGain }, deep: { value: 0 }, R: { value: 1.1 } };
  const m = ball(1.12, u, FRAG); group.add(m); const m4 = new THREE.Matrix4(), e = new THREE.Euler(), r4 = new THREE.Matrix4(); let yaw = 0, pitch = 0;
  const br = m.onBeforeRender; m.onBeforeRender = () => { br(); m4.extractRotation(m.matrixWorld); u.toWorld.value.setFromMatrix4(m4); r4.makeRotationFromEuler(e.set(pitch, yaw, .1)).multiply(m4); u.toFar.value.setFromMatrix4(r4); };
  return { group, setSky(s, gain) { u.sky.value = s || starFallback(); if (gain != null) u.skyGain.value = gain; },
    update(t, dt, s) { const h = s?.hover || 0; u.t.value = t; u.deep.value = h; u.a.value = .735 + .012 * breathe(t * 1.3) + .035 * h; yaw = t * .021 + .10 * breathe(t, 2) + .30 * h * (s?.px || 0); pitch = .12 * breathe(t, 5) - .22 * h * (s?.py || 0); },
    dispose() { release('nebula.webp'); disposeAll(group); } };
}
