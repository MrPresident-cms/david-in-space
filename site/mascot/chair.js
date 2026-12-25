// The beach chair of David: white tubes, cloth with stripes of copper and violet, a small drink with a straw, and the role "lounge".
// Own space of the chair: x to the head, y up, z to his left side, the middle of his hips is 0,0,0. Metres. Only loaded by a page that gives a corner.
import { qm, qr, qc, qa, add, sub, nrm, P, mq } from './body.js';
import { reach, POSE as Z, eul } from './poses.js';
import { FREE, stroke, bell, soft, mix } from './mind.js';
const { sin, cos, PI, min, max, abs, hypot } = Math, R = PI / 180, F = Z.float, clamp = (x, a = 0, b = 1) => min(b, max(a, x));
export const LEAN = 50, VIEW = qm(qa([1, 0, 0], 15 * R), qa([0, 1, 0], 27 * R));            // how far he leans back, and how the visitor sees the chair
/** the line of the cloth from the feet to the head */
const LINE = [[-.98, -.150], [-.80, -.135], [-.60, -.112], [-.40, -.095], [-.20, -.105], [-.02, -.145], [.12, -.215], [.25, -.235], [.37, -.180], [.50, -.055], [.64, .115], [.78, .270], [.90, .410]];
const HALF = .30;
const cubic = (L, u) => { const n = L.length - 1, i = min(n - 1, Math.floor(u * n)), f = u * n - i, a = L[max(0, i - 1)], b = L[i], c = L[i + 1], d = L[min(n, i + 2)]; return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3)); };
/** height of the cloth at x (for tests) */
export const clothAt = x => { for (let i = 0; i < 400; i++) { const a = cubic(LINE, i / 400), b = cubic(LINE, (i + 1) / 400); if (a[0] <= x && b[0] > x) return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return -9; };

const VS = `uniform vec4 uCq;uniform vec3 uCp;attribute vec2 kind;varying vec3 vP,vN;varying vec2 vK;varying vec3 vO;vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vO=position;vK=kind;vP=rot(uCq,position)+uCp;vN=rot(uCq,normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);gl_Position.z=(-.96-.012*clamp(vP.z,-3.,3.))*gl_Position.w;}`;
const FS = `precision highp float;uniform vec3 uSunP,uSunC,uStarP,uStarC,uFill,uFillC,uAmb,uEye;uniform vec4 uCap[18];uniform float uDim;varying vec3 vP,vN,vO;varying vec2 vK;
float near(vec3 p){float s=1.;for(int i=0;i<9;i++){vec4 A=uCap[i*2],B=uCap[i*2+1];if(A.w<=0.)continue;vec3 ba=B.xyz-A.xyz,q=p-A.xyz;float h=clamp(dot(q,ba)/max(dot(ba,ba),1e-5),0.,1.);float d=length(q-ba*h)-A.w;s*=1.-.62*exp(-max(d,0.)*9.);}return s;}
void main(){int m=int(vK.x+.5);vec3 N=normalize(vN),V=normalize(uEye-vP);if(dot(N,V)<0.)N=-N;vec3 alb=vec3(.80,.80,.82);float sp=.5,ro=40.;
if(m==1){float z=vO.z/${HALF.toFixed(2)};float w=abs(z);vec3 cream=vec3(.80,.74,.64),cop=vec3(.72,.255,.075),vio=vec3(.17,.075,.56);float e=.012;float a=smoothstep(.16-e,.16+e,w),b=smoothstep(.27-e,.27+e,w),c=smoothstep(.55-e,.55+e,w),d=smoothstep(.66-e,.66+e,w);alb=mix(mix(mix(mix(vio,cream,a),cop,b),cream,c),vio,d);alb*=.93+.07*sin(vK.y*420.);sp=.03;ro=8.;}
else if(m==2){alb=vec3(.9,.35,.07);sp=.3;}else if(m==3){alb=mix(vec3(.85),vec3(.25,.10,.75),step(.5,fract(vK.y*7.)));}else if(m==4){alb=vec3(.95,.62,.08);}else if(m==5){alb=vec3(.30,.16,.70);sp=.2;}
float ao=near(vP+N*.01);vec3 c=uAmb*alb*ao;vec3 L=normalize(uSunP-vP);float l=length(uSunP-vP);float wr=m==1?.35:.15;float d=max((dot(N,L)+wr)/(1.+wr),0.);if(m==1)d=max(d,.30*max(dot(-N,L),0.));vec3 S=uSunC/(1.+l*l*.006);c+=S*alb*d*d*mix(.45,1.,ao);vec3 H=normalize(L+V);c+=S*sp*pow(max(dot(N,H),0.),ro)*max(dot(N,L),0.)*ao;
L=normalize(uStarP-vP);d=max((dot(N,L)+wr)/(1.+wr),0.);c+=uStarC*alb*d*d*mix(.45,1.,ao);H=normalize(L+V);c+=uStarC*sp*pow(max(dot(N,H),0.),ro)*ao;c+=uFillC*alb*max(dot(N,uFill)*.7+.3,0.)*ao;if(m==2)c+=vec3(.10,.03,.004);
c/=1.+.30*max(0.,max(c.r,max(c.g,c.b))-.25);gl_FragColor=vec4(c*uDim,1.);}`;
const GFS = `precision highp float;uniform vec3 uSunP,uSunC,uEye;varying vec3 vP,vN,vO;varying vec2 vK;void main(){vec3 N=normalize(vN),V=normalize(uEye-vP);float f=1.-abs(dot(N,V));vec3 H=normalize(normalize(uSunP-vP)+V);float s=pow(abs(dot(N,H)),60.);gl_FragColor=vec4(vec3(.75,.85,1.)*(.03+.35*pow(f,2.5))+uSunC*s*.5,.06+.35*pow(f,2.5));}`;

export function createChair(THREE, light) {
  const parts = [], tube = (pts, r, closed = false, m = 0, seg = 40) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, 'catmullrom', .12), seg, r, 7, closed); return tag(g, m); };
  const tag = (g, m) => { const n = g.attributes.position.count, k = new Float32Array(n * 2), uv = g.attributes.uv; for (let i = 0; i < n; i++) { k[i * 2] = m; k[i * 2 + 1] = uv ? uv.getX(i) : 0; } g.setAttribute('kind', new THREE.BufferAttribute(k, 2)); return g; };
  const join = L => { const o = new THREE.BufferGeometry(), A = { position: [], normal: [], kind: [] }, I = []; let at = 0; for (const g of L) { for (const n in A) A[n].push(...g.attributes[n].array); const x = g.index ? g.index.array : [...Array(g.attributes.position.count).keys()]; for (const i of x) I.push(i + at); at += g.attributes.position.count; g.dispose(); } o.setAttribute('position', new THREE.Float32BufferAttribute(A.position, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(A.normal, 3)); o.setAttribute('kind', new THREE.Float32BufferAttribute(A.kind, 2)); o.setIndex(I); return o; };
  // cloth: a band that hangs a little between the two side tubes
  const nu = 60, nv = 14, pos = [], ix = [], kn = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const [x, y] = cubic(LINE, i / nu), v = j / nv * 2 - 1; pos.push(x, y + .016 * v * v, v * HALF); kn.push(1, i / nu); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const cloth = new THREE.BufferGeometry(); cloth.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cloth.setIndex(ix); cloth.computeVertexNormals(); cloth.setAttribute('kind', new THREE.Float32BufferAttribute(kn, 2)); parts.push(cloth);
  const z = HALF + .012, r = .0165, side = s => { const L = []; for (let i = 0; i <= 20; i++) { const [x, y] = cubic(LINE, i / 20); L.push([x, y + .010, s * z]); } return L; }, a = side(1), b = side(-1); parts.push(tube([...a, ...b.reverse()], r, true, 0, 150));
  const Y = x => clothAt(x) + .010, foot = -.56, U = (x0, y0, x1, zz) => tube([[x0, y0, zz], [mix(x0, x1, .92), mix(y0, foot, .92), zz], [x1, foot, zz - .05], [x1, foot, -zz + .05], [mix(x0, x1, .92), mix(y0, foot, .92), -zz], [x0, y0, -zz]], r, false, 0, 60);
  parts.push(U(-.80, Y(-.80), -.56, z + .012), U(.24, Y(.24), -.10, z + .012), U(.52, Y(.52), .46, z + .03));
  for (const s of [1, -1]) for (const x of [-.80, .24, .52]) { const g = new THREE.SphereGeometry(.026, 10, 8); g.translate(x, Y(x), s * (z + .012)); parts.push(tag(g, 5)); }
  const uni = { ...light, uCq: { value: new THREE.Vector4(0, 0, 0, 1) }, uCp: { value: new THREE.Vector3() }, uCap: { value: Array.from({ length: 18 }, () => new THREE.Vector4()) } }, mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: uni, side: THREE.DoubleSide });
  const chair = new THREE.Mesh(join(parts), mat); chair.renderOrder = 10;
  // the drink: glass, juice, straw, a slice of orange. Its own space: y up, the middle of the glass is 0,0,0
  const G = [], juice = new THREE.CylinderGeometry(.036, .030, .085, 16); juice.translate(0, -.012, 0); G.push(tag(juice, 2), tube([[-.012, -.05, 0], [.012, .075, 0], [.028, .140, 0], [.062, .163, 0], [.106, .132, 0]], .0062, false, 3, 24)); const sl = new THREE.CylinderGeometry(.034, .034, .008, 18); sl.rotateX(PI / 2); sl.translate(-.038, .062, 0); G.push(tag(sl, 4));
  const own = { uCq: { value: new THREE.Vector4(0, 0, 0, 1) }, uCp: { value: new THREE.Vector3() } }, drink = new THREE.Mesh(join(G), new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...uni, ...own }, side: THREE.DoubleSide })), shell = new THREE.CylinderGeometry(.043, .036, .125, 20, 1, true); tag(shell, 0); const glass = new THREE.Mesh(shell, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: GFS, uniforms: { ...light, ...own }, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); drink.renderOrder = 11; glass.renderOrder = 63;
  const group = new THREE.Group(); group.add(chair, drink, glass); for (const o of group.children) o.frustumCulled = false; group.visible = false;
  const C = { p: [0, 0, 0], q: VIEW, a: 0, va: 0, t: 0, goal: [0, 0, 0], held: false, cup: null, seen: false };
  return { group, C, uni,
    /** a point of the chair in the world */
    at: p => add(C.p, qr(C.q, p)), turn: q => qm(C.q, q), middle: () => add(C.p, qr(C.q, [-.06, .13, 0])),
    /** it floats: a slow swing round its place; kick turns it */
    step(dt) { C.t += dt; C.va += (-C.a * .55 - C.va * .42) * dt; C.a += C.va * dt; const w = C.calm ? 0 : 1, a = C.a + w * .035 * sin(C.t * .47); C.p = [C.goal[0] + w * .02 * sin(C.t * .31), C.goal[1] + w * .035 * sin(C.t * .62), 0]; C.z = a; C.q = qm(qa([0, 0, 1], a), VIEW); },
    kick(w) { C.va += w; },
    /** hand: {p, q} of the glass in the world, or null: it hangs in the air beside the chair */
    show(rods, cup) { uni.uCq.value.set(...C.q); uni.uCp.value.set(...C.p); for (let i = 0; i < 9; i++) { const c = rods?.[i]; if (c) { uni.uCap.value[i * 2].set(...c[0], c[2]); uni.uCap.value[i * 2 + 1].set(...c[1], c[2]); } else { uni.uCap.value[i * 2].w = 0; } } const g = cup || { p: this.at([.18, .20, HALF + .12]), q: qm(C.q, qa([0, 0, 1], .25)) }; own.uCq.value.set(...g.q); own.uCp.value.set(...g.p); },
    dispose() { for (const o of group.children) { o.geometry.dispose(); o.material.dispose(); } } };
}

