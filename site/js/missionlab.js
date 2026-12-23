// Fly the whole mission many times, each time with other bad luck. No step is allowed to be perfect. Same file runs in the page and in test/missionlab_run.mjs.
import { lid } from '../flight/physics.js';
const { exp, log, sqrt, abs, min, max, PI, cos, sin } = Math;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const STEPS = ['Rocket', 'Nose cone', 'Hooks', 'Kick stage', 'Engine pods', 'Small sail', 'Climb', 'Arrival', 'Whole film', 'Cooling', 'Laser cover', 'Beam', 'First year'];
/* what we put in. kind: D documented by others, C calculated in this project, A our guess */
export const INPUT = [
  ['Rocket', 'A rocket that has flown often fails in 3 of 100 flights. In 2024, 8 of 259 launches of all kinds failed', 'D', 'https://www.seradata.com/annual-launch-failure-rate-for-2024-remains-low-despite-kairos-and-jilian-1-failures-in-december'],
  ['Rocket', 'The first flight of a new rocket type fails in 20 of 100. An older count found 3 failures in 10 first flights, so our guess may be too kind', 'A', 'https://www.seradata.com/maiden-flights-are-becoming-more-reliable-2/'],
  ['Nose cone', 'The two halves get a push of 1.8 m/s and turn at 7 degrees a second, but every push is a little different (spread 14% and 28%). We calculate if they touch the collector', 'C'],
  ['Nose cone', 'A lock stays shut: 4 in 1,000', 'A'],
  ['Hooks', 'The ring that opens 24 hooks sticks: 3 in 1,000. Hooks open up to 0.03 s apart. 0.071 s would give half a degree a second', 'C'],
  ['Kick stage', 'Each of its two burns fails in 12 of 1,000', 'A'],
  ['Engine pods', 'Each of the four hinges sticks in 8 of 1,000', 'A'],
  ['Small sail', 'The film pulls on each boom with about 15 N, sometimes 37 or more. The motor slips at 40 N. Two new tries are allowed', 'C'],
  ['Climb', 'The sail gives 543 kW when new, the engines want 443. The radiation belts take 6 to 30% of it', 'C'],
  ['Climb', 'Engines run about 1,600 hours. Half of them would last 9,000 hours, some much less', 'A'],
  ['Climb', 'A piece of space junk or a stone hits the hub: about 4 in 1,000', 'A'],
  ['Arrival', 'About 0.44 t of argon is left, give or take 0.12. As drawn it boils away in 28 to 57 days, and the last drift takes 39', 'C'],
  ['Arrival', 'Straight away from the Earth: braking takes 0.40 to 0.48 km/s, and 0.7 are on board. An error of the rocket of 5 m/s costs about 60 more. Each day that the film opens late costs about 14', 'C'],
  ['Arrival', 'Straight away: a fault in the engines or computers that nobody can repair within two weeks: 3 in 100. The second burn of the rocket fails: 1 in 100', 'A'],
  ['Whole film', 'After four months in its roll the film sticks. Each boom must peel about 166 m of film edge. We calculate 31 N in the middle, and 1 in 3 is above 40 N. With hard dots between the layers and a wire against static charge: 21 N, and 1 in 20 is above. How much of the film really clings is our guess', 'C'],
  ['Whole film', 'The boom itself can have a weak place: it bends at 35 to 100% of the 124 N we calculated', 'A'],
  ['Cooling', '336 hinges, and each sticks in 25 of 100,000. At full light the plate under the lasers gets 158 to 193 °C as drawn. 120 to 145 °C is allowed', 'C'],
  ['Cooling', 'The liquid freezes on the way: 10 in 100 as drawn, 1 in 100 if the pipes fly empty', 'A'],
  ['Laser cover', 'It stays shut: 3 in 1,000', 'A'],
  ['Beam', 'The correcting mirror works while it is hot: we give it 50 in 100, because nobody has shown it. If it fails, the light wave is wrong by 80 to 140 nm in place of 30 to 60', 'A'],
  ['Beam', 'Gathering the light in thin glass threads loses 6 to 13%', 'C'],
  ['First year', 'Small stones make 2 to 16 holes a year in the bare pipes as drawn. With a thin sheet in front of the pipes: 0 to 0.3', 'C'],
  ['First year', 'The centre laser dies: 3 in 100. The computers stop for good: 1 in 100', 'A']];
