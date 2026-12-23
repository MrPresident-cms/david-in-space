// The ground station for "Look inside" (js/detail.js): a field of thin nets that turns a very weak radio beam from space into electricity.
// Frame: metres, +X east, +Y north, +Z up. Origin: on the ground under the bay that we look at. Sizes: relay/desert.md (example place in the Saudi desert, 24.5 north) and relay/ground.md, half field. Nothing here is built, nobody has been asked.
// opts.place: 'desert' (default) or 'farm' (45 north, hay and sheep, relay/ground.md). opts.shape: 'ellipse' (default) or 'rect'; land, power and price are counted for the rectangle.
import { THREE, V, style, lin, Builder, box, lathe, cyl, sphere, tube, pipe, poly, prism, xf, M, basis, mul, makeLighting, craftMaterial, GLSL_NOISE } from './craft-util.js';
export const NAME = 'Ground station';
const { PI, sin, cos, sqrt, asin, min, max, abs, hypot, floor, round } = Math, D = PI / 180, mm = .001, cl = x => min(1, max(0, x)), SOLD = 'sold today', NEW = 'must be invented';

/* ---------- sizes (ground.md) ---------- */
const L = 3.024, H2 = L / 2, BAY = 6.048, LOW = 2, NB = 48, NR = 60, ROWW = 96 * L, ALLEY = 8.7, BX = ROWW + ALLEY, GAP = .013;      // alley between two blocks: guess, from the 3% loss for alleys
const place = lat => { const a = 42164.17, e = 6378.137, c = cos(lat * D), el = asin((a * c - e) / sqrt(a * a + e * e - 2 * a * e * c)), t = PI / 2 - el; return { lat, t, ct: cos(t), st: sin(t), step: L / sin(el), z0: LOW + H2 * sin(t) }; };
const FENCE = 50, SITE = { desert: { lat: 24.5, size: [3064, 3492] }, farm: { lat: 45, size: [3187, 5157] } };                                              // half of the beam, metres; fence outside
const NSTACK = { strut: -.0135, purlin: -.0435, rafter: -.1635 };                                 // top of each steel layer behind the net
const SUN = [.36, -.62, .74], sv = V(...SUN).normalize(), S3 = sv.toArray();

/* ---------- colours ---------- */
const K = {
  galv: style(lin('#a9aeb1'), .5, .62, 4), galvD: style(lin('#8a9094'), .52, .6, 4), bolt: style(lin('#c9ccce'), .3, .85), concrete: style(lin('#b5b1a8'), .92), plinth: style(lin('#5d6468'), .9), white: style(lin('#dfe0dc'), .6), box: style(lin('#c9cdca'), .55), grille: style(lin('#6d7375'), .6, .2),
  black: style(lin('#1d1f22'), .55), cable: style(lin('#17181a'), .5), red: style(lin('#a8302a'), .5), copper: style(lin('#c4703a'), .32, .9), alu: style(lin('#c2c6ca'), .40, .8), solder: style(lin('#b9bcc0'), .28, .9), gold: style(lin('#dda63c'), .3, .95), pet: style(lin('#8fb6c6'), .22), stud: style(lin('#e4e4de'), .5), laminate: style(lin('#2d6a45'), .5),
  chip: style(lin('#35373d'), .35, .1), hair: style(lin('#5b3a22'), .5), roof: style(lin('#7d5648'), .8), wall: style(lin('#d8d3c6'), .85), glass: style(lin('#22303a'), .12, .3), green: style(lin('#54705c'), .55, .1), brown: style(lin('#6a3a26'), .35), camel: style(lin('#b58a5a'), .95), camelD: style(lin('#7d5a38'), .95), sandwall: style(lin('#d9c4a0'), .9), palewall: style(lin('#e6ddcb'), .85), wool: style(lin('#d9d3c3'), .95), face: style(lin('#3a332d'), .8), orange: style(lin('#d9691e'), .5),
};

/* ---------- shader tools ---------- */
const TOOLS = `${GLSL_NOISE}
  float lI(float t,float p,float w){ float n=floor(t/p+.5); return n*w+clamp(t-n*p,-.5*w,.5*w); }
  float ln(float x,float dx,float p,float w){ dx=max(dx,1e-7); if(dx>p*.75) return w/p; return mix(clamp((lI(x+.5*dx,p,w)-lI(x-.5*dx,p,w))/dx,0.,1.),w/p,smoothstep(.28*p,.7*p,dx)); }
  float bd(float x,float a,float b,float dx){ dx=max(dx,1e-7); return clamp((min(x+.5*dx,b)-max(x-.5*dx,a))/dx,0.,1.); }
  uniform float uStorm; const vec3 DUST=vec3(.47,.305,.155);
  vec3 air(vec3 c,float d){ return uStorm>0.?mix(c,DUST,uStorm*(1.-exp(-max(d-7.,0.)/42.))):c; }       // sight about 160 m
  #ifdef DESERT
  const vec3 HAZE=vec3(.56,.52,.465), LOWC=vec3(.40,.31,.20);
  vec3 skyAt(vec3 d,vec3 s){ float h=max(d.z,0.); vec3 c=mix(HAZE,vec3(.10,.23,.45),pow(smoothstep(-.02,.75,h),.70)); return c+vec3(1.,.92,.78)*(.16*pow(max(dot(d,s),0.),5.)+.5*pow(max(dot(d,s),0.),180.)); }
  #else
  const vec3 HAZE=vec3(.50,.60,.70), LOWC=vec3(.17,.18,.11);
  vec3 skyAt(vec3 d,vec3 s){ float h=max(d.z,0.); vec3 c=mix(vec3(.50,.60,.70),vec3(.10,.22,.46),pow(h,.55)); return c+vec3(1.,.9,.72)*(.10*pow(max(dot(d,s),0.),6.)+.5*pow(max(dot(d,s),0.),180.)); }
  #endif
`;
const OUT = `#include <tonemapping_fragment>
  #include <colorspace_fragment>`;
function envTexture(desert) {                                                  // what metal mirrors: blue sky, light haze, the ground
  const W = 128, H = 64, d = new Uint16Array(W * H * 4), h = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const el = ((j + .5) / H - .5) * PI, az = ((i + .5) / W - .5) * 2 * PI, x = cos(el) * cos(az), y = sin(el), z = cos(el) * sin(az), a = max(0, x * S3[0] + y * S3[1] + z * S3[2]), u = max(z, 0) ** .5, g = .5 * a ** 24 + .15 * a ** 3, k = (j * W + i) * 4, up = cl(z * 8 + .5);
    (desert ? [[.80, .30, .44], [.74, .44, .33], [.66, .66, .21]] : [[.62, .30, .20], [.70, .42, .205], [.80, .66, .17]]).forEach(([hz, ze, gr], q) => { d[k + q] = h((hz + (ze - hz) * u + g * [1, .92, .78][q]) * up + gr * (1 - up)); }); d[k + 3] = h(1); }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

/* ---------- the net and the wire mat: one shader from a whole block down to one diode ----------
 Module: 21 x 21 cells of 144 mm. Cell: 4 x 4 dipoles, step 36, on an open net of film strips 5 mm (across) and 4 mm (up). The aluminium pattern is our guess:
 every upright strip has two lines; the left one meets the rail at the top of the cell, the right one the rail at the bottom; the diode joins the two lines. Cells are in a chain up the slope: 21 x 2.8 V = 59 V. */