/* ---- the role ---- */
const body = lean => mq([0, 0, 1], [sin(lean * R), cos(lean * R), 0], [-cos(lean * R), sin(lean * R), 0]);           // his neutral body, leaning back in the chair
const hips = m => m.b.at(0, [0, -.035, 0]);
/** sip, up: 0..1 how far the glass is at the straw or lifted; bob: the foot; doze 0..1 */
export function lounge(m, K, sip, up, doze, t) {
  const b = m.b, rest = m.loc([.24, 1.24, .27]), low = m.loc([.17, 1.13, .25]), mouth = sub(m.loc([.070, 1.612, .085]), qr(K.C.q, [.085, .150, -.01])), high = m.loc([.33, 1.66, .30]), k = soft(sip), u = soft(up), g = rest.map((v, i) => mix(mix(mix(v, low[i], doze), mouth[i], k), high[i], u)), bob = (1 - doze) * (.5 + .5 * sin(t * .5)) * sin(t * 4.4), br = sin(t * 1.5) * doze;
  const q0 = nrm(m.inBody(qr(K.C.q, [-1, .15, -.25]))), q1 = nrm(m.inBody(qr(K.C.q, [-.25, 0, 1])));
  return m.S({ R: [...reach(b, 'R', m.loc([-.085, 1.69, -.215]), [1, .85, .25]), [-.8, .5, -.2], [0, 0, -1]], L: [...reach(b, 'L', g, [1, -.9, -.15]), [q0[0] * b.side.L, q0[1], q0[2]], [q1[0] * b.side.L, q1[1], q1[2]]],
    r: [[.03, -.765, .645], 22, 26, .05], l: [[-.16, .06 + .015 * bob, 1], 92 + 3 * bob, 14 + 24 * bob, .55], sp: [12, 0, 0], hd: [mix(mix(2, 10, k), 15, doze) + 2 * br, mix(-6 * sin(t * .37), -14, doze) * (1 - k), mix(3 * sin(t * .8), 11, doze)] });
}
export const LOUNGE = {
  start(m, o, p) { if (!m.chair) return false; p.pt = 0; p.ph = 'come'; p.next = 3.5; p.awake = 0; },
  run(m, p, dt) {
    const K = m.chair, b = m.b; let t = p.pt += dt; if (!K) { m.after('drift'); return null; } const up = K.at([-.12, .62, 0]);
    if (p.ph === 'come') { const d = sub(up, m.c), l = hypot(d[0], d[1]); m.goal = up; if (l > .5 && t < 8) { const s = min(2.4, l * 1.8 + .2) * soft(t / .5 + .15) / l; for (let i = 0; i < 2; i++) b.acc[i] += clamp((d[i] * s - m.v[i]) * 4, -9, 9); b.tone = 1.9; const a = m.t * 6.2; return { want: m.S(stroke(a, 1)), face: m.along([0, -.62, .72], 14 * sin(a)), kf: 16, hand: [1, 1] }; } p.ph = 'sit'; t = p.pt = 0; m.from = m.cur; m.fade = 0; p.h0 = hips(m); }
    // the hips go to their place, everything else follows
    const k = p.ph === 'sit' ? soft(t / 1.25) : 1, h = hips(m), seat = K.at([0, mix(.34, 0, soft((t - .55) / .7)) * (p.ph === 'sit' ? 1 : 0), 0]), to = p.ph === 'sit' ? seat.map((v, i) => mix(p.h0[i], v, k)) : seat, c = to.map((v, i) => v + m.c[i] - h[i]), z = 2 * Math.sqrt(120); p.k = .3; for (let i = 0; i < 3; i++) b.acc[i] += clamp((c[i] - m.c[i]) * 120 - m.v[i] * z, -60, 60); b.tone = 1.7; m.lying = p.ph !== 'sit' || t > .5;
    if (p.ph === 'sit' && t > 1.5) { p.ph = 'lie'; t = p.pt = 0; } if (p.ph === 'lie') { p.next -= dt; p.awake += dt; }
    const ptr = m.ptr.seen ? sub(m.ptr.p, m.c) : [9, 9], near = hypot(ptr[0], ptr[1]) < 2.3; if (p.ph === 'lie' && near && !p.near && !m.still) { if (!(p.cool > 0) && p.act !== 'sip') { p.act = 'up'; p.at = 0; p.cool = 7; } p.awake = 0; if (p.act === 'doze') { p.act = 'wake'; p.at = 0; } } p.near = near; p.cool = (p.cool || 0) - dt;
    if (p.ph === 'lie' && !p.act && p.next < 0 && !m.still) { p.act = p.awake > 32 ? 'doze' : 'sip'; p.at = 0; if (p.act === 'doze') { p.awake = 0; p.len = 9 + 7 * Math.random(); } } let sip = 0, lift = 0, doze = 0; if (p.act) { const s = p.at += dt, D = { sip: 3.6, up: 2.4, doze: p.len, wake: 1.4 }[p.act]; if (p.act === 'sip') sip = bell(s, .1, 3.5, .7); if (p.act === 'up') lift = bell(s, 0, 2.3, .35); if (p.act === 'doze') doze = soft(s / 2.5) * (1 - soft((s - D + .5) / .5)); if (p.act === 'wake') lift = 0; if (s > D) { p.act = null; p.next = 5 + 6 * Math.random(); } }
    b.tone = mix(1.7, 1.1, doze); m.cupOn = p.ph === 'lie' || t > .9; return { want: lounge(m, K, sip, lift, doze, m.still ? 0 : m.t), face: K.turn(body(LEAN)), kf: p.ph === 'sit' ? 30 : 110, hand: [2, 1], eye: doze > .1 || sip > .3 ? null : lift > .2 ? 'ptr' : near ? 'ptr' : null };
  }
};
/** where the glass is while he holds it */
export function cup(m, K) { const p = m.b.at(P.haL, [0, .062, -.040]), s = m.loc([0, 1.62, .10]), d = sub(s, p), l = hypot(...d); const q = qm(K.C.q, qa([0, 0, 1], l < .33 ? -.18 : -.05)); return { p, q }; }
