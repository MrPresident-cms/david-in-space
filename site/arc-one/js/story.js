// "The simple story": an animated picture book for a child of about 7 to 11.
// openStory(container, { onClose, reduced }) -> { close() }
// Everything is drawn here with Canvas 2D: cut-paper shapes, brush dabs and spatter shading, made once
// into sprites and then moved. Each scene is a pure function of its own time, so any frame can be redrawn.
import { C, sphere } from './model.js';

// ---------- facts ----------
// The words about the plan are typed by hand, because they must be the same as the recorded voice. Numbers: review/DECISIONS.md.
const ONE_IN = 4 * C.AU ** 2 / C.earth.R ** 2;                       // Earth's share of sunlight: 1 part in 2.2 billion
const MERCURY = sphere().mercuries;                                  // 0.58 of the planet
const SIDE = 205;                                                    // m: one collector
export const STORY_FACTS = { oneIn: ONE_IN, mercuries: MERCURY, pitches: SIDE / 105, messageSeconds: 1.5e9 / C.c };

const PART = ['Part 1: the idea', 'Part 2: our plan'];
export const SCENES = [
  { part: 0, dur: 7, still: 5, text: 'The Sun shines all the time. Its light flies out in every direction.', note: 'Not to scale' },
  { part: 0, dur: 8, still: 6, text: 'Earth is small and far away. Out of every two billion bits of sunlight, it catches about one.', note: 'Not to scale', more: 'the real Earth would be too small to see here' },
  { part: 0, dur: 11.4, still: 9.2, text: 'That light is energy we could use. What if one giant shell caught it all? It would crack, and nothing would hold it in place.', note: 'Not to scale' },
  { part: 0, dur: 9.6, still: 7, text: 'So picture a swarm: lots of thin sheets that catch sunlight, each circling the Sun. We call them collectors. Together they are a Dyson swarm.', note: 'Not to scale', more: 'the collectors are drawn much too big' },
  { part: 1, dur: 10.6, still: 4.9, text: 'Here is our plan. It is called Arc One, and nothing is built yet. A factory folds up one collector, and a rocket carries it to space.', note: 'Not to scale' },
  { part: 1, dur: 11.6, still: 8.7, text: 'Up there the lid opens. The rocket flies once round the Earth. Then it pushes again, throws the folded package far away, and lets go.', note: 'Not to scale' },
  { part: 1, dur: 10.6, still: 9, text: 'When it is as far away as the Moon, the big sheet opens, almost as long as two football pitches. It must work at the first try.', note: 'Only the pitches are to scale' },
  { part: 1, dur: 11.4, still: 8.3, text: 'Little electric engines brake it softly. After about six weeks it is at its place: 1.5 million kilometres away, between us and the Sun.', note: 'Not to scale' },
  { part: 1, dur: 9.6, still: 8.4, text: 'Collectors turn sunlight into beams of light. A station near Earth sends the power down to a field, and lamps come on.', note: 'Not to scale', more: 'and real beams cannot be seen' },
  { part: 1, dur: 10, still: 6.6, text: 'Nobody is on board. Robots change worn parts. David, who started this, watches from Earth. A message takes five seconds each way.', note: 'Not to scale', more: 'the robot is really 1.5 million kilometres away' },
  { part: 1, dur: 10.4, still: 10, text: 'First we test one. Then 24 could power a small town. About 5,000 could make less than one part in a thousand of the world\u2019s electricity.', note: 'Not to scale. Only ideas, nothing is agreed' },
  { part: 1, dur: 9, still: 7, text: 'That is only a tiny start. A full swarm, called a Dyson sphere, would use up more than half of a planet like Mercury.', note: 'Not to scale' },
];

// ---------- small maths ----------
const TAU = Math.PI * 2, { sin, cos, abs, min, max, floor, sqrt, hypot, atan2 } = Math;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const mix = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ease = x => x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2;
const out = x => 1 - (1 - x) ** 3;
const pop = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
const E = (t, a, b) => ease(seg(t, a, b));
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s); };
const wave = (x, s = 0) => { const i = floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(hash(i + s * 57), hash(i + 1 + s * 57), u) * 2 - 1; };
const lerpM = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

const INK = '#14123a', PAPER = '#ffdf94', CREAM = '#fff0cf', CORAL = '#f2664a', GOLD = '#ffc24a', LILAC = '#b7a4ff';

// ---------- drawing helpers ----------
let Q = 2;                                                            // sprite pixels per CSS pixel
function sprite(w, h, draw, q = Q) {
  const c = document.createElement('canvas'); c.width = max(1, Math.ceil(w * q)); c.height = max(1, Math.ceil(h * q));
  const g = c.getContext('2d'); g.scale(q, q); draw(g, w, h); return { c, w, h };
}
function put(g, s, x, y, k = 1, rot = 0, a = 1, ky = k) {
  if (a <= .004) return; const old = g.globalAlpha; g.globalAlpha = old * a;
  if (rot) { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(s.c, -s.w * k / 2, -s.h * ky / 2, s.w * k, s.h * ky); g.restore(); }
  else g.drawImage(s.c, x - s.w * k / 2, y - s.h * ky / 2, s.w * k, s.h * ky);
  g.globalAlpha = old;
}
// Polygon with the slightly uneven edge of something cut out by hand.
function cut(pts, wob = 1, seed = 1, close = true) {
  const p = new Path2D(), r = rng(seed); let first = true;
  const n = close ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i], [X, Y] = pts[(i + 1) % pts.length], d = hypot(X - x, Y - y), k = max(1, Math.round(d / 13));
    for (let j = 0; j < k; j++) { const f = j / k, o = (r() - .5) * 2 * wob * (j ? 1 : .4), px = mix(x, X, f) - (Y - y) / (d || 1) * o, py = mix(y, Y, f) + (X - x) / (d || 1) * o;
      first ? p.moveTo(px, py) : p.lineTo(px, py); first = false; }
  }
  if (close) p.closePath(); else p.lineTo(...pts[pts.length - 1]);
  return p;
}
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
function ring(x, y, r, wob = 0, seed = 1, ry = r) {
  const p = [], n = max(20, floor(r / 3)); for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 + wob * wave(i * .5, seed); p.push([x + cos(a) * r * k, y + sin(a) * ry * k]); }
  const q = new Path2D(); p.forEach((v, i) => i ? q.lineTo(...v) : q.moveTo(...v)); q.closePath(); return q;
}
// Spatter: dots that get denser along (dx, dy), the way a toothbrush and stencil shade a page.
function spatter(g, b, color, dx, dy, dens = .1, size = 1.1, pow = 1.8, seed = 3) {
  const [x, y, w, h] = b, n = min(26000, w * h * dens) | 0, r = rng(seed), L = abs(dx) + abs(dy) || 1;
  g.fillStyle = color;
  for (let i = 0; i < n; i++) { const u = r(), v = r(); let k = ((dx > 0 ? u : 1 - u) * abs(dx) + (dy > 0 ? v : 1 - v) * abs(dy)) / L;
    if (r() < k ** pow) { const s = size * (.4 + r() * r() * 1.8); g.fillRect(x + u * w, y + v * h, s, s); } }
}
function bristle(g, b, color, ang, n, alpha = .1, seed = 5, wid = 3) {
  const [x, y, w, h] = b, r = rng(seed), L = hypot(w, h); g.save(); g.strokeStyle = color; g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const px = x + r() * w, py = y + r() * h, l = L * (.06 + r() * .3), a = ang + (r() - .5) * .16;
    g.globalAlpha = alpha * (.3 + r()); g.lineWidth = wid * (.3 + r()); g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + cos(a) * l * .5 + (r() - .5) * 4, py + sin(a) * l * .5, px + cos(a) * l, py + sin(a) * l); g.stroke(); }
  g.restore();
}
// One painted piece of paper: flat colour, brush marks, spatter shadow on one side and a light on the other.
function piece(g, path, b, fill, o = {}) {
  g.save(); g.fillStyle = fill; g.fill(path); g.clip(path);
  if (o.brush !== 0) bristle(g, b, o.light || '#fff', o.ang ?? .1, o.brush || 24, .07, 7, o.wid || 4);
  if (o.shade) spatter(g, b, o.shade, ...(o.dir || [1, .5]), o.dens ?? .22, o.size || 1.1, o.pow || 1.9, o.seed || 3);
  if (o.light) spatter(g, b, o.light, -(o.dir?.[0] ?? 1), -(o.dir?.[1] ?? .5), (o.dens ?? .22) * .5, o.size || 1.1, 3.2, 9);
  if (o.inside) o.inside(g);
  g.restore();
}
function line(g, pts, color, w, a = 1) { g.save(); g.globalAlpha *= a; g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.restore(); }
function disc(g, x, y, r, color) { g.fillStyle = color; g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); g.fill(); }
// Two-bone arm. Returns the elbow.
function arm(g, x0, y0, x1, y1, l, bend, w, col, joint) {
  let dx = x1 - x0, dy = y1 - y0, d = min(hypot(dx, dy), l * 1.98), a = atan2(dy, dx), k = Math.acos(clamp(d / (2 * l), -1, 1)) * bend;
  const ex = x0 + cos(a + k) * l, ey = y0 + sin(a + k) * l, tx = x0 + cos(a) * d, ty = y0 + sin(a) * d;
  line(g, [[x0, y0], [ex, ey], [tx, ty]], INK, w * 1.7); line(g, [[x0, y0], [ex, ey]], col, w); line(g, [[ex, ey], [tx, ty]], col, w * .82);
  for (const [x, y, r] of [[x0, y0, 1.15], [ex, ey, 1], [tx, ty, .8]]) { disc(g, x, y, w * r, INK); disc(g, x, y, w * r * .62, joint); }
  return [tx, ty, atan2(ty - ey, tx - ex)];
}

// ---------- sprites that do not depend on the window ----------
function makeCommon() {
  const A = {};
  const dab = color => sprite(96, 26, g => { const r = rng(color.length + color.charCodeAt(2) * 7); g.strokeStyle = color; g.lineCap = 'round';
    for (let i = 0; i < 15; i++) { const y = 13 + (i - 7) * 1.35, s = 1 - abs(i - 7) / 9; g.globalAlpha = .5 + r() * .5; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(8 + (1 - s) * 26 + r() * 8, y); g.quadraticCurveTo(48, y - 3 + r() * 2, 90 - (1 - s) * 34 - r() * 14, y); g.stroke(); } }, 1);
  A.dabs = ['#fff6cf', '#ffe488', '#ffc845', '#ffa22f', '#f5772c', '#dd4a2c'].map(dab);
  A.ion = dab('#b9a8ff'); A.pink = dab('#ff9fb0'); A.aqua = dab('#9ff0e0');
  A.glow = sprite(256, 256, g => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, 'rgba(255,206,104,.95)'], [.2, 'rgba(255,158,62,.66)'], [.42, 'rgba(240,92,64,.32)'], [.7, 'rgba(200,58,100,.1)'], [1, 'rgba(170,40,110,0)']].forEach(s => q.addColorStop(...s)); g.fillStyle = q; g.fillRect(0, 0, 256, 256); }, 1);
  const soft = rgb => sprite(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, `rgba(${rgb},.95)`); q.addColorStop(.25, `rgba(${rgb},.45)`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }, 1);
  A.warm = soft('255,190,84'); A.cool = soft('176,160,255'); A.sea = soft('130,240,220'); A.rose = soft('255,120,140');
  A.streaks = [1, 2].map(k => sprite(900, 900, g => { const r = rng(40 + k); g.translate(450, 450);
    for (let i = 0; i < 96; i++) { const a = r() * TAU, L = 190 + r() * r() * 250, w = .006 + r() * .022, q = g.createRadialGradient(0, 0, 90, 0, 0, L); q.addColorStop(0, `rgba(255,${150 + r() * 70 | 0},80,${.1 + r() * .26})`); q.addColorStop(1, 'rgba(240,90,70,0)');
      g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.lineTo(cos(a - w) * L, sin(a - w) * L); g.lineTo(cos(a + w) * L, sin(a + w) * L); g.fill(); } }, 1));
  A.sun = sprite(620, 620, g => { const R = 300, c = 310, p = ring(c, c, R, .006, 4), q = g.createRadialGradient(c - 30, c - 40, 20, c, c, R);
    [[0, '#fff0b0'], [.35, '#ffd460'], [.7, '#ffa535'], [.92, '#f3742c'], [1, '#d9472c']].forEach(s => q.addColorStop(...s)); g.save(); g.fillStyle = q; g.fill(p); g.clip(p);
    const r = rng(8); for (let i = 0; i < 15000; i++) { const a = r() * TAU, d = sqrt(r()), k = d ** 5; if (r() < k) { g.fillStyle = r() < .5 ? 'rgba(196,52,44,.55)' : 'rgba(240,110,40,.6)'; const s = 1 + r() * 2.6; g.fillRect(c + cos(a) * d * R, c + sin(a) * d * R, s, s); } } g.restore(); }, 1);

  // Earth, from rough longitude and latitude outlines, seen from above north Africa.
  const LAND = [
    [[-6,35],[10,37],[11,33],[20,31],[32,31],[35,27],[39,16],[43,11.5],[51,12],[48,5],[41,-3],[39,-10],[40,-16],[35,-24],[31,-30],[26,-34],[18,-34],[15,-27],[12,-17],[13,-8],[9,-1],[9,4],[4,6],[-4,5],[-9,5],[-14,10],[-17,15],[-16,21],[-12,28]],
    [[44,-16],[50,-15],[47,-25],[44,-22]],
    [[-9,37],[-9,43],[-1,43.5],[-4,48],[3,51],[9,54],[14,54],[20,55],[23,58],[30,60],[40,66],[60,69],[80,72],[95,60],[95,40],[88,22],[80,14],[77,8],[73,18],[67,24],[57,26],[50,30],[55,25],[59,22],[52,16],[44,13],[39,21],[35,28],[35,33],[36,37],[27,37],[26,40],[23,37],[19,41],[14,45],[18,40],[16,38],[12,43],[8,44],[3,42],[0,39],[-5,36]],
    [[5,59],[7,58],[11,59],[13,56],[16,57],[19,61],[22,65],[25,65],[29,70],[22,70],[14,67],[5,62]],
    [[-5,50],[1,51],[0,53],[-2,56],[-5,58],[-5,54]], [[-24,64],[-14,65],[-18,67]],
    [[-45,60],[-22,70],[-20,80],[-60,80],[-55,70]], [[-35,-7],[-39,-15],[-48,-27],[-58,-38],[-70,-20],[-60,5],[-50,0]]];
  const proj = ([lo, la]) => { lo = (lo - 16) * TAU / 360; la *= TAU / 360; const f = 24 * TAU / 360, x = cos(la) * sin(lo), y = cos(f) * sin(la) - sin(f) * cos(la) * cos(lo), z = sin(f) * sin(la) + cos(f) * cos(la) * cos(lo), d = hypot(x, y); return z < 0 ? [x / d, -y / d] : [x, -y]; };
  const ER = 440; A.ER = ER;
  A.earth = sprite(900, 900, g => { const c = 450, disk = ring(c, c, ER, .0015, 6), q = g.createRadialGradient(c - 120, c - 130, 40, c, c, ER); q.addColorStop(0, '#3fa9c9'); q.addColorStop(.6, '#1d7aa6'); q.addColorStop(1, '#125080');
    g.save(); g.fillStyle = q; g.fill(disk); g.clip(disk); bristle(g, [10, 10, 880, 880], '#a7ecf0', .08, 150, .1, 21, 9); bristle(g, [10, 10, 880, 880], '#0c3c70', .02, 90, .1, 22, 10);
    LAND.forEach((L, i) => { const p = cut(L.map(v => { const [x, y] = proj(v); return [c + x * ER, c + y * ER]; }), 4, 60 + i);
      g.save(); g.translate(4, 6); g.fillStyle = 'rgba(8,40,80,.4)'; g.fill(p); g.restore();
      g.save(); g.fillStyle = '#7fae5d'; g.fill(p); g.clip(p); bristle(g, [0, 0, 900, 900], '#c9d885', .5, 90, .16, 30 + i, 10); spatter(g, [0, 0, 900, 900], '#3f7d50', .3, 1, .05, 3, 1.2, 31);
      if (i === 0 || i === 2) { g.globalAlpha = .75; const [sx, sy] = proj([14, 24]), s = ring(c + sx * ER, c + sy * ER, 172, .08, 5, 48); g.fillStyle = '#e8bd72'; g.fill(s); g.globalAlpha = .6; spatter(g, [c - 200, c - 120, 480, 200], '#f7dd9d', 0, -1, .06, 3, 1, 8); }
      g.restore(); });
    g.globalAlpha = .9; g.fillStyle = '#eef6f7'; g.fill(ring(c, c - ER * .985, 150, .08, 9, 44)); g.restore(); }, 1);
  A.clouds = sprite(900, 900, g => { const c = 450, r = rng(77); g.beginPath(); g.arc(c, c, ER, 0, TAU); g.clip();
    for (let i = 0; i < 17; i++) { const x = 60 + r() * 780, y = 80 + r() * 740, w = 60 + r() * 130; for (let j = 0; j < 26; j++) { g.globalAlpha = .1 + r() * .3; g.strokeStyle = '#fff8ea'; g.lineWidth = 3 + r() * 11; g.lineCap = 'round'; const yy = y + (r() - .5) * 34, xx = x + (r() - .5) * w, l = w * (.2 + r() * .6); g.beginPath(); g.moveTo(xx, yy); g.quadraticCurveTo(xx + l / 2, yy - 10, xx + l, yy + 3); g.stroke(); } } }, 1);
  // Night side, dark on +x; turned at draw time to face away from the Sun.
  A.night = sprite(900, 900, g => { const c = 450; g.save(); g.beginPath(); g.arc(c, c, ER + 2, 0, TAU); g.clip(); const q = g.createRadialGradient(c - 330, c, 200, c - 260, c, 760); q.addColorStop(0, 'rgba(18,14,60,0)'); q.addColorStop(.5, 'rgba(18,14,60,.16)'); q.addColorStop(.75, 'rgba(16,12,54,.72)'); q.addColorStop(1, 'rgba(14,10,48,.9)'); g.fillStyle = q; g.fillRect(0, 0, 900, 900);
    spatter(g, [c, 0, 450, 900], 'rgba(16,12,56,.75)', 1, 0, .06, 3.4, 1.2, 14); g.restore(); }, 1);

  A.mercury = sprite(420, 420, g => { const R = 200, c = 210, p = ring(c, c, R, .004, 8); piece(g, p, [10, 10, 400, 400], '#a99a95', { shade: '#4b3b58', light: '#f3dcc0', dir: [1, .6], brush: 90, dens: .22, size: 1.2, wid: 10, inside: g => { const r = rng(19);
    for (let i = 0; i < 34; i++) { const a = r() * TAU, d = sqrt(r()) * .92, x = c + cos(a) * d * R, y = c + sin(a) * d * R, s = (6 + r() * r() * 34) * (1 - d * .35); g.fillStyle = 'rgba(70,52,82,.5)'; g.fill(ring(x, y, s, .05, i, s * .86)); g.fillStyle = 'rgba(238,214,190,.4)'; g.fill(ring(x + s * .16, y + s * .18, s * .74, .05, i + 9, s * .6)); } } }); }, 1.2);

  // Collector faces: Sun side is deep blue cells with gold lines, the back is silver tiles.
  const face = (base, l1, l2, seed, back) => sprite(400, 400, g => { piece(g, cut(box(3, 3, 394, 394), .8, seed), [0, 0, 400, 400], base, { shade: l2, light: l1, dir: [.7, 1], brush: 110, dens: .12, size: 2, wid: 12, ang: .7, inside: g => { const r = rng(seed);
      for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) if (r() < .42) { g.globalAlpha = .05 + r() * .16; g.fillStyle = r() < .6 ? l1 : l2; g.fillRect(i * 20 + 1, j * 20 + 1, 18, 18); }
      g.globalAlpha = back ? .3 : .36; g.strokeStyle = back ? '#6d63a0' : '#7fa4f0'; g.lineWidth = .8; g.beginPath(); for (let i = 1; i < 20; i++) { g.moveTo(i * 20, 0); g.lineTo(i * 20, 400); g.moveTo(0, i * 20); g.lineTo(400, i * 20); } g.stroke();
      g.globalAlpha = .9; g.strokeStyle = back ? '#8d83bd' : '#ffcf6b'; g.lineWidth = 2; g.beginPath(); for (const i of [80, 160, 240, 320]) { g.moveTo(i, 0); g.lineTo(i, 400); } g.stroke(); } });
    g.globalAlpha = 1; g.strokeStyle = back ? '#f0eaff' : '#ffd98a'; g.lineWidth = 4; g.strokeRect(4, 4, 392, 392); }, 1.5);
  A.front = face('#2a4fae', '#7eb0ff', '#141c5e', 71); A.back = face('#b9b4d6', '#ffffff', '#6a5e9c', 72, true);

  A.puffs = [0, 1, 2].map(k => sprite(160, 160, g => { const r = rng(90 + k), p = new Path2D(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, d = 34 + r() * 8; p.addPath(ring(80 + cos(a) * d, 80 + sin(a) * d * .9, 24 + r() * 14, .03, i)); } p.addPath(ring(80, 80, 44));
    piece(g, p, [0, 0, 160, 160], ['#ffe9cf', '#f9d3bd', '#e9c0c4'][k], { shade: '#a56a94', light: '#fffaf0', dir: [.4, 1], brush: 26, dens: .5, size: 1.6, wid: 9, pow: 2.2 }); }, 1.4));

  A.mist = [0, 1, 2].map(k => sprite(320, 220, g => { const r = rng(120 + k), col = ['#ffe9d2', '#f6cdc4', '#d9b4d6'][k], rgb = ['255,233,210', '246,205,196', '217,180,214'][k]; g.save(); g.translate(160, 110); g.scale(1, .66); const q = g.createRadialGradient(0, 0, 0, 0, 0, 150); q.addColorStop(0, `rgba(${rgb},1)`); q.addColorStop(.55, `rgba(${rgb},.86)`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(-160, -166, 320, 332); g.restore(); g.lineCap = 'round';
    for (let i = 0; i < 90; i++) { const a = r() * TAU, d = sqrt(r()) * .8, x = 160 + cos(a) * d * 120, y = 110 + sin(a) * d * 80, l = 14 + r() * 50; g.globalAlpha = .06 + r() * .16; g.strokeStyle = r() < .5 ? '#fffaf0' : r() < .5 ? '#c48db4' : col; g.lineWidth = 2 + r() * 8; g.beginPath(); g.moveTo(x - l / 2, y); g.quadraticCurveTo(x, y - 9, x + l / 2, y + 2); g.stroke(); } }, 1.5));
  A.robot = robotSprites(); A.adam = adamSprites();
  return A;
}