/** One mission. o = { proven, fixed, luck, direct }. direct: the rocket sends the folded craft straight away from the Earth. No kick stage, no small sail, no climb. luck multiplies every guessed failure rate. */
export function fly(seed, o = {}) {
  const r = rng(seed * 7919 + 13), U = (a, b) => a + (b - a) * r(), N = (m, s) => m + s * sqrt(-2 * log(1 - r() * .9999999)) * cos(2 * PI * r()), LN = (m, s) => m * exp(N(0, s)), LU = (a, b) => exp(U(log(a), log(b))), bad = p => r() < min(1, p * (o.luck ?? 1)), L = [], out = { seed, log: L, lost: null, power: 0 };
  const say = (k, t, s = 'ok') => { L.push([k, s, t]); return s === 'lost' ? (out.lost = k, true) : false; };
  // 0 rocket
  if (r() < (o.proven === false ? .20 : .03)) return say(0, 'The rocket fails. Everything is lost.', 'lost'), out; say(0, 'The rocket reaches low orbit.');
  // 1 nose cone, two different halves
  { if (bad(.004)) return say(1, 'A lock of the nose cone does not open. The package stays shut inside.', 'lost'), out; let g = 9; for (let i = 0; i < 2; i++) g = min(g, lid({ v: max(.2, N(1.8, .25)), w: N(7, 2), a: U(.6, 1), n: 36, coarse: true }).worst); if (g < 0) { if (r() < .6) return say(1, `The nose cone hits the collector ${(-g * 100).toFixed(0)} cm deep. Spools are torn.`, 'lost'), out; say(1, 'The nose cone scrapes along an engine pod. It still works.', 'hurt'); } else say(1, `The nose cone falls away. Smallest gap ${(g * 100).toFixed(0)} cm.`, g < .08 ? 'hurt' : 'ok'); }
  if (o.direct) { if (bad(.01)) return say(0, 'Its second burn fails. The package stays low, and the air pulls it down.', 'lost'), out; say(0, 'It burns again and sends the folded collector away from the Earth.'); }
  // 2 hooks
  { let d = 0; for (let i = 0; i < 4; i++) if (bad(.02)) d++; if (d === 4 || bad(.003)) return say(2, 'The ring sticks half way. The collector cannot leave.', 'lost'), out; const lag = abs(N(0, .012)), w = .5 * lag / .071 * U(.7, 1.3); say(2, `${d ? d + ' of 4 motors dead, the others open the ring. ' : ''}The collector turns with ${w.toFixed(2)}° a second. Gas jets stop it.`, d || w > .25 ? 'hurt' : 'ok'); }
  // 3 kick stage
  if (!o.direct) { if (bad(.012)) return say(3, 'The first burn fails at 350 km. The rocket could have brought it home, but it has already left.', 'lost'), out; if (bad(.012)) return say(3, 'The second burn fails. The path dips too low, and the air pulls it down.', 'lost'), out; say(3, 'Both burns work. It is at 2,000 km.'); }
  // 4 pods
  let pods = 4; for (let i = 0; i < 4; i++) if (bad(.008)) pods--; if (pods < (o.direct ? 2 : 3)) return say(4, `${4 - pods} engine pods stay shut. Not enough push.`, 'lost'), out; say(4, pods < 4 ? o.direct ? `${4 - pods === 1 ? 'One pod stays' : 'Two pods stay'} shut. The others must do it.` : 'One pod stays shut. 66 engines must do it.' : 'All four pods are out.', pods < 4 ? 'hurt' : 'ok');
  // 5 small sail
  const roll = (mid, sp, tries, ease) => { const all = LN(mid, sp); let worst = 0, used = 0; for (let b = 0; b < 4; b++) { let p = all * LN(1, .1), t = 0; while (p > 40 && t < tries) { p *= U(...ease); t++; } worst = max(worst, p); used = max(used, t); } return [worst, used]; };
  if (!o.direct) { const [f, t] = roll(15, .40, 2, [.5, 1.1]); if (f > 40) return say(5, `The small sail sticks. The film pulls with ${f.toFixed(0)} N, and the motors give up at 40. Two new tries do not help.`, 'lost'), out; if (bad(.005)) return say(5, 'The small sail tears from the edge to the hub. Too little power.', 'lost'), out; say(5, t ? `A boom sticks. It rolls back and tries again${t > 1 ? ', twice' : ''}. Then it runs.` : `The small sail opens. Largest pull ${f.toFixed(0)} N.`, t ? 'hurt' : 'ok'); }
  // 6 climb
  let days = 0; if (!o.direct) { const P = 543 * N(1, .05) * min(1, N(.97, .02)), dose = LU(.06, .30), P2 = P * (1 - dose), engines = pods * 22, share = min(1, P2 / 443, engines / 74); if (bad(.004)) return say(6, 'A piece of junk of 1 cm hits the hub at 10 km/s. Silence.', 'lost'), out; const hrs = 80 * 24 / share * min(74, engines) / engines; let dead = 0; for (let i = 0; i < engines; i++) if (LN(9000, .75) < hrs) dead++; const alive = engines - dead, sh2 = min(share, alive / 74); days = 80 / ((share + sh2) / 2); if (sh2 < .55) return say(6, `${dead} engines are worn out and the sail gives ${P2.toFixed(0)} kW. It never gets away from the Earth.`, 'lost'), out; say(6, `${dead} of ${engines} engines die. The radiation belts take ${(dose * 100).toFixed(0)}% of the power. The push takes ${days.toFixed(0)} days in place of 80.`, days > 88 || dead > 8 ? 'hurt' : 'ok'); }
  // 7 arrival
  const arrive = () => { let left = N(.44, .12) - max(0, days - 88) * .002; const boil = o.fixed ? .05 : min(1, 39 / U(28, 57)), kept = max(0, left) * (1 - boil), need = LU(.03, .10); if (kept < need) return say(7, `Only ${(kept * 1000).toFixed(0)} kg of argon is left, ${(need * 1000).toFixed(0)} kg are needed to stop. ${o.fixed ? 'It was used up on the way.' : 'The rest has boiled away.'} The collector drifts past its place.`, 'lost'); say(7, `It stops at its place with ${((kept - need) * 1000).toFixed(0)} kg of argon left.`, kept - need < .1 ? 'hurt' : 'ok'); };
  if (!o.direct && arrive()) return out;
  // 8 film
  let film = 1, tries = 0; { const [f, t] = roll(o.fixed ? 20.7 : 31.3, o.fixed ? .40 : .675, 2, [.55, 1.05]), weak = 124 * U(.35, 1); tries = t; if (min(f, 40) + 10 > weak) return say(8, `A weak place in a boom gives way at ${weak.toFixed(0)} N. The boom folds, and the film hangs loose.`, 'lost'), out; if (f > 40) { film = U(.15, .85); if (film < .5) return say(8, `The film sticks after four months in its roll (${f.toFixed(0)} N). Only ${(film * 100).toFixed(0)}% comes out, and one side pulls. It starts to tumble.`, 'lost'), out; say(8, `The film sticks (${f.toFixed(0)} N). ${(film * 100).toFixed(0)}% is out, and it stays like that.`, 'hurt'); } else { if (bad(.02)) { film = U(.8, .97); say(8, `A tear runs ${U(2, 30).toFixed(0)} m and stops at the yarn. ${(film * 100).toFixed(0)}% still works.`, 'hurt'); } else say(8, t ? 'It sticks, rolls back and tries again. Then the whole film is open.' : `The whole film is open. Largest pull ${f.toFixed(0)} N.`, t ? 'hurt' : 'ok'); } }
  // straight away: brake with the film open
  if (o.direct) { if (bad(.03)) return say(7, 'The engines do not start in time, and nobody can repair them within two weeks. It flies past its place and goes round the Sun.', 'lost'), out; const late = tries * 3, need = max(380, N(440, 25)) + abs(N(0, 5)) * 12 + late * 14, have = 700 * N(1, .02); let alive = 0; for (let i = 0; i < pods * 13; i++) if (LN(9000, .75) > 280) alive++; if (alive < 22 || need > have) return say(7, alive < 22 ? `Only ${alive} engines work, 22 are needed. It can not brake and goes round the Sun.` : 'Braking takes more argon than there is. It flies past its place.', 'lost'), out; say(7, `It brakes with ${min(44, alive)} engines and arrives on day ${(U(36, 50) + late).toFixed(0)}. ${((have - need) / have * 100).toFixed(0)}% of the argon is left.`, late || alive < 44 ? 'hurt' : 'ok'); }
  // 9 cooling
  let lt; { let s = 0; for (let i = 0; i < 8; i++) if (bad(1 - (1 - 25e-5) ** (o.fixed ? 63 : 42))) s++; if (bad(o.fixed ? .01 : .10)) return say(9, 'The liquid in the wings has frozen and split the pipes. Without cooling the lasers must stay off.', 'lost'), out; const full = (o.fixed ? U(125, 150) : U(158, 193)) + s * 9, lim = U(120, 145); lt = min(1, (lim - 75) / (full - 75)); say(9, `${s ? s + ' of 8 wings do not open fully. ' : ''}At full light the plate would get ${full.toFixed(0)} °C, and ${lim.toFixed(0)} are allowed. So the lasers run at ${(lt * 100).toFixed(0)}%.`, lt < .8 || s ? 'hurt' : 'ok'); }
  // 10 cover
  if (bad(.003)) return say(10, 'The laser cover stays shut. No light can leave.', 'lost'), out; say(10, 'The cover opens.');
  // 11 beam
  let land; { const works = r() < .5, nm = works ? U(30, 60) : U(80, 140), jit = LU(.005, .06); land = .86 * exp(-((2 * PI * nm / 1064) ** 2)) * (1 - jit); say(11, `${works ? 'The correcting mirror works.' : 'The correcting mirror does not work when it is hot.'} The light wave is wrong by ${nm.toFixed(0)} nm. ${(land * 100).toFixed(0)}% of the light lands on the relay, 70 are needed.`, land < .7 ? 'hurt' : 'ok'); }
  // 12 first year
  { let k = 1; const T = []; const holes = o.fixed ? LU(.02, .3) : LU(2, 16); let loops = 8; for (let i = 0; i < 8; i++) if (r() < 1 - exp(-holes / 8)) loops--; if (loops < 8) { k *= min(1, loops / 8 * 1.0); T.push(`Small stones empty ${8 - loops} of 8 cooling loops`); } if (bad(.03)) { land *= .9; T.push('The centre laser dies'); } if (bad(.01)) return say(12, 'All computers stop for good.', 'lost'), out; if (loops < 2) return say(12, `${T.join('. ')}. The lasers overheat and switch off.`, 'lost'), out; lt *= k; out.power = .9 * U(.87, .94) * film * lt * land / .75; say(12, `${T.length ? T.join('. ') + '. ' : 'A quiet year. '}After one year about ${out.power.toFixed(2)} MW reaches the grid, 0.9 were planned.`, T.length ? 'hurt' : 'ok'); }
  return out;
}
export const grade = m => m.lost != null ? 'lost' : m.power >= .72 ? 'good' : 'weak';
export function many(n, o, seed0 = 1) { const by = STEPS.map(() => 0), res = []; let good = 0, weak = 0, P = 0; for (let i = 0; i < n; i++) { const m = fly(seed0 + i, o), g = grade(m); if (g === 'lost') by[m.lost]++; else g === 'good' ? good++ : weak++; P += m.power; if (res.length < 5000) res.push([m.seed, g, m.lost, m.power]); } return { n, good, weak, lost: n - good - weak, by, mean: P / n, res }; }
