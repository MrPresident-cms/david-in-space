// One calculation for one collector: weight, heat, trip, folding, sway and power must agree. Runs in the page and in Node.
// design(input) -> output. Tonnes, metres, days, degrees C. Every range is about 9 of 10 cases. Nothing here is tested, all of it is calculated or assumed.
// Sources: W = research/solve2/weight.json and weight.py, H = heat.json and heat2.py, T = trip.json, P = power.json and power2.py, S = research/night/stick.json,
// O = research/night/outsider.py, A = research/night/attack.json, B = design book (book/design.py). "G" = our guess, made for this model.
const { sqrt, min, max, ceil, floor, exp, log, tanh, hypot, PI } = Math;
export const START = { width: 245, sheet: 12.5, job: 'laser', share: 1, cooling: 'drawn', arms: 'free', gas: 'drawn', dots: false, stack: '2', reserve: .2, ride: 'slow', body: 'wide' };
export const LIMIT = { plate: 120, film: 70, roll: 1.32, clutch: 40, sway: 6, ring: 37.2, big: 70, up2000: [37.6, 42.3, 47.2], small: 15 };
const SB = 5.670374e-8, K = 273.15, VE = 2500 * 9.80665, ONE = .2039;            // N of push of one engine, 5 kW, 2,500 s (B)
const T4 = x => (max(x, 1) / SB) ** .25 - K, up4 = c => SB * (c + K) ** 4, clamp = (x, a, b) => min(b, max(a, x));
const Phi = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989423 * exp(-z * z / 2) * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - d : d; };
// The designs behind the buttons. Found with research/night/onedesign_search.mjs. The plan on the site and in the book is NOT one of them: it is 'best' with width 205, ride 'direct', body 'wide' (book/model.mjs): 12.5 t, 44 engines at work.
export const PRESET = { drawn: START, best: { width: 175, sheet: 12.5, job: 'laser', share: .85, cooling: 'p53', arms: 'oneway', gas: 'bottles', dots: true, stack: '1', reserve: .15, ride: 'direct', body: 'narrow' }, sail: { width: 49, sheet: 12.5, job: 'board', share: .1, cooling: 'p38', arms: 'oneway', gas: 'bottles', dots: true, stack: '1', reserve: .2, ride: 'direct', body: 'wide' } };
/* Rockets for the straight ride: tonnes to just under escape speed [careful, middle, kind], free width in the nose cone in m, sway needed.
   Our rocket sum (research/night/direct) and published numbers, read on 23 December 2026: NASA launch table 14.9 t for a Falcon Heavy that is thrown away and 6.6 t when it lands, at C3 0.26 (westeastspace.com copy of 28 March 2020), Blue Origin 20 t to the Moon and a nose cone of 8.7 m for the planned 9x4. From memory: 7 t for New Glenn 7x2, 100 t for Starship.
   20 t is a throw to the Moon (C3 about -2). Ours needs C3 -0.3, about 70 to 80 m/s more, which costs roughly 0.5 to 1 t. So the middle value is 19 t. The 17 is our own caution; our own rocket sum went down to 15. */
export const FAR = [
  { name: 'a Falcon 9 that is thrown away', lift: [3.5, 5.5, 6], free: 4.6, hz: 10 }, { name: 'a New Glenn 7x2', lift: [6.5, 7, 10], free: 6.3, hz: 6 },
  { name: 'a Falcon Heavy that is thrown away', lift: [14.9, 15.5, 17.5], free: 4.6, hz: 10 }, { name: 'a New Glenn 9x4, which is only planned', lift: [17, 19, 20], free: 7.9, hz: 6, plan: true },
  { name: 'a Starship that is refuelled in orbit, which nobody has done yet', lift: [50, 100, 100], free: 8, hz: 6, plan: true }];
// name, most panels that fit in the stack (W 3.8), kg per m2, boiling liquid?, mirror strip above the wings? (H)
export const COOL = { drawn: { n: 42, two: false, strip: false }, p38: { n: 38, two: false, strip: true }, p53: { n: 53, two: true, strip: true } };