// The Steward: an open frame, gold blankets, two solar wings. A working machine with no cabin.
function robotSprites() {
  const o = {};
  o.body = sprite(150, 190, g => {
    for (const x of [26, 124]) line(g, [[x, 18], [x, 172]], INK, 9); for (const y of [18, 70, 122, 172]) line(g, [[26, y], [124, y]], INK, 9);
    piece(g, cut(box(32, 24, 86, 42), 1, 3), [32, 24, 86, 42], '#f0b545', { shade: '#a8552c', light: '#ffe9a0', dir: [1, .6], brush: 30, ang: .4 });
    piece(g, cut(box(32, 76, 86, 42), 1, 4), [32, 76, 86, 42], '#f3ecdf', { shade: '#8e7fae', light: '#fff', dir: [1, .6], brush: 20 });
    piece(g, cut(box(32, 128, 86, 40), 1, 5), [32, 128, 86, 40], '#e79a3c', { shade: '#98452a', light: '#ffe39a', dir: [1, .6], brush: 30, ang: -.4 });
    for (const [a, b] of [[[34, 26], [54, 64]], [[54, 26], [76, 64]], [[80, 26], [98, 62]], [[36, 132], [60, 166]], [[66, 130], [92, 166]], [[96, 132], [114, 160]]]) line(g, [a, b], '#fff3c4', 1.3, .7);
    for (let i = 0; i < 3; i++) { piece(g, cut(box(38 + i * 27, 84, 21, 26), .6, i + 8), [38 + i * 27, 84, 21, 26], ['#3d6fc2', CORAL, '#57a68c'][i], { shade: INK, light: '#fff', brush: 6, dens: .3 }); line(g, [[43 + i * 27, 90], [54 + i * 27, 90]], CREAM, 2); }
    for (const x of [26, 124]) line(g, [[x, 18], [x, 172]], '#e9e2ee', 4.5); for (const y of [18, 70, 122, 172]) line(g, [[26, y], [124, y]], '#d9d0e4', 4.5);
    for (const [x, y] of [[26, 18], [124, 18], [26, 172], [124, 172]]) { disc(g, x, y, 8, INK); disc(g, x, y, 4.6, CORAL); }
  }, 1.6);
  o.wing = sprite(150, 62, g => { line(g, [[0, 31], [26, 31]], INK, 8); line(g, [[0, 31], [26, 31]], '#d9d0e4', 4); piece(g, cut(box(22, 6, 124, 50), .8, 6), [22, 6, 124, 50], '#2f55b4', { shade: '#141a58', light: '#8fbcff', dir: [1, .7], brush: 30 }); for (let i = 0; i < 6; i++) line(g, [[22 + i * 24.8, 6], [22 + i * 24.8, 56]], '#ffcf6b', 1.5, .9); line(g, [[22, 31], [146, 31]], '#7fa4f0', 1, .6); g.strokeStyle = '#ffd98a'; g.lineWidth = 2.4; g.strokeRect(22, 6, 124, 50); }, 1.6);
  o.head = sprite(74, 48, g => { piece(g, cut([[8, 10], [62, 7], [67, 38], [10, 41]], .8, 7), [6, 6, 62, 36], '#f4eee2', { shade: '#8478a8', light: '#fff', brush: 14 }); line(g, [[11, 36], [66, 34]], CORAL, 4);
    for (const x of [25, 49]) { disc(g, x, 22, 10.5, INK); disc(g, x, 22, 7.4, '#2c5a9c'); disc(g, x, 22, 4.2, '#0f1238'); disc(g, x - 2.6, 19.4, 2.3, '#e9fbff'); } }, 2);
  return o;
}
function adamSprites() {
  const o = {};
  o.head = sprite(90, 96, g => {
    piece(g, cut([[34, 60], [52, 60], [54, 90], [32, 90]], .5, 2), [30, 58, 26, 34], '#c98a66', { shade: '#8a4a48', brush: 6, dir: [-1, .5] });
    const f = new Path2D(); f.moveTo(28, 26); f.bezierCurveTo(30, 8, 64, 8, 68, 30); f.lineTo(69, 38); f.quadraticCurveTo(77, 45, 75, 48); f.quadraticCurveTo(72, 50, 69, 49); f.quadraticCurveTo(70, 62, 62, 68); f.quadraticCurveTo(46, 74, 34, 62); f.quadraticCurveTo(24, 48, 28, 26);
    piece(g, f, [20, 6, 60, 70], '#e2a87f', { shade: '#a8584e', light: '#ffe0bb', dir: [-1, .5], brush: 14, dens: .3, pow: 2.6 });
    g.save(); g.globalAlpha = .35; disc(g, 62, 53, 6, '#e2604a'); g.restore();
    const h = new Path2D(); h.moveTo(70, 30); h.bezierCurveTo(74, 8, 52, 0, 36, 5); h.bezierCurveTo(14, 10, 14, 40, 26, 58); h.quadraticCurveTo(36, 56, 36, 44); h.quadraticCurveTo(38, 32, 48, 30); h.quadraticCurveTo(62, 28, 70, 30);
    piece(g, h, [12, 0, 62, 60], '#3a2347', { shade: '#170c2c', light: '#a0628a', dir: [-1, 1], brush: 30, ang: .9, dens: .3 });
    g.lineCap = 'round'; line(g, [[45, 4], [37, 14], [35, 40]], '#ffdf94', 4); disc(g, 37, 44, 9, INK); disc(g, 37, 44, 5.8, CORAL); line(g, [[40, 51], [52, 61], [66, 60]], INK, 2.6); disc(g, 66, 60, 3, INK);
    line(g, [[60, 60], [64, 60.5], [68, 57]], '#8a3a40', 2); line(g, [[58, 33], [66, 32]], '#3a2347', 2.4);
  }, 2);
  o.body = sprite(120, 150, g => {
    const leg = new Path2D(); leg.moveTo(30, 92); leg.lineTo(70, 92); leg.quadraticCurveTo(100, 92, 98, 112); leg.lineTo(96, 138); leg.lineTo(78, 138); leg.lineTo(77, 116); leg.lineTo(34, 118); leg.closePath();
    piece(g, leg, [28, 90, 74, 50], '#27498f', { shade: '#141a50', light: '#7fa4f0', brush: 16, dir: [-.5, 1] }); piece(g, cut([[76, 136], [98, 136], [108, 146], [76, 147]], .5, 2), [76, 134, 34, 14], '#3a2347', { brush: 3 });
    const b = new Path2D(); b.moveTo(34, 14); b.quadraticCurveTo(50, 6, 62, 16); b.quadraticCurveTo(74, 48, 68, 104); b.lineTo(28, 106); b.quadraticCurveTo(18, 50, 34, 14);
    piece(g, b, [18, 6, 56, 102], '#3b6bc4', { shade: '#1a2566', light: '#a7c8ff', dir: [-1, .7], brush: 24, ang: 1.4, dens: .3 }); line(g, [[56, 16], [62, 60], [60, 100]], '#ffcf6b', 2.2); piece(g, cut(box(28, 98, 42, 8), .4, 3), [28, 98, 42, 8], '#1b2360', { brush: 0 });
    piece(g, cut([[34, 16], [50, 9], [62, 17], [50, 23]], .5, 4), [34, 8, 30, 16], '#f3ecdf', { brush: 4 });
  }, 2);
  return o;
}

