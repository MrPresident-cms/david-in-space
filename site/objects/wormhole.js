// Wormhole. Two exact answers are known for the turn of a light path with aim b, k = b/a, a = size of the mouth:
//   Ellis (long, soft wall, r^2 = l^2 + a^2): 2k K(k), K = complete elliptic integral, here from the arithmetic-geometric mean.   Thin wall (two flat spaces glued at r = a): 2 asin(k).
// This one stands between them (soft = share of Ellis). So the other sky fills the mouth like a window and the endless rings stay a thin line at the rim. No steps along the ray.
import { THREE, GLSL, ball, texture, release, skyUniforms, starFallback, disposeAll, breathe } from './lib.js';
export const info = { radius: 1 };
const FRAG = `precision highp float;varying vec3 vP,vO;uniform sampler2D far;uniform mat3 toWorld,toFar;uniform vec3 star;uniform float a,t,deep,R;
${GLSL.equirect}${GLSL.behind}
float K(float k2){float x=1.,y=sqrt(max(1.-k2,1e-9));for(int i=0;i<4;i++){float n=.5*(x+y);y=sqrt(x*y);x=n;}return 1.57079633/x;}
vec3 look(sampler2D s,vec3 d,float bias,float fa){float f=fa,lod=log2(max(1e-5,f*float(textureSize(s,0).x)*.15915494));return textureLod(s,eqUv(d),clamp(lod+bias,0.,9.)).rgb;}
void main(){vec3 rd=normalize(vP-vO),ro=vO;float rc=length(ro);vec3 e1=ro/rc;float cs=dot(rd,e1);if(cs>0.)discard;vec3 e2=normalize(rd-e1*cs);float b=rc*sqrt(max(0.,1.-cs*cs)),fb=max(fwidth(b),1e-6);if(b>R)discard;
float x=asin(min(1.,b/rc)),ph=x+a*a/(2.*b*b+1e-9)*(x*.5-sin(2.*x)*.25);if(b<.01)ph=x;
const float soft=.22;float k=min(b<a?b/a:a/b,1.-.7*fb/a),turn=2.*K(k*k)*(b<a?k:1.);
// our side: stars at a finite distance (see blackhole.js), the shift is zero at the rim of the ball
float bend=max(turn-3.14159265,0.)*soft,w=1.-smoothstep(a*1.02,.97*R,b),an1=x-bend*w*min(1.,.62/rc);vec3 d1=normalize(toWorld*(-cos(an1)*e1+sin(an1)*e2));float f1=.8*fb*(1./rc+soft*w*min(1.,.62/rc)/max(b-a,fb));
// the other side
float be=(mix(2.*asin(min(k,1.)),turn,soft)-ph)*mix(1.,.76,deep),fal=.75*fb*mix(1.,.76,deep)*max(2.3/(a*sqrt(max(1.-k*k,fb))),abs(sin(be))/max(b,.02));vec3 d2=toFar*(cos(be)*e1+sin(be)*e2);
vec3 ours=behind(d1,f1),n=look(far,d2,-.35,fal);n=mix(n,min(n,vec3(.55)),smoothstep(3.,.5,(a-b)/fb));float l=max(n.r,max(n.g,n.b));n=n*(1.75+3.6*l*l*l)+vec3(.010,.011,.020);
float c=dot(d2,star),an=acos(clamp(c,-1.,1.)),fa=max(fal,fb*1.5);n+=vec3(1.,.93,.82)*(26.*min(1.,.030/fa)*(1.-smoothstep(.030-fa,.030+fa,an))+.9*exp(-an*11.)*min(1.,.25/fa)+.10*exp(-an*3.2))+vec3(1.,.8,.6)*min(1.,.2/fa)*.004/(an*an+.004);
n*=1.+.22*deep;
float in_=smoothstep(-1.,1.,(a-b)/fb),alpha=1.-smoothstep(.90*R,.99*R,b);
gl_FragColor=vec4(mix(ours,n,in_),alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export async function create({ quality = 1, sky = null, skyGain = 1, plate = null, plateSize = [.62, .40] } = {}) {
  const far = await texture('nebula.webp', { srgb: true, wrapT: false }), group = new THREE.Group(), u = { ...skyUniforms(sky, skyGain, plate, plateSize), far: { value: far }, toWorld: { value: new THREE.Matrix3() }, toFar: { value: new THREE.Matrix3() }, star: { value: new THREE.Vector3(.62, .38, .69).normalize() }, a: { value: .86 }, t: { value: 0 }, deep: { value: 0 }, R: { value: 1.1 } };
  const m = ball(1.12, u, FRAG); group.add(m); const m4 = new THREE.Matrix4(), e = new THREE.Euler(), r4 = new THREE.Matrix4(); let yaw = 0, pitch = 0;
  const br = m.onBeforeRender; m.onBeforeRender = () => { br(); m4.extractRotation(m.matrixWorld); u.toWorld.value.setFromMatrix4(m4); r4.makeRotationFromEuler(e.set(pitch, yaw, .1)).multiply(m4); u.toFar.value.setFromMatrix4(r4); };
  return { group, setSky(s, gain) { u.sky.value = s || starFallback(); if (gain != null) u.skyGain.value = gain; },
    update(t, dt, s) { const h = s?.hover || 0; u.t.value = t; u.deep.value = h; u.a.value = .865 + .010 * breathe(t * 1.3) + .03 * h; yaw = -.05 + .42 * breathe(t * .42, 2) + .30 * h * (s?.px || 0); pitch = .10 * breathe(t * .6, 5) - .22 * h * (s?.py || 0); },
    dispose() { release('nebula.webp'); disposeAll(group); } };
}