/* HEAT. sg T^4 of a wing = b + a x heat for each metre of arm. Fitted to the ray sums of H (as drawn 116 C, 63 panels 78 C, idle -1 and -31 C), all within 1.5 degrees.
   "skin": real thin skins and some dead pipes, fitted to the medians of the random cases of H (137, 102, 90, 78 C), within 2 degrees. */
export function heat(Q, L, c) {                                                  // Q in W, L = length of one wing in m, four arms with two wings each
  const [b, a] = c.strip ? [196.4, .1740] : [312.2, .1714], q = Q / (4 * max(L, .6)), ideal = T4(b + a * q); let wing = ideal;
  for (let i = 0; i < 9; i++) wing = T4(b + a * q * (1.11 + .0021 * clamp(wing, 0, 300)));
  return { ideal, wing, plate: wing + (c.two ? 28.5 : 38) };                     // on to the plate under the lasers: joints, plate, liquid (H)
}
const PLATE = 16, NINE = 12.5;                                                   // plate: 9 of 10 cases lie within 16 degrees, 9 of 10 stay under middle + 12.5 (H)
/* rocket package with a kick stage from 350 to 2,000 km (B: 28.0 t for one, 53.5 t for two). Small craft get a small stage (G) */
const stage = pay => { let tot = pay * 1.4; for (let i = 0; i < 60; i++) { const d = min(1.5, .3 * pay) + .1 * (tot - pay); tot = (pay + d * exp(470.24 / 3628.5)) * exp(797.05 / 3628.5); } return tot; };

