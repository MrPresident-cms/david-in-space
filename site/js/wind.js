// The space of the hub: real stars, the corona of the Sun and a slow wind of fine streaks that joins the five things.
// It streams away from the three stars (dyson, arcone, weave), falls into the black hole and is drawn into the wormhole.
// Everything moves in the shader. The picture goes to a texture first: the page shows it as the background and the lenses bend that same picture.
import * as THREE from 'three';
const COUNT = [1300, 2700, 3800], NEAR = [0, 10, 16], CLUSTERS = 80;
//            share, reach, brightness, seconds for one trip
const KIND = [[.10, 1.25, .55, 52], [.42, 2.15, .80, 80], [.17, 1.75, .62, 60], [.17, 0, 1.15, 40], [.14, 0, 1.05, 38]];
const AWAY = `uniform vec4 ava;uniform float avr;vec2 away(vec2 p){vec2 s=ava.zw-ava.xy,m=ava.xy+s*clamp(dot(p-ava.xy,s)/max(dot(s,s),1e-3),0.,1.),d=p-m;float l=length(d);if(avr<1.||l>avr*2.6)return p;l=max(l,.01);float q=l/avr,n=avr*pow(q*q*q*q*q+1.,.2);return m+d/l*mix(n,l,smoothstep(1.7,2.6,q));}
float clear(vec2 p){vec2 s=ava.zw-ava.xy;float l=length(p-ava.xy-s*clamp(dot(p-ava.xy,s)/max(dot(s,s),1e-3),0.,1.));return avr<1.?1.:smoothstep(.55,1.05,l/avr);}
`;
const VERT = `attribute vec4 a,b;uniform vec4 src[5];uniform float gain[5],phase[5];uniform vec3 push;uniform float px,all,wide;uniform vec2 plane;varying vec3 v;varying vec3 tint;
${AWAY}vec3 pull(vec3 p,vec4 k,float a,float twist,inout float on){vec3 d=p-k.xyz;float q=a*k.w,l=length(d),w=q*q/(q*q+l*l);float c=cos(twist*w*w),s=sin(twist*w*w);d.xy=mat2(c,s,-s,c)*d.xy;d*=1.-w*.86;on*=smoothstep(.30*k.w,1.15*k.w,length(d));return k.xyz+d;}
vec3 at(float f,int k,out float on){vec3 p;on=1.;
  if(k<3){float r0=src[k].w*(k==1?.70:k==0?1.02:.98),r=mix(r0,b.w,pow(f,1.25));p=src[k].xyz+b.xyz*r;on=smoothstep(r0,r0*1.25+.04,r)*(1.-smoothstep(.45,1.,f));p=pull(p,src[3],1.15,1.5,on);p=pull(p,src[4],.8,.0,on);}
  else if(k==3){float r=src[3].w*mix(4.2,.50,pow(f,.72)),t=b.x+3.1*log(4.2*src[3].w/r);vec3 d=vec3(cos(t),b.y*.42,sin(t))*r;float c=.972,s=.233;d.yz=mat2(c,s,-s,c)*d.yz;c=.974;s=-.228;d.xy=mat2(c,s,-s,c)*d.xy;p=src[3].xyz+d;on=smoothstep(0.,.45,f)*smoothstep(.50,.75,r/src[3].w);}
  else{float e=pow(f,.8),r=src[4].w*mix(b.w,.84,e);float t=b.x+.9*e;vec3 d=vec3(cos(t)*r,sin(t)*r,src[4].w*b.y*(1.-e)*1.5);p=src[4].xyz+d;on=smoothstep(0.,.5,f)*(1.-smoothstep(.90,1.,f));}
  return p;}
void main(){int k=int(a.w);float s=position.x,f=fract(a.x+phase[k]*(a.z>.8?2.:1.)),on,on2,len=(k<3?.016+.040*a.y*a.y:.045+.06*a.y);
#ifdef NEAR
len*=1.5;
#endif
f=f*(1.+len);float g=clamp(f-len*s,0.,1.),h=clamp(f-len*s-.004,0.,1.);if(h==g)g=min(1.,h+.004);vec3 p=at(g,k,on),q=at(h,k,on2);p+=push*s;q+=push*(s+.08);
vec4 A=viewMatrix*vec4(p,1.),B=viewMatrix*vec4(q,1.);vec4 P=projectionMatrix*A,Q=projectionMatrix*B;float cl=min(clear(P.xy/P.w*plane),clear(Q.xy/Q.w*plane));P.xy=away(P.xy/P.w*plane)/plane*P.w;Q.xy=away(Q.xy/Q.w*plane)/plane*Q.w;vec2 T=(P.xy/P.w-Q.xy/Q.w)*plane;float l=length(T);T=l>1e-6?T/l:vec2(1.,0.);
float d=-A.z,w=max(px*wide*(.8+.5*a.y),.0011*plane.y/d*4.);P.xy+=vec2(-T.y,T.x)*position.y*w/plane*P.w;
float shine=.10+.90*a.y*a.y*a.y;v=vec3(position.y,s,cl*on*gain[k]*all*shine*smoothstep(.5,2.4,d)*(P.w>0.?1.:0.));
#ifdef NEAR
v.z*=smoothstep(-.6,.6,p.z-src[1].z);
#endif
float warm=k<3?exp(-length(p-src[k].xyz)/(src[k].w*(k==1?1.0:.8))):0.;tint=k==3?mix(vec3(1.,.70,.42),vec3(.80,.88,1.),smoothstep(1.2,3.2,length(p-src[3].xyz)/src[3].w)):k==4?mix(vec3(.95,.55,.68),vec3(.66,.80,1.),smoothstep(.9,1.7,length(p-src[4].xyz)/src[4].w)):mix(mix(vec3(.60,.78,1.),vec3(.92,.94,1.),a.z),vec3(1.,.72,.50),warm*.8);
gl_Position=P;}`;
const FRAG = `varying vec3 v,tint;void main(){float e=1.-v.x*v.x,t=1.-v.y;gl_FragColor=vec4(tint*v.z*e*t*t*smoothstep(0.,.07,v.y),1.);}`;
const CORONA = `varying vec2 q;uniform float t,k;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float pn(float a,float n,float s){a=fract(a)*n;float i=floor(a),f=a-i;f=f*f*(3.-2.*f);return mix(h1(i+s),h1(mod(i+1.,n)+s),f);}
void main(){float h=length(q);if(h<.96||h>4.2)discard;float x=max(h-1.,0.),a=atan(q.y,q.x)*.15915494+.5,lat=abs(q.y*.99+q.x*.12)/h,pole=smoothstep(.45,.95,lat),b=a+.012*sin(x*2.4+t*.05);
float fine=pn(b+.0006*t,150.,3.)*.55+pn(b-.0004*t,310.,9.)*.45,mid=pn(b+.003*sin(t*.07),44.,5.),big=pn(b+.006*sin(t*.043),9.,1.);
float ray=mix(.72,1.22,fine)*mix(.72,1.2,mid),reach=mix(.20+.34*big*big,.15+.10*mid,pole);
float i=.60*exp(-x/.06)+.50*exp(-x/reach)*ray+.07*exp(-x/.75)*(.35+1.1*big)*mix(.7,1.25,mid);
float arch=exp(-pow((x-.30-.16*big)/.075,2.))*(1.-pole)*.05*mid;i=(i+arch)*(1.-smoothstep(2.6,4.2,h));
gl_FragColor=vec4(mix(vec3(1.,.70,.50),vec3(.88,.91,1.),smoothstep(.0,.30,x))*i*k,1.);}`;
export function createSpace({ quality, stars, far }) {
  const add = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending };
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const back = new THREE.Scene(), front = new THREE.Scene(); back.add(far);
  // stars: the real ones, and very fine ones between them
  let seed = 7; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const list = []; for (let i = 0; i < stars.length; i += 5) list.push(stars.slice(i, i + 5)); for (let i = 0; i < [380, 1100, 1800][quality]; i++) list.push([(R() - .5) * 1.3, (R() - .5) * .9, -1, 5.2 + 2.3 * R() ** .5, R() * 1.4 - .1]);
  const n = list.length, sp = new Float32Array(n * 3), sc = new Float32Array(n * 4), cl = x => Math.min(1.2, Math.max(0, x));
  list.forEach(([x, y, z, m, bv], i) => { const l = 150 / Math.hypot(x, y, z), c = Math.max(-.3, Math.min(1.9, bv)); sp.set([x * l, y * l, z * l], i * 3); sc.set([cl(.84 + .24 * c), cl(1 - .10 * Math.abs(c - .45)), cl(1.14 - .34 * c), 10 ** (-.4 * (m - 3))], i * 4); });
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('c', new THREE.BufferAttribute(sc, 4));
  const av = { ava: { value: new THREE.Vector4() }, avr: { value: 0 }, plane: { value: new THREE.Vector2(1, 1) } }, want = [0, 0, 0, 0, 0], now = [0, 0, 0, 0, 0], speed = [0, 0, 0, 0, 0]; let win = [1, 1];
  const su = { px: { value: 1 }, ...av }, pts = new THREE.Points(sg, new THREE.ShaderMaterial({ ...add, uniforms: su, vertexShader: 'attribute vec4 c;varying vec3 v;uniform float px;uniform vec2 plane;' + AWAY + 'void main(){float s=1.9+1.5*pow(c.a,.36);v=c.rgb*(.05+1.7*pow(c.a,.70));gl_PointSize=max(1.8,s*px);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);vec2 g=gl_Position.xy/gl_Position.w*plane;gl_Position.xy=away(g)/plane*gl_Position.w;}', fragmentShader: 'varying vec3 v;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);gl_FragColor=vec4(v*(exp(-d*4.5)-.011)*step(d,1.),1.);}' }));
  pts.frustumCulled = false; far.add(pts);
  // corona
  const cu = { t: { value: 0 }, k: { value: 1 } }, corona = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 8.4), new THREE.ShaderMaterial({ ...add, uniforms: cu, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: CORONA })); back.add(corona);
  // wind
  const u = { src: { value: Array.from({ length: 5 }, () => new THREE.Vector4()) }, gain: { value: new Float32Array(5) }, phase: { value: new Float32Array(5) }, push: { value: new THREE.Vector3() }, px: { value: 1 }, ...av };
  const strip = SEG => { const g = new THREE.InstancedBufferGeometry(), p = [], ix = []; for (let i = 0; i <= SEG; i++) { p.push(i / SEG, -1, 0, i / SEG, 1, 0); if (i) { const k = 2 * i - 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; };
  const make = (count, near) => { const g = strip(quality ? 7 : 5), A = new Float32Array(count * 4), B = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) { let k = 1; if (!near) { let x = (i + .5) / count; for (k = 0; k < 4 && x > KIND[k][0]; k++) x -= KIND[k][0]; }
      A.set([R(), R(), R(), k + .5], i * 4);
      if (k < 3) { let c = Math.floor(R() * CLUSTERS), q = R() < .45 ? .55 : .075, z0 = 1 - 2 * ((c * .7548776 + k * .31) % 1), t0 = c * 2.39996 + k, l = Math.sqrt(1 - z0 * z0), d = [Math.cos(t0) * l + q * (R() + R() - 1), Math.sin(t0) * l + q * (R() + R() - 1), z0 + q * (R() + R() - 1)]; d[2] = near ? .30 + .55 * Math.abs(d[2]) : d[2] > 0 ? d[2] * .35 : d[2] * .85; l = Math.hypot(...d) || 1; B.set([d[0] / l, d[1] / l, d[2] / l, KIND[k][1] * (.75 + .5 * R())], i * 4); }
      else if (k === 3) B.set([R() * 6.2832, (R() + R() + R() - 1.5) * (R() < .6 ? .25 : 1.2), 0, 0], i * 4); else B.set([R() * 6.2832, R() * .9 - .3, 0, 1.6 + 1.3 * R()], i * 4); }
    g.setAttribute('a', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('b', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = count;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...add, depthTest: near, uniforms: { ...u, all: { value: near ? .10 : .34 }, wide: { value: near ? 1.5 : 1 } }, defines: near ? { NEAR: 1 } : {}, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide })); m.frustumCulled = false; return m; };
  const wind = make(COUNT[quality], false), near = make(NEAR[quality], true); near.renderOrder = 60; back.add(wind);
  // the finished background, one to one
  const show = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { t: { value: rt.texture } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'uniform sampler2D t;void main(){gl_FragColor=vec4(texelFetch(t,ivec2(gl_FragCoord.xy),0).rgb,1.);}' }));
  show.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); show.frustumCulled = false; show.renderOrder = -20;
  const extra = new Float64Array(5);
  return { back, rt, show, near, corona, wind,
    size(w, h, ratio) { rt.setSize(w, h); su.px.value = Math.max(.8, ratio); u.px.value = Math.max(.72, .62 * ratio); u.plane.value.set(w / 2, h / 2); },
    /** the mascot in window pixels: head x,y, feet x,y, radius r of the empty place round him; r = 0: nobody there. W,H: window. Call it every picture. */
    avoid(ax, ay, bx, by, r, W, H) { win = [W, H]; const f = now[4] < 1; want[0] = ax; want[1] = ay; want[2] = bx; want[3] = by; want[4] = r; if (f) for (let i = 0; i < 4; i++) now[i] = want[i]; },
    /** things: five times {X,Y,Z,R,hover,dim}; v: speed of the camera in units per second */
    update(t, dt, things, v) {
      const st = Math.min(.03, dt); for (let i = 0; i < 5; i++) { speed[i] += ((want[i] - now[i]) * 60 - speed[i] * 11) * st; now[i] += speed[i] * st; }      // a soft spring: the stars come back a little late
      const kx = av.plane.value.x / win[0] * 2, ky = av.plane.value.y / win[1] * 2; av.ava.value.set((now[0] - win[0] / 2) * kx, (win[1] / 2 - now[1]) * ky, (now[2] - win[0] / 2) * kx, (win[1] / 2 - now[3]) * ky); av.avr.value = Math.max(0, now[4]) * kx;
      things.forEach((o, k) => { u.src.value[k].set(o.X, o.Y, o.Z, o.R); u.gain.value[k] = KIND[k][2] * (1 + 1.15 * o.hover) * (1 - .35 * o.dim); extra[k] = (extra[k] + dt * 1.1 * o.hover / KIND[k][3]) % 1; u.phase.value[k] = (t / KIND[k][3] + extra[k]) % 1; });
      u.push.value.set(v.x, v.y, v.z).multiplyScalar(-.06); const s = things[1]; corona.position.set(s.X, s.Y, s.Z); corona.scale.setScalar(s.R * .67); cu.t.value = t; cu.k.value = .62 * (1 + .35 * s.hover) * (1 - .4 * s.dim);
    },
    render(renderer, camera) { back.updateMatrixWorld(); renderer.setRenderTarget(rt); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(back, camera); renderer.setRenderTarget(null); },
    dispose() { rt.dispose(); [back, near, show].forEach(o => o.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); })); } };
}