// ---------- sprites that fit this window ----------
const hill = (x, W, H, k = 0) => H * (.83 - .028 * sin(x / W * 3.1 + 1.4 + k) - .012 * sin(x / W * 8.3 + k * 2));
function makeSets(W, H) {
  const B = {}, S = min(W, H), pk = clamp((W / H - .95) / .55), L = (a, b) => mix(a, b, pk);
  Object.assign(B, { W, H, S, pk, L });
  B.space = sprite(W * 1.12, H * 1.12, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, w * .35, h); [[0, '#0b0c30'], [.45, '#1b1650'], [.8, '#35205f'], [1, '#4d2562']].forEach(s => q.addColorStop(...s)); g.fillStyle = q; g.fillRect(0, 0, w, h);
    const r = rng(12); g.lineCap = 'round';
    for (let i = 0; i < 190; i++) { const x = r() * w * 1.2 - w * .1, y = r() * h * 1.2 - h * .1, l = (.1 + r() * .3) * w, a = -.35 + (r() - .5) * .35; g.globalAlpha = .02 + r() * .05; g.strokeStyle = ['#5a4ab0', '#7a3f86', '#122a68', '#0a0a2a', '#2f6a8c'][r() * 5 | 0]; g.lineWidth = 10 + r() * 46; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + sin(a) * l * .2 - 20, x + cos(a) * l, y + sin(a) * l); g.stroke(); }
    const n = w * h / 900; for (let i = 0; i < n; i++) { const s = .5 + r() ** 5 * 2.6; g.globalAlpha = .25 + r() * .7; g.fillStyle = ['#fff3d6', '#cfd6ff', '#ffd3b0', '#ffffff'][r() * 4 | 0]; g.beginPath(); g.arc(r() * w, r() * h, s * .62, 0, TAU); g.fill(); } });
  const r = rng(5); B.twinkles = Array.from({ length: 34 }, () => [r(), r() * .94, 1.6 + r() * 3.4, r() * TAU, .6 + r() * 1.4]);

  const ground = (g, x0, cols, seed) => { // rolling land from world x0 to x0 + W
    cols.forEach(([col, sh, li, dy, k], i) => { const pts = []; for (let x = -10; x <= W + 10; x += 10) pts.push([x, hill(x0 + x, W, H, k) + dy * H]); pts.push([W + 20, H + 20], [-20, H + 20]);
      const p = new Path2D(); pts.forEach((v, j) => j ? p.lineTo(...v) : p.moveTo(...v)); p.closePath(); piece(g, p, [0, H * .72, W, H * .3], col, { shade: sh, light: li, dir: [.1, 1], brush: 90, ang: .02, wid: 5, dens: .2, seed: seed + i, pow: 1.3 }); }); };

  // Launch coast
  const Ft = { x: L(W * .04, W * .1), w: L(W * .53, W * .33), h: H * .29, y: H * .83 }, Rk = { x: L(W * .8, W * .7), y: H * .83, h: H * .56 }; B.Ft = Ft; B.Rk = Rk;
  B.dawn = sprite(W, H, g => { const q = g.createLinearGradient(0, 0, 0, H * .86); [[0, '#241a58'], [.4, '#63306f'], [.72, '#d0565c'], [.93, '#ffb35c'], [1, '#ffd98c']].forEach(s => q.addColorStop(...s)); g.fillStyle = q; g.fillRect(0, 0, W, H); bristle(g, [0, 0, W, H * .85], '#ffcfa0', -.04, 170, .045, 33, 7); bristle(g, [0, 0, W, H * .6], '#1d1550', -.05, 90, .07, 34, 12); spatter(g, [0, 0, W, H * .4], 'rgba(255,240,214,.8)', 0, -1, .0035, 1.6, 1, 4);
    const rc = rng(61); for (const [cx, cy, cw, col, sh] of [[.52, .47, .3, '#e88a78', '#9a4a78'], [.12, .36, .26, '#a4557c', '#5a2f74'], [.95, .3, .3, '#8a4a80', '#4a2a6e'], [.4, .63, .42, '#ffb27a', '#d8685e']]) { const X = cx * W, Y = cy * H, w = max(cw * W, 150), pts = []; for (let i = 0; i <= 18; i++) { const f = i / 18; pts.push([X - w / 2 + f * w, Y - sin(f * Math.PI) * H * .035 * (.6 + rc() * .8)]); } for (let i = 18; i >= 0; i--) { const f = i / 18; pts.push([X - w / 2 + f * w, Y + sin(f * Math.PI) * H * .008]); } piece(g, cut(pts, 1.4, 9), [X - w / 2, Y - H * .06, w, H * .08], col, { shade: sh, light: '#ffe0b0', brush: 20, ang: 0, dir: [.1, 1], dens: .3 }); } }, min(Q, 1.5));
  B.coast = sprite(W, H, g => {
    piece(g, cut([[-20, H * .775], [W + 20, H * .775], [W + 20, H], [-20, H]], 1, 3), [0, H * .77, W, H * .12], '#a7506e', { shade: '#4a2a6a', light: '#ffd28a', dir: [0, 1], brush: 70, ang: 0, wid: 3 });
    ground(g, 0, [['#6b4a7c', '#33235c', '#ffb98a', .0, .6], ['#3e3a70', '#1a1848', '#c88aa0', .035, 0]], 40);
    const { x, w, h, y } = Ft, wall = 7;                                 // factory, front wall cut away
    for (let i = 0; i < 4; i++) piece(g, cut([[x + i * w / 4, y - h], [x + i * w / 4, y - h - H * .065], [x + (i + 1) * w / 4, y - h]], .8, 20 + i), [x + i * w / 4, y - h - H * .065, w / 4, H * .065], '#e8735a', { shade: '#8a2f50', light: '#ffc99a', brush: 12, dir: [1, .2] });
    piece(g, cut(box(x - wall, y - h - 4, w + wall * 2, h + 10), 1, 12), [x - wall, y - h - 4, w + wall * 2, h + 10], '#fbe6bd', { shade: '#b97a78', dir: [1, 1], brush: 30, dens: .15 });
    piece(g, cut(box(x, y - h + 4, w, h - 6), .7, 13), [x, y - h, w, h], '#2c4a78', { shade: '#141a4c', light: '#9ad0e0', dir: [.4, 1], brush: 40, dens: .15 });
    for (let i = 0; i < 3; i++) { const X = x + w * (.2 + i * .3); line(g, [[X, y - h + 6], [X, y - h + 18]], INK, 2.5); piece(g, cut([[X - 5, y - h + 17], [X + 5, y - h + 17], [X + 12, y - h + 26], [X - 12, y - h + 26]], .3, i), [X - 12, y - h + 16, 24, 11], GOLD, { brush: 3 }); }
    piece(g, cut(box(x + w * .06, y - h * .7, w * .88, 5), .4, 17), [x, y - h * .7, w, 6], '#f0b545', { brush: 2 });
    for (let i = 0; i < 7; i++) { if (i === 3) continue; const X = x + w * (.13 + i * .123), s = h * .062, Y = y - h * .7 - s; piece(g, cut([[X - s, Y - s * .5], [X - s * .5, Y - s], [X + s * .5, Y - s], [X + s, Y - s * .5], [X + s, Y + s], [X - s, Y + s]], .4, i), [X - s, Y - s, s * 2, s * 2], i % 2 ? '#f3b948' : '#e79a3c', { shade: '#8a3c30', light: '#fff0b0', brush: 5, dens: .4 }); for (const f of [-.25, .35]) line(g, [[X - s, Y + s * f], [X + s, Y + s * f]], '#2a4fae', 2.4); }
    g.save(); g.globalAlpha = .13; g.fillStyle = '#ffe9a0'; for (let i = 0; i < 3; i++) { const X = x + w * (.2 + i * .3); g.beginPath(); g.moveTo(X - 11, y - h + 27); g.lineTo(X + 11, y - h + 27); g.lineTo(X + w * .15, y - h * .27); g.lineTo(X - w * .15, y - h * .27); g.fill(); } g.restore();
    piece(g, cut(box(x + w * .07, y - h * .27, w * .86, h * .09), .6, 14), [x, y - h * .27, w, h * .1], '#f3e0d0', { shade: '#7b5386', brush: 12, dir: [0, 1], inside: g => { for (let i = -1; i < 26; i++) line(g, [[x + w * .07 + i * w * .036, y - h * .16], [x + w * .07 + (i + 1) * w * .036, y - h * .29]], CORAL, w * .011); } }); for (const f of [.12, .5, .86]) piece(g, cut(box(x + w * f, y - h * .18, 8, h * .16), .3, 15), [x + w * f, y - h * .18, 8, h * .16], '#8a6c9c', { brush: 3 });
    const tx = Rk.x + Rk.h * .13, tw = Rk.h * .075, ty = Rk.y - Rk.h * 1.03; // tower
    for (const X of [tx, tx + tw]) line(g, [[X, ty], [X, Rk.y]], '#2a1c50', 5); for (let i = 0; i < 9; i++) { const a = mix(ty, Rk.y, i / 9), b = mix(ty, Rk.y, (i + 1) / 9); line(g, [[tx, a], [tx + tw, a]], '#2a1c50', 3); line(g, i % 2 ? [[tx, a], [tx + tw, b]] : [[tx + tw, a], [tx, b]], '#4b3478', 2.4); }
    piece(g, cut([[Rk.x - Rk.h * .16, Rk.y - 6], [Rk.x + Rk.h * .25, Rk.y - 6], [Rk.x + Rk.h * .29, Rk.y + H * .05], [Rk.x - Rk.h * .2, Rk.y + H * .05]], .8, 16), [Rk.x - Rk.h * .2, Rk.y - 6, Rk.h * .5, H * .06], '#cdb3c6', { shade: '#6b4580', light: '#ffe5c0', brush: 14, dir: [.4, 1] });
    const rt = rng(31); for (let i = 0; i < 11; i++) { const X = [.005, .03, .055, .47, .5, .53, .555, .86, .9, .94, .98][i] * W + (L(0, 1) < .5 && i > 2 && i < 7 ? W * .1 : 0), Y = hill(X, W, H, 0) + H * (.045 + rt() * .012), z = H * (.05 + rt() * .055); line(g, [[X, Y], [X, Y - z * .5]], '#2a1c50', 3); piece(g, cut([[X, Y - z * 1.75], [X + z * .4, Y - z * .8], [X + z * .3, Y - z * .28], [X - z * .3, Y - z * .28], [X - z * .4, Y - z * .8]], 1.6, i + 4), [X - z * .5, Y - z * 1.8, z, z * 1.6], i % 2 ? '#2f6b6b' : '#3f7f6f', { shade: '#15204e', light: '#ffc98a', brush: 8, ang: 1.5, dir: [1, .4], dens: .4 }); }
    // rail from the factory to the tower, at nose height
    const ry = Rk.y - Rk.h * 1.02; B.railY = ry; line(g, [[x + w * .5, ry], [tx + tw, ry]], '#2a1c50', 6); line(g, [[x + w * .5, ry - 1], [tx + tw, ry - 1]], '#8b6bb0', 2); line(g, [[x + w * .5, ry], [x + w * .5, y - h]], '#2a1c50', 5); line(g, [[x + w * .5, ry + 18], [x + w * .5 + 18, ry]], '#2a1c50', 3);
  });

  // Rocket: our own shape. No windows, because nobody is inside.
  const rh = Rk.h, bw = rh * .15;
  B.booster = sprite(bw * 2.2, rh * .6, (g, w) => { const c = w / 2, h = rh * .56;
    for (const s of [-1, 1]) piece(g, cut([[c + s * bw * .46, h * .72], [c + s * bw * .98, h * .98], [c + s * bw * .94, h + 2], [c + s * bw * .4, h * .95]], .6, 5 + s), [0, h * .7, w, h * .32], CORAL, { shade: '#8a2a4a', light: '#ffc09a', brush: 8 });
    for (const f of [-.3, 0, .3]) piece(g, cut([[c + f * bw - 4, h - 2], [c + f * bw + 4, h - 2], [c + f * bw + 7, h + rh * .025], [c + f * bw - 7, h + rh * .025]], .2, 3), [c - bw, h, bw * 2, 14], '#3a2a5c', { brush: 0 });
    piece(g, cut(box(c - bw / 2, 0, bw, h), .6, 8), [c - bw / 2, 0, bw, h], '#efe6ea', { shade: '#7c6aa4', light: '#fff', dir: [1, .06], brush: 40, ang: 1.57, dens: .5 });
    piece(g, cut(box(c - bw / 2, h * .06, bw, h * .055), .3, 9), [c - bw / 2, h * .06, bw, h * .055], CORAL, { shade: '#8a2a4a', dir: [1, 0], brush: 4 }); piece(g, cut(box(c - bw / 2, h * .8, bw, h * .1), .3, 9), [c - bw / 2, h * .8, bw, h * .1], '#2c4a90', { shade: INK, dir: [1, 0], brush: 4 }); });
  B.ship = sprite(bw * 2, rh * .32, (g, w) => { const c = w / 2, h = rh * .27;
    for (const s of [-1, 1]) piece(g, cut([[c + s * bw * .46, h * .62], [c + s * bw * .84, h * .86], [c + s * bw * .8, h * .98], [c + s * bw * .44, h * .94]], .5, 5 + s), [0, h * .6, w, h * .4], CORAL, { shade: '#8a2a4a', light: '#ffc09a', brush: 6 });
    piece(g, cut([[c - bw * .26, h - 2], [c + bw * .26, h - 2], [c + bw * .34, h + rh * .03], [c - bw * .34, h + rh * .03]], .2, 3), [c - bw, h, bw * 2, 16], '#3a2a5c', { brush: 0 });
    piece(g, cut(box(c - bw / 2, 0, bw, h), .6, 18), [c - bw / 2, 0, bw, h], '#f6eee6', { shade: '#7c6aa4', light: '#fff', dir: [1, .06], brush: 30, ang: 1.57, dens: .5 });
    piece(g, cut(box(c - bw / 2, h * .3, bw, h * .1), .3, 9), [c - bw / 2, h * .3, bw, h * .1], GOLD, { shade: '#b0602c', dir: [1, 0], brush: 4 }); });
  B.nose = [-1, 1].map(s => sprite(bw * .5 + 2, rh * .19, (g, w) => { const h = rh * .18, x = s < 0 ? w : 0, p = new Path2D(); p.moveTo(x, 1); p.bezierCurveTo(x + s * bw * .3, h * .12, x + s * bw * .5, h * .5, x + s * bw * .5, h); p.lineTo(x, h); p.closePath();
    piece(g, p, [0, 0, w, h], s < 0 ? '#f6eee6' : '#d9cfe2', { shade: '#7c6aa4', light: '#fff', dir: [1, .1], brush: 12, ang: 1.57, dens: .5 }); g.save(); g.clip(p); g.fillStyle = CORAL; g.fillRect(0, 0, w, h * .3); spatter(g, [0, 0, w, h * .3], '#8a2a4a', 1, .2, .4, 1.2, 2); g.restore(); }));
  B.bundle = sprite(60, 60, g => { piece(g, cut([[14, 6], [46, 6], [54, 18], [54, 44], [46, 55], [14, 55], [6, 44], [6, 18]], .6, 5), [6, 6, 50, 50], '#f3b948', { shade: '#a4502c', light: '#fff0b0', dir: [1, .7], brush: 26, ang: .8, dens: .4 }); for (const y of [20, 31, 42]) line(g, [[7, y], [53, y + 1]], '#2a4fae', 4); for (const x of [18, 42]) line(g, [[x, 7], [x, 54]], CREAM, 1.6, .8); });

  // Night land: control room (world x 0..W) and field plus town (W..2W) share one skyline.
  const nightLand = [['#2b2a68', '#15133f', '#8a7ac8', -.03, 2.1], ['#23536b', '#10224f', '#8fd0b8', .012, .0], ['#1a3a58', '#0d1438', '#6fb0a0', .075, .9]];
  B.gnd = [0, 1].map(k => sprite(W, H, g => ground(g, k * W, nightLand, 60 + k * 5)));
  const Rm = { w: L(W * .84, min(W * .4, H * .82)), h: L(H * .33, H * .43) }; Rm.x = L(W * .08, W * .07); Rm.y = H * .93 - Rm.h; B.Rm = Rm;
  B.room = sprite(Rm.w + 60, Rm.h + 90, g => { g.translate(30, 60); const { w, h } = Rm;
    piece(g, cut([[-14, 0], [w * .1, -h * .13], [w * .9, -h * .13], [w + 14, 0]], 1, 3), [-14, -h * .13, w + 28, h * .13], '#d85c50', { shade: '#7a2450', light: '#ffbf9a', dir: [1, .8], brush: 26 });
    piece(g, cut(box(-9, -5, w + 18, h + 16), 1, 4), [-9, -5, w + 18, h + 16], '#f8dfae', { shade: '#a56a70', dir: [1, 1], brush: 30, dens: .15 });
    piece(g, cut(box(0, 4, w, h - 4), .7, 5), [0, 0, w, h], '#6b3a72', { shade: '#2c1650', light: '#ffb27c', dir: [-.4, .9], brush: 50, dens: .16, ang: 1.5 });
    piece(g, cut(box(0, h * .86, w, h * .14), .5, 6), [0, h * .86, w, h * .14], '#b9674e', { shade: '#5a2450', light: '#ffcf94', brush: 20, ang: 0, dir: [0, 1] });
    piece(g, cut(box(w * .52, h * .11, w * .43, h * .42), .6, 7), [w * .52, h * .11, w * .43, h * .42], '#f3e6cf', { brush: 6, shade: '#a4869c' });
    piece(g, cut([[w * .48, h * .66], [w * .95, h * .66], [w * .95, h * .73], [w * .5, h * .73]], .5, 8), [w * .48, h * .66, w * .48, h * .08], '#f0b545', { shade: '#a4502c', light: '#fff0b0', brush: 10, dir: [.3, 1] }); piece(g, cut(box(w * .56, h * .73, w * .34, h * .15), .5, 9), [w * .56, h * .73, w * .34, h * .15], '#a24a55', { shade: '#4a1c50', brush: 10 });
    piece(g, cut([[w * .035, h * .76], [w * .1, h * .76], [w * .092, h * .88], [w * .045, h * .88]], .4, 10), [w * .03, h * .75, w * .08, h * .14], '#e8735a', { shade: '#7a2450', brush: 5 }); for (let i = 0; i < 7; i++) { const a = -1.57 + (i - 3) * .32, l = h * (.17 + .05 * (i % 2)), x = w * .068, y = h * .76; const q = new Path2D(); q.moveTo(x, y); q.quadraticCurveTo(x + cos(a - .3) * l * .7, y + sin(a - .3) * l * .7, x + cos(a) * l, y + sin(a) * l); q.quadraticCurveTo(x + cos(a + .3) * l * .5, y + sin(a + .3) * l * .5, x, y); piece(g, q, [x - l, y - l, l * 2, l], i % 2 ? '#57a07c' : '#7fbf82', { shade: '#1f5560', brush: 4 }); } });
  B.dish = sprite(90, 80, g => { line(g, [[44, 78], [46, 48]], '#2a1c50', 7); line(g, [[44, 78], [46, 48]], '#cdb3d6', 3); const p = new Path2D(); p.moveTo(14, 44); p.quadraticCurveTo(34, 72, 72, 52); p.closePath(); g.save(); g.translate(0, 0); piece(g, p, [10, 36, 66, 34], '#f6eee6', { shade: '#7c6aa4', light: '#fff', brush: 10, dir: [1, 1] }); g.restore(); line(g, [[43, 50], [36, 20]], CREAM, 3); disc(g, 36, 18, 5.5, INK); disc(g, 36, 18, 3.6, CORAL); });

  // Field and town
  const Fd = { x: L(W * .03, W * .33), w: L(W * .42, W * .28) }, Tn = { x: L(W * .5, W * .665), w: L(W * .48, W * .315) }; B.Fd = Fd; B.Tn = Tn;
  const gy = x => hill(W + x, W, H, 0) + H * .035; B.gy = gy;
  B.windows = []; B.lamps = [];
  B.town = sprite(W, H, g => {
    const u = L(H * .031, H * .045), rr = rng(44); let x = Tn.x, i = 0; const cols = [['#b9506a', '#4a1c50'], ['#3f6f96', '#152450'], ['#d47a55', '#6a2450'], ['#5a4a94', '#1c1648'], ['#3f8a86', '#12344f'], ['#c9995a', '#6a3a50']];
    while (x < Tn.x + Tn.w - u * 2) { const w = u * (2 + rr() * 1.1), fl = 2 + (rr() * 2.4 | 0), h = u * (1.55 * fl + .5), y = gy(x + w / 2) + 6, [c1, c2] = cols[i % 6], top = i === 3;
      piece(g, cut(top ? [[x - 2, y - h], [x + w / 2, y - h - u * 3], [x + w + 2, y - h]] : [[x - 3, y - h + 1], [x + w * .5, y - h - u * (1 + rr() * .9)], [x + w + 3, y - h + 1]], .5, i), [x - 3, y - h - u * 3, w + 6, u * 3], '#2a1c50', { shade: '#0d0b30', light: '#b07ab0', brush: 8, dir: [1, .4] });
      piece(g, cut(box(x, y - h, w, h + 6), .6, 30 + i), [x, y - h, w, h + 6], c1, { shade: c2, light: '#ffd0a0', dir: [1, .6], brush: 16, ang: 1.5, dens: .3 });
      const nW = w > u * 2.6 ? 3 : 2; for (let f = 0; f < fl; f++) for (let k = 0; k < nW; k++) { if (f === fl - 1 && k === 0) { piece(g, cut(box(x + w * .14, y - u * 1.25, u * .6, u * 1.3), .3, i), [x, y - u * 1.3, u, u * 1.4], '#2a1440', { brush: 0 }); continue; }
        const X = x + w * (k + .5) / nW, Y = y - h + u * (1.0 + f * 1.5), s = u * .27; B.windows.push([X, Y, s, rr()]); g.fillStyle = '#1d1444'; g.fillRect(X - s, Y - s * 1.25, s * 2, s * 2.5); }
      x += w + u * (.12 + rr() * .3); i++; }
    const n = L(3, 5) | 0; for (let k = 0; k <= n; k++) { const X = Tn.x + (k + .15) / n * Tn.w * .98, Y = gy(X) + H * .055; line(g, [[X, Y], [X, Y - u * 1.9]], '#0d0b30', 3); line(g, [[X, Y - u * 1.9], [X + u * .4, Y - u * 2.1]], '#0d0b30', 2.6); B.lamps.push([X + u * .45, Y - u * 1.95, k / n]); }
    // receiving field: a mesh roof on posts, with sheep under it
    const m = 7, fx = f => Fd.x + f * Fd.w, fh = H * .052; for (let row = 0; row < 2; row++) { const o = row * H * .035, y = f => gy(fx(f)) + o - H * .012; for (let i = 0; i <= m; i++) line(g, [[fx(i / m), y(i / m) + 4], [fx(i / m), y(i / m) - fh]], '#0f1238', 2.6);
      const top = [], bot = []; for (let i = 0; i <= m; i++) { top.push([fx(i / m) + 7, y(i / m) - fh - 8]); bot.unshift([fx(i / m) - 5, y(i / m) - fh + 2]); } const p = cut([...top, ...bot], .4, 8 + row); piece(g, p, [Fd.x - 8, H * .7, Fd.w + 16, H * .13], '#79c7b2', { shade: '#205a72', light: '#eafff0', brush: 12, dir: [.6, 1] }); g.save(); g.clip(p); for (let i = 0; i < 40; i++) line(g, [[fx(i / 40), H * .6], [fx(i / 40) - 14, H]], '#184a66', .9, .7); g.restore();
      for (let i = 0; i < 2; i++) { const X = fx(.2 + i * .42 + row * .17), Y = y(.2 + i * .42) + 2, s = H * .0085 + 1; g.fillStyle = '#0f1238'; g.fillRect(X - s, Y, 1.6, s * 1.2); g.fillRect(X + s * .7, Y, 1.6, s * 1.2); piece(g, ring(X, Y - s * .4, s * 1.7, .1, i, s * 1.15), [X - s * 2, Y - s * 2, s * 4, s * 3], '#fbeedd', { shade: '#a07fae', dir: [1, 1], dens: .8, brush: 0 }); disc(g, X + s * 1.8, Y - s * .8, s * .62, '#2a1c50'); } }
  });
  B.poles = []; { const a = Fd.x + Fd.w, b = Tn.x, n = 1; for (let i = 0; i <= n; i++) { const X = mix(a + W * .008, b - W * .008, i / n); B.poles.push([X, gy(X) + H * .02 - H * .085]); } }
  B.station = sprite(170, 120, g => { for (const s of [-1, 1]) { line(g, [[85, 42], [85 + s * 30, 42]], INK, 7); piece(g, cut(box(s < 0 ? 6 : 112, 26, 52, 32), .7, 4 + s), [s < 0 ? 6 : 112, 26, 52, 32], '#2f55b4', { shade: '#141a58', light: '#8fbcff', brush: 14 }); for (let i = 1; i < 4; i++) line(g, [[(s < 0 ? 6 : 112) + i * 13, 27], [(s < 0 ? 6 : 112) + i * 13, 57]], '#ffcf6b', 1.4); }
    piece(g, cut([[66, 18], [104, 18], [112, 42], [104, 66], [66, 66], [58, 42]], .7, 6), [58, 18, 54, 48], '#f6e9d8', { shade: '#7c6aa4', light: '#fff', brush: 16 }); disc(g, 85, 40, 14, INK); disc(g, 85, 40, 10.5, '#6a3a86'); disc(g, 81, 36, 4, '#ffd9e0'); line(g, [[62, 58], [108, 58]], CORAL, 4); line(g, [[85, 66], [85, 82]], INK, 8);
    piece(g, cut([[30, 80], [140, 80], [128, 98], [42, 98]], .7, 7), [30, 80, 110, 18], '#79c7b2', { shade: '#205a72', light: '#eafff0', brush: 12, dir: [.6, 1] }); });

  // Shell plates, swarm orbits and the full sphere share one set of seeds.
  const rs = rng(23), NA = 8, NB = 14, V = []; for (let i = 0; i <= NA; i++) { V.push([]); for (let j = 0; j < NB; j++) { const la = -Math.PI / 2 + i / NA * Math.PI + (i && i < NA ? (rs() - .5) * .16 : 0), lo = (j + (i % 2) * .5) / NB * TAU + (rs() - .5) * .16; V[i].push([cos(la) * cos(lo), sin(la), cos(la) * sin(lo)]); } }
  B.plates = []; for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) { const j2 = (j + 1) % NB, q = [V[i][j], V[i][j2], V[i + 1][j2], V[i + 1][j]], c = [0, 1, 2].map(k => q.reduce((s, v) => s + v[k], 0) / 4), d = hypot(...c); B.plates.push({ q, c: c.map(v => v / d), r: rs(), r2: rs(), order: clamp((i + rs() * 2) / (NA + 1)) }); }
  const N = floor(L(150, 210)); B.orbs = Array.from({ length: N }, (_, i) => { const flat = i % 5 < 2, inc = flat ? (rs() - .5) * .5 : Math.acos(rs() * 2 - 1), node = rs() * TAU, rad = flat ? S * L(.36, .5) * (.7 + rs() * L(.34, .75)) : S * L(.3, .27) + rs() * S * L(.15, .14);
    return { inc, node, rad: min(rad, W * .47), ph: rs() * TAU, w: .16 + rs() * .1, s: .8 + rs() * .5 }; });
  B.dots = Array.from({ length: 1500 }, (_, i) => { const y = 1 - (i + .5) / 750, a = i * 2.39996323, s = sqrt(1 - y * y); return [cos(a) * s, y, sin(a) * s, rs()]; });
  return B;
}