export function design(input = {}) {
  const I = { ...START, ...input }, w = I.width, s = w / 245, a = s * s, laser = I.job === 'laser', panel = I.job === 'panel', board = I.job === 'board', one = I.arms === 'oneway', c = COOL[I.cooling], straight = I.ride === 'direct' && !panel, narrow = straight && I.body === 'narrow', bot = straight || I.gas === 'bottles', dots = !!I.dots, n2 = I.stack !== '1';
  const flags = [], red = (id, text, fix = '') => flags.push({ level: 'red', id, text, fix }), amber = (id, text, fix = '') => flags.push({ level: 'amber', id, text, fix });
  /* POWER (B 6.1, P). 81.7 MW of sunlight at 245 m */
  const hub = 12 * min(1, w / 49), lit = w * w - hub * hub, sun = 1361 * lit / 1e6, el = sun * .95 * .20;
  const share = panel ? 1 : clamp(I.share, .02, 1);
  /* COOLING. Wings as long as full light needs, but not longer than the stack or the film allows */
  const most = max(1, min(c.n, floor((w / 2 - 2) / 1.25))), loss = L => c.strip ? 4 * 5 * L / max(lit, 1) : 0;
  // The 9% (0.91) is lost where the threads are gathered, on the film, strip by strip (book/ch06.py). It heats the film and not the frame.
  const Qof = (L, sh) => el * .9 * .6 * .97 * .91 * .155 * (1 - loss(L)) * sh * 1e6;    // 9% lost while gathering the threads, 15.5% of the rest stays in the frame as heat (H)
  let n = 0, wing = 0, plate = null, hot = null, light120 = 1;
  if (laser) {
    if (I.panels) n = min(I.panels, most); else { const cool = k => heat(Qof(k * 1.25, 1), k * 1.25, c).plate <= LIMIT.plate; let lo = 0; n = most; while (n - lo > 1) { const m = (n + lo) >> 1; if (cool(m)) n = m; else lo = m; } }
    wing = n * 1.25; const now = heat(Qof(wing, share), wing, c); plate = [now.plate - PLATE * share, now.plate, now.plate + PLATE * share];
    // film right above the wings plus 4 degrees at a small laser. Fitted to H: 76, 70, 68 C without a strip, 67 and 63 C with one
    hot = T4(616 + 83 * (1 - share) + (c.strip ? .123 : .175) * up4(now.ideal)) + 4 * share;
    let lo = 0, hi = 1; if (heat(Qof(wing, 1), wing, c).plate + NINE > LIMIT.plate) { for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; heat(Qof(wing, m), wing, c).plate + NINE * m > LIMIT.plate ? hi = m : lo = m; } light120 = lo; }
  }
  const strip = laser ? loss(wing) : 0, film = laser ? T4((1180.3 - 139.7 * share) / 1.7) : panel ? 63 : 63;   // C. Laser: 49 on, 59 off (B 7.1). Used on board: 61 to 71 (A). Relay piece: 47 to 63 (P)
  const sent = laser ? el * .9 * .6 * .97 * .91 * .85 * (1 - strip) * share : 0, grid = x => sent * x * .5 * .6 * .82 * .74;      // B: laser light to socket
  const used = board ? el * .81 * share : 0;                                     // MW that reach the machines on board (O)
  /* WEIGHT, tonnes: [plan of the book, low, high]. Range = the teams' own */
  const first = straight ? w : min(w, one ? 70 : 49), boom = x => x <= 1 ? 1.1 * x ** 1.54 : 1.1 * x;      // booms: 1.1 t at 173 m (B), 93 kg at 35 m with drives (W). Above 245 m the drawn section only gets longer (G)
  const hinge = s ** .6;                                                         // G: the core shrinks slower than the film. 49 m gives 0.4 t, P has 0.3 to 0.7. Control stays 245 kg down to 49 m
  const skin = (12.5 - I.sheet) * 1.246 * w * w / 1e6;                           // 3.5 micrometres less save 260 kg (W)
  const quarter = clamp(plate ? Qof(wing, 1) / 1.139e6 : 0, 0, 1) ** .4, area = 8 * wing * 2;                   // G: thinner pipes for less heat
  const loop = c.two ? .097 + .0109 * wing : .243 + .0262 * wing;                // t: liquid, pipes, stone sheets, pumps at full heat (H: 1.62, 2.31, 2.64 pumped, 0.67, 0.96, 1.09 boiling)
  const small = .285 * s;                                                        // spools, gas, lid, covers: 220 to 350 kg found later (W)
  let wet = 15 * a + 1, G, dry, dryM, load, inBottles, work;
  for (let k = 0; k < 40; k++) {
    work = clamp(ceil(wet * (straight ? .6 : 1) / ONE - .6), 2, 74); const all = ceil(work * 88 / 74) + (one || straight ? max(2, ceil(8 * work / (straight ? 44 : 74))) : 0), q = (dryM ?? wet * .75) / 14.726;
    G = panel ? [['Film with cells and antennas on both faces', 0, .110 * w * w / 1e3, .215 * w * w / 1e3], ['Booms, core, control, tanks', 0, 2.295 * hinge, 3.67 * hinge], [`${ceil(all / 2)} engines`, 0, .69 * all / 88, 1.1 * all / 88]] : [
      ['Film', 2.119 * a, 2.119 * a - skin, 2.119 * a - skin],
      [laser ? 'Small lasers and electronics on the film' : 'Electronics on the film', 3.001 * a, (laser ? 3.001 : .9) * a, (laser ? 3.001 : 1.8) * a],     // without lasers about 60% of it goes (O)
      ['Wires', .527 * a, .527 * a, .527 * a],
      ['Glass threads', .085 * a * s, (laser ? .36 : 0) * a * s, (laser ? .72 : 0) * a * s],                    // H: 360 to 720 kg
      ['Booms', 1.1 * s, boom(s), boom(s)],
      ['First sail: own booms, thicker glass', 0, one && !straight ? .13 * (first / 70) ** 2 : 0, one && !straight ? .30 * (first / 70) ** 2 : 0],                                // W: 93 kg for 49 m, T: 5 micrometres of glass on 70 m
      ['Core', .75, (I.stack === '2' ? 1.70 : .90) * hinge + (narrow ? 1.2 * hinge : 0), (I.stack === '2' ? 1.90 : 1.28) * hinge + (narrow ? 2.4 * hinge : 0)],            // W: a core that carries a second collector is 0.7 t heavier
      [`${all} engines with power units`, 1.377, .01564 * all, .02354 * all],     // W: 0 to 695 kg more for 88
      ['Control, computers, radio', .245, .245 * min(1, s * 5), .245 * min(1, s * 5)],
      ['Cooling', 2.1075, laser ? area * .0025 + loop * quarter + .096 * hinge + .245 * a : .15 * s, laser ? area * .0035 + loop * quarter + .096 * hinge + .245 * a : .15 * s],   // H: panels 2.5 to 3.5 kg/m2, calm zone 0.245, flaps on the pods 0.096
      ['Laser frame', .76, laser ? .76 : 0, laser ? 1.20 : 0],
      ['Tanks and bottles', .2, straight ? .0109 * 14.726 * q : .2 * q ** .8 + (bot ? .05 * q : 0), straight ? .0163 * 14.726 * q : .2 * q ** .8 + (bot ? .05 * q : 0)],         // T: 200 kg of argon in 50 kg of bottles
      ['Dots, ties and wire against sticking', 0, dots ? .0445 * a : 0, dots ? .0445 * a : 0],                   // S: 26.5 + 1 kg, W: ties 5 to 30 kg
      ['Spools, gas, covers', 0, small * .78, small * 1.22],
      ['The machines that use the power', 0, used * 1.8, used * 9.8]];            // A: 1.8 to 14 kg for each kW, middle 5.8
    if (I.count === 'book') G = G.map(([t, p], i) => { const x = i === 9 ? p * a : p; return [t, p, x, x]; });       // only for the check: the old weights of the book, scaled as W did
    G = G.map(([name, plan, lo, hi]) => ({ name, plan: board || panel ? null : plan, lo, mid: (lo + hi) / 2, hi })); const cut = .9 * hypot(...G.map(g => (g.hi - g.lo) / 2)), mid = G.reduce((x, g) => x + g.mid, 0);
    dry = [mid - cut, mid, mid + cut]; dryM = mid * (1 + I.reserve); load = (straight ? .030 : panel ? .24 : bot ? .3395 : .3188) * dryM; inBottles = bot ? .2 * dryM / 14.726 : 0; const nw = dryM + load + inBottles; if (Math.abs(nw - wet) < 1e-5) break; wet = nw;
  }
  G = G.filter(g => g.hi > 0); const wets = dry.map(d => d * (1 + I.reserve) * wet / dryM), push = work * ONE * (panel ? .6 : 1), acc = push / wet;   // N, mm/s2
  const plan = !board && !panel ? 12.271 : null;                                 // t: what the book counted at 245 m
  /* TRIP to 1.5 million km. T flew it with Moon, Sun and shadow: 0.777 mm/s2 -> 4.19 t of 19.42, push until day 172, arrival 226; 205 m: 0.993 -> 3.08 t of 15.2, 153, 210; 66 engines 0.69 -> 245.
     Heavier craft: the push alone was flown again with trip2.c at 0.69, 0.63 and 0.57: 202, 225 and 253 days, the same share of argon. The arrival was not flown for them. */
  let use, days, arrive, wait;
  if (panel) { use = [.169, .2025, .236].map(x => x * dryM); days = [3822, 4500, 5190].map(v => (dryM + load / 2) * 1e3 * v / push / 86400); arrive = days; wait = 0; }   // to 35,786 km (P)
  else if (straight) { use = [430, 520, 690].map(v => wet * (1 - exp(-v / VE))); days = use.map(u => u * 1e3 * VE / push / 86400); arrive = [36, 42, 50]; wait = 0; }   // direct/: braking 400 to 480 m/s from just under escape speed, up to 605 if the film opens only on day 12, plus corrections. 700 m/s on board, all as gas in bottles
  else if (one) { const f = clamp(.2158 - .0616 * max(0, acc - .777), .2, .22) * wet; use = [f * .95, f, f * 1.07]; const d = 172 + (1 / acc - 1.287) * (acc < .777 ? 178 : 68), z = d + 55; days = [d * .95, d, d * 1.08]; arrive = [z * .95, z, z * 1.08]; wait = z - d; }
  else { const f = .2194 * wet; use = [f, f, f * 1.19]; const d = f * 1e3 * VE / push / 86400; days = [d, d, d * 1.25]; arrive = [d + 39, d + 39, d * 1.25 + 85]; wait = 39; }      // old sum with the Earth only: 80 days, 4.26 t. With Moon and shadow 5.09 t and 185 days (T)
  const boils = straight ? 0 : (bot ? 4.6 : 13) / 1e3 * (load / 4.695) ** (2 / 3) * wait, left = use.map(u => max(0, load - u - boils) + inBottles).reverse(), hold = left.map(x => x / (.020 * dryM / 14.726));     // T: 13 kg a day boil away, 234 kg in 54 days with one ball empty. Holding the place takes 20 kg a year
  const ball = straight ? 0 : 1.54 * (load / 2 / 2.3474) ** (1 / 3);                             // m across, two balls (B)
  /* FOLDING (W, B 4.3). One layer in the roll takes 0.108 mm at 17.3 micrometres of sheet, metal and cells */
  const lay = panel ? .18e-3 : .10829e-3 * (I.sheet + 4.76) / 17.26, roll = sqrt((w > 60 ? .09 : .0225) + max(0, w * w - (w > first ? (first + .4) ** 2 : 0)) / 4 / 1.25 * lay * 4 / PI);
  const bend = 124 * (s <= 1 ? s ** .206 : s ** -2), may = .8 * bend / 1.7;       // N: boom of 173 m 124 N, of 35 m 89 N (W). May push: cut by 0.8, then 1.7 to spare (W 4.10)
  const peel = max(0, w * w - (w > 60 ? 49.4 ** 2 : 0)) / (sqrt(2) * w), base = 11.8 + 7.7 * clamp((w - 49) / 156, -1, 1) * (w < 49 ? .5 : 1);    // m of film edge that one boom peels: 166 at 245 m (S)
  const pull = [base * .7, base + (dots ? .0072 : .071) * peel, base * 1.3 + (dots ? .016 : .72) * peel], spread = dots ? .40 : .58 + .095 * clamp((peel - 33) / 133, 0, 1.3), stuck = 1 - Phi(log(LIMIT.clutch / pull[1]) / spread);      // S: 31 N and 36% above 40 N as drawn, 21 N and 5% with dots
  const need = 51 * base / 19.5;                                                 // N that the European space rule asks of the motor (W 4.10)
  /* ROCKET and SWAY (W 3.7). One 9.2 Hz (light core 7.7 to 10.2), two stacked 3.6 (2.9 to 4.9), upper one in a wide tube 6.7 (6.2 to 7.5). Heavier = slower */
  const f0 = narrow ? [7, 8.7, 10].map(x => x * sqrt(15 / 19.42)) : I.stack === '1' ? [7.7, 9.2, 10.2] : I.stack === '2' ? [2.9, 3.6, 4.9] : [6.2, 6.7, 7.5], sway = f0.map(x => min(25, x * sqrt(19.42 / wet))), tube = I.stack === '2t', packs = wets.map(x => straight ? (I.stack === '1' ? x + min(.4, .1 * x) : 2 * x + min(.8, .2 * x) + (tube ? 1.3 : 0)) : tube ? 2 * x + 2.3 : stage(I.stack === '1' ? x + min(.4, .1 * x) : 2 * x + min(.8, .2 * x))), pack = packs[1];
  // width of the folded package: core of 3.1 m between two film rolls, 6.2 m as drawn. Narrow = core of 2.4 m or less, cooling panels on two floors (G)
  const wide = narrow ? 4.6 : max(laser ? 4.2 : 0, 3.1 * min(1, .5 + w / 240) + 2 * roll + .5), far = straight ? FAR.find(r => pack <= r.lift[1] && wide <= r.free + .001 && (I.stack === '1' || r.free > 7)) ?? FAR[4] : null;
  const slim = w <= 100, today = I.stack === '1' && slim && pack <= LIMIT.small, mid = I.stack === '1' && pack <= LIMIT.ring;
  const rocket = far ? far.name : today ? 'a medium rocket that flies today' : mid ? 'a large rocket for 45 t with a nose cone of 7 m' : 'the largest rocket planned, for 70 t, with a nose cone of 8.7 m', cap = far ? far.lift[1] : today ? LIMIT.small : mid ? LIMIT.ring : tube ? LIMIT.up2000[1] : LIMIT.big;
  const fits = pack <= cap && (roll <= LIMIT.roll || panel);

  /* RED = fails in the middle case. AMBER = fails in the bad cases, or nobody has drawn or tested it */
  const hz = far ? far.hz : today ? 10 : 6, r0 = x => Math.round(x), r1 = x => x.toFixed(1);
  if (far && pack <= cap) { if (packs[2] > far.lift[0]) amber('lift', `Close to the most that the rocket can lift that far: ${r0(packs[0])} to ${r0(packs[2])} t of ${r0(far.lift[0])} to ${r0(far.lift[2])} t.`); if (far.plan) amber('new', `It needs ${far.name}.`); }
  else if (pack > cap) red('lift', `The rocket can not lift it. The package weighs ${r0(pack)} t, and ${r0(cap)} t is the most.`, 'Fly one at a time, make the film smaller or use less light.');
  else { if (packs[2] > cap || (tube && packs[1] > LIMIT.up2000[0]) || (I.stack === '2' && pack > 59.5)) amber('lift', `Close to the most that the rocket can lift: ${r0(packs[0])} to ${r0(packs[2])} t of ${r0(cap)} t.`); if (!today && !mid) amber('new', 'The rocket for it is not built yet, and the strength of its ring is not published.'); }
  if (roll > (panel ? 2.4 : LIMIT.roll)) red('roll', `The rolled film is too thick: ${roll.toFixed(2)} m across, and ${panel ? '2.40' : '1.32'} m fit.`, 'Smaller film or thinner sheet.'); else if (panel && roll > LIMIT.roll) amber('roll', 'The thick film needs the room of the laser frame and the wings too.');
  if (sway[1] < (narrow ? 8 : LIMIT.sway)) red('sway', `It sways too slowly on the rocket: ${r1(sway[1])} times a second, ${hz} are needed.`, 'Fly one at a time, or put the upper one in an outer tube.'); else if (sway[0] < LIMIT.sway || sway[1] < hz) amber('sway', `It may sway too slowly: ${r1(sway[0])} to ${r1(sway[2])} times a second, ${hz} are needed.`);
  if (laser) {
    if (plate[1] > LIMIT.plate) red('plate', `The lasers get too hot: ${r0(plate[1])} °C, and 120 is the goal.`, `Start with ${floor(light120 * 100)}% of the light, or choose better cooling.`); else if (share > light120 + .004) amber('plate', `The lasers may get too hot. In 9 of 10 cases ${floor(light120 * 100)}% of the light is the most.`);
    if (hot > LIMIT.film) red('film', `The film above the cooling wings gets too hot: ${r0(hot)} °C, and 70 is our limit.`, 'Choose cooling with the mirror strip (38 or 53 panels).');
    if (I.cooling === 'drawn') { if (n > 40) red('stack', `${n} thick panels do not fit in the folded stack.`, 'Take 38 thick or 53 thin ones.'); } else if (I.cooling === 'p53') amber('boil', 'Cooling with a boiling liquid was never flown in this size, as far as we know.');
    if (w < 60) amber('frame', 'The laser frame stays 4 m wide, however small the film is. So a small sail carries it badly.');
  }
  if (board) amber('board', `The film is 61 to 71 °C warm, so only small machines of about 10 W each can sit on it.${used ? ` Together they weigh ${used * 9.8 < .95 ? `${r0(used * 1800)} to ${r0(used * 9800)} kg` : `${r1(used * 1.8)} to ${r1(used * 9.8)} t`}.` : ''}`);
  if (panel) amber('panel', 'One panel alone can not send power to the ground. About nine must fly side by side. This panel stays near the Earth.');
  if (straight) { amber('brake', 'The film must be open within about a week, and it must carry the push while the craft brakes. The engines sit on the side of the Sun. It is drawn for 205 m, but nobody has checked it.'); if (narrow) amber('narrow', 'The narrow package is only an idea: a thinner core, cooling panels on two floors, a longer nose cone.'); if (narrow && roll > 1.4) red('narrow', 'The film rolls are too thick for a narrow package.', 'Smaller film or thinner sheet.'); }
  else if (!one) red('arms', 'Engine arms that turn freely are only a wish. They would hit the film rolls.', 'Push only one way and lean the craft.'); else if (!panel && w > 70) amber('sail', 'The first sail must be 70 m wide. Its bigger rolls have no place in the drawing yet.');
  if (!panel && !straight) { if (left[1] < .05 * dryM / 14.726) red('gas', 'The last argon boils away before it arrives. It can not stop.', 'Empty one ball first and take four gas bottles.'); else if (left[0] < .1 * dryM / 14.726) amber('gas', 'In bad cases almost no argon is left at the end.'); }
  if (ball > 1.6) amber('ball', `The argon balls grow to ${ball.toFixed(2)} m. The drawing has room for about 1.54 m.`);
  if (acc < .69 && !panel && !straight) amber('slow', `It is heavy for its engines, so the push takes ${r0(days[1])} days. We have flown only that push in the computer, not the arrival.`);
  if (stuck > .2) red('stick', `The film may stick in its roll. In ${r0(stuck * 100)} of 100 cases a boom needs more than the 40 N that its motor gives.`, 'Print hard dots between the layers.'); else if (stuck > .08) amber('stick', `In ${r0(stuck * 100)} of 100 cases the film sticks more than the motor can pull.`);
  if (need > may) red('boom', `The booms are too long and thin. They may be pushed with ${r0(may)} N, and the space rule asks for ${r0(need)} N.`, 'Shorter booms: 260 m of film is about the most.');
  if (I.sheet < 9 && !panel) amber('sheet', 'Nobody was asked if sheet thinner than 9 micrometres can be made and handled in this width.');
  if (I.reserve < .1) amber('reserve', 'Less than 10% reserve. New machines nearly always get heavier while they are built.');
  return { input: I, groups: G, dry, plan, dryWithReserve: dryM, argon: load + inBottles, wet, wets, pack, packs, rocket, cap, liftRange: far ? far.lift : null, wide, hz, free: far?.free, straight, fits, panels: laser ? n : 0, wing, wingArea: area, plate, hot, film: laser ? [film - 2, film, film + 6] : panel ? [47, 56, 65] : [61, 63, 71], light120: laser ? light120 : 1,
    push, acc, engines: work, days, arrive, argonUsed: use, argonLeft: left, holdYears: hold, ball, roll, boom: w / sqrt(2), pull, stuck, bend, sway,
    power: { sun, electric: el, sent, grid: [grid(.70) * .94, grid(.75), grid(.81)], board: used, near: panel ? 4.4 * a : 0 }, flags, closes: !flags.some(f => f.level === 'red'),
    never: ['How the light of thousands of glass threads becomes one clean beam: 19 larger lasers must take it in and send it out again (only with a laser frame)', 'How the mirror corrects the light while it is hot (only with a laser frame)', ...(straight ? [] : ['How a dead collector comes down']), 'If film, cells and small lasers this light can be made at all'].slice(laser ? 0 : 2) };
}
