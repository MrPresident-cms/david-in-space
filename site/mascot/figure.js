// David, the figure: one skinned mesh and one clear bubble. Two draw calls, own light, no change of the renderer.
// Bones are pairs of quaternions (soft bends without collapsing elbows). Folds come from a picture of normals in the space of the bones.
const LIGHTS = `
uniform vec3 uSunP,uSunC,uStarP,uStarC,uFill,uFillC,uAmb,uEye;uniform vec4 uGlow[5];uniform vec3 uGlowC[5];
vec3 around(vec3 P,vec3 R,float k){vec3 c=vec3(.010,.010,.012)*(1.+R.y*.6);for(int i=0;i<5;i++){vec3 d=uGlow[i].xyz-P;float l=length(d)+1e-3;float w=clamp(uGlow[i].w/l,.02,.42);float x=(1.-dot(R,d/l))/(w*w*.5+k);c+=uGlowC[i]*exp(-x*x*.9)*(w*w*.5/(w*w*.5+k));}return c;}`;
const VS = `
uniform vec4 uQ[42];uniform vec3 uC;uniform float uH;uniform vec2 uHand;uniform vec4 uHole;uniform vec4 uPull;uniform vec3 uBub;
attribute vec4 shade,bi,bw;attribute vec2 kind;varying vec2 vUv;varying vec3 vP;varying vec3 vN;varying vec4 vQ;varying float vAO;flat varying float vM;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 warp(vec3 p){if(uPull.x<=0.)return p;vec3 d=p-uHole.xyz;float r=length(d)+1e-4,R=uHole.w;float f=1.-uPull.x*exp(-pow(r/R,1.4));float a=uPull.y*exp(-r/R);float c=cos(a),s=sin(a);d.xy=mat2(c,s,-s,c)*d.xy;return uHole.xyz+d*f*uPull.z;}
void main(){
  vec3 p=position*uH+uC;ivec4 b=ivec4(bi+.5);vec4 q=uQ[b.x*2]*bw.x+uQ[b.y*2]*bw.y+uQ[b.z*2]*bw.z+uQ[b.w*2]*bw.w,t=uQ[b.x*2+1]*bw.x+uQ[b.y*2+1]*bw.y+uQ[b.z*2+1]*bw.z+uQ[b.w*2+1]*bw.w;
  float l=1./length(q);q*=l;t*=l;p=rot(q,p)+2.*(q.w*t.xyz-t.w*q.xyz+cross(q.xyz,t.xyz));
  if(abs(bi.x-4.)<.5){vec3 d=p-uBub;float r=length(d);if(r>.178)p=uBub+d*(.178/r);}   // the head stays in its bubble
  p=warp(p);vP=p;vQ=q;vN=rot(q,shade.xyz);vAO=shade.w;vM=kind.x;vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_Position.z=(-.96-.012*clamp(p.z,-3.,3.))*gl_Position.w;   // in front of the five things, with his own depth
  if(kind.y>.5){float s=shade.w*0.+(bi.x<8.5?uHand.x:uHand.y);if(abs(kind.y-s)>.5)gl_Position=vec4(0.,0.,-2.,1.);}
}`;
const FS = `
precision highp float;uniform sampler2D tC,tN;uniform vec4 uCap[18];uniform float uDim;varying vec2 vUv;varying vec3 vP;varying vec3 vN;varying vec4 vQ;varying float vAO;flat varying float vM;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
${LIGHTS}
float h1(float x){return fract(sin(x*127.1)*43758.5453);}
#ifdef CAST
// limbs throw a soft shadow on each other
float caster(vec3 ro,vec3 rd){float s=1.;for(int i=0;i<9;i++){vec4 A=uCap[i*2],B=uCap[i*2+1];vec3 ba=B.xyz-A.xyz,oa=ro-A.xyz;float r=A.w;
  float oad=dot(oa,rd),bad=dot(ba,rd),oab=dot(oa,ba),bab=dot(ba,ba);float den=max(bab-bad*bad,1e-4);vec2 th=vec2((oab*bad-oad*bab)/den,(oab-oad*bad)/den);th.x=max(th.x,0.);th.y=clamp(th.y,0.,1.);
  th.x=max(0.,dot(ba*th.y-oa,rd));float d=length(ro+rd*th.x-A.xyz-ba*th.y);float w=.02+.16*th.x;float own=smoothstep(r*1.1,r*2.2,length(oa-ba*clamp(oab/bab,0.,1.)));s=min(s,mix(1.,smoothstep(r*.80-w*.5,r*.80+w,d),own*step(1e-4,th.x)));}return s;}
#endif
vec3 lit(vec3 N,vec3 V,vec3 L,vec3 C,vec3 alb,float ro,float metal,float wrap,vec3 F0){
  float nl=dot(N,L),d=max((nl+wrap)/(1.+wrap),0.);vec3 H=normalize(L+V);float nh=max(dot(N,H),0.),a=ro*ro,a2=a*a,q=nh*nh*(a2-1.)+1.,D=a2/(3.1416*q*q),k=max(nl,0.),vh=max(dot(V,H),0.);
  return C*(alb*(1.-metal)*d*d+ (F0+(1.-F0)*pow(1.-vh,5.))*min(D,40.)*k*.25/max(mix(k*max(dot(N,V),.05),1.,.5*a+.05),.05)*.8);}
void main(){
  int m=int(vM+.5);vec4 q=normalize(vQ);vec3 N,alb;float ro=.8,metal=0.,wrap=.25;vec3 V=normalize(uEye-vP);
  if(m==2){N=normalize(vN);float t=vUv.x,r=vUv.y;float st=.5+.5*sin(t*9.+h1(floor(r*97.))*40.+dot(N,vec3(9.,5.,7.)));alb=mix(vec3(.030,.016,.010),vec3(.125,.062,.030),r);alb=mix(alb,alb*.45,st*.55);alb=mix(alb,vec3(.23,.12,.055),smoothstep(.45,1.,t)*.4);alb*=mix(.35,1.,smoothstep(0.,.3,t));ro=.48;wrap=.35;}
  else{alb=pow(texture2D(tC,vUv).rgb,vec3(2.2));vec3 n=texture2D(tN,vUv).xyz*2.-1.;N=m==6||m==3||m==4?normalize(vN):normalize(rot(q,n));}
  if(dot(N,V)<-.15)N=reflect(N,V);
  if(m==1){ro=.46;wrap=.4;}else if(m==3){alb=vec3(.62,.62,.65);metal=1.;ro=.30;}else if(m==4){alb=vec3(.86,.56,.24);metal=1.;ro=.27;}else if(m==5){ro=.42;}else if(m==6){alb=vec3(.03);metal=.7;ro=.07;}else if(m==7){ro=.42;}else if(m==0){alb*=.96;}
  float ao=vAO,ndv=max(dot(N,V),0.);vec3 F0=mix(vec3(.04),alb,metal);if(m==6)F0=vec3(.30,.27,.24);
  vec3 dS=uSunP-vP,dT=uStarP-vP;float lS=length(dS),lT=length(dT);dS/=lS;dT/=lT;float sS=1.,sT=1.;
#ifdef CAST
  sS=caster(vP+N*.012,dS);sT=caster(vP+N*.012,dT);
#endif
  float dA=mix(.55,1.,ao);vec3 c=lit(N,V,dS,uSunC*sS/(1.+lS*lS*.006),alb,ro,metal,wrap,F0)*dA+lit(N,V,dT,uStarC*sT/(1.+lT*lT*.006),alb,ro,metal,wrap,F0)*dA+lit(N,V,uFill,uFillC,alb,ro,metal,wrap,F0)*mix(.45,1.,ao);
  c+=uAmb*alb*(1.-metal)*ao*(.75+.25*N.y);vec3 R=reflect(-V,N);float fr=pow(1.-ndv,4.);
  c+=around(vP,R,ro*ro*1.6)*(F0+(1.-F0)*fr*(1.-ro)*.6)*(m==6?2.2:m==3||m==4?1.7:1.)*ao;
  if(m==6){c+=vec3(.9,.95,1.)*.22*smoothstep(.30,.34,R.y+.25*R.x)*smoothstep(.62,.52,R.y+.25*R.x);}
  if(m==1)c+=alb*vec3(.10,.03,.015)*(1.-ndv);
  float rim=pow(1.-ndv,3.)*smoothstep(-.2,.6,dot(N,dS)*.5+dot(N,dT)*.5);c+=(alb*.7+.06)*rim*(uSunC*.10+uStarC*.10)*ao*(m==6?0.:1.);
  if(metal<.5&&m!=6)c/=1.+.30*max(0.,max(c.r,max(c.g,c.b))-.25);   // white cloth stays cloth, it does not glow
  gl_FragColor=vec4(c*uDim,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const BVS = `uniform vec4 uQ[2];uniform vec3 uB;uniform float uR;uniform vec4 uHole;uniform vec4 uPull;varying vec3 vP,vN;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 warp(vec3 p){if(uPull.x<=0.)return p;vec3 d=p-uHole.xyz;float r=length(d)+1e-4,R=uHole.w;float f=1.-uPull.x*exp(-pow(r/R,1.4));float a=uPull.y*exp(-r/R);float c=cos(a),s=sin(a);d.xy=mat2(c,s,-s,c)*d.xy;return uHole.xyz+d*f*uPull.z;}