// ---------- the painter ----------
function makePainter(g, A, getB) {
  let B, W, H, S, L, now = 0;
  const space = (px = 0, py = 0, a = 1) => { g.save(); g.globalAlpha *= a; g.drawImage(B.space.c, -W * .06 + clamp(px, -.06, .06) * W, -H * .06 + clamp(py, -.06, .06) * H, W * 1.12, H * 1.12);
    for (const [x, y, s, p, w] of B.twinkles) { const k = .35 + .65 * (.5 + .5 * sin(now * w + p)), X = x * W + px * W, Y = y * H + py * H, r = s * k; g.globalAlpha = a * k * .9; g.fillStyle = '#fff3d6'; g.beginPath(); g.moveTo(X, Y - r); g.quadraticCurveTo(X, Y, X + r, Y); g.quadraticCurveTo(X, Y, X, Y + r); g.quadraticCurveTo(X, Y, X - r, Y); g.quadraticCurveTo(X, Y, X, Y - r); g.fill(); } g.restore(); };

  const VORT = [[-.34, -.3, 1], [.36, -.22, -1], [.02, .2, 1], [-.5, .34, -1], [.52, .38, 1], [-.02, -.68, -1], [.1, .74, 1], [-.82, -.02, 1], [.86, .04, -1]];
  const DABS = Array.from({ length: 460 }, (_, i) => { const d = sqrt(hash(i)) * .97, a = hash(i + 999) * TAU, x = cos(a) * d, y = sin(a) * d; let v = VORT[0], b = 9; for (const q of VORT) { const e = hypot(x - q[0], y - q[1]); if (e < b) { b = e; v = q; } } return { v, d: b, a: atan2(y - v[1], x - v[0]), p: hash(i + 77), w: .1 + hash(i + 5) * .08, c: hash(i + 31), s: .7 + hash(i + 8) * .7 }; });
  function sun(x, y, R, k = 1, warm = 1) {
    if (R < 1) return; const t = now;
    g.save(); put(g, A.glow, x, y, R * 5.4 / 256 * (1 + .015 * sin(t * 1.1)), 0, .8 * k * warm);
    if (R < S * .9) { put(g, A.streaks[0], x, y, R / 128, t * .02, .75 * k * warm); put(g, A.streaks[1], x, y, R / 138, -t * .027, .75 * k * warm); } g.restore();
    if (R > 34) { g.save(); g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const cy = t * .07 + i * .37, p = cy % 1, a = i * 1.31 + .5 + floor(cy) * 1.7, f = sin(p * Math.PI), h = R * (.12 + .13 * f + .05 * (i % 2)), w = .13 + .035 * (i % 3); for (let j = 0; j < 3; j++) { g.globalAlpha = min(1, f * 2); g.strokeStyle = ['#d9472c', '#ff8f30', '#ffd46a'][j]; g.lineWidth = R * [.05, .03, .011][j]; g.beginPath(); g.moveTo(x + cos(a - w) * R * .97, y + sin(a - w) * R * .97); g.bezierCurveTo(x + cos(a - w * .9) * (R + h * 1.2), y + sin(a - w * .9) * (R + h * 1.2), x + cos(a + w * .5) * (R + h * 1.35), y + sin(a + w * .5) * (R + h * 1.35), x + cos(a + w) * R * .97, y + sin(a + w) * R * .97); g.stroke(); } } g.restore(); }
    g.globalAlpha = 1; // flame edge, two layers of cut paper
    for (const [rad, amp, col, sp, m] of [[1.045, .05, '#d9472c', .7, 13], [1.02, .034, '#ff8f30', -.9, 17]]) { g.fillStyle = col; g.beginPath(); const n = R > 40 ? 110 : 40; for (let i = 0; i <= n; i++) { const a = i / n * TAU, f = (sin(a * m + t * sp) * .5 + sin(a * (m + 6) - t * sp * 1.7) * .5 + sin(a * 5 + t * .6)) * amp * .5, r = R * (rad + f); g.lineTo(x + cos(a) * r, y + sin(a) * r); } g.fill(); }
    put(g, A.sun, x, y, R / 300);
    const n = R > S * .5 ? 460 : R > 90 ? 400 : R > 40 ? 200 : 70, ks = R > 40 ? 1 : 1.9;
    for (let i = 0; i < n; i++) { const q = DABS[i], p = (t * q.w + q.p) % 1, a = q.a + q.v[2] * p * 2.1 / (.5 + q.d * 2), X = q.v[0] + cos(a) * q.d, Y = q.v[1] + sin(a) * q.d, d = hypot(X, Y); if (d > .985) continue;
      const sx = x + X * R, sy = y + Y * R; if (sx < -80 || sy < -80 || sx > W + 80 || sy > H + 80) continue;
      const c = clamp(floor(q.c * 4.6 + d * d * 2.5 - 1.1), 0, 5), s = R * .0033 * q.s * ks * (1 - d * d * .45); put(g, A.dabs[c], sx, sy, s, a + q.v[2] * 1.57, min(1, sin(p * Math.PI) * 1.7) * .85, s * (1 - d * .3)); }
  }
  // Light: brush strokes flying outward. aim: [angle, half width] marks the few that reach Earth.
  function light(x, y, R, far, a, n = 150, only) {
    g.save();
    for (let i = 0; i < n; i++) { const an = i * 2.39996, sp = (far - R) , f = (now * .17 + hash(i + 3)) % 1, r = R * 1.12 + f * sp, X = x + cos(an) * r, Y = y + sin(an) * r; if (X < -60 || Y < -60 || X > W + 60 || Y > H + 60) continue;
      if (only && hypot(X - only[0], Y - only[1]) < only[2] * 1.6) continue;
      const s = S * .00075 * (1 + hash(i) * .7); const e = min(1, f * 7) * (1 - f) ** .35; put(g, A.dabs[1 + i % 3], X, Y, s * 1.2 * mix(.45, 1, e), an, a * e, s * .5); } g.restore(); }

  function earth(x, y, R, ang = 0, a = 1, spin = 0) { if (a <= 0 || x + R * 1.2 < 0 || x - R * 1.2 > W || y - R * 1.2 > H || y + R * 1.2 < 0) return; g.save(); g.globalAlpha *= a; put(g, A.sea, x, y, R * (R > S ? 2.3 : 2.9) / 128, 0, .5); g.restore();
    const k = R / A.ER; g.save(); g.globalAlpha *= a; put(g, A.earth, x, y, k, spin); put(g, A.clouds, x, y, k, spin + now * .012); if (R > S) for (let j = 0; j < 9; j++) { const an = -1.5708 + (j - 4) * .1 + sin(j * 5) * .04, r = R * (.975 - .035 * (j % 3)); put(g, A.mist[0], x + cos(an) * r, y + sin(an) * r, R * .0007 * (1 + j % 2 * .5), an + 1.5708, .6 * seg(R, S, S * 1.4), R * .00022); } put(g, A.night, x, y, k, ang); g.restore(); }

  // Collector as an affine card. m = [ux, uy, vx, vy, x, y]; (u, v) in -1..1. o = how far open.
  const at = (m, u, v) => [m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]];
  function leaf(m, o = 1, back = false, hub = true) { // half open it hangs between the booms like an umbrella
    const T = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; g.save(); g.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
    const sag = .8 * (1 - o) ** 1.2; g.beginPath(); T.forEach(([u, v], i) => { const [U, X] = T[(i + 1) % 4], cu = (u + U) / 2 * (1 - sag), cv = (v + X) / 2 * (1 - sag); if (!i) g.moveTo(u * o, v * o); g.quadraticCurveTo(cu * o, cv * o, U * o, X * o); }); g.closePath();
    g.save(); g.clip(); const s = back ? A.back : A.front; g.drawImage(s.c, -o * 1.005, -o * 1.005, o * 2.01, o * 2.01);
    if (o < .995) { const n = 32; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + .55) / n * TAU; g.globalAlpha = .7 * (1 - o) ** .5; g.fillStyle = i % 2 ? '#8fc0ff' : '#0f1450'; g.beginPath(); g.moveTo(0, 0); g.lineTo(cos(a) * 1.5, sin(a) * 1.5); g.lineTo(cos(b) * 1.5, sin(b) * 1.5); g.fill(); } } g.restore(); g.restore();
    const w = max(1.2, hypot(m[0], m[1]) * .018); for (const [u, v] of T) { line(g, [at(m, 0, 0), at(m, u * o * 1.015, v * o * 1.015)], INK, w * 2); line(g, [at(m, 0, 0), at(m, u * o * 1.015, v * o * 1.015)], back ? '#fff3d6' : '#ffd98a', w); const p = at(m, u * o, v * o); disc(g, ...p, w * 1.7, CORAL); }
    if (hub) { const r = max(3, hypot(m[0], m[1]) * .085); g.fillStyle = INK; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; g.lineTo(m[4] + cos(a) * r * 1.25, m[5] + sin(a) * r * 1.05); } g.fill(); g.fillStyle = '#f3b948'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; g.lineTo(m[4] + cos(a) * r, m[5] + sin(a) * r * .84); } g.fill(); disc(g, m[4] - r * .2, m[5] - r * .2, r * .36, '#fff0b0'); }
  }
  // Four pods of electric engines with a soft violet glow, pushing along (dx, dy).
  function engines(m, k, dx, dy) { if (k <= 0) return; const s = hypot(m[0], m[1]), d = hypot(dx, dy) || 1; dx /= d; dy /= d; const an = atan2(-dy, -dx); g.save();
    for (const [u, v] of [[.2, 0], [-.2, 0], [0, .2], [0, -.2]]) { const p = at(m, u, v); const big = max(1, S * .06 / s); for (let i = 0; i < 12; i++) { const f = (now * .35 + i / 12 + u) % 1, l = s * big * (.1 + f * 2.1); put(g, A.ion, p[0] - dx * l, p[1] - dy * l, s * big * .0062 * (.6 + f), an, k * (1 - f) * .75, s * big * .0042 * (.5 + f * 1.4)); } put(g, A.cool, p[0], p[1], s * .0036 * big, 0, .9 * k); } g.restore(); }
  function pods(m, k) { if (k <= 0) return; const s = hypot(m[0], m[1]); for (const [u, v] of [[.2, 0], [-.2, 0], [0, .2], [0, -.2]]) { const p = at(m, u, v); put(g, A.cool, ...p, s * .003, 0, .8 * k); disc(g, ...p, max(1.6, s * .026), INK); disc(g, ...p, max(1, s * .016), '#efe9ff'); } }

  // ---- Part 1 sets ----
  const sysKey = i => ({ 0: { x: .5 * W, y: .53 * H, R: .27 * S, ex: 1.7 * W, ey: .6 * H, e: .05 * S }, 1: { x: L(.5, .22) * W, y: L(.3, .53) * H, R: .19 * S, ex: L(.5, .82) * W, ey: L(.84, .53) * H, e: .045 * S },
    2: { x: .5 * W, y: .54 * H, R: .17 * S, ex: L(.5, 1.5) * W, ey: L(1.5, .55) * H, e: .045 * S }, 3: { x: .5 * W, y: .52 * H, R: .125 * S, ex: L(.84, .9) * W, ey: L(.9, .84) * H, e: .03 * S },
    9: { x: L(.5, .35) * W, y: L(.3, .5) * H, R: .07 * S, ex: L(.5, .35) * W, ey: L(.3, .5) * H + L(.16 * H, .3 * H), e: L(.034, .04) * S }, 10: { x: L(.5, .35) * W, y: L(.39, .53) * H, R: .15 * S, ex: L(.5, .35) * W, ey: 1.6 * H, e: .04 * S } })[i];
  const sysMix = (a, b, k) => { const p = sysKey(a), q = sysKey(b), o = {}; for (const n in p) o[n] = n === 'R' || n === 'e' ? p[n] * (q[n] / p[n]) ** k : mix(p[n], q[n], k); return o; };
  const quad = (p, col, edge, a = 1) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.lineTo(p[4], p[5]); g.lineTo(p[6], p[7]); g.closePath(); g.fill(); if (edge) { g.strokeStyle = edge; g.stroke(); } };
  const CR = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU + hash(i) * .6; let x = cos(a) * .12, y = sin(a) * .12, d = a; const p = [[x, y]]; for (let j = 0; j < 9; j++) { d = a + (hash(i * 13 + j) - .5) * 1.9; x += cos(d) * .11; y += sin(d) * .11; if (hypot(x, y) > .97) break; p.push([x, y]); } return p; });

  function plateGeom(p, yaw, cx, cy, R, t) { // screen corners of one shell plate at shell time t
    const c = cos(yaw), s = sin(yaw), f = out(seg(t, .5 + p.order * 2.9, 1.7 + p.order * 2.9)), br = E(t, 6, 9.6) * (.05 + p.r * .4) + E(t, 4.8, 5.4) * p.r2 * .05, k = 1 + (1 - f) * 2.4 + br, rot = (1 - f) * (p.r - .5) * 3 + br * (p.r2 - .5) * 2.2, q = [], sh = .955 - br * .3;
    const X = p.c[0] * c + p.c[2] * s, Z = -p.c[0] * s + p.c[2] * c, Y = p.c[1], cr = cos(rot), sr = sin(rot);
    for (const v of p.q) { const x = v[0] * c + v[2] * s, y = v[1], dx = (x - X) * sh, dy = (y - Y) * sh; q.push(cx + (X * k + dx * cr - dy * sr) * R, cy + (Y * k + dx * sr + dy * cr) * R); }
    return { q, z: Z, n: [X, Y, Z], a: clamp(f * 3) };
  }
  const shellAt = t => { const jit = seg(t, 4.7, 5.4) * (1 - seg(t, 5.6, 7)) * S * .006; return { dx: E(t, 5.2, 8.6) * S * L(.07, .13) + sin(now * 47) * jit, dy: E(t, 5.6, 9) * S * -.02 + cos(now * 39) * jit, R: S * L(.33, .36), yaw: now * .05 }; };
  function plateColor(n, front) { const lit = clamp(.5 - n[0] * .35 - n[1] * .45); return front ? `rgb(${mix(38, 128, lit) | 0},${mix(34, 104, lit) | 0},${mix(92, 184, lit) | 0})` : `rgb(${mix(170, 255, 1 - abs(n[1])) | 0},${mix(70, 150, 1 - abs(n[1])) | 0},66)`; }
  function shell(t, st) {
    t = t < 4.4 ? t : max(4.4, t - 1.8);          // the finished shell stands still for two seconds, between the question and the answer
    const h = shellAt(t), cx = st.x + h.dx, cy = st.y + h.dy, P = B.plates.map(p => ({ ...plateGeom(p, h.yaw, cx, cy, h.R, t) })); g.lineWidth = 1.2; g.lineJoin = 'round';
    for (const p of P) if (p.z < 0) quad(p.q, plateColor(p.n, false), '#7a2c4a', p.a * .9); g.globalAlpha = 1; sun(st.x, st.y, st.R, 1, 1);
    for (const p of P) if (p.z >= 0) quad(p.q, plateColor(p.n, true), 'rgba(255,190,96,.75)', p.a); g.globalAlpha = 1;
    const c = seg(t, 4.5, 5.9); if (c > 0 && t < 8) { const fade = 1 - seg(t, 6.9, 7.9); g.save(); for (const p of CR) { const n = max(2, Math.ceil(p.length * c)), q = p.slice(0, n).map(([x, y]) => [cx + x * h.R, cy + y * h.R]); line(g, q, '#7a2036', S * .014, .8 * fade); line(g, q, '#ff9a3c', S * .009, fade); line(g, q, '#fff0b0', S * .0035, fade); } put(g, A.warm, cx, cy, h.R * 2.3 / 128, 0, .4 * c * fade); g.restore(); }
  }
  function orbPos(o, tt) { const a = o.ph + tt * o.w, x = cos(a), z = sin(a), y1 = z * sin(o.inc), z1 = z * cos(o.inc), c = cos(o.node), s = sin(o.node), X = x * c + z1 * s, Z = -x * s + z1 * c, tl = .3, Y = y1 * cos(tl) + Z * sin(tl) * .9, Zz = Z * cos(tl) - y1 * sin(tl); return [X, Y, Zz]; }
  function swarm(t, st, k) { // k: 0 = just broken shell, 1 = swarm
    const h = shellAt(9), res = []; g.lineWidth = 1;
    if (k > .4) { g.save(); g.globalAlpha = .22 * seg(k, .4, 1); g.strokeStyle = '#ffd98a'; g.lineWidth = 1.1; for (let i = 3; i < B.orbs.length; i += 19) { const o = B.orbs[i]; g.setLineDash([7, 8]); g.beginPath(); for (let j = 0; j <= 70; j++) { const p = orbPos({ ...o, ph: 0, w: 1 }, j / 70 * TAU); g.lineTo(st.x + p[0] * o.rad, st.y + p[1] * o.rad); } g.stroke(); } g.restore(); }
    B.orbs.forEach((o, i) => { const p = orbPos(o, now), x = st.x + p[0] * o.rad, y = st.y + p[1] * o.rad, s = S * .0155 * o.s * (1 + p[2] * .22), nx = -p[0], ny = -p[1], nz = -p[2], ax = hypot(nx, nz) || 1, ux = nz / ax, vx = -nx * ny / ax, vy = ax; const u = [ux * s, 0], v = [vx * s, vy * s], ro = .5 + o.ph, c = cos(ro), d = sin(ro), a = [u[0] * c + v[0] * d, u[1] * c + v[1] * d], b = [-u[0] * d + v[0] * c, -u[1] * d + v[1] * c];
      let q = [x - a[0] - b[0], y - a[1] - b[1], x + a[0] - b[0], y + a[1] - b[1], x + a[0] + b[0], y + a[1] + b[1], x - a[0] + b[0], y - a[1] + b[1]], al = 1; const j = ease(clamp(k * 1.7 - o.s * .5 + .0)), pl = B.plates[i];
      if (pl && j < 1) { const w = plateGeom(pl, h.yaw, st.x + h.dx, st.y + h.dy, h.R, 9); q = q.map((v, n) => mix(w.q[n], v, j)); if (j < .5) p[2] = w.z; } else if (!pl) al = seg(k, .45, .95);
      res.push([p[2], q, nz, al, i]); });
    const face = r => { const f = r[2]; return f > 0 ? `rgb(${mix(120, 72, f) | 0},${mix(150, 130, f) | 0},${mix(210, 236, f) | 0})` : `rgb(${mix(110, 66, -f) | 0},${mix(92, 52, -f) | 0},${mix(160, 118, -f) | 0})`; };
    for (const r of res) if (r[0] < 0) quad(r[1], face(r), '#ffd98a', r[3]); g.globalAlpha = 1; sun(st.x, st.y, st.R); for (const r of res) if (r[0] >= 0) quad(r[1], face(r), '#ffc97a', r[3]); g.globalAlpha = 1;
    g.save(); for (const r of res) { const tw = sin(now * 1.7 + r[4] * 2.3); if (tw > .86 && k > .8 && r[0] < .3) put(g, A.warm, (r[1][0] + r[1][4]) / 2, (r[1][1] + r[1][5]) / 2, S * .00062, 0, (tw - .86) * 6); } g.restore();
  }

  // ---- Launch ----
  function flame(x, y, w, len, k) { if (k <= 0) return; g.save(); put(g, A.warm, x, y + len * .3, len / 50, 0, .8 * k); g.restore(); for (const [c, f, l] of [['#e4502e', 1, 1], ['#ffa22f', .74, .78], ['#fff3c4', .42, .5]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - w * f / 2, y); const n = 9; for (let s = 0; s < 2; s++) for (let i = 0; i <= n; i++) { const v = s ? 1 - i / n : i / n, wd = w * f * .5 * (1 - v) ** .7 * (1 + .5 * sin(v * 3)) + wave(v * 6 - now * 16, s) * w * .07 * v; g.lineTo(x + (s ? wd : -wd), y + len * l * k * v); } g.fill(); } }
  function rocket(x, y, o) { // y = ground line of the engines
    const h = B.Rk.h, bw = h * .15, bd = o.drop || 0, sy = y - h * .56 - h * .27; g.save(); g.translate(x, 0);
    if (o.flame) flame(0, y + 4 + bd, bw * .8, min(h * .4, o.gap ?? 1e9), o.flame); if (o.burn) flame(0, sy + h * .29, bw * .55, h * .24, o.burn);
    if (!o.noBooster) { g.save(); g.translate(0, y - h * .28 + bd); g.rotate(o.spin || 0); put(g, B.booster, 0, h * .02); g.restore(); }
    put(g, B.ship, 0, sy + h * .16);
    const op = o.open || 0; if (o.bundle != null) put(g, B.bundle, 0, sy - h * .07 - o.bundle, bw * .72 / 60 * (o.bk || 1));
    for (const s of [0, 1]) { g.save(); const sg = s ? 1 : -1; g.translate(sg * bw / 2, sy); if (o.off) { g.translate(sg * o.off * h * .5, o.off ** 2 * h * .3); g.globalAlpha *= 1 - seg(o.off, .7, 1); } g.rotate(sg * (op + (o.off || 0) * .9) * 1.5); put(g, B.nose[s], -sg * bw / 4, -h * .085); g.restore(); }
    g.restore(); return sy;
  }
  function launch(t) {
    const Ft = B.Ft, Rk = B.Rk, lift = max(0, t - 5.6), up = lift ** 2.1 * H * .125, cam = max(0, E(t, 6.2, 9) * H * 1.55), alt = clamp(cam / (H * 1.5));
    const sink = cam * .5; if (sink > 0) { g.fillStyle = '#241a58'; g.fillRect(0, 0, W, H); } g.drawImage(B.dawn.c, 0, sink, W, H); if (alt > 0) space(0, alt * .05 - .05, E(alt, .1, .95));
    if (cam < H) { g.save(); g.translate(0, cam); g.drawImage(B.coast.c, 0, 0, W, H);
      const { x, w, h, y } = Ft, f = E(t, 1.7, 3.4), cx = x + w * .5, ty = y - h * .27, n = 10, full = w * .7, pw = full / n, wd = mix(pw * .97, pw * .16, f), dip = sin(Math.acos(clamp(wd / pw))) * h * .2; // folding sheet
      if (t < 3.75) { const X0 = cx - wd * n / 2, a = 1 - seg(t, 3.45, 3.75); g.save(); g.globalAlpha = a; for (let i = 0; i < n; i++) { const a0 = i % 2 ? dip : 0, b0 = i % 2 ? 0 : dip, hh = h * .2; g.fillStyle = i % 2 ? '#2446a0' : '#5488e0'; g.strokeStyle = '#ffd98a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X0 + i * wd, ty - 4 - a0 - hh); g.lineTo(X0 + (i + 1) * wd, ty - 4 - b0 - hh); g.lineTo(X0 + (i + 1) * wd, ty - 4 - b0); g.lineTo(X0 + i * wd, ty - 4 - a0); g.closePath(); g.fill(); g.stroke(); } g.restore();
        for (const s of [-1, 1]) { const tx = cx + s * (wd * n / 2 + 3) + s * E(t, 3.4, 3.8) * w * .12; arm(g, cx + s * w * .43, ty, tx, ty - h * .16 - dip * .3, h * .3, s > 0 ? -1 : 1, 5, '#f2866a', CREAM); } }
      else for (const s of [-1, 1]) arm(g, cx + s * w * .43, ty, cx + s * w * .3, ty - h * .3 + sin(now * 2 + s) * 3, h * .3, s > 0 ? -1 : 1, 5, '#f2866a', CREAM);
      const noseY = Rk.y - Rk.h * .9, k1 = E(t, 3.5, 4.1), k2 = E(t, 4.0, 4.7), k3 = E(t, 4.6, 5.05), bx = mix(cx, Rk.x, k2), hang = mix(ty - Rk.h * .055, B.railY + Rk.h * .1, k1), by = mix(hang, noseY, k3);
      if (t > 3.4 && t < 5.1) { const s = Rk.h * .15 * .72 / 60 * mix(1.5, 1, k2); line(g, [[bx, B.railY], [bx, by - 14]], INK, 2); disc(g, bx, B.railY, 5, CORAL); put(g, B.bundle, bx, by, s, 0, seg(t, 3.4, 3.7)); }
      const fl = seg(t, 5.3, 5.7); rocket(Rk.x + (lift > 0 && lift < 1 ? sin(now * 50) * .8 : 0), Rk.y - up, { open: .55 * E(t, 3.8, 4.4) * (1 - E(t, 5.02, 5.35)), flame: fl, gap: up + H * .035 });
      if (t > 5.3) for (let i = 0; i < 46; i++) { const b = 5.3 + i * .05, a = t - b; if (a < 0) continue; const s = i % 2 ? 1 : -1, d = out(clamp(a / 2.4)), q = hash(i); put(g, A.puffs[i % 3], Rk.x + s * d * Rk.h * (.1 + q * .5), Rk.y + H * .03 - d * hash(i + 9) * H * .06, Rk.h / 160 * (.12 + d * .3), s * a * .3, min(1, a * 6) * (1 - seg(a, 1.6, 3.2))); }
      g.restore(); }
    if (cam >= H) { const y = cam + Rk.y - up; rocket(Rk.x, y, { flame: 1 }); }
    return { x: Rk.x, y: cam + Rk.y - up };
  }

  const label = (t, x, y, s, col = '#fff6df', al = 'center', a = 1) => { if (a <= 0) return; g.save(); g.globalAlpha *= a; g.textAlign = al; g.fillStyle = col; g.font = `600 ${s}px "Saira Semi Condensed","Arial Narrow",sans-serif`; String(t).split('\n').forEach((l, i) => g.fillText(l, x, y + i * s * 1.12)); g.restore(); };

  // ---- The package: folded film in the middle. A small sail and arms can be drawn too, for the small first craft and the old plans ----
  // s = half the small sail in pixels. sail and arms run from 0 to 1. face: 0 = standing on the rocket, 1 = it looks at the Sun.
  const craftM = (x, y, s, face = 1) => lerpM([1, .05, -.36, .3], [.9, .16, -.3, .62], face).map(v => v * s).concat([x, y]);
  function craft(x, y, s, o = {}) {
    const m = craftM(x, y, s, o.face), sail = o.sail ?? 1, arms = o.arms ?? 1, b = s * .8 * (o.pack ?? 1), up = s * .16 * (1 - (o.face ?? 1)), E4 = [[1.55, 0], [-1.55, 0], [0, 1.55], [0, -1.55]].map(([u, v]) => { const p = at(m, u * mix(.25, 1, arms), v * mix(.25, 1, arms)); return [p[0], p[1] + (1 - arms) * s * .3]; });
    if (o.push) { const [k, dx, dy] = o.push, an = atan2(-dy, -dx); if (k > 0) { g.save(); for (const p of E4) { for (let i = 0; i < 9; i++) { const f = (now * .5 + i / 9 + p[0] * .01) % 1, l = max(s, S * .03) * (.1 + f * 1.5); put(g, A.ion, p[0] - dx * l, p[1] - dy * l, max(s, S * .03) * .0062 * (.6 + f), an, k * (1 - f) * .8, max(s, S * .03) * .005 * (.5 + f)); } put(g, A.cool, ...p, max(s, S * .03) * .006, 0, .9 * k); } g.restore(); } }
    if (arms > 0) for (const p of E4) { line(g, [[x, y], p], INK, max(1.4, s * .1)); line(g, [[x, y], p], '#d9d0e4', max(.8, s * .055)); }
    if (sail > 0) leaf([m[0], m[1], m[2], m[3], x, y - up], max(.05, sail), false, false);
    if (arms > .05) for (const p of E4) { disc(g, ...p, max(1.6, s * .15), INK); disc(g, ...p, max(1, s * .1), '#efe9ff'); }
    put(g, B.bundle, x, y - up * .6, b / 60, 0, 1);
  }
  function stage(x, y, w, fire = 0, rot = 0) { // x, y = middle of its upper edge
    g.save(); g.translate(x, y); g.rotate(rot); if (fire > 0) flame(0, w * 1.18, w * .5, w * 1.7, fire); g.fillStyle = '#3a2a5c'; g.beginPath(); g.moveTo(-w * .16, w * .95); g.lineTo(w * .16, w * .95); g.lineTo(w * .28, w * 1.25); g.lineTo(-w * .28, w * 1.25); g.fill();
    g.fillStyle = INK; g.fillRect(-w * .5 - 1.5, -1.5, w + 3, w + 3); g.fillStyle = '#f6eee6'; g.fillRect(-w * .5, 0, w, w); g.fillStyle = '#cfc2de'; g.fillRect(w * .18, 0, w * .32, w); g.fillStyle = CORAL; g.fillRect(-w * .5, w * .62, w, w * .16); for (const q of [-.42, -.14, .14, .42]) line(g, [[q * w, 0], [q * w, -w * .14]], CREAM, max(1.5, w * .06)); g.restore(); }
  const moon = (x, y, r) => { g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = '#d9cfc6'; g.fill(); g.clip(); for (const [a, b, c] of [[-.3, -.2, .3], [.35, .25, .24], [.1, -.55, .16], [-.35, .5, .18]]) disc(g, x + a * r, y + b * r, c * r, '#a99a9c'); g.fillStyle = 'rgba(16,12,54,.5)'; g.beginPath(); g.arc(x + r * .5, y + r * .35, r * 1.02, 0, TAU); g.arc(x - r * .12, y - r * .1, r * 1.02, TAU, 0, true); g.fill(); g.restore(); };

  // ---- Up there: lid off, once round the Earth, then the rocket throws the folded package away ----
  const SPIN = -.95;                                                 // turns land, not the ice cap, towards us
  const limb = () => ({ x: W * .5, y: H * L(.92, .9) + S * 1.45, R: S * 1.45 });
  const launchEnd = () => H * 1.55 + B.Rk.y - 3.4 ** 2.1 * H * .125;
  const freeAt = () => [W * .5, H * .36, S * L(.17, .175)];           // where it flies alone, and how large
  const sunGlow = (k = .0036, a = .8) => { g.save(); put(g, A.glow, L(-.02, .02) * W, .02 * H, S * k, 0, a); g.restore(); };
  function orbit(t) {
    const e = limb(), rise = E(t, 0, 2.2), round = E(t, 2.4, 5), hi = E(t, 5.2, 9.2), [fx, fy, fs] = freeAt(); space(0, 0); sunGlow(); e.R *= mix(1, .42, hi); e.y = H * mix(L(.88, .78), L(.93, .9), hi) + (1 - rise) * H * .5 + e.R; earth(e.x, e.y, e.R, .9, 1, SPIN - round * TAU);
    const h = B.Rk.h, mv = E(t, .2, 1.8), aw = E(t, 8.7, 11.2), X = mix(B.Rk.x, W * .5, mv) + aw * W * .34, Y = mix(launchEnd(), H * .56 + h * .83, mv) + aw * H * .8, sy = Y - h * .83;
    const go = E(t, 8.5, 10.4), s = mix(h * .15 * .9, fs * .62, go), px = mix(X, fx, go), py = mix(sy - h * .07, fy, go) + sin(now * 1.1) * 2 * go, burn = seg(t, 5.2, 5.5) * (1 - seg(t, 7.9, 8.2));
    craft(px, py, s, { sail: 0, arms: 0, face: 0, pack: 1.1 });
    g.save(); g.translate(X, sy); g.rotate(aw * .6); g.translate(-X, -sy); rocket(X, Y, { drop: E(t, .3, 2.6) * H * 1.1, spin: E(t, .3, 2.4) * .5, noBooster: t > 2.6, flame: 1 - seg(t, 0, .35), burn: max(seg(t, .5, .8) * (1 - seg(t, 1, 1.4)), burn), open: E(t, 1.3, 2) * .3, off: seg(t, 1.8, 3.1) }); g.restore();
    if (go > .02) craft(px, py, s, { sail: 0, arms: 0, face: 0, pack: 1.1 });
    const hk = seg(t, 8.4, 8.6) * (1 - seg(t, 9.1, 9.6)), w = s * .52; if (hk > 0) for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const a = q > 0 ? -.4 + i * .4 : PI_ - .4 + i * .4, r = w * (1.3 + .4 * seg(t, 8.4, 9.1)); line(g, [[px + cos(a) * r, py + s * .3 + sin(a) * r * .5], [px + cos(a) * r * 1.35, py + s * .3 + sin(a) * r * .68]], GOLD, S * .005, hk); }
  }
  const PI_ = Math.PI;
  function pitch(m, u0, u1, v0, v1, k) { const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, P = (a, b) => { const p = at(m, mix(cu, mix(u0, u1, a), k), mix(cv, mix(v0, v1, b), k)); return [p[0], p[1] - (1 - k) * 30]; }; g.lineJoin = 'round';
    const poly = (pts, f) => { g.fillStyle = f; g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.fill(); }; poly([P(0, 0), P(1, 0), P(1, 1), P(0, 1)], '#4f9a5b'); for (let i = 0; i < 3; i++) poly([P(i / 3, 0), P(i / 3 + 1 / 6, 0), P(i / 3 + 1 / 6, 1), P(i / 3, 1)], '#6fb566');
    const w = max(.8, S * .0022), ln = (...p) => line(g, p, '#fbf6e4', w); ln(P(.06, .08), P(.94, .08), P(.94, .92), P(.06, .92), P(.06, .08)); ln(P(.5, .08), P(.5, .92)); ln(P(.06, .3), P(.2, .3), P(.2, .7), P(.06, .7)); ln(P(.94, .3), P(.8, .3), P(.8, .7), P(.94, .7)); ln(...Array.from({ length: 13 }, (_, i) => P(.5 + cos(i / 12 * TAU) * .1, .5 + sin(i / 12 * TAU) * .16))); }

  // ---- The way: from the Earth past the Moon to its place. The engines brake twice, in between it glides ----
  const FLAT = .8, tripE = () => ({ x: L(.6, .68) * W, y: L(.64, .56) * H, R: L(.07, .065) * S, rm: L(.27, .25) * S, px: L(.2, .19) * W, py: L(.22, .27) * H });
  function route() { // points [x, y, engine on, length], cached for this window. Like the real way: once half round the Earth, then out, a little beside the straight line
    if (B.route) return B.route; const e = tripE(), dx = e.px - e.x, dy = (e.py - e.y) / FLAT, D = hypot(dx, dy), aE = atan2(dy, dx), r0 = e.R * 1.3, pts = []; let len = 0;
    for (let i = 0; i <= 420; i++) { const q = i / 420, r = r0 + (D - r0) * q, a = aE + .5 * (1 - q) - 2.6 * Math.exp(-q * 20), x = e.x + cos(a) * r, y = e.y + sin(a) * r * FLAT; if (i) len += hypot(x - pts[i - 1][0], y - pts[i - 1][1]); pts.push([x, y, r > e.rm * 1.02 && r < e.rm + (D - e.rm) * .38 || q > .93, len]); }
    pts.len = len; pts.film = pts.find(p => p[2])[3] / len; return B.route = pts; }
  function onRoute(f) { const P = route(), d = f * P.len; let a = 0, b = P.length - 1; while (b - a > 1) { const i = a + b >> 1; P[i][3] > d ? b = i : a = i; } const k = clamp((d - P[a][3]) / (P[b][3] - P[a][3] || 1)); return [mix(P[a][0], P[b][0], k), mix(P[a][1], P[b][1], k), a]; }
  const CS = () => S * L(.04, .032);                                 // the craft on the map, drawn much too big
  function map(e, f, a = 1, km = 1) { // Moon path, trail and goal
    if (a <= 0) return; g.save(); g.globalAlpha *= a; g.strokeStyle = '#8f7ed6'; g.lineWidth = 1.6; g.setLineDash([3, 8]); g.lineCap = 'round'; g.beginPath(); g.ellipse(e.x, e.y, e.rm, e.rm * FLAT, 0, 0, TAU); g.stroke(); g.setLineDash([]); g.restore();
    const am = 1.05 - f * .9, mx = e.x + cos(am) * e.rm, my = e.y + sin(am) * e.rm * FLAT, fs = max(15, S * .036); g.save(); g.globalAlpha *= a; moon(mx, my, S * .017 * km); label('the Moon', mx, my + S * .02 + fs * 1.15, fs, '#d9cdf5', 'center', km > .9 ? 1 : 0); g.restore(); }
  const goal = (x, y, r, a) => { if (a <= 0) return; g.save(); g.globalAlpha *= a; g.strokeStyle = GOLD; g.lineWidth = 2; g.setLineDash([6, 6]); g.lineDashOffset = -now * 6; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.restore(); label('its place', x, y + r + max(16, S * .04) * 1.1, max(16, S * .04), PAPER, 'center', a); };
  const openM = () => { const h = min(W * .32, H * .33); return [h * .92, h * .13, -h * .27, h * .68, L(.5, .48) * W, L(.4, .39) * H]; };
  const farE = () => ({ x: L(.86, .9) * W, y: L(.9, .82) * H, R: S * .03, rm: S * .085 }), bigMoon = a => { if (a <= 0) return; const x = L(.84, .87) * W, y = L(.74, .3) * H; g.save(); g.globalAlpha *= a; moon(x, y, S * .042); label('the Moon', x, y + S * .05 + max(15, S * .034), max(15, S * .034), '#d9cdf5'); g.restore(); };

  // ---- As far out as the Moon the whole sheet opens, one try only ----
  function unroll(t) {
    const p = E(t, 0, 2), m = openM(), o = E(t, 2.3, 5.4), a = limb(), e2 = farE(), [fx, fy, fs] = freeAt(), R0 = a.R * .42, y0 = H * L(.93, .9) + R0, R = R0 * (e2.R / R0) ** p, cy0 = mix(y0 - R0, e2.y - e2.R, p) + R; space(0, 0); sunGlow(); sun(L(-.02, .02) * W, .02 * H, S * .13 * p);
    earth(mix(a.x, e2.x, p), cy0, R, .9, 1, SPIN * (1 - p)); label('Earth', e2.x, e2.y - S * .05, max(15, S * .034), '#d9cdf5', 'center', seg(p, .9, 1)); bigMoon(seg(t, 1, 2));
    const cx = mix(fx, m[4], p), cy = mix(fy, m[5], p) + sin(now * 1.1) * 2, M = [...m.slice(0, 4), cx, cy], k0 = .1; craft(cx, cy, mix(fs * .62, hypot(m[0], m[1]) * .2, p), { sail: 0, arms: 0, face: p, pack: 1.1 * (1 - .7 * o) }); if (o > 0) leaf(M, mix(k0, 1, o), false);
    g.save(); g.beginPath(); for (const [u, v] of [[-1, -.2], [1, -.2], [1, 2], [-1, 2]]) g.lineTo(...at(M, u, v)); g.clip(); for (let i = 0; i < 2; i++) { const q = pop(seg(t, 5.9 + i * .35, 6.5 + i * .35)), w = 2 * 105 / SIDE; if (q > 0) pitch(M, -1 + i * w, -1 + i * w + w * .975, 1.14, 1.14 + 2 * 68 / SIDE, q); } g.restore();
  }
  // z = 0: the map. z = 1: close to the open sheet. (x, y) = where the sheet is on the map
  function zoom(z, x, y, f, goalA, gone = 0) {
    const b = tripE(), m = openM(), e2 = farE(), e = { x: mix(b.x, e2.x, z), y: mix(b.y, e2.y, z), R: b.R * (e2.R / b.R) ** z, rm: b.rm * (e2.rm / b.rm) ** z }; space(-.05 * gone, 0); sunGlow(); sun(L(-.02, .02) * W, .02 * H, S * .13 * z);
    if (gone < 1) { g.save(); g.globalAlpha = 1 - gone; map(e, f, 1 - z, 1); label('Earth', e2.x, e2.y - S * .05, max(15, S * .034), '#d9cdf5', 'center', seg(z, .8, 1)); if (z < 1) { const P = route(), n = onRoute(f)[2]; for (let i = 0; i <= n; i += 2) { g.globalAlpha = .85 * (1 - z) ** 2; g.fillStyle = P[i][2] ? '#ffb07a' : '#cfc6ff'; g.beginPath(); g.arc(mix(P[i][0], e.x, z), mix(P[i][1], e.y, z), S * .0036, 0, TAU); g.fill(); } g.globalAlpha = 1 - gone; } earth(e.x, e.y, e.R, .9); g.restore(); goal(b.px, b.py, S * .06 * (1 + z * 3), goalA); }
    const q = CS() / hypot(m[0], m[1]), c = q ** (1 - z); return [m[0] * c, m[1] * c, m[2] * c, m[3] * c, mix(x, m[4], z), mix(y, m[5], z) + sin(now * 1.1) * 2 * z];
  }
  function trip(t) {
    const P = route(), f0 = P.film, f = t < 4.6 ? mix(f0, .5, E(t, 1.6, 4.6)) : t < 6.9 ? mix(.5, .9, seg(t, 4.6, 6.9) * (2 - seg(t, 4.6, 6.9)) * .6 + seg(t, 4.6, 6.9) * .4) : mix(.9, 1, out(seg(t, 6.9, 8.4))), [x, y, n] = onRoute(f), z = t < 4 ? 1 - E(t, 0, 1.7) : E(t, 8.7, 10.7), vis = 1 - z, M = zoom(z, x, y, f, t < 4 ? seg(t, 1, 1.9) : 1 - seg(t, 8.5, 9.3)); if (t < 1.5) bigMoon(1 - seg(t, 0, .6));
    const A1 = onRoute(max(0, f - .004)), A2 = onRoute(min(1, f + .004)); let dx = A2[0] - A1[0], dy = A2[1] - A1[1]; const d = hypot(dx, dy) || 1, on = t > 1.6 && t < 8.5 ? P[n][2] ? 1 : 0 : 0;
    if (on) { const s = CS(), an = atan2(dy, dx); g.save(); for (let i = 0; i < 12; i++) { const h = (now * .5 + i / 12) % 1, l = s * (.5 + h * 1.9); put(g, A.ion, M[4] + dx / d * l, M[5] + dy / d * l, s * .0075 * (.6 + h), an, vis * (1 - h) * .85, s * .006 * (.5 + h)); } g.restore(); }      // they push against the flight: the stream goes ahead
    leaf(M, 1, false);
    const lx = L(.5, .13) * W, ly = L(.95, .9) * H, q = max(17, S * .05), wk = f < .5 ? mix(1, 2, seg(f, f0, .5)) : f < .9 ? mix(2, 5, seg(f, .5, .9)) : mix(5, 6, seg(f, .9, 1)); label('week ' + min(6, floor(wk)), lx, ly, q, PAPER, 'center', vis); label(on ? 'engines brake' : 'engines off, it glides', lx, ly - q * 1.15, q * .72, on ? '#ffb07a' : '#cfc6ff', 'center', vis * seg(t, 1.2, 1.7));
  }
  function arrive(gone) { const b = tripE(), M = zoom(1, b.px, b.py, 1, 0, gone); if (gone < .02) leaf(M, 1, false); }      // the end of the way, which the next scene pushes aside (gone: 0 to 1)

  // ---- Robot and David ----
  const HOLE = [0, 0];                                               // the middle: robots swap parts in the hub, nobody mends the film
  const workM = () => { const h = L(.36 * W, .37 * H); return [h * .86, h * .1, -h * .24, h * .5, L(.34, .62) * W, L(.31, .39) * H]; };
  function robot(x, y, u, t) { // u = scale; machine friendliness comes from the way the mast looks about
    const R = A.robot, bob = sin(now * 1.1) * 3 * u; y += bob; const m = workM(), hole = at(m, ...HOLE), got = seg(t, 4.5, 4.9), work = E(t, 5.2, 6.3), done = E(t, 7.4, 8.4);
    put(g, R.wing, x + 118 * u, y + 6 * u, u, .06 + sin(now * .7) * .02); g.save(); g.translate(x - 118 * u, y + 6 * u); g.scale(-1, 1); put(g, R.wing, 0, 0, u, .06 + sin(now * .7) * .02); g.restore();
    const nod = got > 0 ? sin(clamp((t - 4.6) / 1) * TAU * 1.5) * .16 * (1 - seg(t, 5.2, 5.7)) : 0, look = mix(-.08 + sin(now * .8) * .1, .42, E(t, 1.6, 2.6)) * (1 - E(t, 5.1, 5.7)) + E(t, 5.1, 5.7) * .2 * (1 - done), mx = x + 6 * u, my = y - 88 * u, hx = mx + sin(-look * .5) * 46 * u, hy = my - 44 * u; line(g, [[mx, my + 6 * u], [mx - 3 * u, my - 20 * u], [hx, hy]], INK, 9 * u); line(g, [[mx, my + 6 * u], [mx - 3 * u, my - 20 * u], [hx, hy]], '#d9d0e4', 5 * u);
    put(g, R.head, hx - 4 * u, hy - 12 * u, u * 1.12, -look * .7 + nod); const gl = got * (1 - done * .4); g.save(); put(g, A.sea, hx + 24 * u, hy - 38 * u, u * .42, 0, .25 + gl * .75 * (.7 + .3 * sin(now * 6))); g.restore(); disc(g, hx + 24 * u, hy - 38 * u, 3.6 * u, gl > .5 ? '#9ff0c0' : '#ffb35c');
    put(g, R.body, x, y, u);
    const tx = mix(x - 96 * u, hole[0], work), ty = mix(y + 70 * u + sin(now * 1.4) * 5 * u, hole[1] + sin(now * 7) * 2 * u * (1 - done), work), q = arm(g, x - 50 * u, y - 40 * u, mix(tx, x - 120 * u, done), mix(ty, y - 95 * u + sin(now * 5) * 9 * u, done), 88 * u, 1, 8 * u, '#f6e6cc', CORAL);
    if (work < 1 || done <= .02) { g.save(); g.translate(q[0], q[1]); g.rotate(q[2]); g.fillStyle = '#ffd46a'; g.strokeStyle = INK; g.lineWidth = 2 * u; g.beginPath(); g.rect(2 * u, -9 * u, 20 * u, 18 * u); g.fill(); g.stroke(); g.restore(); } else { for (const s of [-1, 1]) line(g, [[q[0], q[1]], [q[0] + cos(q[2] + s * .5) * 13 * u, q[1] + sin(q[2] + s * .5) * 13 * u]], '#f6e6cc', 5 * u); }
    const q2 = arm(g, x + 50 * u, y - 40 * u, x + 92 * u + sin(now * .9) * 6 * u, y + 62 * u + cos(now * 1.1) * 8 * u, 74 * u, -1, 8 * u, '#f6e6cc', CORAL); for (const s of [-1, 1]) line(g, [[q2[0], q2[1]], [q2[0] + cos(q2[2] + s * .45) * 14 * u, q2[1] + sin(q2[2] + s * .45) * 14 * u]], '#f6e6cc', 5 * u);
  }
  const robotAt = () => { const m = workM(), u = L(.0018 * W, .0018 * H); return [m[4] + 186 * u, m[5] + 62 * u, u]; };
  function work(m, t, a) { // the hub from close by: four units plugged in, one of them dead. It goes out, a new one goes in
    if (a <= 0) return; const [x, y] = at(m, ...HOLE), r = hypot(m[0], m[1]) * .21, fx = E(t, 6.2, 6.8); g.save(); g.globalAlpha = a; g.translate(x, y); g.transform(.98, .11, -.3, .86, 0, 0);
    for (const [k, c] of [[1.12, INK], [1, '#f3ecdf']]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const an = (i + .5) / 8 * TAU; g.lineTo(cos(an) * r * k, sin(an) * r * k); } g.fill(); }
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([u, v], i) => { const s = r * .3, X = u * r * .4, Y = v * r * .4; g.fillStyle = INK; g.fillRect(X - s * 1.12, Y - s * 1.12, s * 2.24, s * 2.24); const on = i === 1 ? fx : 1; if (on <= 0) { g.fillStyle = '#4a4468'; g.fillRect(X - s * .9, Y - s * .9, s * 1.8, s * 1.8); if (sin(now * 6) > 0) disc(g, X, Y, s * .28, CORAL); return; } const k = s * .95 * pop(on); g.fillStyle = i === 1 ? '#ffd46a' : ['#e79a3c', '', '#f0b545', '#d98a34'][i]; g.fillRect(X - k, Y - k, k * 2, k * 2); disc(g, X, Y, s * .24 * on, i === 1 ? '#7fe0a8' : '#fff3c4'); }); g.restore(); }
  function control(t) {
    const { x, y, w, h } = B.Rm; g.drawImage(B.gnd[0].c, 0, 0, W, H); const dx = x + w * L(.2, .3), dy = y - h * .13 - 26; put(g, B.dish, dx, dy); g.drawImage(B.room.c, x - 30, y - 60, w + 60, h + 90);
    const sx = x + w * .54, sy = y + h * .145, sw = w * .39, sh = h * .35; g.save(); g.beginPath(); g.rect(sx, sy, sw, sh); g.clip(); g.fillStyle = '#141a55'; g.fillRect(sx, sy, sw, sh); put(g, A.glow, sx, sy, sh * 1.8 / 256); leaf([sw * .24, sw * .03, -sw * .07, sw * .13, sx + sw * .56, sy + sh * .5], 1, true); const fx = E(t, 7.6, 7.9); put(g, A.robot.body, sx + sw * .58, sy + sh * .55, sh * .0024); put(g, A.robot.wing, sx + sw * .58 + sh * .27, sy + sh * .55, sh * .0024); put(g, A.robot.wing, sx + sw * .58 - sh * .27, sy + sh * .55, sh * .0024, Math.PI); g.fillStyle = 'rgba(160,220,255,.07)'; for (let i = 0; i < sh; i += 4) g.fillRect(sx, sy + i, sw, 1.4); g.restore();
    const cx = x + w * .13, cy = y + h * .23, cr = h * .1, ca = seg(t, 2, 4.5) * TAU * 5 / 60; disc(g, cx, cy, cr * 1.2, INK); disc(g, cx, cy, cr, CREAM); g.fillStyle = 'rgba(242,102,74,.5)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, cr * .9, -1.571, -1.571 + min(TAU, ca)); g.fill(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(g, [[cx + cos(a) * cr * .78, cy + sin(a) * cr * .78], [cx + cos(a) * cr * .92, cy + sin(a) * cr * .92]], INK, 1.2); } label('5 seconds', cx, cy + cr * 1.75, max(11.5, cr * .62), CREAM, 'center', seg(t, 2, 2.6)); line(g, [[cx, cy], [cx + cos(ca - 1.571) * cr * .74, cy + sin(ca - 1.571) * cr * .74]], '#c23a3a', 2.4); disc(g, cx, cy, 2.4, INK);
    for (let i = 0; i < 6; i++) disc(g, x + w * (.55 + i * .065), y + h * .695, h * .013, ['#fff0b0', '#e4502e', '#57a68c'][(i + floor(now * 1.3 + i * .4)) % 3]);
    const u = h * .00385, ax = x + w * L(.34, .35), ay = y + h * .88; // David on a stool
    line(g, [[ax - 8 * u, ay], [ax - 8 * u, ay - 26 * u]], INK, 7 * u); line(g, [[ax - 24 * u, ay], [ax + 8 * u, ay]], INK, 6 * u); line(g, [[ax - 28 * u, ay - 28 * u], [ax + 14 * u, ay - 28 * u]], '#e8735a', 10 * u); put(g, A.adam.body, ax + 2 * u, ay - 71 * u, u);
    const press = E(t, 1.2, 1.7) * (1 - E(t, 1.9, 2.4)), happy = E(t, 7.7, 8.2), hd = -.05 + .07 * sin(now * .8) - .1 * E(t, 2, 3); g.save(); g.translate(ax - 6 * u, ay - 142 * u); g.rotate(hd); put(g, A.adam.head, 2 * u, -32 * u, u); const bl = (now % 3.7) < .13 ? .15 : 1; g.fillStyle = '#2a1440'; g.beginPath(); g.ellipse(18 * u, -41 * u, 2.6 * u, 3.6 * u * bl, 0, 0, TAU); g.fill(); g.restore();
    const hx = mix(x + w * .55 + sin(now * 2.2) * 5 * u, ax + 52 * u, happy), hy = mix(y + h * .65 - 6 * u + press * 7 * u, ay - 168 * u + sin(now * 9) * 7 * u, happy), sx0 = ax - 4 * u, sy0 = ay - 116 * u; const d = min(hypot(hx - sx0, hy - sy0), 110 * u), an = atan2(hy - sy0, hx - sx0), kk = Math.acos(clamp(d / (112 * u))), ex = sx0 + cos(an + kk) * 56 * u, ey = sy0 + sin(an + kk) * 56 * u, tx = sx0 + cos(an) * d, ty = sy0 + sin(an) * d; line(g, [[sx0, sy0], [ex, ey], [tx, ty]], '#1f2f7a', 19 * u); line(g, [[sx0, sy0], [ex, ey], [tx, ty]], '#4a7ad2', 15 * u); disc(g, tx + cos(an) * 5 * u, ty + sin(an) * 5 * u, 8 * u, '#e2a87f');
    return [dx - 10, dy - 24];
  }
  function envelope(x, y, s, rot) { g.save(); put(g, A.warm, x, y, s / 16, 0, .9); g.restore(); g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = CREAM; g.strokeStyle = INK; g.lineWidth = s * .1; g.lineJoin = 'round'; g.beginPath(); g.rect(-s, -s * .66, s * 2, s * 1.32); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-s, -s * .62); g.lineTo(0, s * .15); g.lineTo(s, -s * .62); g.stroke(); disc(g, 0, s * .12, s * .2, CORAL); g.restore(); }
  function care(t, pan = 0) { // pan: 1 = the camera is still at the town, 0 = here. While it moves, town() paints the sky and the collector
    const m = workM(), k = E(t, 1.4, 2.4); if (!pan) { space(0, 0); sunGlow(.0052, .9); sun(L(-.02, .02) * W, .02 * H, S * .13); leaf(m, 1, false); } work(m, t, pan ? 0 : k);
    const [rx, ry, u] = robotAt(), inn = E(t, .9, 2.4); if (inn > 0) { g.save(); if (inn < 1) g.translate((1 - inn) * W * .5, -(1 - inn) * H * .3); robot(rx, ry, u, t); g.restore(); }
    g.save(); g.translate(-pan * W, 0); const d = control(t); g.restore();
    if (!pan && t > 1.9) { const P = f => { const x1 = rx + 20 * u, y1 = ry - 140 * u, cx = L(-.05, .4) * W, cy = L(.2, .02) * H; return [(1 - f) ** 2 * d[0] + 2 * f * (1 - f) * cx + f * f * x1, (1 - f) ** 2 * d[1] + 2 * f * (1 - f) * cy + f * f * y1]; }; const f = seg(t, 2, 4.5), back = seg(t, 6.9, 8.9), ds = seg(t, 1.9, 2.3);
      g.save(); g.fillStyle = GOLD; for (let i = 1; i < 34; i++) { const p = P(i / 34 * .94); g.globalAlpha = ds * (i / 34 < f ? .95 : .35); g.beginPath(); g.arc(p[0], p[1], S * .0038, 0, TAU); g.fill(); } g.restore(); if (f < 1) { const p = P(f * .92); envelope(p[0], p[1], S * .024, sin(now * 3) * .12); } else if (back > 0 && back < 1) { const p = P((1 - back) * .92); envelope(p[0], p[1], S * .024, sin(now * 3) * .12); } }
  }

  // ---- Power to a town ----
  const pwM = () => { const h = L(.2 * W, .185 * H); return [h * .8, -h * .18, h * .28, h * .78, L(.34, .245) * W, L(.27, .3) * H]; };
  function town(t, shift = 0, from = openM) { // shift: 1 = still off to the right; from: where the collector is then
    const m = shift ? lerpM(from(), pwM(), 1 - shift) : pwM(), st = [L(.7, .5) * W, L(.45, .27) * H], Fd = B.Fd, on = E(t, 5.4, 5.9);
    if (!shift) space(-.05, 0); g.save(); put(g, A.glow, L(-.02, .02) * W, .02 * H, mix(S * .0036, S * .0052, 1 - shift), 0, .9); g.restore(); sun(L(-.02, .02) * W, .02 * H, S * .13);
    const inn = seg(t, 1.6, 2.4) * (1 - shift); if (inn > 0) { g.save(); const x0 = L(.03, .05) * W, y0 = .06 * H; for (let i = 0; i < 26; i++) { const f = (now * .55 + hash(i)) % 1, p = at(m, hash(i + 4) * 1.7 - .85, hash(i + 7) * 1.7 - .85), a = atan2(p[1] - y0, p[0] - x0), s = S * .0009; put(g, A.dabs[1 + i % 2], mix(x0, p[0], f), mix(y0, p[1], f), s, a, inn * min(1, f * 4) * (1 - f * .3), s * .5); } g.restore(); }
    g.save(); if (shift) g.translate(shift * W, 0);
    const b2 = seg(t, 4.1, 5), sy = st[1] + 44 * L(.62, 1); // beam down: wide and soft
    g.drawImage(B.gnd[1].c, 0, 0, W, H); g.drawImage(B.town.c, 0, 0, W, H);
    const [a0, b0] = [Fd.x + Fd.w * .03, Fd.x + Fd.w * .97], fy = B.gy(Fd.x + Fd.w / 2) - H * .055, sw = 34 * L(.62, 1); if (b2 > 0) { g.save(); const q = g.createLinearGradient(0, sy, 0, fy); q.addColorStop(0, 'rgba(130,240,220,.62)'); q.addColorStop(1, 'rgba(130,240,220,.26)'); g.fillStyle = q; g.beginPath(); g.moveTo(st[0] - sw, sy); g.lineTo(st[0] + sw, sy); g.lineTo(mix(st[0] + sw, b0, b2), mix(sy, fy, b2)); g.lineTo(mix(st[0] - sw, a0, b2), mix(sy, fy, b2)); g.fill();
      for (let i = 0; i < 24; i++) { const f = (now * .45 + hash(i + 40)) % 1; if (f > b2) continue; const h = hash(i + 60), x0 = st[0] + (h - .5) * 2 * sw, x1 = mix(a0, b0, h), s = S * .0008; put(g, A.aqua, mix(x0, x1, f), mix(sy, fy, f), s, atan2(fy - sy, x1 - x0), .75, s * .6); } put(g, A.sea, Fd.x + Fd.w / 2, fy + 6, Fd.w / 105, 0, .5 * on, H * .16 / 128); g.restore(); }
    const pl = B.poles.map(([x, y]) => [x, y]), run = E(t, 5.6, 6.3), p0 = [Fd.x + Fd.w * .96, B.gy(Fd.x + Fd.w) - H * .06], p1 = [B.Tn.x + 6, B.gy(B.Tn.x) - H * .1]; const all = [p0, ...pl, p1]; for (const [x, y] of pl) { line(g, [[x, y - 4], [x, y + H * .085]], '#0d0b30', 4); line(g, [[x - 8, y], [x + 8, y]], '#0d0b30', 3); }
    for (let i = 0; i < all.length - 1; i++) { const a = all[i], b = all[i + 1], c = [(a[0] + b[0]) / 2, max(a[1], b[1]) + H * .012]; const pts = []; for (let j = 0; j <= 10; j++) { const f = j / 10; pts.push([(1 - f) ** 2 * a[0] + 2 * f * (1 - f) * c[0] + f * f * b[0], (1 - f) ** 2 * a[1] + 2 * f * (1 - f) * c[1] + f * f * b[1]]); } line(g, pts, '#0d0b30', 1.8); if (run > 0) { line(g, pts, '#9ff0e0', 2, run * .8); const p = pts[floor((now * 1.6 % 1) * 10.99)]; put(g, A.sea, p[0], p[1], .13, 0, run); } }
    const u0 = 6; for (const [x, y, s, r] of B.windows) { const k = seg(t, u0 + r * 1.9, u0 + .25 + r * 1.9); if (k <= 0 || r > .9) continue; g.globalAlpha = k * (.92 + .08 * sin(now * 3 + r * 50)); g.fillStyle = r < .25 ? '#fff0b0' : '#ffc95c'; g.fillRect(x - s, y - s * 1.25, s * 2, s * 2.5); g.globalAlpha = k; g.fillStyle = '#8a4a40'; g.fillRect(x - .6, y - s * 1.25, 1.2, s * 2.5); } g.globalAlpha = 1;
    g.save(); for (const [x, y, s, r] of B.windows) if (r <= .9) put(g, A.warm, x, y, s / 13, 0, .3 * seg(t, u0 + r * 1.9, u0 + .4 + r * 1.9)); for (const [x, y, f] of B.lamps) { const k = seg(t, u0 + f * 1.4, u0 + .2 + f * 1.4); put(g, A.warm, x, y, S * .00085, 0, k); if (k > 0) { g.globalAlpha = k; disc(g, x, y, S * .0055, '#fff3c4'); } } g.restore();
    put(g, B.station, st[0], st[1] + sin(now * .8) * 2, L(.62, 1)); g.restore();
    const b1 = seg(t, 2.7, 3.6); if (b1 > 0 && shift < .5) { const A0 = [m[4], m[5]], P = [mix(A0[0], st[0] + shift * W, b1), mix(A0[1], st[1] - 3 * L(.62, 1), b1)]; g.save(); g.globalAlpha = 1 - shift * 2; line(g, [A0, P], '#f2664a', S * .017, .5); line(g, [A0, P], '#ffb0b8', S * .008, .9); line(g, [A0, P], '#fff', S * .003, .9); put(g, A.rose, ...P, S * .0011 * (1 + .15 * sin(now * 8)), 0, 1); g.restore(); } leaf(m, 1, false); // the lasers are on the back of the sheet, so the beam comes out behind it
  }

  // ---- Zoom between a globe and its ground ----
  const cover = k => { if (k <= 0 || k >= 1) return; const al = min(1, k * 3.4, (1 - k) * 2.6), D = hypot(W, H); for (let i = 0; i < 20; i++) { const a = i * 2.39996, d = sqrt((i + .5) / 20) * D * .56 * mix(.9, 1.55, k), z = D / 320 * (.5 + hash(i + 2) * .3) * mix(.8, 1.25, k); put(g, A.mist[(i * 2) % 3], W / 2 + cos(a) * d, H / 2 + sin(a) * d * .8, z, sin(i) * .25, al); } };

  function bulb(x, y, s, k) { if (k > 0) { g.save(); put(g, A.warm, x, y - s * .3, s / 20, 0, k * .95); g.restore(); } g.fillStyle = k > .5 ? '#ffe488' : '#3a3478'; g.strokeStyle = k > .5 ? '#fff6cf' : '#8f86cc'; g.lineWidth = max(1.4, s * .09); g.lineJoin = 'round'; g.beginPath(); g.arc(x, y - s * .35, s * .72, 2.2, 7.22); g.lineTo(x + s * .3, y + s * .52); g.lineTo(x - s * .3, y + s * .52); g.closePath(); g.fill(); g.stroke(); g.fillStyle = k > .5 ? '#f2664a' : '#6f66ae'; g.fillRect(x - s * .3, y + s * .6, s * .6, s * .13); g.fillRect(x - s * .22, y + s * .8, s * .44, s * .13); line(g, [[x - s * .22, y - s * .3], [x - s * .08, y - s * .05], [x + s * .08, y - s * .3], [x + s * .22, y - s * .05]], k > .5 ? '#c2502c' : '#8f86cc', max(1, s * .07)); }

  // From one to many: a small cloud on the line between Earth and the Sun. Only at the very end some spread along Earth's path.
  const orbA = () => L(.43 * W, .29 * W);
  function cloud(st, n, later, a = 1) {
    if (a <= 0) return; const A0 = orbA(), b = st.ey - st.y, cx = st.x, cy = mix(st.ey, st.y, .36); g.save(); g.globalAlpha *= a; if (n > 0) put(g, A.warm, cx, cy, S * mix(.0006, .0016, clamp(n / 150)), 0, .55);
    if (n > 0) { const s = S * .017; leaf([s, -s * .18, s * .28, s * .86, cx, cy], 1, false, false); }
    for (let i = 1; i < n; i++) { const r = sqrt(i / 150) * S * .058, an = i * 2.39996 + now * .05, z = S * .0052, q = min(1, n - i); g.globalAlpha = a * q * (.7 + .3 * sin(now * 3 + i)); g.fillStyle = i % 3 ? '#ffe488' : '#a7c8ff'; g.fillRect(cx + cos(an) * r * 1.35 - z / 2, cy + sin(an) * r * .8 - z / 2, z, z); }
    if (later > 0) for (let i = 0; i < 150; i++) { const sd = i % 2 ? 1 : -1, an = 1.5708 + sd * (.17 + hash(i) * .95 * later), r = 1 + (hash(i + 60) - .5) * .05, z = S * .0062; g.globalAlpha = a * .95 * later * (.6 + .4 * sin(now * 3 + i)); g.fillStyle = i % 3 ? '#b7a4ff' : '#a7c8ff'; g.fillRect(st.x + cos(an) * A0 * r - z / 2, st.y + sin(an) * b * r - z / 2, z, z); }
    g.restore(); label('later', st.x + cos(.62) * A0 * 1.0, st.y + sin(.62) * b + S * .075, max(16, S * .04), LILAC, 'center', a * later); }
  function steps(t) {
    const st = sysKey(9), k = E(t, .5, 2), a = orbA(), b = st.ey - st.y; space(0, 0); const eR = k < 1 ? S * 2.6 * (st.e / (S * 2.6)) ** k : st.e, ex = mix(W * .6, st.ex, k), ey = mix(H * .9 + S * 2, st.ey, k), vis = seg(k, .45, .9);
    g.save(); g.globalAlpha = vis; g.strokeStyle = '#8f7ed6'; g.lineWidth = 1.8; g.setLineDash([3, 9]); g.lineCap = 'round'; g.beginPath(); g.ellipse(st.x, st.y, a, b, 0, 0, TAU); g.stroke(); g.setLineDash([]); g.restore(); if (vis > 0) { g.save(); g.globalAlpha = vis; light(st.x, st.y, st.R, S * .5, .35 * vis, 70); g.restore(); sun(st.x, st.y, st.R * out(vis), vis); }
    earth(ex, ey, eR, 1.57); if (t < 1.6) { g.save(); g.globalAlpha = 1 - seg(t, .7, 1.2); if (t < 1.2) { g.save(); const z = 1 / (1 + E(t, .1, 1.3) * 2); g.translate(W / 2, H); g.scale(z, z); g.translate(-W / 2, -H); care(9 + t); g.restore(); } g.restore(); cover(seg(t, .3, 1.6)); }
    cloud(st, t < 1.9 ? 0 : t < 3.6 ? 1 : t < 5.4 ? 1 + 23 * seg(t, 3.6, 4.4) : 24 + 126 * seg(t, 5.4, 7.2), E(t, 8.2, 9.8), seg(t, 1.9, 2.3));
    const fs = L(W * .105, min(W * .058, H * .12)), x = L(.37, .765) * W, y0 = L(.66, .3) * H, dy = L(fs * 1.25, fs * 1.75); [['1', 'a first test', 2.1], ['24', 'power for a small town', 3.6], ['5,000', 'less than a thousandth\nof the world\u2019s electricity', 5.4]].forEach(([n, w, t0], i) => { const q = seg(t, t0, t0 + .5), z = max(15, fs * .32), two = w.includes('\n'); label(n, x, y0 + i * dy, fs, '#fff6df', 'right', q); label(w, x + fs * .25, y0 + i * dy - (two ? z * 1.05 : z * .25), z, PAPER, 'left', q); });
  }

  function full(t) {
    const st = sysMix(9, 10, E(t, 0, 1.6)), ff = E(t, 1.4, 7.8), R = S * L(.335, .39); space(0, 0); const o0 = sysKey(9), fade = 1 - seg(t, 0, .9); if (fade > 0) { g.save(); g.globalAlpha = fade * .8; g.strokeStyle = '#8f7ed6'; g.setLineDash([3, 9]); g.lineWidth = 1.8; g.beginPath(); g.ellipse(st.x, st.y, orbA(), o0.ey - o0.y, 0, 0, TAU); g.stroke(); g.restore(); cloud({ ...o0, x: st.x, y: st.y, ey: st.y + o0.ey - o0.y }, 150, 1, 1 - seg(t, 0, .5)); } if (st.ey < H * 1.2) earth(st.ex, st.ey, st.e, 1.57);
    const c = cos(now * .09), s = sin(now * .09), sz = .0315, tilt = p => [p[0] * c + p[2] * s, p[1] * .96 + (p[2] * c - p[0] * s) * .28, (p[2] * c - p[0] * s) * .96 - p[1] * .28];
    const dr = front => { for (const d of B.dots) { if (d[3] > ff * 1.02) continue; const n = tilt(d); if (n[2] >= 0 !== front) continue; const g0 = clamp((ff * 1.02 - d[3]) * 14), r = R * mix(1.35, 1, out(g0)), h = hypot(d[0], d[2]) || 1e-6, a = tilt([-d[2] / h * sz, 0, d[0] / h * sz]), b = tilt([-d[1] * d[0] / h * sz, h * sz, -d[1] * d[2] / h * sz]), X = st.x + n[0] * r, Y = st.y + n[1] * r;
      if (front) { const l = clamp(.42 - n[0] * .4 - n[1] * .45); g.fillStyle = d[3] * 7 % 1 < .07 ? '#ffd98a' : `rgb(${mix(44, 126, l) | 0},${mix(46, 122, l) | 0},${mix(118, 206, l) | 0})`; } else g.fillStyle = `rgb(${mix(236, 190, h * abs(n[0])) | 0},${mix(140, 84, abs(n[0])) | 0},70)`;
      g.globalAlpha = g0; g.beginPath(); g.moveTo(X + (-a[0] - b[0]) * r, Y + (-a[1] - b[1]) * r); g.lineTo(X + (a[0] - b[0]) * r, Y + (a[1] - b[1]) * r); g.lineTo(X + (a[0] + b[0]) * r, Y + (a[1] + b[1]) * r); g.lineTo(X + (-a[0] + b[0]) * r, Y + (-a[1] + b[1]) * r); g.fill(); } g.globalAlpha = 1; };
    put(g, A.glow, st.x, st.y, R * 3.6 / 256, 0, .8 * ff); dr(false); sun(st.x, st.y, st.R); if (ff > 0) put(g, A.warm, st.x, st.y, R * 2.1 / 128, 0, .7 * ff); dr(true);
    const ma = E(t, .5, 1.6), mx = L(.5, .8) * W + (1 - ma) * W * .5, my = L(.845, .53) * H, mr = L(.14, .16) * S, eat = MERCURY * ff; // slice off the used part, by area
    let lo = -1, hi = 1; for (let i = 0; i < 18; i++) { const x = (lo + hi) / 2, ar = (x * sqrt(1 - x * x) + Math.asin(x) + Math.PI / 2) / Math.PI; ar < eat ? lo = x : hi = x; } const cutX = ff > 0 ? lo * mr : -mr * 1.1, wide = B.pk > .5;
    g.save(); g.globalAlpha = .85 * ma; g.strokeStyle = '#cbb8e8'; g.setLineDash([5, 7]); g.lineWidth = 1.8; g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.stroke(); g.restore();
    g.save(); g.translate(mx, my); if (!wide) g.rotate(1.5708); g.save(); g.beginPath(); g.moveTo(mr * 1.2, -mr * 1.2); for (let i = 0; i <= 14; i++) g.lineTo(cutX + (i % 2 ? 1 : -1) * mr * .035 * (.5 + hash(i)), mix(-mr * 1.2, mr * 1.2, i / 14)); g.lineTo(mr * 1.2, mr * 1.2); g.closePath(); g.clip(); g.rotate(wide ? 0 : -1.5708); put(g, A.mercury, 0, 0, mr / 200, 0, ma); g.restore(); g.restore();
    const go = seg(t, 1.6, 2.1) * (1 - seg(t, 7.4, 8.4)); if (go > 0) for (let i = 0; i < 60; i++) { const f = (now * .32 + hash(i)) % 1, h = hash(i + 20) - .5, x0 = wide ? mx + cutX : mx + h * mr * 1.5, y0 = wide ? my + h * mr * 1.5 : my + cutX, tx = st.x + (wide ? R * .92 : h * R), ty = st.y + (wide ? h * R : R * .92), X = mix(x0, tx, f), Y = mix(y0, ty, f) + (wide ? sin(f * Math.PI) * -S * .06 : 0) + (wide ? 0 : 0), z = S * .013 * (1.2 - f * .5); g.save(); g.globalAlpha = go * min(1, f * 6, (1 - f) * 6); g.translate(X, Y); g.rotate(i + now * 1.5); g.fillStyle = f > .55 ? '#8fb4ff' : '#c9b5ab'; g.fillRect(-z / 2, -z / 2, z, z); g.restore(); }
  }

  const sync = clock => { B = getB(); ({ W, H, S, L } = B); now = clock; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.setLineDash([]); return B; };
  const kit = { sync, space, sun, light, earth, leaf, engines, at, craft, stage, moon, label };
  const render = function render(i, t, clock) {
    B = getB(); ({ W, H, S, L } = B); now = clock; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.setLineDash([]);
    if (i === 0) { const k = E(t, 0, 3), q = sysKey(0), R = q.R * (S * 1.7 / q.R) ** (1 - k); space((1 - k) * .03, 0); light(q.x, q.y, R, hypot(W, H) * .62, seg(t, 1.6, 3.2) * .9, 230); sun(mix(W * .42, q.x, k), mix(H * .9, q.y, k), R); }
    else if (i === 1) { const st = sysMix(0, 1, E(t, 0, 2.2)), far = hypot(W, H) * 1.05, a = seg(t, 2.6, 3.6), an = atan2(st.ey - st.y, st.ex - st.x), px = -sin(an), py = cos(an); space(-.04 * E(t, 0, 2.2), 0); light(st.x, st.y, st.R, far, .9 - .3 * a, 240, [st.ex, st.ey, st.e]);
      if (a > 0) { g.save(); const d = hypot(st.ex - st.x, st.ey - st.y), q = g.createLinearGradient(st.x, st.y, st.ex, st.ey); q.addColorStop(0, 'rgba(255,176,56,.35)'); q.addColorStop(1, 'rgba(255,204,84,.92)'); g.fillStyle = q; g.globalAlpha = a; g.beginPath(); const c0 = st.R * .1; g.moveTo(st.x + px * c0, st.y + py * c0); g.lineTo(st.ex + px * st.e * .97, st.ey + py * st.e * .97); g.lineTo(st.ex - px * st.e * .97, st.ey - py * st.e * .97); g.lineTo(st.x - px * c0, st.y - py * c0); g.fill(); for (let j = 0; j < 9; j++) { const f = (now * .3 + j / 9) % 1, r = mix(st.R, d - st.e, f), s = S * .0011; put(g, A.dabs[0], st.x + cos(an) * r, st.y + sin(an) * r, s, an, a, s * .6); } put(g, A.warm, st.ex, st.ey, st.e * 5 / 128, 0, a * (.6 + .2 * sin(now * 3))); g.restore(); }
      sun(st.x, st.y, st.R); earth(st.ex, st.ey, st.e, an); }
    else if (i === 2) { const st = sysMix(1, 2, E(t, 0, 1.6)); space(-.04 + .04 * E(t, 0, 1.6), 0); light(st.x, st.y, st.R, hypot(W, H) * .7, .75 * (1 - seg(t, 2, 4)), 170); shell(t, st); earth(st.ex, st.ey, st.e, 0); }
    else if (i === 3) { const st = sysMix(2, 3, E(t, .2, 2)); space(0, 0); light(st.x, st.y, st.R, hypot(W, H) * .6, .6 * seg(t, 1, 2.5), 150); swarm(t, st, seg(t, .1, 2.8)); earth(st.ex, st.ey, st.e, atan2(st.ey - st.y, st.ex - st.x)); }
    else if (i === 4) { if (t < 1.3) { const st = sysKey(3), k = E(t, 0, 1.9) , z = (S * 2.6 / st.e) ** min(1, k * 1.25), ex = mix(st.ex, W * .5, out(k)), ey = mix(st.ey, H * .55, out(k)), q = z ** .55; space(0, 0); const s2 = { x: ex + (st.x - st.ex) * q, y: ey + (st.y - st.ey) * q, R: st.R * q }; if (s2.x > -s2.R * 3 && s2.y > -s2.R * 3) { g.save(); g.translate(s2.x, s2.y); g.scale(q, q); g.translate(-st.x, -st.y); swarm(t, st, 1); g.restore(); } earth(ex, ey, st.e * z, 0); }
      if (t > .85) { g.save(); g.globalAlpha = seg(t, .85, 1.3); const z = mix(1.5, 1, out(seg(t, .85, 2))); g.translate(W * .4, H * .8); g.scale(z, z); g.translate(-W * .4, -H * .8); if (t < 1.3) { g.drawImage(B.dawn.c, 0, 0, W, H); g.drawImage(B.coast.c, 0, 0, W, H); } else launch(t * 9 / SCENES[4].dur); g.restore(); } if (t < 1.9) cover(seg(t, .35, 1.9)); }
    else if (i === 5) orbit(t); else if (i === 6) unroll(t); else if (i === 7) trip(t);
    else if (i === 8) { const p = E(t, 0, 2); if (p < 1) { arrive(p); town(t, 1 - p); } else town(t); }
    else if (i === 9) { const p = E(t, 0, 2); if (p < 1) { space(-.05 * (1 - p), 0); town(9, max(.0001, p), workM); } care(t, 1 - p); }
    else if (i === 10) steps(t); else full(t);
  };
  render.kit = kit; return render;
}
export { makeCommon, makeSets, makePainter, sprite, put, cut, box, ring, piece, line, disc, arm, E, seg, pop, out, ease, mix, clamp, hash, wave, rng, INK, PAPER, CREAM, CORAL, GOLD, LILAC, TAU };
export const setQ = q => { Q = q; };


