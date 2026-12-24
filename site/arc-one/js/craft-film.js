// The 700 m film: one mesh, folded and unfolded in the vertex shader, patterned in the fragment shader.
import { THREE, GLSL_NOISE, GLSL_LOCAL, lightUniforms } from './craft-util.js';

export const FILM = { half: 350, inner: 5.5, gap: 1, panel: 5, billow: 0.7 };   // m. gap = bare strip each side of a boom line

// How the film's outer edge moves while it is drawn out (f = 0..1): returns distance from hub centre to edge middle.
export const filmHalf = f => f <= 0 ? 0 : FILM.inner + (FILM.half - FILM.inner) * f;

function filmGeometry(pitch) {
  const pos = [], par = [], idx = [], rows = [];
  // One quadrant faces +X: rows at constant x, points on the panel grid, ends on the boom lines |y| = x.
  const xs = [FILM.inner]; for (let x = Math.ceil((FILM.inner + .5) / pitch) * pitch; x < FILM.half - 1e-6; x += pitch) xs.push(x); xs.push(FILM.half);
  const rnd = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  for (let q = 0; q < 4; q++) {
    rows.length = 0;
    xs.forEach((x, i) => { const ys = [-x]; for (let j = Math.ceil((-x + .3) / pitch); j * pitch < x - .3; j++) ys.push(j * pitch); ys.push(x);
      rows.push(ys.map(y => { const j = Math.round(y / pitch), s = (i & 1) ? 1 : -1; pos.push(x, y, q); par.push(s * (.55 + .45 * rnd(i >> 1, j + q * 97))); return { y, k: pos.length / 3 - 1 }; })); });
    for (let r = 0; r < rows.length - 1; r++) { const A = rows[r], B = rows[r + 1]; let a = 0, b = 0;   // zip two rows together
      while (a < A.length - 1 || b < B.length - 1) {
        const stepB = a >= A.length - 1 || (b < B.length - 1 && B[b + 1].y <= A[a + 1].y + 1e-6);
        if (stepB) { idx.push(A[a].k, B[b].k, B[b + 1].k); b++; } else { idx.push(A[a].k, B[b].k, A[a + 1].k); a++; } } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aPar', new THREE.BufferAttribute(new Float32Array(par), 1));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 500); g.boundingBox = new THREE.Box3(new THREE.Vector3(-350, -350, -3), new THREE.Vector3(350, 350, 3));
  return g;
}

// Look of the film, shared by the near mesh and the far swarm sprites.
export const FILM_LOOK = /* glsl */`
#define FIN 5.5
#define FSP 344.5
const vec3 FRONT_AVG=vec3(.0165,.0255,.062); const vec3 BACK_AVG=vec3(.40,.405,.415);
float ggx(float nh,float a){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(3.14159*d*d); }
`;

export function createFilm(L, { quality = 1 } = {}) {
  const u = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...lightUniforms(L), uF: { value: 1 }, uSeam: { value: 1 }, uSunOn: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ name: 'leaf-film', side: THREE.DoubleSide, lights: true, uniforms: u, toneMapped: false,
    vertexShader: /* glsl */`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      #define FIN 5.5
      #define FSP 344.5
      attribute float aPar; uniform float uF; varying vec2 vQ; varying vec3 vP; flat varying float vA; varying vec3 vView;
      void main(){
        float x=position.x,y=position.y; float X=FIN+(x-FIN)*uF, k=X/x, Y=y*k;
        float amp=${(FILM.panel / 2).toFixed(2)}*sqrt(max(0.,1.-uF*uF))*.62*uF/(uF+.35); float t=y/x, s=(x-FIN)/FSP;
        float rim=smoothstep(0.,.03,s)*.999+.001;
        float z=aPar*amp*rim - ${FILM.billow.toFixed(2)}*(1.-t*t)*(1.-t*t)*sin(3.14159*min(s,.96))*uF;
        float a=position.z*1.57079633; float c=floor(cos(a)+.5), d=floor(sin(a)+.5);
        vQ=vec2(c*x-d*y,d*x+c*y); vP=vec3(c*X-d*Y,d*X+c*Y,z); vA=position.z;
        vec4 mvPosition=modelViewMatrix*vec4(vP,1.); vView=mvPosition.xyz; gl_Position=projectionMatrix*mvPosition;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <common>
      #include <lights_pars_begin>
      #include <logdepthbuf_pars_fragment>
      uniform float uF,uSeam,uSunOn; uniform mat4 uRootInv; varying vec2 vQ; varying vec3 vP; flat varying float vA; varying vec3 vView;
      ${GLSL_NOISE}${GLSL_LOCAL}${FILM_LOOK}
      void main(){
        #include <logdepthbuf_fragment>
        vec2 fw=max(abs(dFdx(vQ))+abs(dFdy(vQ)),vec2(1e-4)); float px=max(fw.x,fw.y), pm=min(length(dFdx(vQ)),length(dFdy(vQ)))+1e-5;
        // bare strips along the booms: true holes near by, blended average when finer than a pixel
        vec2 aq=abs(vQ); float dg=abs(aq.x-aq.y)*.70711; float hole=lineAA(dg,max(fwidth(dg),1e-4),1e5,2.); if(aq.x+aq.y<1.) hole=1.;
        float soft=smoothstep(.45,.9,fwidth(dg)); if(soft<.5&&hole>.5) discard; hole*=soft;
        vec3 V=normalize(-vView)*uL2V; vec3 Lg=uSunL;                               // craft frame
        vec3 E=vec3(3.14159265)*uSunOn;
        #if NUM_DIR_LIGHTS > 0
          E=directionalLights[0].color; Lg=normalize(directionalLights[0].direction*uL2V);
        #endif
        // base normal: real facets while folded, smooth billow once flat
        vec3 fn=normalize(cross(dFdx(vP),dFdy(vP))); if(fn.z<0.) fn=-fn;
        float ca=floor(cos(vA*1.57079633)+.5),sa=floor(sin(vA*1.57079633)+.5); vec2 q=vec2(ca*vQ.x+sa*vQ.y,-sa*vQ.x+ca*vQ.y); float t=q.y/max(q.x,1.),s=(q.x-FIN)/FSP;
        float w=1.-t*t,bs=sin(3.14159*s),bc=cos(3.14159*s); vec2 gb=-${FILM.billow.toFixed(2)}*vec2(w*w*bc*3.14159/FSP+bs*4.*w*t*t/max(q.x,8.),-4.*w*t/max(q.x,8.)*bs);
        vec2 gw=vec2(ca*gb.x-sa*gb.y,sa*gb.x+ca*gb.y); vec3 sn=normalize(vec3(-gw,1.)); float fold=smoothstep(.9995,.985,uF); vec3 n=normalize(mix(sn,fn,fold));
        // crinkles, each size dropped once it is finer than a pixel and turned into roughness instead
        float k1=1.-smoothstep(1.2,5.,px),k2=1.-smoothstep(.35,1.4,px),k3=1.-smoothstep(.06,.3,px); vec3 g=vec3(0.);
        vec4 n1=noised(vec3(vQ*.085,vA*5.)),n2=noised(vec3(vQ*.33,3.)+n1.yzw*.15); g+=n1.yzw*.010+k1*n2.yzw*.011*sign(n2.x);
        if(k2>0.){ vec4 n3=noised(vec3(vQ*1.25,9.)); g+=k2*n3.yzw*.008*sign(n3.x); } if(k3>0.){ vec4 n4=noised(vec3(vQ*6.5,4.)); g+=k3*n4.yzw*.005; }
        // fold creases, sharp while unfolding, only a trace once taut
        float cr=.055*(1.-uF)+.007; vec2 cp=fract(vQ/5.+.5)-.5; float cf=1.-smoothstep(.4,1.6,px); vec2 cg=sign(cp)*exp(-abs(cp)*5./.22)*cf*cr*2.;
        vec2 tile=floor(vQ/10.); float tf=1.-smoothstep(2.5,11.,px); vec2 tilt=(vec2(h21(tile),h21(tile+41.))-.5)*.022*tf;
        if(fold>.01){ float pl=(1.-smoothstep(.12,.5,px))*fold; vec2 d=vec2(ca,sa); float ph=dot(vQ,d)*6.2832; g.xy+=d*pl*.30*sqrt(max(0.,1.-uF))*sign(sin(ph+.6*n2.x)); g.xy+=fold*(1.-uF)*(n2.yz*.10*k1+n1.yz*.16); }
        n=normalize(n+vec3(g.xy+cg+tilt,0.)); bool front=dot(vP-(uRootInv*vec4(cameraPosition,1.)).xyz,vec3(0,0,1))<0.; if(fold>.5) front=dot(fn,V)>0.;
        vec3 N=front?n:-n; float nv=clamp(abs(dot(N,V)),.02,1.),nl=max(dot(N,Lg),0.); float th=mix(.5,h21(tile+7.),tf);
        float seam=max(lineAA(vQ.x,fw.x,10.,.10),lineAA(vQ.y,fw.y,10.,.10)); vec3 col;
        if(front){
          // Sun side: blue-black cells, dark cell gaps, fine contact fingers, gold bus lines
          float gaze=pow(1.-nv,2.); vec3 base=mix(vec3(.0105,.0215,.066),vec3(.034,.021,.080),gaze)*(.88+.24*th)*mix(1.,.93+.14*h21(floor(vQ/vec2(50.,10.))+9.),1.-smoothstep(4.,22.,px))*(1.+.16*n1.x); base=mix(base,base*vec3(.75,1.35,1.15),mix(.5,h21(tile+3.),tf)*.5);
          float cell=max(lineAA(vQ.x-.625,fw.x,1.25,.035),lineAA(vQ.y-.625,fw.y,1.25,.035)); float fing=lineAA(vQ.y,fw.y,.125,.006);
          float bus=lineAA(vQ.x-2.5,fw.x,5.,.09), bus2=lineAA(vQ.y,fw.y,350.,.5)*0.; 
          vec3 gold=vec3(.62,.40,.12); base*=1.-.75*cell; base=mix(base,vec3(.05,.052,.06),seam); base=mix(base,vec3(.30,.27,.22),fing*.7);
          float metal=clamp(bus,0.,1.); base=mix(base,gold,metal);
          float rough=.17+.10*(1.-k1)+.07*(1.-k2)+.05*fold; float a=rough*rough; vec3 H=normalize(Lg+V); float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);
          vec3 F0=mix(vec3(.035,.045,.075),gold,metal); vec3 F=F0+(1.-F0)*pow(1.-vh,5.); float a2=a*a; float gv=nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2);
          vec3 spec=F*ggx(nh,a)*.5/max(gv,1e-3)*nl; float sheen=pow(1.-nv,4.)*nl*.10;
          col=E*(base*nl/3.14159+spec+vec3(.25,.42,1.)*sheen/3.14159);
          vec3 R=reflect(-V,N); vec3 Fe=F0+(1.-F0)*pow(1.-nv,5.); col+=Fe*vec3(.0035,.004,.006); 
          // sunlit hub and booms seen in the film close by
          float r=max(abs(vQ.x),abs(vQ.y)); col+=Fe*.9*exp(-max(r-FIN,0.)/3.5)*vec3(.5,.45,.38)*nl;
        } else {
          // Shade side: matt silver transmitter tiles, 5 x 5 small apertures each
          vec3 base=vec3(.40,.405,.415)*(.80+.40*th); float sub=max(lineAA(vQ.x-1.,fw.x,2.,.045),lineAA(vQ.y-1.,fw.y,2.,.045)); base*=1.-.45*sub;
          float af=1.-smoothstep(.12,.5,px); vec2 c=(fract(vQ/2.)-.5)*2.; float rr=length(c),e=max(px*.7,.004); float ring=smoothstep(.40+e,.40-e,rr)-smoothstep(.34+e,.34-e,rr),lens=smoothstep(.34+e,.34-e,rr);
          base=mix(base*mix(1.,.91,1.-af),mix(base,vec3(.022,.02,.032),lens),af); base=mix(base,base*1.35,ring*af); base*=1.-.6*lineAA(vQ.y,fw.y,.125,.006);
          float bus=lineAA(vQ.x-2.5,fw.x,5.,.16); base=mix(base,vec3(.42,.28,.09),bus*.8);
          col=base*localEnv(vP,N,1.); vec3 sunE=E/3.14159;
          float r=length(vP.xy); col+=base*uGain*uBounce*(.085*exp(-r/15.)+.010*exp(-r/70.))*vec3(1.,.98,.94);          // spill from the work lights
          // sunlight leaking through: seams, stitch pinholes, and a trace through the sheet itself
          float lit=max(Lg.z,0.); float sm=max(lineAA(vQ.x,fw.x,10.,.035),lineAA(vQ.y,fw.y,10.,.035)); float cm=max(lineAA(vQ.x-5.,fw.x,10.,.010),lineAA(vQ.y-5.,fw.y,10.,.010));
          float wob=mix(1.,.55+.9*h21(floor(vQ/vec2(1.25))),1.-smoothstep(.4,1.5,px));
          col+=sunE*lit*uSeam*(sm*vec3(1.,.80,.52)*.42*wob+cm*vec3(1.,.8,.55)*.12+(1.-lens*af)*vec3(.0046,.0040,.0042)*(.6+.8*th));
          float a=.55*.55; vec3 H=normalize(Lg+V); col+=E*base*max(dot(N,Lg),0.)/3.14159;
        }
        if(hole>0.){ vec3 beam=front?E/3.14159*vec3(.062,.060,.055)*max(Lg.z,0.):vec3(.002)+E/3.14159*.006; col=mix(col,beam,hole); }
        gl_FragColor=vec4(max(col,0.),1.);
      }` });
  const m = new THREE.Mesh(filmGeometry(quality ? FILM.panel : FILM.panel * 2), mat); m.name = 'film'; m.frustumCulled = true;
  return { mesh: m, set: f => { mat.uniforms.uF.value = Math.max(.004, Math.min(1, f)); m.visible = f > 0; L.uFilmHalf.value = filmHalf(f); }, uniforms: mat.uniforms };
}
