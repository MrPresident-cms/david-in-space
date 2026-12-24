// What stands behind the machine: stars, the Sun, the Earth. Drawn first, only directions count. Also makes the small reflection picture.
import { THREE, U, TEX, texture } from './mats.js';
const NOISE = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}float fb(vec3 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*ns(p);p=p*2.03+7.1;w*=.5;}return a;}`;
export { NOISE };
export function makeStars(n = 2600) {
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, P = [], C = [], A = []; for (let i = 0; i < n; i++) { const z = 2 * r() - 1, a = 6.2832 * r(), q = Math.sqrt(1 - z * z), m = Math.min((r() + 2e-3) ** -.72, 40) / 40, t = r(); P.push(q * Math.cos(a), q * Math.sin(a), z); C.push(.75 + .5 * t, .92, 1.25 - .55 * t); A.push(m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('col', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('amp', new THREE.Float32BufferAttribute(A, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: { value: 1 }, gain: { value: 1 } }, vertexShader: `attribute float amp;attribute vec3 col;uniform float px,gain;varying vec3 c;void main(){vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,0.);gl_Position=vec4(p.xy,0.,p.w);float s=clamp(1.2+3.2*sqrt(amp),1.2,3.6);gl_PointSize=s*px;c=col*gain*(.10+1.8*amp)/(s*s*.35);}`, fragmentShader: `varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*exp(-3.*d*d),1.);
#include <colorspace_fragment>
}` }); const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = -10; return o;
}
export function makeSun() {   // disc in its true size, glow of the lens round it
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uS: { value: .00465 }, uG: { value: 1 }, uDir: U.sun, asp: { value: 1 } }, vertexShader: `varying vec2 q;uniform vec3 uDir;void main(){vec3 d=mat3(viewMatrix)*uDir;q=position.xy*.75;vec3 u=normalize(cross(vec3(0.,1.,0.),d)),v=cross(d,u);gl_Position=projectionMatrix*vec4(normalize(d)+u*q.x+v*q.y,1.);gl_Position.z=0.;if(d.z>-.02)gl_Position=vec4(2.,2.,2.,1.);}`, fragmentShader: `varying vec2 q;uniform float uS,uG;void main(){float r=length(q),f=fwidth(r)+1e-6;float a=atan(q.y,q.x);float disc=1.-smoothstep(uS-f*.5,uS+f*.5,r);float k=uS/max(r,uS);float g=pow(k,1.55)*.55+exp(-r*9.)*.034+exp(-r*5.)*.005;float ray=(pow(abs(cos(a*3.+.4)),90.)+.5*pow(abs(cos(a*4.+1.3)),140.))*pow(k,1.15)*.10;vec3 c=vec3(1.,.93,.80)*disc*3.+vec3(1.,.76,.46)*(g+ray*exp(-r*5.))*uG;c*=smoothstep(.75,.45,r);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.frustumCulled = false; o.renderOrder = 5; return o;
}
export function makeEarth() {   // dir: where it stands, ang: half its width as seen (radians)
  const u = { tE: { value: null }, tC: { value: null }, uSun: U.sun, uR: { value: new THREE.Matrix3() }, uDir: { value: new THREE.Vector3(0, .5, -.8) }, uD: { value: 1.25 }, uK: { value: 1 } };
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: u, vertexShader: `varying vec3 r;void main(){r=(inverse(mat3(viewMatrix))*(inverse(projectionMatrix)*vec4(position.xy,1.,1.)).xyz);gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec3 r;uniform sampler2D tE,tC;uniform vec3 uSun,uDir;uniform float uD,uK;uniform mat3 uR;
vec2 uvo(vec3 n){return vec2(atan(n.y,n.x)/6.2831853+.5,asin(clamp(n.z,-1.,1.))/3.14159265+.5);}
void main(){vec3 d=normalize(r);float b=dot(d,uDir)*uD,h2=uD*uD-b*b;float px=length(fwidth(d))*uD;if(b<0.||h2>1.12){discard;}float q=sqrt(max(h2,0.));vec3 S=normalize(uSun);
float Ra=1.028;float t=b-sqrt(max(1.-h2,0.));vec3 n=normalize(h2<1.?d*t-uDir*uD:d*b-uDir*uD);float mu=dot(n,S);float cov=clamp((1.-q)/max(px,1e-5)+.5,0.,1.);vec3 c=vec3(0.);
if(cov>0.){vec3 g=uR*n;vec2 uv=uvo(g);vec2 gx=dFdx(uv),gy=dFdy(uv);if(abs(gx.x)>.4)gx.x-=sign(gx.x);if(abs(gy.x)>.4)gy.x-=sign(gy.x);vec3 e=textureGrad(tE,uv,gx,gy).rgb;vec4 k=textureGrad(tC,uv,gx,gy);float cl=smoothstep(.10,.92,k.r),wa=k.g;vec3 V=-d;float day=smoothstep(-.10,.22,mu);float l=max(mu,0.);
vec2 so=vec2(.0022,.0014);float sh=smoothstep(.12,.9,textureGrad(tC,uv+so,gx,gy).r);vec3 sea=mix(e,vec3(.010,.035,.085),.55*wa);vec3 s=sea*(1.-.5*sh*(1.-cl))*l*1.45;vec3 H=normalize(S+V);s+=wa*(1.-cl)*pow(max(dot(n,H),0.),45.)*vec3(1.,.86,.66)*.22*day;
float rel=(k.r-textureGrad(tC,uv+so*.6,gx,gy).r)*2.2;s=mix(s,vec3(.92,.94,.98)*(l*.92+.03*day)*(1.+clamp(rel,-.35,.45)),cl);float vm=max(dot(n,V),0.);float air=1.-exp(-.10/max(vm+.06,.06));s=mix(s,vec3(.20,.42,.86)*(.25+.95*l)*day,air*.72);s+=vec3(.9,.36,.12)*exp(-pow((mu-.02)/.07,2.))*.05;c=s*cov;}
float ha=max(q-1.,0.);float lim=smoothstep(-.18,.25,mu)*exp(-ha/.0085)*(1.-cov)*(1.-smoothstep(.02,.028,ha));vec3 at=vec3(.24,.50,1.)*lim*1.1;gl_FragColor=vec4((c+at)*uK,max(cov,lim));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 0; o.visible = false;
  o.userData.load = async () => { const [a, b] = await Promise.all([texture(TEX + 'earth.webp', true), texture(TEX + 'clouds.webp')]); for (const t of [a, b]) { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; } u.tE.value = a; u.tC.value = b; };
  // place: direction to its middle, half width in degrees, longitude and latitude under us, turn
  o.userData.place = (dir, half, lon, lat, roll = 0) => { const a = new THREE.Vector3(...dir).normalize(); u.uDir.value.copy(a); u.uD.value = 1 / Math.sin(half * Math.PI / 180); const c = a.clone().negate(), up = Math.abs(c.z) < .95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), e = up.clone().cross(c).normalize(), n = c.clone().cross(e), cr = Math.cos(roll), sr = Math.sin(roll), e2 = e.clone().multiplyScalar(cr).addScaledVector(n, sr), n2 = n.clone().multiplyScalar(cr).addScaledVector(e, -sr), lo = lon * Math.PI / 180, la = lat * Math.PI / 180, A = new THREE.Vector3(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)), Ee = new THREE.Vector3(-Math.sin(lo), Math.cos(lo), 0), N = A.clone().cross(Ee); const M = u.uR.value, f = (i, j) => A.getComponent(i) * c.getComponent(j) + Ee.getComponent(i) * e2.getComponent(j) + N.getComponent(i) * n2.getComponent(j); M.set(f(0, 0), f(0, 1), f(0, 2), f(1, 0), f(1, 1), f(1, 2), f(2, 0), f(2, 1), f(2, 2)); };
  return o;
}
// reflections: dark sky, the Earth as a wide soft blue light, one warm and one pale strip far away so that metal shows its shape
export function makeEnv(R, kind = 'space') {
  const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: {}, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: NOISE + `varying vec3 d;void main(){vec3 n=normalize(d);vec3 E=normalize(vec3(-.25,.62,-.74));float e=dot(n,E);float m=smoothstep(.40,.47,e);float w=smoothstep(.46,.66,fb(n*7.+3.));vec3 c=vec3(.022,.020,.022);c+=m*mix(vec3(.075,.105,.165),vec3(.56,.54,.52),w)*.85;c+=vec3(.25,.42,.85)*exp(-pow((e-.43)/.03,2.))*.6;
float a=atan(n.y,n.x);float st=smoothstep(.93,.985,dot(n,normalize(vec3(-.75,-.45,.48))));c+=vec3(1.,.90,.76)*st*7.;c+=vec3(.92,.90,.95)*smoothstep(.12,.0,abs(n.z-.30))*smoothstep(.35,.95,cos(a-.35))*1.3;c+=vec3(1.,.66,.36)*smoothstep(.12,.0,abs(n.z+.06))*smoothstep(.72,1.,cos(a+2.2))*1.7;gl_FragColor=vec4(c,1.);}` });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), m)); const p = new THREE.PMREMGenerator(R), t = p.fromScene(s, 0, .1, 50, { size: 256 }); p.dispose(); return t.texture;
}
export { THREE };