// ---------- page ----------
const CSS = `
.sv{position:fixed;inset:0;height:100vh;height:100dvh;overscroll-behavior:none;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;z-index:60;display:flex;flex-direction:column;background:#0b0c30;color:${INK};font:500 16px/1.35 "Hanken Grotesk",system-ui,sans-serif;overflow:hidden;-webkit-user-select:none;user-select:none;color-scheme:light}
.sv *{box-sizing:border-box}
.sv-art{position:relative;flex:1;min-height:0}
.sv canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:default;touch-action:pan-y pinch-zoom;outline:0}
.sv canvas:active{cursor:default}
.sv canvas.sv-grain{z-index:2;pointer-events:none}
.sv-page{position:relative;flex:none;background:${PAPER};padding:10px max(20px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(20px,env(safe-area-inset-left))}
.sv-page>*{position:relative;z-index:3}
.sv-page>svg{position:absolute;left:0;right:0;bottom:calc(100% - 1px);width:100%;height:13px;display:block;z-index:1}
.sv-meta{display:flex;justify-content:space-between;gap:2px 18px;max-width:1120px;margin:0 auto 6px;font:600 15px/1.3 "Saira Semi Condensed","Arial Narrow",sans-serif;color:#5b3a5e}
.sv-meta p{margin:0;white-space:nowrap}
.sv-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px 36px;align-items:center;max-width:1120px;margin:0 auto}
.sv-caps{display:grid}
.sv-caps p{grid-area:1/1;margin:0;font-size:28px;line-height:1.28;font-weight:500;text-wrap:balance;opacity:0;visibility:hidden;transition:opacity .35s,visibility 0s .35s;-webkit-user-select:text;user-select:text}
.sv-caps p.on{opacity:1;visibility:visible;transition:opacity .5s .1s}
.sv-ctl{display:grid;justify-items:center;gap:4px}
.sv-btns{display:flex;align-items:center;gap:10px}
.sv button{appearance:none;border:0;margin:0;padding:0;min-height:0;cursor:pointer;font:600 16px/1 "Saira Semi Condensed","Arial Narrow",sans-serif;color:${INK};background:none;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;touch-action:manipulation;transition:background .15s,transform .15s}
.sv button svg{display:block;fill:currentColor}
.sv .sv-rnd{width:52px;height:52px;background:#f3bf62}
.sv .sv-rnd:hover:not(:disabled){background:#ecae45}
.sv .sv-play{width:72px;height:72px;background:${INK};color:${PAPER}}
.sv .sv-play:hover{background:#2f2a72}
.sv button:active:not(:disabled){transform:scale(.95)}
.sv button:disabled{opacity:.4;cursor:default}
.sv button:focus-visible{outline:3px solid #c2321c;outline-offset:3px}
.sv-dots{display:flex;flex-wrap:wrap;justify-content:center;max-width:340px}
.sv .sv-dots button{width:26px;height:28px}
.sv-dots i{display:block;width:20px;height:6px;border-radius:3px;overflow:hidden;background:#1c165033;transition:height .15s}.sv-dots i::after{content:'';display:block;height:100%;background:${INK};transform:scaleX(var(--p,0));transform-origin:left}.sv .sv-dots button:hover i{height:10px}
.sv-dots .was i::after{transform:none;background:#a8703c}
.sv-dots [aria-current] i{height:10px}
.sv-top{position:absolute;z-index:4;top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));display:flex;gap:8px}
.sv .sv-top button{height:44px;padding:0 16px;gap:8px;background:${PAPER}}
.sv .sv-top button:hover{background:#fff0c4}
.sv .sv-top button[hidden]{display:none}.sv .sv-site{display:inline-flex;align-items:center;height:44px;padding:0 16px;border-radius:22px;background:${CORAL};color:#1a0d1f;font:600 18px/1 "Saira Semi Condensed","Arial Narrow",sans-serif;text-decoration:none;white-space:nowrap}.sv .sv-site:focus-visible{outline:3px solid #fff;outline-offset:2px}.sv.tall .sv-top [data-a=share] span{display:none}.sv.tall .sv-top [data-a=share]{width:44px;padding:0}
.sv .sv-top button:focus-visible{outline-color:#fff}
.sv .sv-top .sv-full{width:44px;padding:0}.sv .sv-say.off{background:none;box-shadow:inset 0 0 0 2px ${INK}8c}.sv .sv-say.off:hover{background:#f3bf6266}
.sv-flash{position:absolute!important;z-index:5;left:50%;top:38%;translate:-50% -50%;display:flex;align-items:center;gap:10px;height:56px;padding:0 24px 0 18px;border-radius:28px;background:#0c0a2ce0;color:#fff6df;font:600 20px/1 "Saira Semi Condensed","Arial Narrow",sans-serif;opacity:0;pointer-events:none;transition:opacity .35s}.sv-flash.on{opacity:1;transition:none}.sv-flash svg{fill:currentColor}
.sv [hidden]{display:none!important}
.sv .sv-start{position:absolute;z-index:4;left:50%;top:50%;translate:-50% -50%;height:64px;padding:0 26px 0 20px;gap:10px;background:${PAPER};font-size:20px;white-space:nowrap}.sv .sv-start:active{translate:-50% -50%}
.sv.touch .sv-page{touch-action:pan-y pinch-zoom}.sv.touch .sv-caps p{-webkit-user-select:none;user-select:none}.sv.touch .sv-dots{pointer-events:none;max-width:min(330px,100%)}.sv.touch .sv-dots button,.sv.touch.tall .sv-dots button{width:18px;height:18px}.sv.touch .sv-dots i{width:14px;height:6px}
.sv-live{position:absolute!important;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.sv.tall .sv-page{padding-top:6px}.sv.tall .sv-meta{display:block}.sv.tall .sv-meta p{margin:0;white-space:normal}
.sv.tall .sv-meta span{display:none}@media(max-width:379px){.sv.tall .sv-rnd{width:44px;height:44px}.sv.tall .sv-play{width:60px;height:60px}.sv.tall .sv-btns{gap:7px}}
.sv.tall .sv-row{grid-template-columns:minmax(0,1fr)}
.sv.tall .sv-caps p{font-size:22px}
.sv.tall .sv-dots button{width:28px}
.sv.low .sv-page{padding-top:4px;padding-bottom:8px}
.sv.low .sv-caps p{font-size:22px;line-height:1.2}
.sv.low .sv-meta{margin-bottom:2px;max-width:none}.sv.low .sv-row{max-width:none;gap:6px 24px}.sv.low .sv-top button{height:44px}.sv.low .sv-play{width:52px;height:52px}.sv.low .sv-rnd{width:44px;height:44px}
.sv-next{position:absolute;inset:0;z-index:3;display:grid;align-content:center;justify-items:center;gap:14px;padding:calc(64px + env(safe-area-inset-top)) max(20px,env(safe-area-inset-right)) 26px max(20px,env(safe-area-inset-left));overscroll-behavior:contain;-webkit-overflow-scrolling:touch;background:rgba(12,10,44,.8);overflow:auto;animation:sv-in .5s ease-out}@keyframes sv-in{from{opacity:0}}
.sv-next h2{margin:0;color:#fff6df;font:600 26px/1.2 "Saira Semi Condensed","Arial Narrow",sans-serif}
.sv-cards{display:grid;grid-template-columns:repeat(3,minmax(0,290px));gap:18px;justify-content:center;width:100%}.sv .sv-cards button{display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;border-radius:10px;overflow:hidden;background:${PAPER};text-align:left;transition:transform .2s}.sv .sv-cards button:hover{transform:translateY(-4px)}.sv .sv-cards button:focus-visible{outline-color:#fff}
.sv .sv-cards canvas{position:static;inset:auto;width:100%;height:auto;aspect-ratio:8/5;cursor:pointer}.sv-cards span{padding:10px 14px 13px;font:600 18px/1.25 "Saira Semi Condensed","Arial Narrow",sans-serif}
.sv-src{margin:0;max-width:62ch;text-align:center;color:#fff6df;font:500 15px/1.5 "Saira Semi Condensed","Arial Narrow",sans-serif}.sv-src a{color:#fff6df}
.sv .sv-again{height:44px;padding:0 18px;color:#fff6df;box-shadow:inset 0 0 0 1.5px #fff6df}
.sv.tall .sv-next{align-content:start}.sv.tall .sv-cards{grid-template-columns:1fr;gap:10px}.sv.tall .sv-cards button{flex-direction:row;align-items:center}.sv.tall .sv-cards canvas{width:38%;flex:none}.sv.tall .sv-cards span{font-size:17px}.sv.low .sv-again{display:none}.sv.low .sv-next{gap:8px;padding:58px max(14px,env(safe-area-inset-right)) 10px max(14px,env(safe-area-inset-left))}.sv.low .sv-cards{grid-template-columns:repeat(3,minmax(0,200px))}.sv.low .sv-cards span{font-size:15px;line-height:1.15;padding:5px 10px 7px}.sv.low .sv-cards canvas{aspect-ratio:2/1;object-fit:cover}.sv.low .sv-next h2{font-size:20px}
@media (prefers-reduced-motion:reduce){.sv *{transition:none!important}}`;
const ICON = { share: 'M18 15.500a3 3 0 0 0-2.300 1.100l-6.900-3.700a3 3 0 0 0 0-1.800l6.900-3.700A3 3 0 1 0 15 5.500l.1.700-6.900 3.700a3 3 0 1 0 0 4.200l6.900 3.700-.1.700a3 3 0 1 0 3-3z', play: 'M7 4.5v15a1 1 0 0 0 1.5.9l12.6-7.5a1 1 0 0 0 0-1.8L8.500 3.600A1 1 0 0 0 7 4.500z', pause: 'M6 4h4.500v16H6zM13.500 4H18v16h-4.500z', back: 'M15.500 4.500 7 12l8.500 7.500 2-2.200L11.500 12l6-5.300z', next: 'M8.500 4.500 17 12l-8.500 7.500-2-2.200L12.500 12l-6-5.300z', replay: 'M12 5a7.500 7.500 0 1 1-7.200 5.400l2.600.8A4.800 4.800 0 1 0 12 7.700V11L5.800 6 12 1z', mute: 'M3 9v6h4l6 5V4L7 9zM15.200 9.600l1.700-1.700 2.100 2.100 2.100-2.100 1.700 1.700-2.100 2.100 2.100 2.100-1.700 1.700-2.100-2.100-2.100 2.100-1.700-1.700 2.100-2.100z', full: 'M4 4h6v2.500H6.500V10H4zM14 4h6v6h-2.500V6.500H14zM4 14h2.500v3.500H10V20H4zM17.500 14H20v6h-6v-2.500h3.500z', shut: 'M6.200 4.400 12 10.200l5.800-5.800 1.800 1.800-5.800 5.800 5.800 5.800-1.800 1.800-5.800-5.800-5.800 5.800-1.800-1.800 5.800-5.800-5.800-5.800z', say: 'M3 9v6h4l6 5V4L7 9zM15.500 8a5 5 0 0 1 0 8v-2.500a2.600 2.600 0 0 0 0-3zM15.500 3.800a9 9 0 0 1 0 16.400v-2.300a6.900 6.900 0 0 0 0-11.800z' };
const icon = (n, s) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;