void main(){vec3 p=position*uR+uB;vec4 q=uQ[0],t=uQ[1];p=rot(q,p)+2.*(q.w*t.xyz-t.w*q.xyz+cross(q.xyz,t.xyz));p=warp(p);vP=p;vN=rot(q,normalize(position));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_Position.z=(-.96-.012*clamp(p.z,-3.,3.))*gl_Position.w;}`;
const BFS = `precision highp float;varying vec3 vP,vN;uniform float uDim;uniform vec4 uPress;${LIGHTS}
void main(){vec3 N=normalize(vN),V=normalize(uEye-vP);float s=dot(N,V);if(s<0.)N=-N;s=abs(s);float f=1.-s;vec3 R=reflect(-V,N);float F=.03+.97*pow(f,4.2);
  vec3 e=around(vP,R,.010)*1.5*(F+.035);vec3 dS=normalize(uSunP-vP),dT=normalize(uStarP-vP);e+=(uSunC*.35*pow(max(dot(R,dS),0.),420.)+uStarC*.4*pow(max(dot(R,dT),0.),700.))*smoothstep(.25,.6,f);vec2 w=vec2(dot(N,normalize(vec3(.55,.62,-.56))),dot(N,normalize(vec3(-.60,.60,.53))));e+=vec3(.80,.90,1.)*.30*smoothstep(.93,.97,w.y)*smoothstep(-.32,-.05,w.x-.12);
  e+=vec3(.70,.82,1.)*pow(f,3.4)*.11;float press=uPress.w*smoothstep(uPress.x,uPress.x*.55,length(vP.xy-uPress.yz));e+=vec3(.75,.85,1.)*press*.12;
  float a=clamp(.012+pow(f,3.6)*.40+press*.10,0.,.75);gl_FragColor=vec4(e*uDim,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export async function loadFigure({ THREE, quality = 1, base = new URL('./', import.meta.url).href }) {
  const s = quality ? '' : '_s', L = new THREE.TextureLoader(), tex = n => new Promise((ok, no) => L.load(base + n, t => { t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.anisotropy = 4; ok(t); }, undefined, no));
  const [buf, tC, tN] = await Promise.all([fetch(base + `david${s}.bin`).then(r => { if (!r.ok) throw Error('david.bin ' + r.status); return r.arrayBuffer(); }), tex(`david_c${s}.webp`), tex(`david_n${s}.webp`)]);
  const n = new DataView(buf).getUint32(4, true), hd = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), at = 8 + n;
  const i8 = new THREE.InterleavedBuffer(new Uint8Array(buf, at, hd.nv * 24), 24), geo = new THREE.BufferGeometry(), I = THREE.InterleavedBufferAttribute;
  const i16 = new THREE.InterleavedBuffer(new Int16Array(buf, at, hd.nv * 12), 12), u16 = new THREE.InterleavedBuffer(new Uint16Array(buf, at, hd.nv * 12), 12), s8 = new THREE.InterleavedBuffer(new Int8Array(buf, at, hd.nv * 24), 24);
  geo.setAttribute('position', new I(i16, 3, 0, true)); geo.setAttribute('kind', new I(i8, 2, 6, false)); geo.setAttribute('shade', new I(s8, 4, 8, true)); geo.setAttribute('uv', new I(u16, 2, 6, true)); geo.setAttribute('bi', new I(i8, 4, 16, false)); geo.setAttribute('bw', new I(i8, 4, 20, true));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, at + hd.nv * 24, hd.ni), 1));
  const V = (...a) => ({ value: new THREE.Vector3(...a) }), arr = (k, C) => ({ value: Array.from({ length: k }, () => new C()) });
  const light = { uSunP: V(-4, -1, 1), uSunC: V(1.75, 1.05, .56), uStarP: V(3, 1, 1), uStarC: V(.72, .72, .86), uFill: { value: new THREE.Vector3(-.30, .45, .84).normalize() }, uFillC: V(.29, .295, .33), uAmb: V(.026, .027, .034), uEye: V(0, 0, 18), uGlow: arr(5, THREE.Vector4), uGlowC: arr(5, THREE.Vector3), uHole: { value: new THREE.Vector4(0, 0, 0, 1) }, uPull: { value: new THREE.Vector4(0, 0, 1, 0) }, uDim: { value: 1 } };
  const uQ = arr(42, THREE.Vector4), body = new THREE.Mesh(geo, new THREE.ShaderMaterial({ defines: quality ? { CAST: 1 } : {}, vertexShader: VS, fragmentShader: FS, transparent: true, side: THREE.DoubleSide, uniforms: { ...light, uQ, uC: V(...hd.c), uH: { value: hd.h }, uBub: V(), uHand: { value: new THREE.Vector2(1, 1) }, uCap: arr(18, THREE.Vector4), tC: { value: tC }, tN: { value: tN } } }));
  const ball = new THREE.SphereGeometry(1, quality ? 56 : 32, quality ? 36 : 22, 0, Math.PI * 2, 0, Math.PI - Math.asin(.112 / hd.bub[1])), mat = side => new THREE.ShaderMaterial({ vertexShader: BVS, fragmentShader: BFS, transparent: true, depthWrite: false, side, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...light, uQ: { value: [uQ.value[4], uQ.value[5]] }, uB: V(...hd.bub[0]), uR: { value: hd.bub[1] }, uPress: { value: new THREE.Vector4(.1, 0, 0, 0) } } });
  const back = new THREE.Mesh(ball, mat(THREE.BackSide)), front = new THREE.Mesh(ball, mat(THREE.FrontSide)); body.renderOrder = 61; back.renderOrder = 60; front.renderOrder = 62; front.material.uniforms.uPress = back.material.uniforms.uPress;
  const group = new THREE.Group(); group.add(back, body, front); for (const o of [back, body, front]) o.frustumCulled = false;
  return { group, hd, uQ: uQ.value, light, hand: body.material.uniforms.uHand.value, caps: body.material.uniforms.uCap.value, bub: body.material.uniforms.uBub.value, press: front.material.uniforms.uPress.value, tris: hd.ni / 3,
    dispose() { geo.dispose(); ball.dispose(); body.material.dispose(); back.material.dispose(); front.material.dispose(); tC.dispose(); tN.dispose(); } };
}
