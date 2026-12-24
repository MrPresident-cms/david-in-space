// Parts of the relay station: the sheet (one shader from 616 m down to a tenth of a millimetre), booms, corner heads, core, tile layers.
// Metres everywhere. Sizes: relay/DESIGN.md. Used by craft-relay.js only.
import { THREE, V, S, style, lin, Builder, box, lathe, cyl, torus, sphere, tube, pipe, prism, poly, M, basis, mul, GLSL_NOISE } from './craft-util.js';
import { thrusterUnit } from './craft-leaf.js';
const { PI, sin, cos, sqrt, max, min, abs } = Math, D2R = PI / 180, mm = .001;

export const HALF = 102.5, PITCH = 205.5, GAPB = .7, TILE = .06;
export const FIELD = [91.25, 86.25], RINGAT = 85, RC = 102.75;                 // middle of the field we look at, the ring on the boom, the corner where four panels meet

/* ---------- colours ---------- */
export const K = {
  carbon: style(lin('#23262b'), .42, .15), carbonL: style(lin('#3a3f47'), .4, .2), cut: style(lin('#d8dbe0'), .6, 0, 0, .12), silver: style(lin('#dfe3ea'), .2, .96), foil: style(lin('#d9dde6'), .28, .92, 1),
  alu: style(lin('#c4c9d0'), .36, .85), aluD: style(lin('#8b9199'), .42, .8), steel: style(lin('#d3d6da'), .24, .95), dark: style(lin('#1d2026'), .55, .25), rope: style(lin('#e6d9b0'), .85), copper: style(lin('#c4703a'), .3, .9), gold: style(lin('#e0a83a'), .3, .95), goldM: style(lin('#d99a34'), .32, .85, 1),
  motor: style(lin('#2c3242'), .4, .5), blue: style(lin('#2f62b8'), .45, .1), orange: style(lin('#e06a24'), .5, .05), green: style(lin('#1f5a41'), .5, .05), white: style(lin('#e9e8e3'), .5), glass: style(lin('#05070c'), .08, .2), film: style(lin('#7a3f1b'), .4, .15), amber: style(lin('#c67a22'), .35, .05), graph: style(lin('#33353a'), .5, .45), cell: style(lin('#2a2577'), .25, .2), strip: style(lin('#26222f'), .3, .4), hair: style(lin('#5b3a22'), .55),
  tank: style(lin('#b9cede'), .25, .7),
};