let quiet = false;                                                         // the visitor turned the voice off. It stays off for the next film, until the page is loaded again
export function openStory(container, { onClose, onPick, voice = {}, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, film, next = film?.next ?? [], thumb = film?.thumb, link, site } = {}) {
  const SC = film?.scenes ?? SCENES, PT = film?.parts ?? PART, HEAD = SC.flatMap((s, i) => s.sub ? [] : [i]);
  const el = document.createElement('div'), before = document.activeElement, last = SC.length - 1;
  el.className = 'sv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', film?.label ?? 'The simple story: a picture story');
  const rr = rng(9); let edge = 'M0 14'; for (let x = 0; x <= 1000; x += 8) edge += `L${x} ${(3 + rr() * 2.4 + 3 * sin(x / 90) + 1.6 * sin(x / 31)).toFixed(1)}`; edge += 'L1000 14Z';
  el.innerHTML = `<style>${CSS}</style><div class="sv-art"><canvas class="sv-paint" aria-hidden="true"></canvas><button type="button" class="sv-start" data-a="start" hidden></button></div>
<div class="sv-page"><svg viewBox="0 0 1000 14" preserveAspectRatio="none" aria-hidden="true"><path fill="${PAPER}" d="${edge}"/></svg>
<div class="sv-meta"><p class="sv-part"></p><p class="sv-note"></p></div>
<div class="sv-row"><div class="sv-caps">${SC.map(s => `<p aria-hidden="true">${s.text}</p>`).join('')}</div>
<div class="sv-ctl"><div class="sv-btns"><button type="button" class="sv-rnd" data-a="replay" aria-label="Start again" title="Start again">${icon('replay', 24)}</button><button type="button" class="sv-rnd" data-a="back" aria-label="Back" title="Back">${icon('back', 26)}</button><button type="button" class="sv-play" data-a="play"></button><button type="button" class="sv-rnd" data-a="next" aria-label="Next" title="Next">${icon('next', 26)}</button><button type="button" class="sv-rnd sv-say" data-a="say" hidden></button></div>
<div class="sv-dots" role="group" aria-label="Scenes">${HEAD.map((i, k) => `<button type="button" data-i="${i}" aria-label="Scene ${k + 1} of ${HEAD.length}"><i></i></button>`).join('')}</div></div></div></div>
<canvas class="sv-grain" aria-hidden="true"></canvas>
<div class="sv-top">${site ? `<a class="sv-site" href="${site}">See the project in 3D</a>` : ''}<button type="button" data-a="share" ${link ? '' : 'hidden'}>${icon('share', 18)}<span>Share</span></button><button type="button" class="sv-full" data-a="full" aria-label="Full screen" title="Full screen" hidden>${icon('full', 20)}</button><button type="button" data-a="close" ${site ? 'hidden' : ''}>${icon('shut', 16)}<span>Close</span></button></div><div class="sv-flash" aria-hidden="true"></div><div class="sv-live" aria-live="polite"></div>`;
  container.appendChild(el);
  const $ = s => el.querySelector(s), cv = $('.sv-paint'), g = cv.getContext('2d', { alpha: false }), btn = a => $(`[data-a=${a}]`), caps = [...el.querySelectorAll('.sv-caps p')], dots = [...el.querySelectorAll('.sv-dots button')];
  const isReduced = () => typeof reduced === 'function' ? reduced() : !!reduced, still = isReduced(), touch = matchMedia('(pointer: coarse)').matches;
  let i = 0, t = 0, clock = 40, free = !touch && (navigator.userActivation?.hasBeenActive ?? true), playing = !still && free, started = free || still, ended = false, closed = false, raf = 0, prev = 0, scale = 1, A, B, paint, slow = 0, frames = 0;

  function layout() {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; el.classList.toggle('tall', w < 760 && h > w * .9); el.classList.toggle('low', h < 520);
    const a = $('.sv-art'), W = a.clientWidth, H = max(120, a.clientHeight), d = min(window.devicePixelRatio || 1, 2, sqrt(3.2e6 / (W * H))); if (B && B.W === W && B.H === H && B.d === d) return;
    Q = max(1, d); A ||= makeCommon(); B = makeSets(W, H); B.d = d; size(); paint ||= (film?.painter ?? makePainter)(g, A, () => B);
    const gr = $('.sv-grain'), n = 256, tile = document.createElement('canvas'); tile.width = tile.height = n; const tg = tile.getContext('2d'), im = tg.createImageData(n, n), r = rng(3); for (let k = 0; k < n * n; k++) { const v = r() < .5 ? 0 : 255; im.data[k * 4] = v; im.data[k * 4 + 1] = v ? 240 : 10; im.data[k * 4 + 2] = v ? 215 : 50; im.data[k * 4 + 3] = r() * r() * 30; } tg.putImageData(im, 0, 0); gr.width = w; gr.height = h; const gg = gr.getContext('2d'); gg.fillStyle = gg.createPattern(tile, 'repeat'); gg.fillRect(0, 0, w, h);
    draw();
  }
  function size() { cv.width = Math.round(B.W * B.d * scale); cv.height = Math.round(B.H * B.d * scale); }
  function draw() { if (!B || closed) return; g.setTransform(B.d * scale, 0, 0, B.d * scale, 0, 0); paint(i, still || !started ? SC[i].still : min(t, SC[i].dur), clock); }

  // Read aloud: a recorded voice when there is one, otherwise the most natural voice this browser has.
  const synth = window.speechSynthesis; let aloud = true, talking = false, talkEnd = 0, holdEnd = 0, ac = null, node = null, vol = null; const tape = {}; // sound is decoded here, so it also plays where a page may not use <audio>
  const clip = k => { const v = SC[k].voice ?? [film?.id ?? 'story', k], r = voice[v[0]]; return r?.cues?.[v[1]] ? { id: v[0], src: r.src, from: r.cues[v[1]][0], to: r.cues[v[1]][1] } : null; };
  const best = () => { const en = synth.getVoices().filter(v => /^en/i.test(v.lang)), rank = v => (/natural|neural|premium|enhanced|online/i.test(v.name) ? 8 : 0) + (/google/i.test(v.name) ? 5 : 0) + (/samantha|serena|daniel|karen|moira|ava|allison/i.test(v.name) ? 4 : 0) + (/GB|AU|IE/i.test(v.lang) ? 1 : 0) - (/microsoft (david|zira|mark|hazel|george|susan)(?!.*natural)/i.test(v.name) ? 2 : 0); return en.sort((a, b) => rank(b) - rank(a))[0]; };
  const voices = () => { try { if (clip(0) || synth && synth.getVoices().length) btn('say').hidden = false; sound(); } catch {} };
  const hush = () => { try { synth?.cancel(); } catch {} if (node) { node.onended = null; try { node.stop(); } catch {} node = null; } talking = false; };
  const load = c => tape[c.id] ??= fetch(new URL('.' + c.src, import.meta.url)).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b));
  function speak() {
    hush(); const c = clip(i), at = i; if (!aloud || !started || !c && quiet) return; talking = true; talkEnd = performance.now() + 25000; holdEnd = performance.now() + 2500;
    if (c) { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (!vol) { vol = ac.createGain(); vol.connect(ac.destination); vol.gain.value = quiet ? 0 : 1; } if (playing || !raf) ac.resume(); load(c).then(buf => { if (at !== i || !aloud || closed || node) return; node = ac.createBufferSource(); node.buffer = buf; node.connect(vol); node.onended = () => { node = null; if (at === i) talking = false; }; holdEnd = 0; node.start(0, c.from, c.to - c.from); talkEnd = performance.now() + (c.to - c.from) * 1000 + 4000; }).catch(e => { console.error(e); talking = false; holdEnd = 0; }); return; }
    holdEnd = 0; if (!synth) { talking = false; return; } const u = new SpeechSynthesisUtterance(SC[i].text), v = best(); if (v) u.voice = v; u.lang = v ? v.lang : 'en-GB'; u.rate = .95; u.pitch = 1.03; u.onend = u.onerror = () => { if (at === i) talking = false; }; synth.speak(u); }
  // The voice goes on in silence when it is turned off, so it is at the right word when it comes back.
  function sound() { const b = btn('say'), l = quiet ? 'Turn the voice on' : 'Turn the voice off'; b.innerHTML = icon(quiet ? 'mute' : 'say', 24); b.classList.toggle('off', quiet); b.setAttribute('aria-label', l); b.title = l + ' (M)'; }
  let ft = 0; function flash(n, text) { const f = $('.sv-flash'); f.innerHTML = icon(n, 26) + text; f.classList.add('on'); clearTimeout(ft); ft = setTimeout(() => f.classList.remove('on'), 700); }
  // The end: three films that answer the next question.
  let stops = [], sheet = null;
  function more(on) {
    if (on === !!sheet) return; if (!on) { stops.forEach(f => f()); stops = []; sheet.remove(); sheet = null; return; } if (!next.length || !onPick) return;
    sheet = Object.assign(document.createElement('div'), { className: 'sv-next', innerHTML: `<h2>Watch next</h2><div class="sv-cards">${next.map(n => `<button type="button" data-next="${n.id}"><canvas aria-hidden="true"></canvas><span></span></button>`).join('')}</div><button type="button" class="sv-again" data-a="play">Watch this one again</button>${film?.sources?.length ? `<p class="sv-src">Where the facts come from: ${film.sources.map(([, u]) => `<a href="${u}" target="_blank" rel="noopener"></a>`).join(' · ')}</p>` : ''}` });
    sheet.querySelectorAll('.sv-src a').forEach((a, k) => { a.textContent = film.sources[k][0]; });
    sheet.querySelectorAll('.sv-cards span').forEach((x, k) => { x.textContent = next[k].title; }); $('.sv-art').append(sheet); if (thumb) sheet.querySelectorAll('canvas').forEach((c, k) => stops.push(thumb(c, next[k].id, still))); sheet.querySelector('button').focus({ preventScroll: true, focusVisible: !touch });
  }

  function ui() {
    const s = SC[i]; caps.forEach((p, k) => { p.classList.toggle('on', k === i); p.setAttribute('aria-hidden', k !== i); }); $('.sv-live').textContent = s.text; $('.sv-part').textContent = PT[s.part]; $('.sv-note').innerHTML = s.note + (s.more ? `<span>: ${s.more}</span>` : '');
    const at = HEAD.findLastIndex(h => h <= i); dots.forEach((d, k) => { k === at ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current'); d.classList.toggle('was', k < at); if (k > at) d.style.setProperty('--p', 0); }); btn('back').disabled = i === 0; btn('next').disabled = i === last; btns();
  }
  function btns() { const b = btn('play'), n = ended ? 'replay' : playing ? 'pause' : 'play', l = ended ? 'Play again' : playing ? 'Pause' : 'Play'; b.hidden = still; btn('start').hidden = still || started; if (b.dataset.n !== n) { b.dataset.n = n; b.innerHTML = icon(n, 34); } b.setAttribute('aria-label', l); b.title = l; }
  function go(k, from = 0) { more(false); i = clamp(k, 0, last); t = from; ended = false; ui(); speak(); if (still || !raf) draw(); wake(); }
  // On a phone nothing starts by itself. The first tap on Play starts the picture and the voice together, because a phone only allows sound after a tap.
  function begin() { started = playing = true; try { navigator.audioSession.type = 'playback'; } catch {} go(i); btns(); btn('play').focus({ preventScroll: true, focusVisible: !touch }); }
  function setPlay(p) { if (still) return; if (p && !started) return begin(); if (p && ended) { playing = true; go(0); return; } playing = p; if (aloud) { if (clip(i)) { p ? ac?.resume() : ac?.suspend(); } else try { p ? synth.resume() : synth.pause(); } catch {} } btns(); wake(); }
  async function share() { const data = { title: film?.label ?? 'What is a Dyson swarm? The film', url: link }; if (touch && navigator.share) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(link); } catch { const x = Object.assign(document.createElement('textarea'), { value: link }); el.append(x); x.select(); document.execCommand('copy'); x.remove(); } flash('share', 'Link copied'); $('.sv-live').textContent = 'Link copied'; }
  const act = { share, start: () => setPlay(true), play: () => setPlay(!playing || ended), back: () => go(i - 1, still ? 0 : 0), next: () => go(i + 1), replay: () => { if (!still && !started) { i = 0; return begin(); } if (!still) playing = true; go(0); btns(); if (aloud) ac?.resume(); }, close, full: () => { document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.().catch(() => {}); },
    say: () => { quiet = !quiet; sound(); flash(quiet ? 'mute' : 'say', quiet ? 'Voice off' : 'Voice on'); if (!still && !started) { if (!quiet) begin(); return; } if (vol) vol.gain.setTargetAtTime(quiet ? 0 : 1, ac.currentTime, .03); else if (quiet) hush(); else speak(); if (!quiet && playing) ac?.resume(); } };

  function frame(ms) {
    raf = 0; if (closed) return; const dt = min(.05, max(0, (ms - (prev || ms)) / 1000)); const raw = ms - prev; prev = ms;
    if (playing && !ended) { if (!(aloud && talking && !node && performance.now() < holdEnd)) t += dt; clock += dt; dots[HEAD.findLastIndex(h => h <= i)]?.style.setProperty('--p', min(1, t / SC[i].dur).toFixed(3)); if (t >= SC[i].dur && !(aloud && talking && performance.now() < talkEnd)) { if (i < last) { i++; t = 0; ui(); speak(); } else { ended = true; playing = false; btns(); more(true); } } }
    else if (ended) clock += dt;                                       // the last picture stays alive
    draw();
    if (raw < 200 && ++frames > 20) { slow = mix(slow, raw, .05); if (slow > 24 && scale > .55) { scale *= .8; slow = 0; frames = 0; size(); draw(); } } // drop resolution on slow devices
    if (playing || ended) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && !still && !closed && (playing || ended)) { prev = 0; raf = requestAnimationFrame(frame); } }

  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key, onBtn = e.target.closest?.('button');
    if (k === 'Tab') { const f = [...el.querySelectorAll('button,.sv-src a,.sv-site')].filter(b => !b.disabled && b.offsetParent !== null); if (!f.length) return; const n = f.indexOf(document.activeElement); if (e.shiftKey ? n <= 0 : n === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } e.stopPropagation(); return; }
    const m = { ArrowRight: 'next', ArrowLeft: 'back', PageDown: 'next', PageUp: 'back', Escape: 'close', Home: 'replay', k: 'play', r: 'say', m: 'say', M: 'say', f: 'full' }[k] || (k === ' ' && !onBtn ? 'play' : null);
    e.stopPropagation(); if (!m) return; e.preventDefault(); if (m === 'next' && i === last || m === 'back' && i === 0 || m === 'say' && btn('say').hidden) return; act[m]();
  }
  function click(e) { const b = e.target.closest('button'); if (!b) { if (e.target !== cv || swiped) return; const x = (e.clientX - el.getBoundingClientRect().left) / el.clientWidth; if (finger && (started || still) && (x < .22 || x > .78)) return turn(x < .5 ? -1 : 1); if (!still) { act.play(); if (!ended) flash(playing ? 'play' : 'pause', playing ? 'Play' : 'Pause'); } return; } if (b.dataset.next) { const id = b.dataset.next; close(); onPick(id); return; } if (b.dataset.i) go(+b.dataset.i); else act[b.dataset.a]?.(); if (b.dataset.a === 'share') return; if (b.disabled) (still ? btn('replay') : btn('play')).focus(); }
  function vis() { if (document.hidden) { if (playing) setPlay(false); else if (aloud) hush(); if (raf) cancelAnimationFrame(raf); raf = 0; } else wake(); } // stops, and waits for a new tap on Play
  const gone = () => { if (playing) setPlay(false); };
  // Touch: swipe for the next or the last scene. A tap on the right or left edge does the same, a tap in the middle is play or pause.
  let down = null, swiped = false, finger = false;
  const press = e => { swiped = false; finger = e.pointerType !== 'mouse'; down = finger && e.isPrimary && !e.target.closest('button,.sv-next') ? [e.clientX, e.clientY, e.timeStamp] : null; };
  const lift = e => { if (!down) return; const dx = e.clientX - down[0], dy = e.clientY - down[1], ms = e.timeStamp - down[2]; down = null; if (abs(dx) < 40 || abs(dx) < abs(dy) * 1.4 || ms > 1500) return; swiped = true; turn(dx < 0 ? 1 : -1); };
  const turn = d => { if (d > 0 ? i < last : i > 0) { d > 0 ? act.next() : act.back(); if (aloud && playing) ac?.resume(); } };

  let rt = 0; const ro = new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(layout, B ? 120 : 0); }); ro.observe($('.sv-art'));
  btn('start').innerHTML = `${icon('play', 26)}Play with sound`; btn('full').hidden = !document.fullscreenEnabled || touch; el.classList.toggle('touch', touch); el.addEventListener('pointerdown', press); el.addEventListener('pointerup', lift); el.addEventListener('pointercancel', () => { down = null; }); window.addEventListener('pagehide', gone);
  el.addEventListener('click', click); window.addEventListener('keydown', key, true); document.addEventListener('visibilitychange', vis); voices(); synth?.addEventListener?.('voiceschanged', voices);
  ui(); layout(); document.fonts?.ready.then(() => { if (!closed) layout(); }); (still ? btn('next') : started ? btn('play') : btn('start')).focus({ preventScroll: true, focusVisible: !touch }); if (started) speak(); wake();

  function close() { if (closed) return; closed = true; if (document.fullscreenElement === el) document.exitFullscreen().catch(() => {}); if (raf) cancelAnimationFrame(raf); clearTimeout(rt); ro.disconnect(); window.removeEventListener('keydown', key, true); document.removeEventListener('visibilitychange', vis); window.removeEventListener('pagehide', gone); synth?.removeEventListener?.('voiceschanged', voices); hush(); ac?.close(); more(false); el.remove(); before?.focus?.({ preventScroll: true }); onClose?.(); }
  // seek() is for tests: show scene k at time s and hold it.
  return { close, more, seek(k, s, c = 40) { playing = false; ended = false; i = k; t = s; clock = c + s; ui(); btns(); draw(); }, get state() { return { scene: i, t, playing, ended }; } };
}