function netMaterial(U, def, extra = {}) {
  return new THREE.ShaderMaterial({ name: 'net', defines: def, side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...U, uLift: { value: new THREE.Vector2(0, -GAP) }, uShow: { value: new THREE.Vector2(1, 1) }, uRows: { value: 0 }, uHole: { value: 0 }, uCut: { value: 0 }, uFocus: { value: new THREE.Vector3() }, ...extra },
    vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      attribute float aLay; uniform vec4 uPose; uniform vec2 uLift; varying vec2 vM; varying vec3 vE; flat varying vec3 vI; varying float vX;
      void main(){ vec3 o=vec3(0.); 
      #ifdef USE_INSTANCING
        o=instanceMatrix[3].xyz;
      #endif
      float n=aLay<.5?uLift.x:uLift.y; vec3 q=o+vec3(position.x,position.y*uPose.x-n*uPose.y,uPose.z+position.y*uPose.y+n*uPose.x); vM=position.xy; vX=q.x; vI=vec3(o.xy,aLay);
      vec4 mvPosition=modelViewMatrix*vec4(q,1.); vE=-(vec4(mvPosition.xyz,0.)*viewMatrix).xyz; gl_Position=projectionMatrix*mvPosition;
      #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <logdepthbuf_pars_fragment>
      uniform vec4 uPose,uF; uniform float uRect; uniform vec3 uSun,uSunC; uniform vec2 uShow; uniform vec3 uFocus; uniform float uRows,uHole,uCut,uIce,uFade; varying vec2 vM; varying vec3 vE; flat varying vec3 vI; varying float vX; ${TOOLS}
      void main(){
        #include <logdepthbuf_fragment>
        vec2 fw=(abs(dFdx(vM))+abs(dFdy(vM)))*1000.; float px=max(fw.x,fw.y); if(uHole>.5&&abs(vI.y)<.1&&abs(vX)<${BAY / 2}) discard; if(uCut>.5&&vI.y<-.1) discard; if(uRect>.5&&uRows>.5&&abs(vX-uF.x)>uF.z) discard; float dist=length(vE);
        vec2 m=vec2(mod(vM.x,${L})-${H2},vM.y)*1000.; vec3 N=vec3(0.,-uPose.y,uPose.x), Vw=normalize(vE); if(dot(N,Vw)<0.) N=-N; float a,me; vec3 base; float ro=.35;
        float edge=bd(m.x,-1510.5,1510.5,fw.x)*bd(m.y,-1510.5,1510.5,fw.y); if(px>40.) edge=1.;
        if(vI.z>.5){ // wire mat: 0.4 mm every 4 mm, stiffer wire 1.0 mm every 50 mm on the back
          float wx=ln(m.x,fw.x,4.,.4),wy=ln(m.y,fw.y,4.,.4),s=ln(m.x-25.,fw.x,50.,1.); a=(1.-(1.-wx)*(1.-wy)*(1.-s))*edge*uShow.y; base=vec3(.42,.44,.46); me=.6; float k=1.-smoothstep(.06,.5,px); if(k>0.){ float r=mod(m.x+2.,4.)-2., q=mod(m.y+2.,4.)-2.; float h=wx>wy?r:q; base*=mix(1.,.55+.75*sqrt(max(0.,1.-h*h*25.)),k); }
        } else {
          float sv=ln(m.x-18.,fw.x,36.,4.),sh=ln(m.y-18.,fw.y,36.,5.); float rim=max(bd(abs(m.x),1504.,1513.,fw.x),bd(abs(m.y),1498.,1513.,fw.y)); float film=max(1.-(1.-sv)*(1.-sh),rim)*edge, al=0.; float k=1.-smoothstep(1.2,5.,px);
          if(k>0.){ vec2 c=mod(m+1512.,144.)-72., q=mod(c,36.)-18.; float x=abs(q.x);
            al=bd(x,.6,11.5,fw.x)*bd(q.y,-1.5,-.1,fw.y);                                     // dipole, two arms
            al=max(al,bd(q.x,-1.25,-.55,fw.x)*bd(c.y,-55.3,56.,fw.y)); al=max(al,bd(q.x,.55,1.25,fw.x)*bd(c.y,-56.1,53.9,fw.y));
            al=max(al,bd(abs(c.x),-1.,55.3,fw.x)*max(bd(c.y,55.65,56.35,fw.y),bd(c.y,-56.45,-55.75,fw.y))); al=max(al,bd(x,-1.,.3,fw.x)*bd(abs(c.y),56.,73.,fw.y));
            float dy=abs(c.y),dx=abs(c.x-18.); al=max(al,bd(dx,.12,.6,fw.x)*bd(dy,-1.,.35,fw.y)); al*=film; al=max(al,bd(abs(m.y),1500.,1509.,fw.y)*edge);
            float chip=bd(dx,-1.,.4,fw.x)*bd(dy,-1.,.24,fw.y); me=al; base=mix(vec3(.40,.53,.60),vec3(.80,.81,.82),al/max(film,.01)); base=mix(base,vec3(.03,.032,.04),chip); me*=1.-chip; }
          al=mix(film*.35,al,k); base=mix(mix(vec3(.40,.53,.60),vec3(.80,.81,.82),.35),base,k); a=film*mix(.70,1.,al/max(film,.01)); a=mix(a,edge*(.70+.12*h21(floor(m/36.)+vI.xy)*(1.-smoothstep(8.,40.,px))),uIce); base=mix(base,vec3(.80,.86,.92),uIce*.9); me=mix(.35,al,k)*(1.-uIce); a*=uShow.x; ro=.28;
        }
        if(uStorm>0.&&uIce<.5){ float q=noised(vec3(m*.0021+vI.xy,3.)).x*.5+.5; a=max(a,edge*uStorm*(vI.z>.5?.16+.34*q:.10*q)*(1.-smoothstep(.4,3.,1./max(px,.01)))); base=mix(base,vec3(.62,.44,.26),uStorm*(.45+.35*q)); me*=1.-.8*uStorm; }
        #ifdef DESERT
        else base=mix(base,vec3(.58,.47,.34),.05);
        #endif
        if(uFocus.z>0.) a*=1.-uFocus.z*step(.072,max(abs(vX-uFocus.x),abs(vM.y-uFocus.y))); if(uRows>.5) a*=1.-smoothstep(uFade*.65,uFade,dist); if(a<.003) discard;
        float nl=dot(N,uSun), lit=max(nl,0.)+max(-nl,0.)*.35; vec3 Hh=normalize(uSun+Vw); float sp=pow(max(dot(N,Hh),0.),26.)*me*.9*step(0.,nl); vec3 amb=mix(LOWC,vec3(.34,.42,.55),N.z*.5+.5); vec3 R=reflect(-Vw,N); vec3 env=R.z>0.?skyAt(R,uSun):LOWC;
        vec3 col=base*(1.-me*.55)*(uSunC*lit+amb)+base*env*me*.7+uSunC*sp*.4; if(uStorm>0.) col=air(mix(col,col*vec3(.86,.72,.55),uStorm),dist); gl_FragColor=vec4(col,a);
        ${OUT}
      }` });
}
const netGeometry = w => { const g = new THREE.BufferGeometry(), p = [], a = [], i = []; for (const l of [1, 0]) { const k = p.length / 3; p.push(-w, -H2, 0, w, -H2, 0, w, H2, 0, -w, H2, 0); a.push(l, l, l, l); i.push(k, k + 1, k + 2, k, k + 2, k + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aLay', new THREE.Float32BufferAttribute(a, 1)); g.setIndex(i); return g; };

/* ---------- ground: desert (gravel plain, sand sheets, dry river beds) or farmland with hay under the nets, lanes, fence track, shadows of the rows; and the sky ---------- */
function groundMesh(U, def) {
  const p = [0, 0, 0], idx = [], n = 32, R = []; for (let r = .02; r < 9e4; r *= 1.9) R.push(r); R.forEach((r, j) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; p.push(r * cos(a), r * sin(a), 0); const o = 1 + j * n, b = o + i, c = o + (i + 1) % n; if (!j) idx.push(0, b, c); else idx.push(b - n, b, c, b - n, c, c - n); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'ground', defines: def, uniforms: U, side: THREE.DoubleSide,
    vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      uniform vec3 uCam; varying vec3 vD; void main(){ vD=vec3(position.xy,-uCam.z); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <logdepthbuf_pars_fragment>
      uniform vec3 uCam,uSun,uSunC; uniform vec4 uPose,uF,uPB; uniform vec2 uSt; uniform float uStep,uRect,uIce,uFade,uPosts,uSolo; varying vec3 vD; ${TOOLS}
      float edgeAt(vec2 r){ if(uRect>.5){ vec2 a=abs(r)-uF.zw; return max(a.x,a.y); } vec2 e=r/uF.zw; float f=length(e); return f*(f-1.)/max(length(e/uF.zw),1e-6); }
      vec3 crop(float h){ return h<.28?vec3(.20,.25,.085):h<.5?vec3(.33,.30,.14):h<.68?vec3(.13,.20,.065):h<.85?vec3(.27,.31,.12):vec3(.27,.205,.135); }
      void main(){
        #include <logdepthbuf_fragment>
        vec2 p=uCam.xy+vD.xy, fw=abs(dFdx(p))+abs(dFdy(p)); float px=max(fw.x,fw.y), dist=length(vD); vec3 Vw=-vD/dist; float near=1.-smoothstep(.02,.12,px);
        #ifdef DESERT
        // gravel plain, sheets of sand, pale dry river beds
        float fC=1.-smoothstep(12.,50.,px), f3=1.-smoothstep(.2,.9,px); vec4 A=noised(vec3(p*.00040,3.)), big=noised(vec3(p*.0017+A.yz*.5,5.)), mid=noised(vec3(p*.013+big.yz*.2,2.)), n3=noised(vec3(p*1.7,3.));
        float k0=smoothstep(-.35,.40,A.x+.55*big.x+.16*mid.x*fC); vec3 col=mix(vec3(.265,.200,.142),vec3(.47,.315,.175),k0); float rv=abs(noised(vec3(p*.00080+A.yz*.28,8.)).x+.10*big.x); col=mix(col,vec3(.46,.355,.24),(1.-smoothstep(.0,.15,rv))*(1.-.85*k0)*.55);
        col*=1.-.16*dot(big.yz,uSun.xy)-.10*dot(mid.yz,uSun.xy)*fC; col*=1.+.10*n3.x*f3;
        if(near>0.){ vec4 g1=noised(vec3(p*8.5,6.)), g2=noised(vec3(p*31.,5.)); float st=smoothstep(.42,.56,g1.x)*(1.-.7*k0); vec2 rd=vec2(.42,-.91); float rp=sin(6.2832*(dot(p,rd)*7.5+1.1*n3.x+.5*mid.x)); col*=1.+near*(.13*g2.x+.10*rp*(.35+.65*smoothstep(-.2,.4,n3.x))); col=mix(col,vec3(.20,.155,.12)*(1.+.3*g2.x),st*near*.55); }
        // two old wheel tracks through the plain
        for(int i=0;i<2;i++){ float q=i==0?p.y+2350.+.30*p.x+90.*sin(p.x*.0011):p.x-2480.-.22*p.y-120.*sin(p.y*.0009); float w=max(3.,1.1*px); col=mix(col,vec3(.55,.42,.28),.45*(1.-smoothstep(w*.5,w,abs(q)))); }
        // inside the fence: cleared and rolled
        vec2 r=p-uF.xy; float E=edgeAt(r), in1=1.-smoothstep(-px,px,E-${FENCE}.), shade=1.; col=mix(col,vec3(.42,.300,.185)*(1.+.07*big.x+.05*mid.x*fC+.09*n3.x*f3),in1*.62);
        #else
        // farmland outside
        vec2 w=mat2(.96,.28,-.28,.96)*p; float rw=floor(w.y/420.); vec2 id=vec2(floor((w.x+rw*137.)/(170.+90.*h21(vec2(rw,3.)))),rw); vec3 col=crop(h21(id+.5)); col*=.93+.14*ln(w.x,px,6.,3.);
        vec4 big=noised(vec3(p*.0016,1.)),mid=noised(vec3(p*.02,2.)); col*=1.+.16*big.x+.10*mid.x*(1.-smoothstep(12.,40.,px)); vec2 wl=vec2(fract((w.x+rw*137.)/(170.+90.*h21(vec2(rw,3.)))),fract(w.y/420.)); float hed=max(1.-smoothstep(.012,.02,min(wl.y,1.-wl.y)),1.-smoothstep(.015,.03,min(wl.x,1.-wl.x))); col=mix(col,vec3(.07,.10,.04),hed*.7*step(.35,h21(id+9.))); float wood=smoothstep(.35,.5,noised(vec3(p*.00055,7.)).x); col=mix(col,vec3(.055,.085,.035)*(1.+.5*mid.x),wood);
        // inside the fence: hay
        vec2 r=p-uF.xy; float E=edgeAt(r), in1=1.-smoothstep(-px,px,E-${FENCE}.), shade=1.; vec3 hay=vec3(.225,.265,.105)*(1.+.10*big.x+.09*mid.x*(1.-smoothstep(12.,40.,px)));
        vec4 n3=noised(vec3(p*1.7,3.)); hay*=1.+.14*n3.x*(1.-smoothstep(.2,.8,px)); hay*=1.+near*.28*noised(vec3(p*23.,5.)).x; hay=mix(hay,vec3(.34,.31,.16),.28*smoothstep(-.1,.5,noised(vec3(p*.35,8.)).x)*(1.-smoothstep(1.,4.,px))); col=mix(col,hay,in1);
        #endif
        // blocks
        vec2 PB=vec2(${BX.toFixed(3)},uStep*${NR}.), b=floor(r/PB+.5); float on=step(edgeAt(b*PB),0.)*in1; float bx=r.x-b.x*PB.x, inb=on*(1.-smoothstep(-.6*px,.6*px,abs(bx)-${(ROWW / 2).toFixed(3)}));
        float al=ln(r.x-PB.x*.5,fw.x,PB.x,3.6)*step(max(min(edgeAt((b+vec2(.5,0.))*PB),edgeAt((b-vec2(.5,0.))*PB)),-1e9),40.)*in1*step(E,30.); 
        #ifdef DESERT
        const vec3 GRV=vec3(.56,.45,.32), TRK=vec3(.66,.54,.39), APR=vec3(.52,.45,.35), ROAD=vec3(.62,.50,.35), AMB=vec3(.22,.25,.31), FARR=vec3(.33,.40,.48);
        #else
        const vec3 GRV=vec3(.42,.39,.33), TRK=vec3(.55,.52,.46), APR=vec3(.46,.445,.41), ROAD=vec3(.30), AMB=vec3(.21,.27,.36), FARR=vec3(.43,.48,.52);
        #endif
        #ifdef DESERT
        const float SHD=.52;
        #else
        const float SHD=.36;
        #endif
        vec3 grav=GRV*(1.+.2*n3.x*near); col=mix(col,grav,al*.85);
        float trk=max(5.,2.2*px); col=mix(col,TRK,1.-smoothstep(trk*.5-px*.5,trk*.5+px*.5,abs(E-${FENCE}.)));
        vec2 s=abs(p-uSt)-vec2(47.,40.); float ap=1.-smoothstep(-px,px,max(s.x,s.y)); col=mix(col,APR*(1.+.12*n3.x*(1.-smoothstep(.2,.8,px))),ap); float ry=p.y-uSt.y+30.; vec3 rdc=ROAD;
        #ifdef DESERT
        ry+=.00012*pow(max(p.x-uSt.x-50.,0.),2.)*(1.-smoothstep(1500.,6000.,p.x-uSt.x)); rdc*=1.-.22*ln(ry-.9,px,1.8,.45)*(1.-smoothstep(.5,2.,px))+.08*n3.x*f3;
        #endif
        float dr=(1.-smoothstep(2.6-px,2.6+px,abs(ry)))*step(uSt.x-70.,p.x); col=mix(col,rdc,dr*(1.-ap*.6));
        if(uRect>.5) inb*=step(abs(r.x),uF.z)*step(abs(r.y),uF.w);
        // shadows of the rows, worked out from the place of the Sun
        float k=uSun.y/uSun.z, W=${L}*abs(uPose.x-k*uPose.y), c0=p.y+k*uPose.z; if(uSolo>.5) inb*=step(abs(p.x+uSun.x/uSun.z*uPose.z),${BAY / 2})*step(abs(c0),W*.5+.3); shade-=inb*SHD*ln(c0,fw.y,uStep,W); for(int i=-1;i<2;i++) shade-=inb*.30*ln(c0-float(i)*1.2*(uPose.x-k*uPose.y)-.1*(uPose.y+k*uPose.x),fw.y,uStep,.12);
        if(uPosts>.5&&px<.25){ vec2 dv=-uSun.xy/uSun.z; float len=length(dv); dv/=len; vec2 nn=vec2(-dv.y,dv.x); float ps=0.; for(int i=0;i<2;i++) for(int j=0;j<2;j++) for(int a=0;a<2;a++){ vec2 q=vec2(p.x+(float(a)-.5)*${BAY},p.y-(i==0?uPB.x:uPB.y)); q.x=mod(p.x+${BAY / 2},${BAY})-${BAY / 2}+(float(a)-0.)*${BAY}; q.y=mod(q.y,uStep)+float(j)*uStep; float t=dot(q,dv),hh=(i==0?uPB.z:uPB.w)*len; ps=max(ps,bd(dot(q,nn),-.045,.045,px)*step(0.,t)*step(t,hh)); } shade-=.45*ps*inb; }
        shade=clamp(shade,.15,1.);
        // far away the rows are not drawn one by one: their mean colour, seen from this side
        float kv=Vw.y/max(Vw.z,.05), cov=min(.72,.34*${L}*abs(uPose.x-kv*uPose.y)/uStep), far=smoothstep(uFade*.65,uFade,dist);
        vec3 snow=vec3(.66,.70,.76)*(1.+.05*mid.x+.04*n3.x); col=mix(col,snow,uIce);
        if(uStorm>0.){ vec2 wd=vec2(.42,-.91); float q=noised(vec3(dot(p,wd)*.16,dot(p,vec2(-wd.y,wd.x))*1.5+n3.x*.25,4.)).x; col=mix(col,vec3(.52,.345,.185),uStorm*(.15+.70*smoothstep(-.1,.6,q))); shade=mix(shade,.62,uStorm*.8);
          for(int i=0;i<2;i++) for(int j=-1;j<2;j++){ vec2 v=vec2(mod(p.x+${BAY / 2},${BAY})-${BAY / 2},mod(p.y-(i==0?uPB.x:uPB.y)+uStep*.5,uStep)-uStep*.5+float(j)*uStep); float t=dot(v,wd), n=dot(v,vec2(-wd.y,wd.x)), w=.16+.10*t, g=smoothstep(-.12,.25,t)*(1.-smoothstep(.7,2.3,t))*exp(-n*n/(w*w)); col=mix(col,vec3(.60,.40,.215),.75*g*uStorm); shade*=1.+uStorm*g*clamp(n/w,-1.,1.)*.75; } }
        vec3 lc=col*(uSunC*uSun.z*shade+AMB); lc=mix(lc,FARR*(.78+.34*h21(b+3.)),inb*cov*far);
        float fog=1.-exp(-max(dist-900.,0.)/21000.); lc=air(mix(lc,HAZE,fog*fog*(3.-2.*fog)),dist); gl_FragColor=vec4(lc,1.);
        ${OUT}
      }` })); m.frustumCulled = false; m.name = 'ground'; return m;
}
// dunes west of the field: the same height formula moves the points and gives the light and shadow
const DUNE = `float dune(vec2 p){ float w=noised(vec3(p*.00036,11.)).x, w2=noised(vec3(p*.0012,17.)).x, m=(1.-smoothstep(-4700.,-2700.,p.x))*smoothstep(-15500.,-12500.,p.x)*(1.-smoothstep(11000.,15500.,abs(p.y-1500.))); if(m<=0.) return 0.; float t=fract(p.x/1150.+p.y*.00030+w*1.25+w2*.16), s=t<.70?t/.70:(1.-t)/.30; s=s*s*(3.-2.*s)*.55+s*.45; return m*s*(34.+30.*noised(vec3(p*.00062+40.,2.)).x); }`;
function duneMesh(U, def) {
  const nx = 96, ny = 28, x0 = -15500, x1 = -2700, y0 = -14000, y1 = 17000, p = [], idx = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { p.push(x1 + (x0 - x1) * (i / nx) ** 1.15, y0 + (y1 - y0) * j / ny, 0); if (i && j) { const a = j * (nx + 1) + i; idx.push(a, a - 1, a - nx - 2, a, a - nx - 2, a - nx - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'dunes', defines: def, uniforms: U, side: THREE.DoubleSide, transparent: true,
    vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      ${GLSL_NOISE} ${DUNE} varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,dune(vP),1.);
      #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <logdepthbuf_pars_fragment>
      uniform vec3 uCam,uSun,uSunC; varying vec2 vP; ${TOOLS} ${DUNE}
      void main(){
        #include <logdepthbuf_fragment>
        vec2 fw=abs(dFdx(vP))+abs(dFdy(vP)); float px=max(fw.x,fw.y), e=clamp(px*.7,5.,40.), h=dune(vP); vec2 gr=vec2(dune(vP+vec2(e,0.))-dune(vP-vec2(e,0.)),dune(vP+vec2(0.,e))-dune(vP-vec2(0.,e)))/(2.*e);
        vec4 a=noised(vec3(vP*.0065,3.)), b=noised(vec3(vP*vec2(.03,.012)+a.yz*.3,6.)); gr+=(a.yz*.045+b.yz*.05*(1.-smoothstep(8.,30.,px)))*smoothstep(1.,10.,h);
        vec3 N=normalize(vec3(-gr*3.2,1.)); float nl=max(dot(N,uSun),0.); vec3 col=mix(vec3(.50,.315,.165),vec3(.60,.315,.135),smoothstep(2.,30.,h))*(1.+.06*a.x), lc=col*(uSunC*nl+vec3(.17,.18,.23)*(.6+.4*N.z)); float d=length(vec3(vP,h)-uCam), fog=1.-exp(-max(d-900.,0.)/26000.); lc=mix(lc,HAZE,fog*fog*(3.-2.*fog));
        float al=smoothstep(.1,5.,h); if(al<.01) discard; gl_FragColor=vec4(lc,al);
        ${OUT}
      }` })); m.frustumCulled = false; m.renderOrder = 1; m.name = 'dunes'; return m;
}
function skyMesh(U, def) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(4300, 32, 20), new THREE.ShaderMaterial({ name: 'sky', defines: def, side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: U, vertexShader: 'varying vec3 n; void main(){ n=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `${TOOLS} uniform vec3 uSun; uniform float uStudio; varying vec3 n; void main(){ vec3 d=normalize(n); vec3 c=skyAt(d,uSun);
      #ifdef DESERT
      if(d.z>.05){ vec2 q=d.xy/(d.z+.3); vec4 a=noised(vec3(q*vec2(.7,1.9),1.)),b=noised(vec3(q*vec2(1.9,6.)+a.yz*.5,4.)); c=mix(c,vec3(.80,.79,.76),.30*smoothstep(.0,.9,a.x*.7+b.x*.45)*smoothstep(.05,.3,d.z)); } c=mix(c,DUST*(1.05+.55*pow(max(dot(d,uSun),0.),4.)-.25*d.z),uStorm*(1.-.12*max(d.z,0.)));
      if(false){
      #else
      if(d.z>.02){
      #endif
      vec2 q=d.xy/(d.z+.18); vec4 a=noised(vec3(q*1.3,1.)),b=noised(vec3(q*3.1+a.yz*.4,4.)),e=noised(vec3(q*8.+b.yz*.3,9.)); float k=smoothstep(.05,.75,a.x*.7+b.x*.4+e.x*.18); c=mix(c,vec3(.78,.81,.84),k*.55*smoothstep(.02,.2,d.z)); }
      vec3 st=mix(vec3(.105,.115,.125),vec3(.25,.275,.30),smoothstep(-1.,.7,d.z)); c=mix(c,st,uStudio); gl_FragColor=vec4(c,1.);
      ${OUT}
    }` })); m.renderOrder = -10; m.frustumCulled = false; return m;
}

/* ---------- steel ---------- */
// lipped C profile: web in x = 0, flanges to +x, depth h along y, from z0 to z1
function cee(B, h, b, l, t, z0, z1, st, m) {
  t = max(t, .002); const o = [[b, -h / 2 + l], [b, -h / 2], [0, -h / 2], [0, h / 2], [b, h / 2], [b, h / 2 - l]], n = [[b - t, -h / 2 + l], [b - t, -h / 2 + t], [t, -h / 2 + t], [t, h / 2 - t], [b - t, h / 2 - t], [b - t, h / 2 - l]], N = [[1, 0], [0, -1], [-1, 0], [0, 1], [1, 0]], P = (q, z) => [q[0], q[1], z];
  for (let i = 0; i < 5; i++) { const [x, y] = N[i]; B.add(poly([P(o[i], z0), P(o[i + 1], z0), P(o[i + 1], z1), P(o[i], z1)], [x, y, 0]), st, m); B.add(poly([P(n[i], z0), P(n[i + 1], z0), P(n[i + 1], z1), P(n[i], z1)], [-x, -y, 0]), st, m); for (const [z, s] of [[z0, -1], [z1, 1]]) B.add(poly([P(o[i], z), P(o[i + 1], z), P(n[i + 1], z), P(n[i], z)], [0, 0, s]), st, m); }
}
const bolt = (B, p, d, r = .008) => { const m = basis(p, ...frameOf(d)); B.add(cyl(r * 1.9, r * 1.9, 0, .0025, 10), K.bolt, m); B.add(cyl(r * 1.35, r * 1.35, .002, .011, 6), K.bolt, m); };
const frameOf = d => { const z = V(...d).normalize(), x = abs(z.x) < .9 ? V(1, 0, 0).cross(z).normalize() : V(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); return [x.toArray(), y.toArray(), z.toArray()]; };
// where the posts meet the rafter; s = way up the slope from the lower edge
function posts(P) { const c = NSTACK.rafter - .05, at = z => { const s = (z - LOW - c * P.ct) / P.st; return -H2 * P.ct + s * P.ct - c * P.st; }, back = LOW + L * P.st * .95; return { front: LOW, back, yf: at(LOW - .05), yb: at(back - .05) }; }
const deckM = P => new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, P.ct, P.st), V(0, -P.st, P.ct)).setPosition(0, 0, P.z0);      // deck frame: x east, y up the slope, z out of the net
const PURL = [[-1.2, .10, .0010], [0, .12, .0015], [1.2, .10, .0010]], STRUT = [-2.52, -1.512, -.504, .504, 1.512, 2.52];
function frameFine(P) {
  const B = new Builder(), q = posts(P), dm = deckM(P), up = [0, 0, 1];
  cee(B, .10, .05, .015, .002, -.3, q.front, K.galv, basis([.001, q.yf, 0], [1, 0, 0], [0, 1, 0], up)); cee(B, .12, .06, .02, .002, -.3, q.back, K.galv, basis([.001, q.yb, 0], [1, 0, 0], [0, 1, 0], up));
  cee(B, .10, .05, .015, .002, -1.55, 1.55, K.galv, mul(dm, basis([-.001, 0, NSTACK.rafter - .05], [-1, 0, 0], [0, 0, 1], [0, 1, 0])));
  const a = [0, q.yf + .02, .16], bz = .16 + sqrt(max(.1, 3.6 ** 2 - (q.yb - q.yf) ** 2)), b = [0, q.yb - .02, min(bz, q.back - .5)], d = V(...b).sub(V(...a)), len = d.length(), z = d.normalize().toArray(); cee(B, .10, .05, .015, .0015, -.05, len + .05, K.galvD, basis([-.002, a[1], a[2]], [-1, 0, 0], V(1, 0, 0).cross(V(...z)).negate().toArray(), z));
  for (const [y, h] of [[q.yf, q.front - .05], [q.yb, q.back - .05]]) for (const [dy, dz] of [[-.022, -.02], [.022, .022]]) { bolt(B, [-.004, y + dy, h + dz], [-1, 0, 0]); bolt(B, [.004, y + dy, h + dz], [1, 0, 0]); } for (const p of [a, b]) { bolt(B, [-.005, p[1], p[2]], [-1, 0, 0]); bolt(B, [.004, p[1], p[2]], [1, 0, 0]); }
  for (const [y, h] of PURL) if (h < .12) B.add(box(.05, .06, .02, .001), K.galvD, mul(dm, M(-.026, y + .02, NSTACK.rafter + .01)));      // edge purlins are 20 mm lower than the middle one: a packing piece
  return B;
}
function purlinsFine() { const B = new Builder(); for (const [y, h, t] of PURL) { cee(B, h, .05, .015, t, -BAY / 2 + .004, BAY / 2 - .004, K.galv, basis([0, y, NSTACK.purlin - h / 2], [0, 1, 0], [0, 0, 1], [1, 0, 0])); for (const s of [-1, 1]) { B.add(box(.16, .003, h * .8, .0006), K.galvD, M(s * (BAY / 2 - .08), y - .002, NSTACK.purlin - h / 2)); for (const x of [.04, .12]) for (const e of [-1, 1]) bolt(B, [s * (BAY / 2 - x), y - .0035, NSTACK.purlin - h / 2 + e * h * .24], [0, -1, 0], .005); } } return B; }
function strutsFine() { const B = new Builder(); for (const x of STRUT) { B.add(box(.030, 3.0, .002, .0004), K.galvD, M(x, 0, NSTACK.strut - .001)); B.add(box(.002, 3.0, .029, .0004), K.galvD, M(x - .014, 0, NSTACK.strut - .0155)); for (const [y] of PURL) { B.add(box(.05, .035, .002, .0004), K.galv, M(x + .005, y + .022, NSTACK.purlin + .0005)); bolt(B, [x + .018, y + .022, NSTACK.purlin + .0015], [0, 0, 1], .003); } } return B; }
function wiring() {                                                            // boxes, cables and plugs on the back: our guess
  const B = new Builder(), z = NSTACK.strut - .034, pc = NSTACK.purlin - .02;
  for (const c of [-H2, H2]) { const s = c + .2; for (const [y, st] of [[1.425, K.red], [-1.425, K.black]]) { B.add(box(.11, .085, .026, .004), K.black, M(s, y, z + .004)); B.add(box(.090, .066, .004, .002), K.cable, M(s, y, z - .011)); for (const [i, j] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) bolt(B, [s + i * .046, y + j * .034, z - .009], [0, 0, -1], .0024); B.add(box(.012, .06, .001, .0002), K.alu, M(s - .02, y + Math.sign(y) * .06, NSTACK.strut + .0005)); B.add(cyl(.008, .008, 0, .018, 10), K.black, mul(M(s + .055, y, z + .002), M(0, 0, 0, 0, PI / 2, 0))); B.add(box(.012, .004, .022, .001), st, M(s - .035, y - Math.sign(y) * .0435, z + .004)); }
    // lower box: cable up along the strut, then to the neighbour
    const x = c + 1.008 - .03, e = c - H2 + .10; B.add(pipe([[s + .07, -1.425, z], [x - .10, -1.40, z - .004], [x, -1.28, z - .01], [x, -.6, z - .125], [x, 0, z - .15], [x, .6, z - .125], [x, 1.05, z - .125], [x - .06, 1.30, z - .10], [x + .18, 1.352, z - .06], [c + H2 - .06, 1.36, z - .05]], .0032, 7, 6), K.cable); B.add(pipe([[s + .07, 1.425, z], [s + .12, 1.41, z - .01], [s + .06, 1.372, z - .03], [s - .1, 1.36, z - .05], [e + .06, 1.36, z - .05]], .0032, 7, 6), K.cable);
    for (const [x0, l, r] of [[e - .035, .045, .0085], [e + .010, .05, .0070], [e - .042, .008, .0098]]) B.add(cyl(r, r, 0, l, 12), K.black, mul(M(x0, 1.36, z - .05), M(0, 0, 0, 0, PI / 2, 0))); }
  for (const [y, r, st] of [[1.243, .0055, K.cable], [1.229, .0055, K.red]]) B.add(tube([-BAY / 2, y, pc - .012], [BAY / 2, y, pc - .012], r, 8), st); for (let i = 0; i < 6; i++) B.add(box(.012, .036, .02, .002), K.black, M(-2.6 + i * 1.04, 1.232, pc - .010));
  return B;
}
function frameLow(P) {                                                         // one bay for the far rows: 36 triangles
  const B = new Builder(), q = posts(P), dm = deckM(P), st = K.galv; const post = (x, y, w, d, z) => { const c = [[x, y - d / 2], [x + w, y - d / 2], [x + w, y + d / 2], [x, y + d / 2]]; for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; B.add(poly([[...a, 0], [...b, 0], [...b, z], [...a, z]], [(b[1] - a[1]) && Math.sign(b[1] - a[1]), (b[0] - a[0]) && -Math.sign(b[0] - a[0]), 0]), st); } };
  post(0, q.yf, .05, .10, q.front); post(0, q.yb, .06, .12, q.back); B.add(poly([[0, -1.55, -.16], [0, 1.55, -.16], [0, 1.55, -.26], [0, -1.55, -.26]], [-1, 0, 0]), st, dm); B.add(poly([[0, q.yf - .03, .12], [0, q.yf + .06, .12], [0, q.yb, min(3.2, q.back - .45)], [0, q.yb, min(3.36, q.back - .29)]], [-1, 0, 0]), K.galvD);
  for (const [y, h] of PURL) { const z = NSTACK.purlin; B.add(poly([[-BAY / 2, y, z], [BAY / 2, y, z], [BAY / 2, y, z - h], [-BAY / 2, y, z - h]], [0, -1, 0]), st, dm); B.add(poly([[-BAY / 2, y, z - h], [BAY / 2, y, z - h], [BAY / 2, y + .05, z - h], [-BAY / 2, y + .05, z - h]], [0, 0, -1]), st, dm); } return B;
}

/* ---------- things around ---------- */
function sheepPart() { const B = new Builder(), e = (x, y, z, a, b, c, st, n = 9) => B.add(xf(sphere(1, n, 6), new THREE.Matrix4().makeScale(a, b, c)), st, M(x, y, z)); e(0, 0, .56, .50, .23, .25, K.wool, 12); e(.18, 0, .62, .24, .21, .22, K.wool); e(.56, 0, .62, .15, .075, .09, K.face, 8); e(.44, 0, .66, .12, .11, .12, K.wool, 8); for (const s of [-1, 1]) { e(.49, s * .10, .68, .02, .06, .025, K.face, 5); for (const x of [-.3, .3]) B.add(tube([x, s * .12, .42], [x, s * .12, 0], .028, 5, .022), K.face); } return B; }
function camelPart() {                                                         // one-humped camel, about 2.1 m to the head
  const B = new Builder(), e = (x, y, z, a, b, c, st, n = 8) => B.add(xf(sphere(1, n, 6), new THREE.Matrix4().makeScale(a, b, c)), st, M(x, y, z)); e(0, 0, 1.38, .72, .27, .33, K.camel, 12); e(-.02, 0, 1.70, .36, .17, .30, K.camel, 10); e(.46, 0, 1.34, .32, .20, .30, K.camel);
  B.add(pipe([[.55, 0, 1.36], [.86, 0, 1.18], [1.08, 0, 1.36], [1.18, 0, 1.78], [1.22, 0, 2.02]], .105, 7, 5), K.camel); e(1.36, 0, 2.04, .23, .075, .095, K.camel); e(1.52, 0, 1.99, .09, .06, .06, K.camelD, 6); for (const s of [-1, 1]) { e(1.20, s * .07, 2.13, .03, .02, .06, K.camelD, 5); for (const x of [-.46, .44]) { B.add(tube([x, s * .15, 1.25], [x + .05, s * .14, .62], .10, 6, .055), K.camel); B.add(tube([x + .05, s * .14, .64], [x + .02, s * .14, .04], .052, 6, .045), K.camel); e(x + .06, s * .14, .04, .10, .075, .045, K.camelD, 6); } } B.add(tube([-.70, 0, 1.45], [-.80, 0, .95], .03, 4, .02), K.camelD); return B;
}
function stonePart() { return new Builder().add(xf(sphere(1, 5, 3), new THREE.Matrix4().makeScale(1, .72, .5)), style([.27, .205, .15], .95), M()); }
function tuftPart(rnd, dry) { const B = new Builder(); for (let i = 0; i < 8; i++) { const a = i * 2.4, l = .10 + .16 * rnd(), b = .05 + .10 * rnd(), w = .0035, c = cos(a), s = sin(a), r = .05 * rnd(), g = style(dry ? [.36 + .14 * rnd(), .27 + .08 * rnd(), .13] : [.17 + .12 * rnd(), .24 + .08 * rnd(), .07], .8); B.add(poly([[c * r - s * w, s * r + c * w, 0], [c * r + s * w, s * r - c * w, 0], [c * (r + b), s * (r + b), l]], V(-c * .5, -s * .5, 1).normalize().toArray()), g); } return B; }
function converterBox(B, m, small = false) {                                    // station box 6,058 x 2,438: inverter and, for four blocks, one transformer
  B.add(box(6.3, 2.7, .3, .03), K.concrete, mul(m, M(0, 0, .15))); B.add(box(6.058, 2.438, 2.6, .03), K.green, mul(m, M(0, 0, 1.6))); B.add(box(6.2, 2.58, .1, .02), K.galv, mul(m, M(0, 0, 2.95))); if (!small) for (const x of [-2.2, -1.2, .4, 1.4, 2.4]) { B.add(box(.9, .03, 2.1, .01), K.box, mul(m, M(x, -1.23, 1.5))); for (let i = 0; i < 4; i++) B.add(box(.6, .02, .05, .004), K.grille, mul(m, M(x, -1.25, .75 + i * .12))); B.add(box(.03, .04, .16, .004), K.black, mul(m, M(x + .36, -1.25, 1.5))); } return B;
}
function transformer(B, m, s = 1) {                                            // oil transformer with ribs and insulators, about 4 m
  const q = (...a) => mul(m, M(0, 0, 0, 0, 0, 0, s), M(...a)); B.add(box(4.6, 3.0, .35, .03), K.concrete, q(0, 0, .175)); B.add(box(2.6, 1.3, 2.0, .05), K.green, q(0, 0, 1.4)); B.add(box(2.8, 1.5, .1, .02), K.green, q(0, 0, 2.42)); for (const y of [-1, 1]) for (let i = 0; i < 12; i++) B.add(box(.05, .45, 1.5, .01), K.green, q(-1.1 + i * .2, y * .9, 1.35)); B.add(cyl(.28, .28, -.8, .8, 16), K.green, mul(q(-.3, .5, 3.15), M(0, 0, 0, 0, PI / 2, 0)));
  for (let i = 0; i < 3; i++) { const pr = [[0, 0]]; for (let j = 0; j < 7; j++) pr.push([.09 - j * .004, j * .13], [.16 - j * .006, j * .13 + .03], [.08 - j * .004, j * .13 + .05]); pr.push([0, .95]); B.add(lathe(pr, 12), K.brown, q(-.8 + i * .8, -.25, 2.45)); B.add(cyl(.02, .02, .9, 1.15, 8), K.copper, q(-.8 + i * .8, -.25, 2.45)); } for (let i = 0; i < 3; i++) B.add(cyl(.06, .05, 0, .35, 10), K.brown, q(.4 + i * .3, .35, 2.45)); return B;
}
const PYL = 24, ARM = [[15, 3.4], [18.5, 2.8], [22, 2.2]];
function pylon(B, m = new THREE.Matrix4(), r = .07) {
  const w = z => 1.9 - 1.55 * min(1, z / 18), c = (i, z) => [[1, 1], [-1, 1], [-1, -1], [1, -1]][i % 4].map(v => v * w(z)), Z = [0, 4.5, 8.5, 12, 15, 18.5, 22]; for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) { B.add(tube([...c(i, Z[k]), Z[k]], [...c(i, Z[k + 1]), Z[k + 1]], r, 4), K.galv, m); B.add(tube([...c(i, Z[k]), Z[k]], [...c(i + 1, Z[k + 1]), Z[k + 1]], r * .55, 3), K.galv, m); B.add(tube([...c(i + 1, Z[k]), Z[k]], [...c(i, Z[k + 1]), Z[k + 1]], r * .55, 3), K.galv, m); }
  for (let i = 0; i < 4; i++) B.add(tube([...c(i, 22), 22], [0, 0, PYL], r, 4), K.galv, m); for (const [z, a] of ARM) for (const s of [-1, 1]) { for (const x of [-.35, .35]) { B.add(tube([x, 0, z], [0, s * a, z], r * .7, 4), K.galv, m); } B.add(tube([0, 0, z + 1.1], [0, s * a, z], r * .6, 4), K.galv, m); B.add(tube([0, s * a, z], [0, s * a, z - 1.2], r * 1.1, 6), K.brown, m); } return B;
}

/* ---------- one cell, one diode (frame: x east, y up the slope, z out of the net, metres) ---------- */
const DI = .018, bx = (B, x0, x1, y0, y1, z0, z1, st) => B.add(box((x1 - x0) * mm, (y1 - y0) * mm, z1 - z0, min((z1 - z0) * .1, .00003)), st, M((x0 + x1) / 2 * mm, (y0 + y1) / 2 * mm, (z0 + z1) / 2));      // middle of the diode: 18 mm beside the middle of the cell
const COLS = [-54, -18, 18, 54];
function aluPart(B, z0, z1) {
  for (const x of COLS) { for (const y of COLS) for (const s of [-1, 1]) bx(B, min(x + s * 1.2, x + s * 11.5), max(x + s * 1.2, x + s * 11.5), y - 1.5, y - .1, z0, z1, K.alu); bx(B, x - 1.25, x - .55, -55.3, 55.7, z0, z1, K.alu); bx(B, x + .55, x + 1.25, -55.8, 53.9, z0, z1, K.alu); for (const s of [-1, 1]) bx(B, x - .3, x + .3, min(s * 56.3, s * 72), max(s * 56.3, s * 72), z0, z1, K.alu); }
  bx(B, -55.3, 55.3, 55.65, 56.35, z0, z1, K.alu); bx(B, -55.3, 55.3, -56.45, -55.75, z0, z1, K.alu); for (const s of [-1, 1]) bx(B, 18 + min(s * .12, s * .56), 18 + max(s * .12, s * .56), -.35, .35, z0, z1, K.alu); return B;
}
function filmPart(B, z0, z1) { for (const x of COLS) bx(B, x - 2, x + 2, -72, 72, z0, z1, K.pet); for (const y of COLS) for (const [a, b] of [[-72, -56], [-52, -20], [-16, 16], [20, 52], [56, 72]]) bx(B, a, b, y - 2.5, y + 2.5, z0, z1, K.pet); return B; }
function matPart(B) { const r = .0002, e = .072; for (let i = 0; i < 36; i++) { const a = -.070 + i * .004; B.add(tube([a, -e, 0], [a, e, 0], r, 5), K.galv); B.add(tube([-e, a, -.00035], [e, a, -.00035], r, 5), K.galv); } for (const a of [-.05, 0, .05]) B.add(tube([a + .002, -e, -.0010], [a + .002, e, -.0010], .0005, 7), K.galvD); return B; }
function studPart(B, h) { for (const [x, y] of [[-54, -36], [54, -36], [-54, 36], [54, 36]]) B.add(cyl(.0012, .0016, -h, 0, 10), K.stud, M(x * mm, y * mm, 0)).add(cyl(.0024, .0024, -h, -h + .0008, 12), K.stud, M(x * mm, y * mm, 0)); return B; }
function chipPart(B, z = 0) {                                                  // true size, z = top of the aluminium
  const t = .19 * mm, b = z + .035 * mm; for (const s of [-1, 1]) { const pr = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * PI / 2; pr.push([.17 * mm * (1 - .55 * sin(a)), .085 * mm * (1 - cos(a))]); } pr.push([0, .085 * mm]); B.add(xf(lathe(pr, 24, { smooth: true }), new THREE.Matrix4().makeScale(1, 1.05, 1)), K.solder, M(DI + s * .30 * mm, 0, z)); B.add(box(.15 * mm, .24 * mm, .034 * mm, .003 * mm), K.gold, M(DI + s * .235 * mm, 0, b - .017 * mm)); }
  B.add(box(.66 * mm, .33 * mm, t, .008 * mm), K.chip, M(DI, 0, b + t / 2)); B.add(box(.10 * mm, .20 * mm, .001 * mm, .0002 * mm), K.gold, M(DI - .2 * mm, 0, b + t)); return B;
}
function diodePart(B, F) {                                                     // a piece of strip at its true thickness, and a hair
  const a = .009 * mm, f = .125 * mm; bx(F, 16, 20, -5, 5, -a - f, -a, K.pet); bx(B, 16.75, 17.45, -5, 5, -a, 0, K.alu); bx(B, 18.55, 19.25, -5, 5, -a, 0, K.alu); for (const s of [-1, 1]) bx(B, 18 + min(s * .12, s * .56), 18 + max(s * .12, s * .56), -.35, .35, -a, 0, K.alu); chipPart(B, 0);
  const h = []; for (let i = 0; i <= 8; i++) { const y = -3.4 + i * .75; h.push([(18.02 + .16 * sin(y * 1.1) + .10 * y) * mm, (-1.05 + .22 * y + .10 * sin(y * 1.7)) * mm, .036 * mm]); } h.forEach((p, i) => { p[0] = (18 + (i - 4) * .62) * mm; p[1] = (-.92 + .10 * sin(i * 1.1) + .03 * i) * mm; }); B.add(pipe(h, .035 * mm, 10, 8), K.hair);
}

const eye = (t, r, az, el) => [t[0] + r * cos(el * D) * cos(az * D), t[1] + r * cos(el * D) * sin(az * D), t[2] + r * sin(el * D)];

export function createField(_T, { quality = 1, shape = 'ellipse', place: where = 'desert' } = {}) {
  const farm = where === 'farm', site = SITE[farm ? 'farm' : 'desert'], DEF = farm ? {} : { DESERT: 1 }, P0 = place(site.lat), BY = NR * P0.step, FC = [BAY / 2, P0.step / 2], [HALFX, HALFY] = site.size.map(v => v / 2), ST = [FC[0] + HALFX + FENCE + 62, 0];      // field centre, half sizes, middle of the grid station
  const root = new THREE.Group(); root.name = 'field'; const L0 = makeLighting(); L0.root(root); L0.uFillUp.value.set(...(farm ? [.20, .25, .33] : [.27, .29, .33])); L0.uFillDn.value.set(...(farm ? [.15, .15, .13] : [.34, .26, .17]));
  const env = envTexture(!farm), all = [], sun = new THREE.DirectionalLight(0xfff3e2, 3); sun.position.copy(sv).multiplyScalar(10); root.add(sun, sun.target);
  const mk = (o = {}) => { const m = craftMaterial(L0, o); m.toneMapped = true; m.envMap = env; m.envMapIntensity = .9; const make = m.onBeforeCompile, key = m.customProgramCacheKey(); m.customProgramCacheKey = () => key + '|storm'; all.push(m);
    m.onBeforeCompile = (sh, r) => { make(sh, r); sh.uniforms.uStorm = U.uStorm; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uStorm;').replace('#include <tonemapping_fragment>', 'if(uStorm>0.) gl_FragColor.rgb=mix(gl_FragColor.rgb*vec3(1.,.84,.66),vec3(.47,.305,.155),uStorm*(1.-exp(-max(length(vViewPosition)-7.,0.)/42.)));\n#include <tonemapping_fragment>'); }; return m; }, solid = mk({ name: 'field parts' }), thin = mk({ name: 'field sheets', side: THREE.DoubleSide });
  let P = P0, ex = 0, cur = 'field'; const rect = shape === 'rect';
  const U = { uCam: { value: V(0, 0, 0) }, uSun: { value: sv.clone() }, uSunC: { value: farm ? V(1.02, .95, .83).multiplyScalar(1.12) : V(1.05, .95, .80).multiplyScalar(1.16) }, uPose: { value: new THREE.Vector4(P.ct, P.st, P.z0, 0) }, uStep: { value: P.step }, uF: { value: new THREE.Vector4(FC[0], FC[1], HALFX, HALFY) }, uSt: { value: new THREE.Vector2(...ST) }, uRect: { value: rect ? 1 : 0 }, uIce: { value: 0 }, uStorm: { value: 0 }, uPB: { value: new THREE.Vector4(-.7, 1.07, 2, 4.2) }, uFade: { value: 700 }, uPosts: { value: 1 }, uStudio: { value: 0 }, uSolo: { value: 0 } };
  const add = (g, m) => { g.add(m); m.traverse(o => { if (o.isMesh && (o.material === solid || o.material === thin || o.material.userData.craft)) o.onBeforeRender = L0.hook; }); return m; }, put = (g, fn, mat = solid) => { const b = new Builder(); fn(b); return add(g, b.mesh(mat)); }, inst = (g, geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; return add(g, m); };
  const W = (x, u, n = 0) => [x, u * P.ct - n * P.st, P.z0 + u * P.st + n * P.ct], m4 = new THREE.Matrix4();

  /* ---- always there ---- */
  const sky = skyMesh(U, DEF), ground = groundMesh(U, DEF), dunes = farm ? null : duneMesh(U, DEF), land = new THREE.Group(); all.push(sky.material, ground.material); root.add(sky, ground, land); if (dunes) { all.push(dunes.material); root.add(dunes); }
  const inside = (i, j) => { const x = i * BX, y = j * BY; return rect ? abs(x) <= HALFX && abs(y) <= HALFY : hypot(x / HALFX, y / HALFY) < 1; };
  const rowMat = netMaterial(U, DEF); rowMat.uniforms.uRows.value = 1; all.push(rowMat); const NN = quality ? 3 : 1, SMAX = (2 * NN + 1) ** 2 * NR; let slots = [];
  const rows = inst(land, netGeometry(ROWW / 2), rowMat, SMAX); rows.renderOrder = 2; let rowKey = '';
  const placeRows = (cx, cy) => { const c = round(cy / P.step), I = round((cx - FC[0]) / BX), J = round((cy - FC[1]) / BY), key = [c, I, P.lat].join('|'); if (key === rowKey) return; rowKey = key; slots = []; for (let i = I - NN; i <= I + NN; i++) for (let j = J - NN; j <= J + NN; j++) if (inside(i, j)) for (let k = 0; k < NR; k++) if (!rect || abs((j * NR + k - 29) * P.step - FC[1]) < HALFY) slots.push([i, j * NR + k - 29]); rows.count = slots.length; slots.sort((a, b) => abs(b[1] - c) - abs(a[1] - c)).forEach(([i, r], k) => rows.setMatrixAt(k, m4.makeTranslation(FC[0] + i * BX, r * P.step, 0))); rows.instanceMatrix.needsUpdate = true; };
  const bays = []; for (let i = 0; i < NB; i++) for (let k = 0; k < NR; k++) bays.push([i - 23, k - 29]); bays.sort((a, b) => hypot(a[0] * BAY, a[1] * 4.9) - hypot(b[0] * BAY, b[1] * 4.9));
  let low = inst(land, frameLow(P).geometry(), thin, bays.length), lowKey = ''; const placeLow = (near, cut) => { const key = near + '|' + cut + '|' + P.lat; if (key === lowKey) return; lowKey = key; bays.forEach(([i, k], n) => low.setMatrixAt(n, (near && abs(i) < 2 && abs(k) < 2) || (cut && k < 0) ? m4.makeScale(0, 0, 0) : m4.makeTranslation(i * BAY, k * P.step, 0))); low.instanceMatrix.needsUpdate = true; };
  const boxes = inst(land, converterBox(new Builder(), new THREE.Matrix4(), true).geometry(), solid, 49); let nb = 0; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (inside(i, j)) boxes.setMatrixAt(nb++, M(FC[0] + (i + .5) * BX, FC[1] + j * BY + (j & 1 ? -1 : 1) * (BY / 2 - 9), 0, 0, 0, PI / 2)); boxes.count = nb;

  /* ---- made when first needed ---- */
  const G = {}, group = (id, make) => { if (!G[id]) { G[id] = new THREE.Group(); G[id].name = id; make(G[id]); root.add(G[id]); } return G[id]; };
  const nine = [[0, 0]]; for (const k of [0, 1, -1]) for (const i of [-1, 0, 1]) if (i || k) nine.push([i, k]);
  let bay = null; const needBay = () => group('bay', g => {
    const mat = netMaterial(U, DEF); all.push(mat); const nets = new THREE.Mesh(netGeometry(BAY / 2), mat); nets.frustumCulled = false; nets.renderOrder = 3; g.add(nets);
    const sb = new Builder(); for (let m = 0; m < 2; m++) for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) sb.add(cyl(.0014, .0018, -GAP, -.0002, 5, false), K.stud, M((m ? 0 : -L) + .072 + .144 * (2 * i) + .054, -H2 + .072 + .144 * (2 * j) + (j < 10 ? .036 : -.036), 0));
    bay = { mat, frame: inst(g, frameFine(P).geometry(), thin, 9), purl: inst(g, purlinsFine().geometry(), thin, 9), strut: inst(g, strutsFine().geometry(), thin, 9), wire: put(g, b => { const w = wiring(); Object.assign(b, { P: w.P, N: w.N, U: w.U, C: w.C, Q: w.Q, I: w.I }); }, thin), stud: add(g, sb.mesh(solid)) }; for (const k of ['wire', 'stud']) { bay[k].matrixAutoUpdate = false; bay[k].frustumCulled = false; } poseBay();
  });
  function poseBay() {
    if (!bay) return; const e = cur === 'parts' ? ex : 0, lift = n => mul(deckM(P), M(0, 0, n * e)); nine.forEach(([i, k], n) => { const o = M(i * BAY, k * P.step, 0); bay.frame.setMatrixAt(n, o); bay.purl.setMatrixAt(n, mul(o, n ? deckM(P) : lift(.12))); bay.strut.setMatrixAt(n, mul(o, n ? deckM(P) : lift(.42))); }); for (const k of ['frame', 'purl', 'strut']) bay[k].instanceMatrix.needsUpdate = true;
    bay.wire.matrix.copy(lift(.42)); bay.stud.matrix.copy(lift(1.12)); bay.wire.matrixWorldNeedsUpdate = bay.stud.matrixWorldNeedsUpdate = true; bay.mat.uniforms.uLift.value.set(1.35 * e, -GAP + .82 * e);
  }
  const needLife = () => group('life', g => {
    if (!farm) {                                                               // stones and a few dry tufts
      let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, scat = (geo, mat, n, R, f) => { const t = inst(g, geo, mat, n); for (let i = 0; i < n; i++) { const r = .5 + R * sqrt(rnd()), a = rnd() * 2 * PI; t.setMatrixAt(i, M(r * cos(a), r * sin(a), 0, 0, 0, rnd() * 6, f(rnd()))); } };
      scat(stonePart().geometry(), solid, quality ? 520 : 200, 13, k => .008 + .042 * k ** 5); scat(tuftPart(rnd, true).geometry(), thin, 46, 15, k => .7 + 1.1 * k); return; }
    // hay and sheep under the nets
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, n = quality ? 1500 : 600; const t = inst(g, tuftPart(rnd).geometry(), thin, n); for (let i = 0; i < n; i++) { const r = .6 + 15 * sqrt(rnd()), a = rnd() * 2 * PI; t.setMatrixAt(i, M(r * cos(a), r * sin(a), 0, 0, 0, rnd() * 6, .7 + .9 * rnd())); }
    const h = [[-4.4, 2.9, .4], [-6.0, 3.4, 2.6], [5.6, -2.6, 3.6], [7.4, -2.1, .2], [-9.5, -2.2, 1.2], [3.9, 7.6, 2.0], [-3.2, 8.0, 5.0], [11.5, 2.8, 4.2]], sh = inst(g, sheepPart().geometry(), solid, h.length); h.forEach(([x, y, a], i) => sh.setMatrixAt(i, M(x, y, 0, 0, 0, a))); });
  const needStation = () => group('station', g => {
    if (!farm) { const c = inst(g, camelPart().geometry(), solid, 3); [[-3, -52, .5, 1], [3, -57, 2.7, .95], [8.5, -50.5, -.4, 1.04]].forEach(([x, y, a, k], i) => c.setMatrixAt(i, M(ST[0] + x, ST[1] + y, 0, 0, 0, a, k))); }
    put(g, B => { const o = (x, y, r = 0) => M(ST[0] + x, ST[1] + y, 0, 0, 0, r);
      { const m = o(-22, 18); B.add(box(30.6, 12.6, .3, .05), K.concrete, mul(m, M(0, 0, .15))); B.add(box(30, 12, 4.0, .05), farm ? K.wall : K.sandwall, mul(m, M(0, 0, 2.2))); B.add(prism([[-6.5, 0], [6.5, 0], [0, .9]], -15.5, 15.5), farm ? K.roof : K.palewall, mul(m, basis([0, 0, 4.2], [0, 1, 0], [0, 0, 1], [1, 0, 0]))); for (let i = 0; i < 8; i++) B.add(box(2.0, .1, 1.3, .02), K.glass, mul(m, M(-12.2 + i * 3.2 + (i > 3 ? 2 : 0), -6.0, 2.3))); B.add(box(1.2, .1, 2.2, .02), K.green, mul(m, M(1.0, -6.02, 1.35))); }
      for (let i = 0; i < 4; i++) { const m = o(-34 + i * 8.2, -8); B.add(box(6.4, 2.8, .25, .03), K.concrete, mul(m, M(0, 0, .125))); B.add(box(6.058, 2.438, 2.896, .04), K.white, mul(m, M(0, 0, 1.70))); for (let k = 0; k < 6; k++) B.add(box(.85, .04, 2.3, .01), K.box, mul(m, M(-2.4 + k * .96, -1.23, 1.7))); for (let k = 0; k < 3; k++) B.add(box(1.1, .05, .7, .02), K.grille, mul(m, M(-1.8 + k * 1.8, -1.25, 2.6))); }
      for (const y of [-11, 5]) { transformer(B, o(14, y, PI / 2)); B.add(box(.3, 9, 5, .04), K.concrete, o(14, y + (y < 0 ? 8 : -8), PI / 2).multiply(M(0, 0, 2.5))); }
      for (const y of [-14, -3, 8]) { B.add(tube([ST[0] + 28, y, 0], [ST[0] + 28, y, 11], .14, 8), K.galv); } B.add(tube([ST[0] + 28, -14, 10.6], [ST[0] + 28, 8, 10.6], .16, 8), K.galv);
      for (const y of [-11, 5]) for (let i = 0; i < 3; i++) { B.add(tube([ST[0] + 13.75, y - .8 + i * .8, 3.6], [ST[0] + 28, y - 1.6 + i * 1.6, 10.3], .025, 4), K.alu); B.add(cyl(.12, .12, 2.2, 3.4, 8), K.brown, o(21, y - 1.6 + i * 1.6)); B.add(tube([ST[0] + 21, y - 1.6 + i * 1.6, 0], [ST[0] + 21, y - 1.6 + i * 1.6, 2.2], .09, 6), K.galv); } });
    const p = inst(g, pylon(new Builder(), new THREE.Matrix4(), .09).geometry(), solid, 7), px = i => ST[0] + 62 + i * 230; for (let i = 0; i < 7; i++) p.setMatrixAt(i, M(px(i), ST[1] - 3, 0));
    const q = [], seg = (a, b, sag) => { for (let i = 0; i < 14; i++) for (const f of [i / 14, (i + 1) / 14]) q.push(...a.map((v, k) => v + (b[k] - v) * f - (k === 2 ? sag * 4 * f * (1 - f) : 0))); }; for (const [z, a] of ARM) for (const s of [-1, 1]) { seg([ST[0] + 28, ST[1] - 3 + s * a, 10.5], [px(0), ST[1] - 3 + s * a, z - 1.2], .5); for (let i = 0; i < 6; i++) seg([px(i), ST[1] - 3 + s * a, z - 1.2], [px(i + 1), ST[1] - 3 + s * a, z - 1.2], 5); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); const lm = new THREE.LineBasicMaterial({ color: 0x3a3f44, transparent: true, opacity: .7 }); all.push(lm); const lines = new THREE.LineSegments(lg, lm); lines.frustumCulled = false; g.add(lines);
    // fence, 2 m high, along the edge near the station
    const fx = y => rect ? FC[0] + HALFX + FENCE : FC[0] + (HALFX + FENCE) * sqrt(max(0, 1 - ((y - FC[1]) / (HALFY + FENCE)) ** 2)), N = 120, fb = new Builder(), fp = inst(g, (() => { const b = new Builder(); b.add(box(.06, .06, 2.1, .008), K.galv, M(0, 0, 1.05)); return b.geometry(); })(), solid, N + 1); for (let i = 0; i <= N; i++) fp.setMatrixAt(i, M(fx((i - N / 2) * 3) - 3, (i - N / 2) * 3, 0)); for (let i = 0; i < N; i += 4) { const a = (i - N / 2) * 3, b = a + 12; fb.add(poly([[fx(a) - 3, a, .05], [fx(b) - 3, b, .05], [fx(b) - 3, b, 2], [fx(a) - 3, a, 2]], [1, 0, 0]), style(lin('#9aa0a3'), .5, .4, 12)); } const fm = mk({ name: 'fence', transparent: true, side: THREE.DoubleSide }); fm.depthWrite = false; const f = fb.mesh(fm); f.onBeforeRender = L0.hook; f.renderOrder = 2; g.add(f); });
  const clear = o => { const m = mk({ name: 'film', transparent: true }); m.opacity = o; m.depthWrite = false; m.userData.craft = 1; return m; };
  const LAY = [['Diode', .0004, .034], ['Aluminium, 0.009 mm', .0002, .024], ['Film, 0.125 mm', -.0006, .012], ['Air, 13 mm', -.0011, 0], ['Wire mat', -.0011 - GAP, -.014]]; let lay = null;
  const needCell = () => group('cell', g => { g.matrixAutoUpdate = false; const z = [b => chipPart(b, 0), b => aluPart(b, -.0003, 0), b => filmPart(b, -.0005, .0005), b => studPart(b, GAP), b => matPart(b)]; lay = z.map((fn, i) => { const m = put(g, fn, i === 2 ? clear(.62) : solid); if (i === 2) m.renderOrder = 3; return m; }); });
  const needDiode = () => group('diode', g => { g.matrixAutoUpdate = false; const f = new Builder(); put(g, b => diodePart(b, f)); const m = add(g, f.mesh(clear(.42))); m.renderOrder = 3; const w = put(g, b => matPart(b)); w.position.z = -GAP; });
  const PC = [0, 0, 1], PX = [-3.9, -2.15, -.1, 1.75, 3.5]; const needPath = () => group('path', g => { g.position.set(...PC); put(g, B => {
    B.add(cyl(5.4, 5.4, -.12, 0, 72, true, .02), K.plinth); const tilt = (x, y, z, s) => mul(M(x, y, z), M(0, 0, 0, 1.0, 0, 0, s)), pad = x => B.add(box(1.35, 1.35, .05, .01), K.concrete, M(x, 0, .025)); PX.forEach(pad);
    { const m = tilt(PX[0], 0, .62, 7.4), b0 = B.base; B.base = m; filmPart(B, -.0006, 0); aluPart(B, 0, .0003); B.add(box(.0016, .0010, .0008, .0001), K.chip, M(DI, 0, .0008)); for (const x of [-54, 54]) for (const y of [-54, 54]) B.add(tube([x * mm, y * mm, -.001], [x * mm, y * mm, -.012], .0007, 6), K.galv); B.base = b0; for (const s of [-1, 1]) B.add(tube([PX[0] + s * .4, .33, .05], [PX[0] + s * .4, .26, .90], .015, 8), K.galv); for (const s of [-1, 1]) B.add(tube([PX[0] + s * .4, -.22, .05], [PX[0] + s * .4, -.18, .32], .015, 8), K.galv); }
    { const s = .36, f = (b, m) => { const w = new Builder(mul(M(PX[1], -.05, .05, 0, 0, 0, s), m)); b(w); const k = B.P.length / 3; for (const q of ['P', 'N', 'U', 'C', 'Q']) for (const v of w[q]) B[q].push(v); for (const v of w.I) B.I.push(v + k); }, dm = deckM(P0); f(b => { const o = frameFine(P0); Object.assign(b, { P: xf({ p: o.P, n: o.N, u: o.U, i: [] }, b.base).p, N: o.N, U: o.U, C: o.C, Q: o.Q, I: o.I }); }, new THREE.Matrix4()); f(b => { for (const [y] of PURL) b.add(box(L, .05, .11, .004), K.galv, M(0, y, -.10)); for (let i = 0; i <= 21; i++) { b.add(box(.018, L, .006, .001), K.alu, M(-H2 + i * .144, 0, 0)); b.add(box(L, .018, .006, .001), K.alu, M(0, -H2 + i * .144, .001)); } }, dm); }
    converterBox(B, M(PX[2], 0, .05, 0, 0, 0, .2)); transformer(B, M(PX[3], 0, .05), .27); pylon(B, M(PX[4], 0, .05, 0, 0, PI / 2 * 0, .085), .10);
    const c = (a, b, st) => B.add(pipe([[a, -.30, .10], [a + .12, -.42, .07], [(a + b) / 2, -.45, .045], [b - .12, -.42, .07], [b, -.30, .10]], .018, 8, 8), st); c(PX[0] + .45, PX[1] - .35, K.red); c(PX[1] + .35, PX[2] - .5, K.red); c(PX[2] + .5, PX[3] - .4, K.orange); c(PX[3] + .4, PX[4] - .15, K.orange); }); });

  /* ---- views, from far to near ---- */
  const X1 = H2 + .72, U1 = .576, C0 = () => W(X1, U1), DP = () => W(X1 + DI, U1, 0), loc = (r, x, u, n) => { const l = hypot(x, u, n); return [x, u * P0.ct - n * P0.st, u * P0.st + n * P0.ct].map(v => v * r / l); }, plus = (a, b) => a.map((v, i) => v + b[i]);
  const views = [], refresh = [], view = (id, name, title, text, facts, target, pos, o = {}) => { const { lab, ...q } = o, v = { id, name, title, text, facts, target, pos, up: [0, 0, 1], fov: 38, labels: [], ...q }; views.push(v); const f = () => { v.labels.length = 0; v.labels.push(...lab()); }; refresh.push([id, f]); f(); };
  const FT = [FC[0], FC[1] - 100, 0], FE = [FC[0] + 250, FC[1] + 150, 0], GE = farm ? 104 : 118, BT = [FC[0], FC[1], 0], GT = [ST[0] - 2, farm ? -2 : -14, 3], TT = [0, 0, 2.1], MB = W(H2, .30, -.1), KT = plus(PC, [0, 0, .75]);
  view('field', 'Whole field', 'The receiving field', 'It makes electricity from a weak radio beam. The fence is drawn too thick.',
    farm ? [['Size', '3.2 x 5.2 km. The full beam is twice as wide'], ['Blocks', rect ? 'about 190' : 'about 150'], ['Power', rect ? '11.6 MW at best, 8.7 MW on average' : '10.2 MW at best, 7.6 MW on average'], ['Beam in the middle', '3.7 W/m². Sunlight is 1,000']]
      : [['Example place', 'empty plateau in Saudi Arabia, 24.5° north. Nobody has been asked'], ['Size', '3.1 x 3.5 km. The full beam is twice as wide'], ['Blocks', rect ? 'about 180' : 'about 140'], ['Power', rect ? '11.4 MW at best, 8.6 MW on average' : '10.1 MW at best, 7.5 MW on average'], ['Beam in the middle', '4.1 W/m². Sunlight is 1,000'], ['Solar panels here', 'make 31 times more on the same land, but only by day']],
    farm ? FT : FE, eye(farm ? FT : FE, farm ? 7600 : 6500, farm ? -68 : -58, farm ? 36 : 24), { fov: 40, min: 900, max: 14000, lab: () => [['One block', [FC[0], FC[1], 3], 'block'], ['Grid station', [ST[0], ST[1], 5], 'grid'], ['Fence, 50 m outside', [FC[0], FC[1] - HALFY - FENCE, 0], null], ...(farm ? [['Farmland', [FC[0] + 2600, -1500, 0], null]] : [['Dunes', [-5200, 2600, 40], null], ['Gravel and sand', [FC[0] + 300, -HALFY - 900, 0], null]])] });
  view('grid', 'Grid station', 'The grid station', 'Here the electricity leaves for the public grid.',
    [['Voltage', '20 kV in, 110 kV out'], ['Transformers', 'two, 20 MVA each, guess'], ['Battery', 'four boxes of 5 MWh, guess'], ['House', '30 x 12 m, for three people, guess'], ...(farm ? [] : [['Line', 'about 60 km longer than in Europe, guess'], ['Herders', 'the fence closes 10.7 km² of grazing land. Ask them first']])],
    GT, eye(GT, GE, farm ? -60 : -66, farm ? 24 : 19), { min: 30, max: 420, lab: () => [['Control house', [ST[0] - 22, 14, 4.4], null], ['Battery boxes', [ST[0] - 22, -9, 3.1], null], ['Transformer', [ST[0] + 14, -11, 3], 'path'], ['Line, 110 kV', [ST[0] + 62, -3, 20], null], ['Fence', [FC[0] + HALFX + FENCE - 3, -40, 1.6], null], ...(farm ? [] : [['Camels stay outside', [ST[0] + 9.5, -51, 2.6], null]]), ['Nets', [FC[0] + HALFX - 60, 40, 3], 'block']] });
  view('block', 'One block', 'One block', '5,760 modules stand in 60 rows and share one converter.',
    farm ? [['Size', '290 x 294 m'], ['Power', 'about 100 kW in the middle of the field'], ['Lanes', '3 m wide'], ['Under the nets', 'hay and sheep. 88% of the rain gets there']]
      : [['Size', '290 x 207 m'], ['Power', 'about 100 kW in the middle of the field'], ['Lanes', '0.8 m. A low cart drives under the nets'], ['Under the nets', 'sand. Too dry for farming']],
    BT, eye(BT, 330, -62, 33), { fov: 40, min: 60, max: 800, lab: () => [['One bay, two modules', [0, 0, 4.4], 'table'], ['Converter', [FC[0] + BX / 2, FC[1] + BY / 2 - 9, 3], 'path'], ['Next block', [FC[0] + BX * .8, 90, 3], null]] });
  view('table', 'Two modules', 'Two modules on two posts', 'Each module is a square net that faces the station in space.',
    [['One module', '3,024 x 3,024 mm'], ['Height', farm ? 'from 2.0 to 4.4 m above the ground' : 'from 2.0 to 3.4 m above the ground'], ['Posts', '2 m deep in the soil, no concrete', SOLD], ['Tilt', '29° at 24.5° north, 52° at 45° north'], ...(farm ? [] : [['Row to row', '3.4 m here, 4.9 m at 45° north']])],
    TT, eye(TT, 10.4, -62, farm ? 15 : 13), { place: [20, 45, .5, site.lat], min: 3, max: 45, controls: ['tilt'], lab: () => { const q = posts(P); return [['Module, 3 m', W(-1.5, .9), 'parts'], ['See the back', W(2.9, 1.45), 'back'], ['Front post', [.03, q.yf, 1.0], null], ['Back post', [.03, q.yb, 1.4], null], ['One cell, 144 mm', W(X1, U1), 'cell'], ['Next row', [BAY, P.step, 3.4], null]]; } });
  view('parts', 'Taken apart', 'The bay, taken apart', 'Net in front, wire mat behind it, steel at the back.',
    [['Net', 'aluminium on thin film', NEW], ['Wire mat', '0.4 mm wire, one every 4 mm. It throws the wave back into the net'], ['Steel', 'galvanised, screwed', SOLD], ['Weight', farm ? '7.2 kg/m² with the posts' : '8.1 kg/m² with the posts. Desert wind needs thicker steel']],
    W(0, .1, .3), eye(W(0, .1, .3), 9.4, -28, 13), { min: 3, max: 30, controls: ['explode'], lab: () => { const e = cur === 'parts' ? ex : 0; return [['Net', W(1.9, .9, 1.35 * e), 'cell'], ['Wire mat', W(2.7, .2, .82 * e - GAP), null], ['Struts', W(2.52, -1.3, .42 * e - .03), null], ['Purlin', W(2.9, 0, .12 * e - .1), null], ['Rafter', W(0, -1.5, -.21), null], ['Brace', [0, 0, 1.75], null]]; } });
  view('back', 'Back side', 'The back of a module', 'Two small boxes collect the current of 441 cells.',
    [['Module', farm ? '59 V, 0.36 A, 21 W in the middle of the field' : '59 V, 0.37 A, 22 W in the middle of the field'], ['One chain', '16 modules, 940 V'], ['Boxes, cable way', 'guess'], farm ? ['Light that gets through', '80% at noon in June'] : ['Heat', 'the thin strips get about 6 °C warmer than the air']],
    MB, plus(MB, farm ? [1.15, 3.25, -1.5] : [1.45, 2.3, -2.05]), { fov: 44, min: .6, max: 7, lab: () => [['Upper box, plus', W(H2 + .2, 1.425, -.05), null], ['Lower box, minus', W(H2 + .2, -1.425, -.05), null], ['Plug', W(.1, 1.36, -.06), null], ['Cable to the next module', W(2.49, .4, -.2), null], ['Cables to the converter', W(2.2, 1.236, -.09), 'path'], ['Purlin', W(.7, 0, -.13), null], ['Wire mat', W(1.2, -.7, -.013), null]] });
  if (!farm) view('sand', 'Sand and heat', 'Sand and heat', 'Dust that stops half of the sunlight takes less than 1% of the beam.',
    [['Thick storm, 600 m of sight', 'the beam loses 0.5 to 6%. Two ways to calculate it'], ['Heat', '50 °C air, about 56 °C in the net'], ['Dust with dew', 'can make a wet crust. Not measured yet'], ['Film', 'must live 25 years in strong sunlight', NEW], ['Cleaning', 'dry brushes, no water, guess']],
    TT, eye(TT, 9.6, -58, 7), { min: 3, max: 45, lab: () => [['Dust on the net', W(.9, .8), null], ['Sand behind the post', [.3, posts(P).yf - .7, .15], null], ['Lower edge, 2 m up. Most sand flies below 1 m', W(-2.0, -1.5), null]] });
  else view('ice', 'Snow and ice', 'Snow and ice', 'Most snow falls through the net, but ice can close it.',
    [['Snow on flat ground', '150 kg/m² at most'], ['Snow on the net', '33 kg/m² at most'], ['Hardest case', 'net closed by ice, in half the storm wind'], ['Hail', 'not solved: the film must last 25 years', NEW]],
    TT, eye(TT, 9.2, -58, 8), { min: 3, max: 45, lab: () => [['Ice on the net', W(.9, .8), null], ['Snow, 0.4 m, guess', [2.6, -1.9, .4], null], ['Lower edge, 2 m up', W(-2.0, -1.5), null]] });
  view('cell', 'One cell', 'One cell, 144 mm', 'Sixteen small antennas feed one diode.',
    [['Antennas', '36 mm apart, 23 mm long. Length: guess'], ['Voltage', '2.8 V'], ['Wave to direct current', '59%, calculated'], ['Line pattern', 'guess', NEW]],
    C0(), plus(C0(), loc(.30, .10, -.30, 1)), { fov: 36, min: .06, max: 1.6, lab: () => [['Antenna', W(X1 - .046, U1 + .0532), null], ['Diode', W(X1 + DI + .002, U1 + .001), 'diode'], ['Film strip, 5 mm', W(X1 + .036, U1 - .018), null], ['Wire mat, 13 mm behind', W(X1 + .037, U1 - .040, -GAP), null], ['Take it apart', W(X1 + .06, U1 + .054), 'layers']] });
  view('layers', 'Layers', 'The sheet, taken apart', 'Metal (drawn 30 times too thick), film (8 times), air and a wire mat.',
    [['Aluminium', '0.009 mm'], ['Film', '0.125 mm polyester'], ['Air', '13 mm, kept by small studs, guess'], ['Wire mat', '0.4 mm wire', SOLD]],
    W(X1, U1, -.002), plus(W(X1, U1, -.002), loc(.33, .42, -1, .62)), { fov: 34, min: .07, max: .9, controls: ['explode'], lab: () => { const e = cur === 'layers' ? ex : 0, z = i => LAY[i][1] + LAY[i][2] * e; return [['Diode', W(X1 + DI, U1, z(0)), 'diode'], [LAY[1][0], W(X1 + .065, U1 + .053, z(1)), null], [LAY[2][0], W(X1 + .072, U1 + .018, z(2)), null], ...(e > .3 ? [['Stud', W(X1 + .054, U1 - .036, z(3) - .006), null]] : []), [LAY[4][0], W(X1 + .072, U1 - .03, z(4)), null]]; } });
  view('diode', 'Diode', 'One diode and a hair', 'It turns the wave into direct current.',
    [['Chip', 'under 1 x 1 mm. Drawn 0.66 x 0.33, guess', SOLD], ['Breaks at', '7 V'], ['Price', '3.86 euro. We count on 0.04, guess'], ['Hair', '0.07 mm']],
    DP(), plus(DP(), loc(.0062, .42, -.85, .75)), { fov: 34, min: .0012, max: .03, lab: () => [['Diode', W(X1 + DI + .00034, U1 + .00017, .00023), null], ['Solder', W(X1 + DI + .00040, U1 - .00012, .00005), null], ['Aluminium line', W(X1 + DI + .0009, U1 + .0011, 0), null], ['Film, 0.125 mm', W(X1 + DI + .002, U1 + .0004, -.00005), null], ['Hair', W(X1 + DI - .0012, U1 - .00095, .00007), null], ['Wire mat', W(X1 + DI - .0032, U1 + .0012, -GAP), null]] });
  view('path', 'Power path', 'From one cell to the grid', 'The voltage rises at each step; the parts have different scales.',
    [['16 modules in a chain', '940 V'], ['Converter', '125 kW, one for each block'], ['Transformer', 'one for four blocks'], ['Lost after the diode', '15%, mostly guess']],
    KT, eye(KT, 11, -84, 19), { fov: 40, min: 3, max: 16, lab: () => [['Cell, 2.8 V', plus(PC, [PX[0], 0, 1.05]), 'cell'], ['Module, 59 V', plus(PC, [PX[1], 0, 1.6]), 'back'], ['Converter', plus(PC, [PX[2], 0, .68]), 'block'], ['Transformer, 20 kV', plus(PC, [PX[3], 0, 1.05]), null], ['Grid, 110 kV', plus(PC, [PX[4], 0, 1.95]), 'grid']] });
  const byId = Object.fromEntries(views.map(v => [v.id, v])), relabel = () => refresh.forEach(([id, f]) => id === cur && f());

  /* ---- state ---- */
  const NEED = { grid: [needStation], field: [needStation], block: [needStation], table: [needBay, needLife], parts: [needBay, needLife], back: [needBay, needLife], ice: [needBay], sand: [needBay, needLife], cell: [needBay], layers: [needBay, needCell], diode: [needBay, needDiode], path: [needPath] };
  function placeLayers() { if (lay) lay.forEach((m, i) => { m.position.z = LAY[i][1] + LAY[i][2] * (cur === 'layers' ? ex : 0) + (i === 3 ? -.0002 : 0); if (i === 3) m.scale.z = 1; }); }
  function pose() { U.uPose.value.set(P.ct, P.st, P.z0, 0); U.uStep.value = P.step; const pq = posts(P); if (!farm || P !== P0) U.uPB.value.set(pq.yf, pq.yb, pq.front, pq.back); else U.uPB.value.set(-.7, 1.07, 2, 4.2); for (const id of ['cell', 'diode']) if (G[id]) { G[id].matrix.copy(deckM(P)).multiply(M(X1, U1, 0)); G[id].matrixWorldNeedsUpdate = true; } poseBay(); placeLayers(); relabel(); }
  const api = {
    object3D: root, views, sun: SUN,
    showView(id) { if (!byId[id]) return; cur = id; NEED[id].forEach(f => f()); api.setTilt(site.lat); pose(); },
    setExplode(k) { ex = cl(k); poseBay(); placeLayers(); relabel(); },
    setTurn() {},
    // latitude of the field, 20 to 45: tilt, post length and row step follow. A view with this control says [from, to, step, start] in view.place
    setTilt(lat) { lat = min(45, max(20, lat)); if (lat === P.lat) return; P = lat === site.lat ? P0 : place(lat); low.geometry.dispose(); low.geometry = frameLow(P).geometry(); if (bay) { bay.frame.geometry.dispose(); bay.frame.geometry = frameFine(P).geometry(); } pose(); },
    update(ctx, { sunDirLocal } = {}) {
      L0.tick(ctx, sunDirLocal); const c = ctx.cam, d = a => hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), v = byId[cur], studio = ['layers', 'diode', 'path'].includes(cur) && d(v.target) < v.max * 1.6, out = !studio, dp = d([0, 0, 2]), solo = (cur === 'parts' && dp < 48) || (cur === 'cell' && dp < 5), ice = cur === 'ice' && dp < 70, storm = cur === 'sand' && dp < 70, cut = (cur === 'table' || cur === 'ice' || cur === 'sand') && dp < 48; rowMat.uniforms.uCut.value = cut ? 1 : 0;
      U.uCam.value.set(...c); sky.position.set(...c); ground.position.set(c[0], c[1], ice ? .4 : 0); U.uCam.value.z -= ice ? .4 : 0; U.uStudio.value = studio ? 1 : 0; U.uIce.value = ice ? 1 : 0; U.uStorm.value = storm ? 1 : 0; if (dunes) dunes.visible = out && !storm && cur !== 'cell' && cur !== 'back'; U.uSolo.value = solo ? 1 : 0; ground.visible = out;
      const near = out && !!G.bay && dp < 48; land.visible = out && c[2] < 700; rows.visible = !solo; low.visible = !solo && c[2] < 420 && dp < 700; boxes.visible = !solo && dp > 20; low.count = near ? min(700, bays.length) : bays.length; rowMat.uniforms.uHole.value = near ? 1 : 0; if (land.visible) { placeRows(c[0], c[1]); placeLow(near, cut); }
      if (G.bay) { G.bay.visible = near; const tiny = cur === 'cell' && dp < 3; bay.frame.count = bay.purl.count = bay.strut.count = solo || cur === 'cell' ? 1 : cut ? 6 : 9; bay.stud.visible = dp < 14; bay.wire.visible = dp < 25; bay.wire.visible &&= !tiny; bay.mat.uniforms.uFocus.value.set(X1, U1, cur === 'cell' ? .6 * cl((1.6 - d(v.target)) / .8) : 0); }
      if (G.life) { G.life.visible = near && !ice && cur !== 'cell'; G.life.children[1].visible = !solo || !farm; } if (G.station) G.station.visible = out && !storm && (dp > 700 || cur === 'field' || cur === 'grid'); for (const id of ['cell', 'diode', 'path']) if (G[id]) G[id].visible = studio && cur === (id === 'cell' ? 'layers' : id);
    },
    dispose() { root.traverse(o => { o.geometry?.dispose(); o.isInstancedMesh && o.dispose(); }); all.forEach(m => m.dispose()); env.dispose(); },
  };
  return api;
}