/* ---------- what shines around the model: a soft picture for metal to mirror (black space, a wide glow round the Sun, the blue Earth below) ---------- */
const ENV = `vec3 envAt(vec3 d,vec3 s,float band){ float a=max(dot(d,s),0.); return vec3(.020,.023,.032)+vec3(1.,.96,.88)*(1.1*pow(a,14.)+.20*a*a)+vec3(.10,.17,.32)*pow(max(-d.z,0.),1.5)*.9+vec3(.30,.33,.40)*band*smoothstep(.22,.0,abs(d.z-.12))*(.35+.65*smoothstep(-.6,.8,dot(d.xy,vec2(-.75,.6)))); }`;
export function envTexture(s) {
  const W = 256, H = 128, d = new Uint16Array(W * H * 4), h = THREE.DataUtils.toHalfFloat, ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const el = ((j + .5) / H - .5) * PI, az = ((i + .5) / W - .5) * 2 * PI, y = sin(el), x = cos(el) * cos(az), z = cos(el) * sin(az), a = max(0, x * s[0] + y * s[1] + z * s[2]), g = 1.1 * a ** 14 + .2 * a * a, e = max(-z, 0) ** 1.5 * .9, b = ss(.22, 0, abs(z - .12)) * (.35 + .65 * ss(-.6, .8, -.75 * x + .6 * y)), k = (j * W + i) * 4;
    d[k] = h(.02 + g + .1 * e + .3 * b); d[k + 1] = h(.023 + .96 * g + .17 * e + .33 * b); d[k + 2] = h(.032 + .88 * g + .32 * e + .4 * b); d[k + 3] = h(1);
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

/* ---------- the sheet ----------
 Every quarter of a panel has strips of 2.5 m that run along the outer edge. In a strip: fields of 41 x 41 tiles of 60 mm, a carbon rib of 30 mm between two fields, a carbon tape of 10 mm along each edge.
 `patch` is the same picture on a small piece with its own origin, so that a tenth of a millimetre is still sharp 125 m from the middle of the panel. */
export function sheetMaterial(U, patch) {
  return new THREE.ShaderMaterial({ name: patch ? 'sheet near' : 'sheet', side: THREE.DoubleSide, uniforms: U, defines: patch ? { PATCH: 1 } : {},
    vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec2 vL; varying vec3 vE; flat varying vec3 vId; 
      #ifdef PATCH
        uniform vec2 uO;
      #endif
      void main(){ vec4 q=vec4(position,1.); vId=vec3(0.);
      #ifdef USE_INSTANCING
        q=instanceMatrix*q; vId=vec3(instanceMatrix[3].xy/205.5,1.);
      #endif
      vL=position.xy;
      #ifdef PATCH
        vL=uv;
      #endif
      vec4 mvPosition=modelViewMatrix*q; vE=-(vec4(mvPosition.xyz,0.)*viewMatrix).xyz; gl_Position=projectionMatrix*mvPosition;
      #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <logdepthbuf_pars_fragment>
      uniform vec3 uSun,uSunE,uBackE; uniform float uBoomFar,uFocus,uSolo; uniform vec4 uHole; uniform mat3 uTurn; varying vec2 vL; varying vec3 vE; flat varying vec3 vId;
      ${GLSL_NOISE}${ENV}
      float lI(float t,float p,float w){ float n=floor(t/p+.5); return n*w+clamp(t-n*p,-.5*w,.5*w); }
      float ln(float x,float dx,float p,float w){ dx=max(dx,1e-7); if(dx>p*.75) return w/p; return mix(clamp((lI(x+.5*dx,p,w)-lI(x-.5*dx,p,w))/dx,0.,1.),w/p,smoothstep(.28*p,.7*p,dx)); }
      float gg(float nh,float a){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(PI*d*d); }
      void main(){
        #include <logdepthbuf_fragment>
        vec2 fL=abs(dFdx(vL))+abs(dFdy(vL)); vec2 w,fw; float dg; bool qx=true;
        #ifdef PATCH
          w=vL; fw=fL; dg=(vL.x-vL.y+5.)*.70710678; if(dg<0.) discard;
        #else
          vec2 A=abs(vL); if(max(A.x,A.y)<6.) discard; qx=A.x>A.y; dg=abs(A.x-A.y)*.70710678;
          if(uHole.w>.5&&vId.z>.5&&abs(vId.x)+abs(vId.y)<.1&&vL.x>vL.y&&all(lessThan(abs(vL-uHole.xy),vec2(uHole.z)))) discard;
          w=(qx?vec2(A.x,vL.y):vec2(A.y,vL.x))-vec2(101.25,1.25); fw=qx?fL:fL.yx;
        #endif
        float px=max(fw.x,fw.y), fd=(fL.x+fL.y)*.7071; bool front=gl_FrontFacing;
        // the bare lane under a boom: open near by, silver roof seen from far away
        float lane=1.-smoothstep(${GAPB}-.5*fd,${GAPB}+.5*fd,dg); if(uBoomFar<.5&&dg<${GAPB}) discard;
        vec2 id=floor(w/2.5+.5), q=w-2.5*id, tn=floor(q/.06+.5), t=q-.06*tn; bool in41=max(abs(q.x),abs(q.y))<1.23; float k=1.-smoothstep(.02,.055,px), kt=1.-smoothstep(.6,2.2,px);
        #ifndef PATCH
          float key=qx?(vL.x>0.?1.:2.):(vL.y>0.?3.:4.);
        #else
          float key=1.; if(abs(q.x)>1.2475&&uBoomFar<.5) discard;
        #endif
        vec2 fid=id${patch ? '+vec2(-4.,34.)' : ''}+key*17.+vId.xy*31.;
        // whole tiles only: the ones that a boom line would cut are left out, plain film stays there
        float tdg=dg-(${patch ? '(t.x-t.y)' : '(t.x-t.y*sign(w.y+1.25))'})*.70710678; bool plain=tdg<${GAPB}+.075;
        float rib=ln(w.y-1.25,fw.y,2.5,.030), tape=ln(w.x-1.235,fw.x,2.5,.010)+ln(w.x+1.235,fw.x,2.5,.010), seam=ln(w.x-1.25,fw.x,2.5,.005), gap=max(ln(q.x-.03,fw.x,.06,.0006),ln(q.y-.03,fw.y,.06,.0006));
        float marg=max(ln(w.y-1.25,fw.y,2.5,.040),ln(w.x-1.25,fw.x,2.5,.040)); float hem=smoothstep(.012+fd*.5,.012-fd*.5,dg-${GAPB})*(1.-lane);
        float a1=ln(q.x-.015,fw.x,.03,.024)*ln(q.y-.015,fw.y,.03,.024), a0=ln(q.x-.015,fw.x,.03,.0232)*ln(q.y-.015,fw.y,.03,.0232), edge=max(a1-a0,0.);
        float rt=mix(.5,h21(fid+3.),kt), rt2=mix(.5,h21(tn+fid*7.+.5),k), st=mix(.5,h21(vec2(id.x${patch ? '-4.' : ''}+key*9.,vId.x*3.+vId.y*7.)+.5),1.-smoothstep(1.,4.,px));
        // gentle waves of the film, a small cushion on every antenna, each field leans a little differently
        vec3 n=vec3(0.,0.,1.); vec2 g=(vec2(h21(fid+11.),h21(fid+29.))-.5)*.022*kt+q*.014*kt; float c1=1.-smoothstep(.004,.014,px); g+=c1*.045*sin(q*209.4395)*pow(abs(sin(q*209.4395)),vec2(3.)); vec4 n1=noised(vec3(w*.9,key)); g+=n1.yz*.004*kt;
        #ifndef PATCH
          vec4 n0=noised(vec3(vL*.021,vId.x*5.+vId.y*3.)); g+=n0.yz*.012+(vec2(h21(vId.xy+4.),h21(vId.xy+9.))-.5)*.05;
        #endif
        if(!qx) g=g.yx; n=normalize(uTurn*vec3(g,1.)); vec3 N=front?n:-n, Vw=normalize(vE); float nv=clamp(abs(dot(N,Vw)),.03,1.); vec3 base; float ro, me=0.; vec3 F0=vec3(.045);
        float pt=1.; if(uBoomFar>.5||px>.1) pt=.72+.5*h21(vId.xy*3.+7.); vec3 gold=vec3(.80,.50,.16), cf=vec3(.028,.030,.036);
        if(front){ // Sun side: clear lacquer, dark blue-violet cell, fine gold lines
          base=mix(vec3(.013,.022,.105),vec3(.030,.020,.125),rt2*.6+.2)*(.72+.35*rt+.32*st)*pt; base=mix(base,base*vec3(.55,.75,.72),1.-a1);
          float fing=ln(q.y,fw.y,.0015,.00007)*a0, bus=ln(q.x-.015,fw.x,.03,.0005)*a0+ln(q.x,fw.x,.06,.0004); float au=clamp(edge*.95+fing*.8+bus,0.,1.)*mix(.3,1.,1.-smoothstep(.0004,.008,px));
          if(plain||(!in41&&px<.3)){ au*=smoothstep(.05,.3,px); base=mix(vec3(.055,.030,.030),base,smoothstep(.05,.3,px)); gap*=smoothstep(.05,.3,px); }
          base*=1.-.8*gap; base=mix(base,gold,au*.9); base=mix(base,vec3(.06,.034,.030),marg*.7); ro=mix(.24,.34,au); me=au; F0=mix(vec3(.045,.045,.06),gold,au);
        } else { // Earth side: dark copper-brown polyimide over aluminium antennas
          base=pt*vec3(.150,.054,.019)*(.78+.30*rt+.26*st+.12*rt2); vec3 ant=vec3(.52,.215,.080)*(.8+.3*rt+.25*st); float f=clamp(a1,0.,1.);
          if(plain||(!in41&&px<.3)){ f*=smoothstep(.05,.3,px); gap*=smoothstep(.05,.3,px); }
          base=mix(base,ant,f); base=mix(base,vec3(.86,.47,.22),edge*.85*step(.5,f+edge)); base*=1.-.8*gap; base=mix(base,vec3(.11,.045,.02),marg*.6); ro=mix(.42,.30,f); me=f*.55; F0=mix(vec3(.05),vec3(.72,.38,.19),me);
        }
        base=mix(base,cf,clamp(rib+tape+hem,0.,1.)); base=mix(base,vec3(0.),seam); F0=mix(F0,vec3(.05),clamp(rib+tape+hem+seam,0.,1.)); me*=1.-clamp(rib+tape,0.,1.);
        if(uBoomFar>.5){ base=mix(base,front?vec3(.36,.38,.43):vec3(.30,.31,.34),lane*.75); F0=mix(F0,vec3(.4),lane*.4); 
          #ifndef PATCH
            float bd=102.5-max(A.x,A.y); base*=smoothstep(0.,1.2,bd)*.8+.2; F0*=smoothstep(0.,1.2,bd); 
          #endif
        }
        // light: the Sun, a soft lamp for the shaded side, and the picture of the surroundings
        vec3 col=vec3(0.); float a=ro*ro; for(int i=0;i<2;i++){ vec3 Lg=i==0?uSun:normalize(vec3(-.35,-.45,-1.)), E=i==0?uSunE:uBackE; float nl=max(dot(N,Lg),0.); if(nl<=0.) continue; vec3 Hh=normalize(Lg+Vw); float nh=max(dot(N,Hh),0.),vh=max(dot(Vw,Hh),0.); vec3 F=F0+(1.-F0)*pow(1.-vh,5.); col+=E*nl*(base*(1.-me)/PI*1.6+min(F*gg(nh,a)*.25/max(nl*.5+nv*.5,.12),vec3(3.))); }
        vec3 R=reflect(-Vw,N), Fe=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.); col+=Fe*envAt(R,uSun,.3)+base*(1.-me)*envAt(N,uSun,.3)*.8;
        #ifdef PATCH
          if(uFocus>0.) col*=1.-uFocus*step(.03,max(abs(vL.x),abs(vL.y)));
        #else
          if(uFocus>0.) col*=1.-uFocus; if(uSolo>0.&&abs(vId.x)+abs(vId.y)>.1) col*=1.-uSolo;
        #endif
        gl_FragColor=vec4(max(col,0.),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}
export function sheetPlane(list) {                                             // list of [x0, y0, x1, y1, z]
  const P = [], N = [], U = [], I = []; for (const [a, b, c, d, z] of list) { const k = P.length / 3; P.push(a, b, z, c, b, z, c, d, z, a, d, z); for (let i = 0; i < 4; i++) N.push(0, 0, 1); U.push(a, b, c, b, c, d, a, d); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}

/* ---------- geometry that the kit does not have ---------- */
// skin between two outlines [[y, z], ...] at x0 and x1, soft shading along the outline
export function loft(rings, closed = true) {                                   // rings: [[x, [[y,z],...]], ...]
  const g = { p: [], n: [], u: [], i: [] }, n = rings[0][1].length, m = closed ? n : n - 1; let arc = 0;
  rings.forEach(([x, c], r) => { arc = 0; for (let j = 0; j <= (closed ? n : n - 1); j++) { const a = c[j % n], b = c[(j + 1) % n], z = c[(j - 1 + n) % n], e = !closed && j === 0 ? [b[0] - a[0], b[1] - a[1]] : !closed && j === n - 1 ? [a[0] - z[0], a[1] - z[1]] : [b[0] - z[0], b[1] - z[1]], l = Math.hypot(...e) || 1; g.p.push(x, a[0], a[1]); g.n.push(0, e[1] / l, -e[0] / l); g.u.push(x, arc); arc += Math.hypot(b[0] - a[0], b[1] - a[1]); }
    if (r) for (let j = 0; j < m; j++) { const w = (closed ? n : n - 1) + 1, k = (r - 1) * w + j; g.i.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); } });
  return g;
}
export const helix = (R, r, x0, x1, turns, seg = 18, sides = 6) => {           // wire coil along X
  const g = { p: [], n: [], u: [], i: [] }, n = Math.round(turns * seg); for (let i = 0; i <= n; i++) { const f = i / n * turns * 2 * PI, x = x0 + (x1 - x0) * i / n; for (let s = 0; s <= sides; s++) { const a = s / sides * 2 * PI, rad = cos(a), ax = sin(a), q = R + r * rad; g.p.push(x + r * ax, q * cos(f), q * sin(f)); g.n.push(ax, rad * cos(f), rad * sin(f)); g.u.push(i * .001, a * r); if (i && s < sides) { const k = (i - 1) * (sides + 1) + s, m = k + sides + 1; g.i.push(k, m, k + 1, k + 1, m, m + 1); } } }
  return g;
};
const alongX = basis([0, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0]), alongY = basis([0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);      // turn a lathe part (axis Z) to X or Y

/* ---------- boom: two carbon half shells glued at the lips ---------- */
export function boomShape(t = 1, n = 24, grow = 0) {                           // outline, t = 0 flat on the coil, 1 open
  const c = [], hw = .349 + (.175 - .349) * t, lip = .045, h = .195 * t + .0006; for (const s of [1, -1]) { c.push([-s * (hw + (s > 0 ? lip : lip)) , s * .002]); for (let i = 0; i <= n; i++) { const f = i / n * PI, y = -cos(f), z = sin(f) ** .85; c.push([s * y * (hw + grow), s * (z * (h + grow) + .002)]); } }
  return c;
}
export const boomTube = (B, x0, x1, st = K.carbon, n = 24, m = null) => B.add(loft([[x0, boomShape(1, n)], [x1, boomShape(1, n)]]), st, m);
const roofLine = s => { const c = []; for (let i = 0; i <= 10; i++) { const y = -.45 + .09 * i; c.push([y, s * (.262 - .05 * (y / .45) ** 2)]); } return c; };
export function roof(B, x0, x1, sides = [1, -1], step = 2.5) {                 // silver foil, 900 wide, on thin battens
  for (const s of sides) { B.add(loft([[x0, roofLine(s)], [x1, roofLine(s)]], false), K.foil); if (step) for (let x = x0 + .02; x < x1; x += step) { B.add(loft([[x - .006, roofLine(s).map(([y, z]) => [y, z - s * .006])], [x + .006, roofLine(s).map(([y, z]) => [y, z - s * .006])]], false), K.carbonL); for (const y of [-.12, .12]) B.add(tube([x, y, s * .15], [x, y, s * .25], .004, 5), K.carbonL); } }
}

/* ---------- ring on the boom, carbon line and springs. Frame: X along the boom, Z to the Sun ---------- */
export function ringPart(B) {
  const o = [], q = []; for (const c of boomShape(1, 22, .016)) { const out = abs(c[0]) > .2 ? 1 : 0; o.push([c[0] * (out ? 1.05 : 1), c[1] * (out ? 3 : 1)]); q.push([c[0] * (out ? 1.05 : 1.0) + Math.sign(c[0]) * .010, c[1] * (out ? 5 : 1.0) + Math.sign(c[1]) * .010]); }
  for (const [a, b, st] of [[o, o, K.aluD], [q, q, K.alu]]) B.add(loft([[-.02, a], [.02, b]]), st);
  for (const x of [-.02, .02]) { const g = { p: [], n: [], u: [], i: [] }, n = o.length; for (let i = 0; i <= n; i++) for (const c of [o, q]) { g.p.push(x, c[i % n][0], c[i % n][1]); g.n.push(Math.sign(x), 0, 0); g.u.push(0, 0); } for (let i = 0; i < n; i++) { const k = i * 2; g.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } B.add(g, K.alu); }
  for (const s of [-1, 1]) { B.add(box(.036, .20, .014, .003), K.alu, M(0, s * .335, 0)); B.add(box(.07, .036, .03, .005), K.aluD, M(0, s * .42, .0)); for (const x of [-.022, .022]) B.add(cyl(.005, .005, .015, .019, 6), K.steel, M(x, s * .42, 0)); for (const x of [-.03, .03]) B.add(cyl(.012, .012, -.018, .018, 16), K.white, M(x, s * .238, 0)); }
}
export const lineTape = (B, x0, x1) => { for (const s of [-1, 1]) B.add(box(x1 - x0, .010, .0012, .0003), K.carbonL, M((x0 + x1) / 2, s * .42, .0165)); };       // carbon tape 10 x 0.3
// one spring: hangs between the boom line (y = 0) and the end of a strip tape (y = -len); X across
export function springPart(B, len) {
  const c = -len * .55, L = .10; B.add(helix(.011, .0016, c - L / 2, c + L / 2, 13, 16, 6), K.steel, basis([0, 0, 0], [0, 1, 0], [-1, 0, 0], [0, 0, 1]));
  for (const s of [-1, 1]) B.add(cyl(.0125, .0125, -.003, .003, 18), K.aluD, mul(M(0, c + s * (L / 2 + .003), 0), alongY));
  B.add(tube([0, c + L / 2, 0], [0, -.012, .010], .0015, 6), K.rope); B.add(torus(.009, .0022, 0, 18, 6), K.steel, M(0, -.006, .010, 0, PI / 2)); B.add(tube([0, c - L / 2, 0], [0, -len + .03, 0], .0015, 6), K.rope); B.add(box(.014, .045, .005, .001), K.alu, M(0, -len + .012, 0)); B.add(cyl(.003, .003, .002, .005, 8), K.steel, M(0, -len + .018, 0));
}

/* ---------- corner head. Frame: the point where four heads meet is the origin, this head fills x, y from 4 to 304 mm ---------- */
export const HEAD = { rope: .10, plug: .215, hooks: [.056, .167, .272], z: 0 };
export function headPart(B) {
  const a = .004, L = .3, w = .009, c = a + L / 2, zT = .06, t = HEAD.rope, H = K.alu, faceA = m => mul(m, M(0, 0, 0)), swap = basis([0, 0, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1]);      // swap: the same thing on the other face
  B.add(box(L, L, .008, .002), H, M(c, c, -zT + .004)); for (const f of [null, swap]) { const m = q => f ? mul(f, q) : q, wall = (x, d, y0, y1, z0, z1, st = H) => B.add(box(d, y1 - y0, z1 - z0, .0015), st, m(M(x, (y0 + y1) / 2, (z0 + z1) / 2)));
    // mating wall with a window for the cone, and the wall on the far side
    wall(a + w / 2, w, a, t - .044, -zT, zT); wall(a + w / 2, w, t + .044, a + L, -zT, zT); wall(a + w / 2, w, t - .044, t + .044, -zT, -.044); wall(a + w / 2, w, t - .044, t + .044, .044, zT); wall(a + L - w / 2, w, a, a + L - .1, -zT, zT);
    for (const y of [.142, .245]) B.add(box(L - .1, .005, .035, .001), K.aluD, m(M(a + L / 2 - .02, y, -.034))); }
  // face with the pin (looks to -X)
  B.add(lathe([[.030, -.004], [.052, -.004], [.052, .012], [.030, .012], [.030, -.004]], 40), K.steel, mul(M(a, t, 0), alongX)); B.add(lathe([[.0035, -.060], [.010, -.060], [.013, -.057], [.026, -.012], [.026, .055], [.0035, .055]].map(p => p), 36), K.steel, mul(M(a, t, 0), alongX)); B.add(helix(.0375, .0032, a + .013, a + .055, 5, 26, 8), K.steel, M(0, t, 0)); B.add(cyl(.047, .047, .055, .061, 32), K.aluD, mul(M(a, t, 0), alongX));
  // face with the funnel (looks to -Y)
  B.add(lathe([[.0555, .012], [.0555, -.003], [.043, -.003], [.041, 0], [.0275, .046], [.0275, .058], [.0555, .058], [.0555, .012]], 44), K.steel, mul(M(t, a, 0), alongY)); B.add(cyl(.0275, .0275, .057, .058, 28), K.dark, mul(M(t, a, 0), alongY)); B.add(cyl(.006, .006, .050, .058, 16), K.gold, mul(M(t, a, 0), alongY));
  // winch: drum with rope, gear box, motor
  const d = [.150, t, .004]; B.add(cyl(.022, .022, -.018, .018, 30), K.aluD, M(...d)); for (const s of [-1, 1]) B.add(cyl(.032, .032, -.002, .002, 34, true, .0006), H, M(d[0], d[1], d[2] + s * .0195)); B.add(helix(.0232, .0011, -.017, .017, 14, 22, 5), K.rope, mul(M(...d), basis([0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]))); B.add(tube([a + .06, t, 0], [d[0] - .001, t + .0243, .002], .0011, 6), K.rope);
  B.add(box(.05, .05, .02, .003), K.motor, M(d[0], d[1], -.032)); B.add(cyl(.019, .019, 0, .068, 26, true, .002), K.motor, M(.178, t, -.030, 0, PI / 2, 0)); B.add(cyl(.015, .015, .068, .074, 20), K.gold, M(.178, t, -.030, 0, PI / 2, 0)); B.add(cyl(.004, .004, .020, .030, 12), K.steel, M(...d));
  // small computer and the plug cable
  B.add(box(.075, .055, .022, .003), K.green, M(.196, .196, -.038)); for (let i = 0; i < 3; i++) B.add(box(.012, .012, .004, .0008), K.dark, M(.176 + i * .02, .2, -.026)); B.add(pipe([[a + .025, HEAD.plug, -.012], [.07, HEAD.plug, -.02], [.12, .205, -.035], [.160, .198, -.036]], .005, 7, 5), K.orange); B.add(pipe([[HEAD.plug, a + .025, -.012], [HEAD.plug + .012, .07, -.02], [.215, .12, -.036], [.2, .168, -.036]], .005, 7, 5), K.orange);
  // plug: 24 pins on one face, 24 holes on the other
  const p = HEAD.plug; B.add(box(.020, .058, .028, .002), K.dark, M(a + .008, p, -.012)); B.add(box(.020, .058, .028, .002), K.dark, mul(swap, M(a + .008, p, -.012))); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const y = p - .0245 + i * .007, z = -.012 + (j - 1) * .008; B.add(cyl(.0011, .0009, 0, .011, 8), K.gold, mul(M(a - .002, y, z), M(0, 0, 0, 0, -PI / 2, 0))); B.add(cyl(.0017, .0017, 0, .0008, 10), K.gold, mul(swap, mul(M(a - .002, y, z), M(0, 0, 0, 0, -PI / 2, 0)))); }
  // three bars for the hooks of the neighbour, and the bearing blocks of the own hooks
  for (const h of HEAD.hooks) { B.add(tube([h - .013, a + .014, .054], [h + .013, a + .014, .054], .0035, 10), K.steel); for (const s of [-1, 1]) { B.add(box(.005, .020, .030, .001), K.aluD, M(h + s * .0145, a + .018, .045)); B.add(box(.024, .005, .036, .001), K.aluD, M(a + .024, h + s * .0125, .056)); } }
  // collar that takes the end of the boom, on the outer corner
  const bm = mul(M(0, 0, 0, 0, 0, PI / 4)), col = g => boomShape(1, 18, g); B.add(loft([[.445, col(.012)], [.53, col(.012)]]), H, bm); B.add(loft([[.53, col(.012)], [.53, col(.0)]]), H, bm); B.add(loft([[.445, col(.012)], [.445, col(-.06)]]), H, bm);
  for (const s of [-1, 1]) for (const z of [-1, 1]) { B.add(tube([.36, s * .055, z * .045], [.455, s * .15, z * .13], .0085, 8), K.steel, bm); B.add(tube([.36, s * .055, z * .045], [.455, s * .03, z * .185], .0065, 8), K.steel, bm); }
  B.add(box(.05, .15, .11, .006), H, mul(bm, M(.375, 0, 0)));
  for (const [x, y] of [[.018, .29], [.29, .018], [.29, .19], [.19, .29]]) B.add(cyl(.006, .006, 0, .0015, 12), K.dark, M(x, y, zT));
}
export function hookPart(B) {                                                  // turns round its own origin, claw to -X
  const m = basis([0, 0, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]); B.add(prism([[-.0575, -.0055], [.012, -.0055], [.012, .006], [-.0545, .006]], -.0085, .0085), K.orange, m); B.add(prism([[-.0575, -.019], [-.0505, -.016], [-.0505, -.0055], [-.0575, -.0055]], -.0085, .0085), K.orange, m); B.add(tube([0, -.0165, 0], [0, .0165, 0], .0042, 12), K.steel);
}

/* ---------- core: 1,600 wide, 2,500 tall, in an opening of 12 m ---------- */
export function corePart(B, near = true) {
  const h = 1.25, w = .8, rz = i => M(0, 0, 0, 0, 0, i * PI / 2), seg = near ? 40 : 14;
  if (!near) { B.add(box(1.6, 1.6, 2.5, .02), K.goldM); for (let i = 0; i < 4; i++) { B.add(cyl(.16, .16, -1.25, 1.25, 10), K.carbonL, mul(rz(i), M(1.72, 0, 0))); for (const z of [-1.27, 1.27]) B.add(cyl(.855, .855, z - .01, z + .01, 20), K.aluD, mul(rz(i), M(1.72, 0, 0))); B.add(box(.8, .8, .7, .02), K.motor, M(0, 0, 0, 0, 0, (i + .5) * PI / 2).multiply(M(1.5, 0, -.3))); } return; }
  // frame, floor plates, gold insulation; two bays stay open so that the boxes can be seen
  for (const x of [-1, 1]) for (const y of [-1, 1]) B.add(box(.07, .07, 2.5, .008), K.alu, M(x * (w - .035), y * (w - .035), 0)); for (const z of [-1, -.02, 1]) for (let i = 0; i < 4; i++) B.add(box(1.46, .05, .06, .006), K.alu, mul(rz(i), M(0, w - .03, z * (h - .03))));
  B.add(box(1.5, 1.5, .03, .004), K.alu, M(0, 0, h - .015)).add(box(1.5, 1.5, .03, .004), K.alu, M(0, 0, -h + .015)).add(box(1.5, 1.5, .03, .004), K.aluD, M(0, 0, 0)).add(box(.9, .9, 2.4, .01), K.dark);
  for (let i = 0; i < 4; i++) { const m = rz(i), open = i === 0 || i === 3; B.add(box(.02, 1.44, 1.14, .008), K.goldM, mul(m, M(w - .02, 0, -.62))); if (!open) B.add(box(.02, 1.44, 1.14, .008), K.goldM, mul(m, M(w - .02, 0, .6)));
    else for (let r = 0; r < 2; r++) { B.add(box(.30, 1.44, .012, .002), K.alu, mul(m, M(.62, 0, .56 + .02))); for (let k = 0; k < 3; k++) { const z = r ? .85 : .29, bat = i === 3 && r === 0; B.add(box(.26, .36, .36, .012), bat ? K.blue : k === 1 ? K.white : K.aluD, mul(m, M(.63, (k - 1) * .44, z - .06))); for (let q = 0; q < 5; q++) B.add(box(.006, .30, .012, .002), bat ? K.dark : K.dark, mul(m, M(.763, (k - 1) * .44, z - .17 + q * .055))); B.add(cyl(.016, .016, 0, .03, 12), K.gold, mul(m, mul(M(.76, (k - 1) * .44 + .11, z + .09), M(0, 0, 0, 0, PI / 2, 0)))); }
      if (r) B.add(pipe([[.79, -.33, .88], [.83, -.2, .84], [.83, .1, .84], [.79, .55, .88]], .012, 7, 5), K.orange, m); } }
  // four strip spools, empty now: open wheels 1,710 wide, 2,500 apart
  for (let i = 0; i < 4; i++) { const m = mul(rz(i), M(1.72, 0, 0)); B.add(cyl(.125, .125, -1.25, 1.25, 28), K.carbonL, m); for (const s of [-1, 1]) { const z = s * 1.27; B.add(torus(.835, .02, z, 64, 7), K.alu, m); B.add(torus(.48, .010, z, 40, 6), K.alu, m); B.add(cyl(.17, .17, z - .03, z + .03, 28, true, .005), K.alu, m); for (let k = 0; k < 8; k++) { const a = k * PI / 4 + PI / 8; B.add(tube([.16 * cos(a), .16 * sin(a), z], [.83 * cos(a), .83 * sin(a), z], .012, 6), K.alu, m); } B.add(box(.95, .10, .05, .008), K.aluD, mul(rz(i), M(1.22, 0, s * 1.19))); } B.add(cyl(.09, .09, 1.30, 1.42, 24, true, .005), K.motor, m);
    for (let k = 0; k < 5; k++) B.add(cyl(.129, .129, -1.0 + k * .5 - .01, -1.0 + k * .5 + .01, 28), K.gold, m); }
  // Earth end: four argon bottles, radio dish; Sun end: star cameras, sun sensor
  // bottles: 208 litres of argon each at 290 bar, 740 mm inside (relay/departments.json, a clash that the desk work found: 400 mm held only 66 kg)
  for (let i = 0; i < 4; i++) { const a = (i + .5) * PI / 2, ca = cos(a), sa = sin(a), c = [.575 * ca, .575 * sa, -h - .43]; B.add(sphere(.385, 36, 20), K.tank, M(...c)); B.add(torus(.388, .012, 0, 40, 6), K.alu, M(...c)); B.add(cyl(.035, .028, .37, .44, 14), K.steel, M(...c, PI)); B.add(pipe([[c[0], c[1], c[2] - .44], [c[0] * .8, c[1] * .8, c[2] - .47], [c[0] * .36, c[1] * .36, c[2] - .30], [c[0] * .25, c[1] * .25, -h]], .010, 7, 5), K.steel); for (const q of [-1, 1]) B.add(tube([c[0] + q * .386 * sa, c[1] - q * .386 * ca, c[2]], [c[0] + q * .24 * sa, c[1] - q * .24 * ca, -h], .014, 6), K.alu); }
  { const D = M(0, 0, -h - .52, PI); B.add(lathe([[.012, -.62], [.10, -.605], [.20, -.565], [.29, -.50], [.33, -.46], [.335, -.462], [.205, -.575], [.10, -.618], [.012, -.632]].map(([r, z]) => [r, -z]), 44, { smooth: false }), K.white, D); B.add(cyl(.045, .07, -.52, .62, 20), K.aluD, D); B.add(cyl(.028, .02, .80, .87, 16), K.gold, D); for (let k = 0; k < 3; k++) { const a = k * 2 * PI / 3; B.add(tube([.27 * cos(a), .27 * sin(a), .51], [.02 * cos(a), .02 * sin(a), .82], .006, 5), K.alu, D); } }
  for (const [x, y, t] of [[.35, -.35, .5], [-.35, -.35, -.5]]) { const m = M(x, y, h, .35, t, 0); B.add(box(.17, .17, .10, .01), K.aluD, m); B.add(lathe([[.062, .05], [.085, .30], [.088, .30], [.066, .05]], 28), K.dark, m); B.add(cyl(.055, .055, .06, .065, 24), K.glass, m); } B.add(box(.22, .22, .06, .01), K.gold, M(.2, .35, h + .03)).add(cyl(.05, .05, .06, .075, 24), K.glass, M(.2, .35, h)); B.add(box(.5, .3, .02, .004), K.cell, M(-.28, .38, h + .02));
  // small electric engines (the engine of the collector family, smaller): two pairs at each end, on short arms
  const E = new Builder(); for (const e of [1, -1]) for (const [x, y] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const m = mul(M(x * .96, y * .96, e * 1.40), e > 0 ? M() : M(0, 0, 0, PI)); B.add(box(.17, .17, .16, .012), K.white, mul(m, M(0, 0, -.10))); B.add(tube([x * .74, y * .74, e * 1.2], [x * .92, y * .92, e * 1.28], .03, 8), K.alu); thrusterUnit(B, mul(m, M(0, 0, -.02, 0, 0, 0, .42))); }
  // boom drives on the diagonals
  for (let i = 0; i < 4; i++) drivePart(B, M(0, 0, 0, 0, 0, (i + .5) * PI / 2));
}
function drivePart(B, m) {                                                     // X along the boom. The coil lies under the boom line, the flat tape leaves it at z = 0 and opens to a tube
  const a = q => q ? mul(m, q) : m, hub = [1.52, 0, -.315], ax = alongY;
  B.add(cyl(.300, .300, -.37, .37, 44), K.aluD, a(mul(M(...hub), ax))); for (let k = 0; k < 3; k++) B.add(lathe([[.305 + k * .004, -.349], [.305 + k * .004, .349]], 60), K.carbon, a(mul(M(...hub), ax)));
  for (const s of [-1, 1]) { const y = s * .395; B.add(lathe([[.05, -.006], [.375, -.006], [.375, .006], [.05, .006], [.05, -.006]], 44), K.alu, a(mul(M(hub[0], y, hub[2]), ax))); for (let k = 0; k < 6; k++) { const f = k * PI / 3 + .3; B.add(cyl(.072, .072, -.0075, .0075, 24), K.dark, a(mul(M(hub[0] + .22 * cos(f), y, hub[2] + .22 * sin(f)), ax))); } B.add(cyl(.05, .05, -.03, .03, 24, true, .004), K.steel, a(mul(M(hub[0], y, hub[2]), ax)));
    B.add(prism([[1.15, -.60], [1.50, -.40], [2.0, -.10], [2.0, .10], [1.90, .10], [1.15, .10]], -.006, .006), K.alu, a(mul(M(0, s * .43, 0), basis([0, 0, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0])))); B.add(box(.16, .02, .05, .004), K.aluD, a(M(1.08, s * .43, -.03))); }
  B.add(cyl(.075, .075, 0, .17, 28, true, .006), K.motor, a(mul(M(hub[0], .44, hub[2]), ax))); B.add(cyl(.05, .05, .17, .20, 20), K.gold, a(mul(M(hub[0], .44, hub[2]), ax)));
  for (const x of [1.72, 1.94]) for (const s of [-1, 1]) { B.add(cyl(.034, .034, -.40, .40, 22), s > 0 ? K.orange : K.white, a(mul(M(x, 0, s * .037), ax))); B.add(cyl(.012, .012, -.445, .445, 12), K.steel, a(mul(M(x, 0, s * .037), ax))); }
  B.add(cyl(.04, .04, 0, .12, 20, true, .004), K.motor, a(mul(M(1.94, .45, .037), ax)));
  const sm = x => x * x * (3 - 2 * x), R = [[1.52, boomShape(0, 20)]]; for (let i = 0; i <= 18; i++) { const x = 1.96 + i * .1; R.push([x, boomShape(sm(i / 18), 20)]); } R.push([4.05, boomShape(1, 20)]); B.add(loft(R), K.carbon, m);
  for (const s of [-1, 1]) B.add(tube([1.10, s * .2, .02], [1.18, s * .2, .02], .03, 10), K.steel, m); B.add(cyl(.028, .028, 0, .17, 16), K.steel, a(M(1.06, 0, -.55, 0, PI / 2 - .35, 0))); B.add(helix(.03, .004, 0, .15, 8, 16, 5), K.gold, a(M(1.06, 0, -.55, 0, -.35, 0)));
}

/* ---------- at the edge of a strip. Frame: middle of the field; the strip edge is at x = -1.25, a rib at y = -1.25 ---------- */
export function edgePart(B, wide = 1) {
  const z = .00105, rib = []; for (let i = 0; i <= 10; i++) { const y = -.015 + .003 * i; rib.push([y, .0002 + .0026 * (1 - (y / .015) ** 2)]); }
  for (let i = -wide; i <= wide + 1; i++) for (let j = -1; j <= 1; j++) { const y = -1.25 + i * 2.5, x = -1.25 + j * 2.5; if (x + 91.25 - 1.25 - (y + 86.25) < .3) continue; for (const s of [1, -1]) { const pr = rib.map(([a, b]) => [a, s * (b + z)]); B.add(loft([[x + .004, pr], [x + 2.496, pr]], false), K.carbon, M(0, y, 0)); } }
  for (let j = -1; j <= 1; j++) for (const s of [-1, 1]) { const x = -1.25 + j * 2.5 + s * .015, y1 = x + 91.25 - 86.25 - 1.02; B.add(box(.010, min(y1, 6) + 6, .0004, .0001), K.carbonL, M(x, (min(y1, 6) - 6) / 2, z + .0002));
    B.add(box(.0004, min(y1, 6) + 6, .0021, .00004), K.film, M(-1.25 + j * 2.5 + s * .0027, (min(y1, 6) - 6) / 2, 0)); }
  // loose cords that join two strips, one every 300 mm, through small eyes
  for (let j = 0; j <= 0; j++) for (let i = -4; i < 9; i++) { const x = -1.25 + j * 2.5, y = -1.25 + .10 + i * .3; for (const s of [-1, 1]) B.add(torus(.0032, .0011, 0, 18, 6), K.steel, M(x + s * .0063, y, z + .0006)); B.add(pipe([[x - .0063, y, z - .001], [x - .0055, y, z + .0022], [x, y + .0012, z + .0034], [x + .0055, y, z + .0022], [x + .0063, y, z - .001]], .0007, 6, 5), K.rope); }
}

/* ---------- one tile, layer by layer. Films are drawn 60 times too thick, ribs and chip 5 times ---------- */
export const LAYERS = [
  { n: 'Clear lacquer, 0.010 mm', h: .0006, st: style([.25, .46, .95], .06, 0), clear: .30 }, { n: 'Solar cell, 0.0036 mm', h: .00025, st: K.cell, face: 1 }, { n: 'Front antennas, 0.004 mm', h: .00026, st: K.alu, ant: 1 }, { n: 'Polyimide film, 0.0125 mm', h: .00075, st: K.amber },
  { n: 'Ribs, a gap of 1 mm', h: .005, st: K.foil, ribs: 1 }, { n: 'Middle foil, 0.0155 mm', h: .0009, st: K.copper }, { n: 'Graphite disc', h: .0009, st: K.graph, disc: 1 }, { n: 'Chip, 5 mm', h: .0015, st: K.dark, chip: 1 }, { n: 'Ribs, a gap of 1 mm', h: .005, st: K.foil, ribs: 1 }, { n: 'Back antennas, 0.004 mm', h: .00026, st: K.alu, ant: 1 }, { n: 'Dark film, 0.025 mm', h: .0015, st: K.film } ];
export function layerPart(B, l) {                                              // middle of the layer is z = 0
  const w = .0594; if (l.ant) for (const x of [-.015, .015]) for (const y of [-.015, .015]) B.add(box(.024, .024, l.h, .00004), l.st, M(x, y, 0));
  else if (l.ribs) for (const p of [-.0294, 0, .0294]) for (const s of [0, 1]) { const g = box(.00025, w, l.h, .00005), m = M(0, 0, 0, 0, 0, s * PI / 2); B.add(g, K.silver, mul(m, M(p, 0, 0))); for (let i = 0; i < 12; i++) B.add(cyl(.0011, .0011, -.00016, .00016, 10), K.dark, mul(m, mul(M(p, -.027 + i * .0049, 0), alongX))); }
  else if (l.disc) B.add(cyl(.015, .015, -l.h / 2, l.h / 2, 56, true, .0001), l.st);
  else if (l.chip) { B.add(box(.005, .005, l.h, .0001), style(lin('#8796bd'), .3, .3)); for (const s of [0, 1, 2, 3]) for (let i = 0; i < 5; i++) B.add(box(.0006, .0004, .0003, .00005), K.gold, mul(M(0, 0, 0, 0, 0, s * PI / 2), M(.0027, -.0018 + i * .0009, l.h / 2 - .0003))); }
  else B.add(box(w, w, l.h, .00006), l.st);
}
export function chipPart(B) {                                                  // true sizes: chip 5 x 5 x 0.3 mm on a graphite disc of 30 mm on the middle foil. Seen from the Earth side, but drawn with +Z towards the eye
  B.add(box(.0594, .0594, .0000155 * 2, .000005), K.copper, M(0, 0, -.0000155)); B.add(cyl(.015, .015, 0, .00006, 90), K.graph); B.add(box(.0054, .0054, .00004, .00001), K.gold, M(0, 0, .00008)); B.add(box(.005, .005, .0003, .00003), K.dark, M(0, 0, .00025)); B.add(box(.0044, .0044, .00001, .000003), style(lin('#3a4152'), .22, .5), M(0, 0, .000404));
  for (let s = 0; s < 4; s++) { const m = M(0, 0, 0, 0, 0, s * PI / 2); for (let i = 0; i < 6; i++) { const y = -.00175 + i * .0007; B.add(box(.0007, .00028, .00005, .00001), K.gold, mul(m, M(.00285, y, .00013))); B.add(box(.00012, .00028, .0001, .00001), K.steel, mul(m, M(.00256, y, .00017))); } }
  // four flat lines to the four antennas, two for the power of the cells
  for (const x of [-1, 1]) for (const y of [-1, 1]) { B.add(box(.0118, .0006, .00003, .000005), K.gold, M(x * .0089, y * .0008, .000075)); B.add(box(.0006, .0142, .00003, .000005), K.gold, M(x * .0150, y * .0078, .000075)); B.add(cyl(.0009, .0009, 0, .00012, 24), K.gold, M(x * .015, y * .015, 0)); }
  for (const s of [-1, 1]) { B.add(box(.0011, .026, .00003, .000005), K.steel, M(0, s * .0160, .000075)); }
}
/* ---------- the skin at its true thickness, cut like stairs. z = 0 is the underside ---------- */
export function skinPart(B, clear) {                                           // clear: a second builder for the see-through lacquer
  const u = 1e-6, L = [['film', 12.5, 330, K.amber], ['ant', 4, 250, K.silver], ['cell', 3.6, 180, K.cell]]; let z = 0; for (const [, h, w, st] of L) { B.add(box(w * u, 260 * u, h * u, .3 * u), st, M((-170 + w / 2) * u, 0, (z + h / 2) * u)); z += h; }
  for (let i = 0; i < 9; i++) B.add(box(178 * u, 2.2 * u, 1.1 * u, .2 * u), K.gold, M((-170 + 89.5) * u, (-112 + i * 28) * u, (z + .3) * u));
  clear.add(box(105 * u, 260 * u, 10 * u, .5 * u), style([.55, .75, 1], .05, 0), M((-170 + 52.5) * u, 0, (z + 5) * u));
  const pr = [], n = 76; for (let i = 0; i <= n; i++) pr.push([(34.4 + .6 * (i % 4) / 3) * u, (-230 + i * 460 / n) * u]); B.add(lathe([[0, -230 * u], ...pr, [0, 230 * u]], 48), K.hair, mul(M(260 * u, 20 * u, 35 * u, 0, 0, .16), alongY)); return z;
}
