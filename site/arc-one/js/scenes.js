// The 3D places: where the camera goes, what is shown, what the visitor can change.
import * as M from './model.js';
import { num, metres, watts, seconds, sup } from './format.js';
import { BALANCE } from './gravity.js';
const { C, LEAF, NEAR, PLAN } = M, rad = d => d * Math.PI / 180, R = C.sun.R;

export function createScenes(w, ui) {
  const LOOK = { relay: () => w.look('relay'), field: () => w.look('field'), one: () => w.goId('collector') };      // names in the picture that open a close view
  const { S, W, V } = w, pct = x => x >= 0.1 ? Math.round(x * 100) + '%' : num(x * 100, 2) + '%';
  const world1 = PLAN.worldElecTWh * 1e12 / 8766;                                   // average power, W
  const f0 = () => W.swarm ? M.leavesAt(10, S.scenario) * LEAF.area / M.sphere().area : 0;
  w.fillFraction = () => Math.min(1, f0() * 2 ** (S.after / S.doubling));
  const modes = { id: 'mode', label: 'Kind of light', seg: [['white', 'White light'], ['halpha', 'Red light of hydrogen'], ['euv304', 'Ultraviolet'], ['euv171', 'Ultraviolet, outer gas']], get: () => S.mode, set: v => { S.mode = S.band = v; } };
  const surf = b => { const c = Math.cos(b.lat); return [R * c * Math.cos(b.lon), R * Math.sin(b.lat), R * c * Math.sin(b.lon)]; };
  const play = (key, on, off) => [() => S[key] ? off : on, () => { S[key] = !S[key]; }];
  const scen = { id: 'scen', label: 'How many rockets?', seg: PLAN.scenarios.map((s, i) => [i, { crash: 'No limits', steady: 'Steady growth', today: 'Rockets of today' }[s.id] ?? s.name]), get: () => S.scenario, set: v => { S.scenario = +v; } };
  const F0 = C.AU - NEAR.dist + 910;                                                // the flight to the Sun starts just behind one collector
  const layerInfo = () => W.sun?.layers ?? [];

  const list = [
    { id: 'sun', real: 'Real, measured', drift: 0.011, sway: 0.05, short: 'The Sun', title: 'The Sun', focus: 'sun', wide: 1.85, dist: 3.15 * R, az: 0.5, el: 0.12, fov: 40, min: 1.004 * R, max: 60 * R, exposure: 0.62, sunGain: 1, coronaGain: 1, stars: 0.5,
      text: '', caption: () => ({
        white: 'The Sun through a filter. The edge looks darker, because there we see only the higher and cooler gas.',
        halpha: 'One deep red colour of hydrogen. It shows the thin layer above the surface, with long dark threads of gas.',
        euv304: 'Ultraviolet light, which our eyes cannot see. We chose the red colour. Bright places are very active.',
        euv171: 'Another ultraviolet light. It shows very hot gas above the surface, in long arches. We chose the colour.' })[S.mode],
      controls: [modes], turn: d => Math.max(0.02, (d - R) / R),
      more: [['What is made brighter?', 'The hot gas around the Sun is about a million times fainter than the Sun itself. We made it brighter here.'],
        ['How fast does it move?', 'Spots and arches move 240 times faster than real, and the surface even faster. In reality one turn at the equator takes 24.5 days.'],
        ['How does it shine?', 'Each second it turns 4.3 million tonnes of mass into light.']],
      facts: [['Width', () => '1,391,400 km'], ['Power as light', () => '3.828 × 10²⁶ W'], ['Mass', () => '1.988 × 10³⁰ kg'], ['Temperature of the surface', () => '5,772 K, about 5,500 °C']],
      enter: () => { S.cutaway = 0; S.photons = 0; S.wind = 1; S.loops = 1; S.rate = 240; }, live: true,
      note: 'Spots and arches are simulated, not those of today.', way: 'Back to the Sun, 150 million km from the Earth.' },

    { id: 'interior', real: 'Real, from models that fit the measurements', sway: 0.10, short: 'Inside the Sun', title: 'Inside the Sun', focus: 'sun', wide: 2, dist: 3.45 * R, az: 0.75, el: 0.42, fov: 38, min: 1.05 * R, max: 12 * R, exposure: 0.7, sunGain: 0.8, coronaGain: 0.25, stars: 0.35,
      text: 'Deep inside, hydrogen turns into helium. The light needs tens of thousands of years or more to get out.',
      controls: [{ id: 'cut', label: 'How far we open it', range: [0, 1, 0.01], get: () => w.goal('cutaway'), set: v => w.ease('cutaway', v), fmt: pct }],
      more: [['What moves in the outer part?', 'Hot gas rises and cool gas sinks, like boiling water.'],
        ['Why does the light need so long?', 'It goes in tiny steps. In reality each step is about a centimetre or less.']],
      facts: [['Temperature in the middle', () => '15.7 million °C'], ['Weight of 1 m³ in the middle', () => 'about 150 tonnes'], ['Hydrogen used', () => '610 million tonnes each second'], ['The boiling part starts at', () => '71% of the way out']],
      labels: () => S.cutaway < 0.1 ? [] : layerInfo().filter(l => l.reached !== false && (l.anchor || l.from != null) && !/tacho|corona|chromo/i.test(l.name)).map(l => [/^rad/i.test(l.name) ? 'Light carries the heat' : /^conv/i.test(l.name) ? 'Hot gas boils up' : /^core/i.test(l.name) ? 'Core, 15.7 million °C' : 'Surface, 5,500 °C', l.anchor ? V.mul(l.anchor, R) : (W.sun.layerAnchor?.(l) ?? [0, 0, 0])]),
      enter: () => { w.play('cutaway', 0.001, 1, 9); S.photons = 1; S.rate = 600; S.wind = 0; S.loops = 0.3; }, note: 'The paths of the light are only a sketch.', way: 'We cut the Sun open.' },

    { id: 'gravity', real: 'Real, calculated', drift: 0.016, sway: 0.05, short: 'Gravity', title: 'Gravity: why things go round', focus: 'sun', dist: 21 * R, az: 0.2, el: 0.5, fov: 40, min: 2.5 * R, max: 90 * R, exposure: 0.9, sunGain: 1.3, coronaGain: 0.8, stars: 0.7,
      text: 'The Sun pulls every point. With the right speed it goes round. Slow ones fall in, the fastest ones escape.',
      controls: [{ buttons: [['See the balance point', () => w.goId('balance')]] }, { id: 'grate', label: 'How fast time runs', range: [1.5, 4.5, 0.05], get: () => Math.log10(S.rate), set: v => { S.rate = 10 ** v; }, fmt: v => num(10 ** v, 2) + '×' }],
      facts: [['Speed of the Earth round the Sun', () => num(M.vCirc(C.AU) / 1e3) + ' km/s'], ['Speed to escape from the surface', () => num(M.vEsc(R) / 1e3) + ' km/s'], ['Pull of the Sun at the Earth', () => num(M.gSun(C.AU) * 1e3) + ' mm/s²']],
      more: [['Why not a solid ball around the Sun?', 'A solid ball does not go round, so its own weight would crush it. No material is strong enough. Many separate collectors, each on its own path, can work.'],
        ['Why is there a balance point?', 'It lies 1.5 million km from us, towards the Sun. There the Earth pulls back a little, so a collector needs one year, like the Earth. Small engines must push it back from time to time.'],
        ['Do all slow points hit the Sun?', 'Most of them do. Every path is calculated step by step from the pull of the Sun alone.']],
      show: { gravity: true }, enter: () => { S.cutaway = 0; S.photons = 0; S.rate = 6000; S.wind = 0; S.loops = 0.5; }, note: 'Blue is slow, red is fast (90 to 420 km/s).', way: 'We go back out, 15 million km from the Sun.' },

    { id: 'launch', real: 'Real kind of rocket, planned flight', flight: { at: -3 }, sway: 0.07, short: 'Launch', title: 'From the ground to space', focus: 'rocket', dist: 330, az: 1.0, el: 0.05, fov: 38, min: 45, max: 6e7, exposure: () => 0.85 * (W.launch?.exposureAt?.(S.launchT) ?? 1), sunGain: 45, coronaGain: 0, stars: 0.25,
      basis: () => { const e = w.earth(), p = V.sub(w.rocket(), e), up = V.norm(p), n = [0, Math.cos(rad(C.earth.tilt)), -Math.sin(rad(C.earth.tilt))]; return { up, front: V.cross(n, up) }; },
      text: 'A rocket carries one folded collector up to about 200 km. One round later it throws it away from the Earth.',
      controls: [{ id: 'met', label: 'Mission elapsed time', range: [-10, 1000, 0.5], get: () => S.launchT, set: v => { S.launchT = v; }, fmt: v => (v < 0 ? 'T−' : 'T+') + seconds(Math.abs(v)) },
        { buttons: [play('launchPlay', 'Start ascent', 'Hold'), ['Next event', () => { const e = W.launch?.events.find(e => e.t > S.launchT + 0.6); S.launchT = e ? e.t : -8; }], [() => 'Rate ' + S.launchRate + '×', () => { S.launchRate = { 1: 4, 4: 16, 16: 1 }[S.launchRate]; }]] }],
      more: [['How is the way up worked out?', 'From thrust, air, gravity and the turning Earth.']],
      facts: [['Flight phase', () => { const p = st()?.phase; return p ? p[0].toUpperCase() + p.slice(1) : '–'; }], ['Altitude', () => st() ? metres(Math.round(Math.max(0, st().altitude))) : '–'], ['Speed, with the turning of the Earth', () => st() ? num(st().speedInertial / 1e3) + ' km/s' : '–'], ['Push felt on board', () => st() ? num(st().accelG, 2) + ' g' : '–'], ['Dynamic pressure', () => st() ? num(st().q / 1e3, 2) + ' kPa' : '–'], ['Vehicle mass', () => st() ? num(st().mass / 1e3) + ' t' : '–']],
      show: { launch: true }, ready: () => { const c = list.find(s => s.id === 'launch').controls[0]; if (W.launch) { c.range[1] = Math.ceil(W.launch.duration); } },
      enter: () => { S.rate = 1; S.launchT = -8; S.launchPlay = true; S.launchRate = 1; syncClock(); }, leave: () => { S.launchPlay = false; },
      tick: (_, dt) => { if (S.launchPlay && dt) { S.launchT = Math.min(W.launch?.duration ?? 0, S.launchT + dt * S.launchRate); if (S.launchT >= (W.launch?.duration ?? 1e9)) S.launchPlay = false; } syncClock(); } },

    { id: 'deployment', real: 'Planned, not built', flight: { at: 5 }, drift: 0.007, sway: 0.05, short: 'Deployment', title: 'The film opens', focus: 'hero', dist: 75, az: 2.55, el: 0.42, fov: 40, min: 14, max: 3e6, exposure: d => d < 120 ? 0.75 : d < 300 ? 0.95 : 1.35, sunGain: 45, coronaGain: 0, stars: 0.6,
      basis: () => ({ up: [0, 1, 0], front: V.norm(w.hero()) }),
      text: 'Four rolled booms of 145 m pull out a film of 205 by 205 m. It has one chance.',
      controls: [{ id: 'dep', label: 'Deployment', range: [0, 1, 0.001], get: () => S.deploy, set: v => { S.deploy = v; S.deployPlay = false; }, fmt: v => v < 0.7 ? 'The film opens' : v < 0.85 ? 'Cooling wings' : v < 1 ? 'Laser cover' : 'All open' }, { buttons: [[() => S.deployPlay ? 'Hold' : 'Open', () => { S.deployDir = 1; S.deployPlay = !S.deployPlay; }], ['From the start', () => { S.deploy = 0; S.deployDir = 1; S.deployPlay = true; }]] }],
      more: [['When does it open?', 'On day 1 to 3, near the path of the Moon. The cooling wings open only at its place, after about six weeks. Here you see all of it in one go.'],
        ['What if it jams?', 'Without the film the engines have no power and cannot brake.'],
        ['How long does it take?', 'The booms need 1.6 hours in our plan, and about 4 hours with the stops to look. Here it is much faster.']],
      facts: [['Film', () => '205 x 205 m'], ['Weight without argon', () => '12.5 t'], ['Argon for the engines', () => '0.62 t'], ['Push of the 44 engines at work', () => '9 N']],
      labels: (_, c) => [['Sunlight from this direction', V.add(w.hero(), V.mul(V.norm(w.hero()), -Math.min(150, c.dist * 0.3)))], ['Earth', w.earth()]], show: { deploying: true }, enter: () => { S.rate = 1; S.deploy = 0; S.deployDir = 1; S.deployPlay = true; S.mode = 'white'; }, leave: () => { S.deployPlay = false; S.mode = S.band; },
      tick: (_, dt) => { if (S.deployPlay && !w.scrolling && !w.travelling() && dt) w.putDist(Math.exp(Math.log(75) + Math.log(520 / 75) * Math.min(1, S.deploy / 0.6)) * (innerWidth < innerHeight * 0.8 ? 1.7 : 1)); if (S.deployPlay) { S.deploy = Math.min(1, Math.max(0, S.deploy + dt / 38 * (S.deployDir ?? 1))); if (S.deploy >= 1 || S.deploy <= 0) S.deployPlay = false; } }, note: 'Nobody has made a stiff rolled boom this long yet.' },

    { id: 'power', real: 'Planned, not built', drift: 0.009, sway: 0.04, short: 'Power to Earth', title: 'How the power reaches us', focus: 'earth', wide: 2.3, dist: 1.3e8, az: -1.05, el: 0.34, fov: 40, min: 8e6, max: 3e9, exposure: 0.95, sunGain: 45, coronaGain: 0, stars: 0.6,
      basis: () => ({ up: [0, 1, 0], front: V.mul(V.norm(w.earth()), -1) }),
      text: 'The relay, 616 m wide, turns laser light and sunlight into weak microwaves for antennas on the ground.',
      controls: [{ id: 'hour', label: 'Time of day at the ground station', range: [0, 24, 0.1], get: () => w.groundHour(), set: v => { S.hourTo = null; w.toHour(v); }, fmt: v => String(Math.floor(v) % 24).padStart(2, '0') + ':' + String(Math.floor(v % 1 * 60)).padStart(2, '0') }, { buttons: [['Day', () => { S.eclipse = false; S.hourTo = 13; }], ['Night', () => { S.eclipse = false; S.hourTo = 0.5; }], ['Earth in the way', () => { S.eclipse = true; S.hourTo = 0; }], ] }, { buttons: [['Look inside the relay station', LOOK.relay], ['Look inside the ground station', LOOK.field], ['Look at a collector', LOOK.one], ['Four ways home', () => w.theory('ways')]] },
        { html: () => { let p = 1; const row = (n, v) => `<div><span>${n}</span><b>${pct(v)}</b><i style="width:${Math.max(0.3, v * 100)}%"></i></div>`; return '<details><summary style="cursor:pointer;font-size:14px;min-height:44px;line-height:44px">Of 1,000 parts of sunlight on a collector, about 2 reach your socket</summary><section style="display:grid;gap:5px">' + M.NEAR_CHAIN.map(([n, e]) => row(n, p *= e)).join('') + '</section></details>'; } }],
      facts: [['Sunlight on one collector', () => watts(NEAR.sun)], ['Laser light that leaves it', () => watts(NEAR.light)], ['From one collector to the grid', () => 'about ' + watts(NEAR.grid)], ['Relay and 24 collectors', () => 'about 9 MW, averaged over a year'], ['Share of the 24 collectors in it', () => 'one fifth']],
      more: [['How does the beam find its target?', 'The relay sends a guide signal, and the lasers aim at it. If the signal is lost, the lasers should switch off by themselves. Nobody has shown such a power link over this distance yet.'],
        ['And the microwaves?', 'They follow a guide signal from the ground station. If that one is lost, they should stop in about a quarter of a second.'],
        ['And at night?', 'The relay stays above the same part of the Earth, so high that it is almost always in the light. So it can send power at night. On some days in spring and autumn the Earth is in the way for up to about 70 minutes, and stored power or another relay must help.'],
        ['What must be there first', 'A collector, a relay near Earth and a field of antennas on the ground. The relay is made of nine square panels, 205 m each. Every panel needs its own rocket.'],
        ['Can the relay be built today?', 'No. With parts of today a panel is 6 to 70 times too heavy to fly. With parts we hope for it weighs about 14 tonnes.'],
        ['Why do it, if so much is lost?', 'Most is lost in the solar cells, the lasers and the relay. Solar panels in a desert give more power today for less money. Arc One is a way to learn how to build in space.'],
        ['What do people near the field notice?', 'They see a wide net of antennas, and a fence that keeps them away from the electricity. In the middle the microwaves have about 4 W/m² by our sum. The limit for the public is 10, and sunlight has 1,000.'],
        ['What is not true to life?', 'A white point marks the relay, because it is only a few pixels wide in true size. The place of the ground station is only an example.']],
      labels: (_, c) => { const E = w.earth(), B = W.beams, near = c.dist < 6e8, small = innerWidth < 900, at = v => V.add(E, v); if (!B) return [['Earth', E]]; return [['Earth', at([0, C.earth.R * 1.15, 0])], ...(near ? [...(B.blocked ? [] : [[small ? 'Ground station: look inside' : 'Ground station: click to look inside', at(B.field), LOOK.field]]), [B.blocked ? 'This relay waits: Earth is in the way' : small ? 'Relay station: look inside' : 'Relay station: click to look inside', at(B.relay), LOOK.relay], [small ? 'Laser light from the collectors' : 'Red: laser light from the collectors, 1.5 million km away', at(B.along(Math.min(3e7, c.dist * 0.17)))], ['First collectors: click to look at one', at(B.along(Math.min(9e7, c.dist * 0.42))), LOOK.one]] : [['First collectors: click to look at one', w.hero(), LOOK.one]]), ...(w.moon ? [['Moon', w.moon()]] : [])]; },
      show: { beams: true }, enter: () => { S.rate = 300; S.wind = 0; S.loops = 0; S.eclipse = false; S.hourTo = null; w.toHour(15); },
      tick: (_, dt) => { if (S.hourTo == null || !dt) return; const d = ((S.hourTo - w.groundHour()) % 24 + 36) % 24 - 12, k = Math.min(Math.abs(d), dt * 4); S.t += Math.sign(d) * k * 3600; if (Math.abs(d) < 0.02) S.hourTo = null; },
      note: 'Red is laser light and blue is microwaves, both invisible in reality.', way: 'The collector works. Now its light must reach us.' },

    { id: 'control', real: 'Planned, not built', sway: 0.10, short: 'Control room', title: 'Control room on Earth', focus: 'desk', dist: 3.6, az: 0.55, el: 0.16, fov: 52, min: 1.6, max: 5, cut: true, closed: true, exposure: 1.1, sunGain: 1, coronaGain: 0, stars: 0,
      basis: () => ({ up: [0, 1, 0], front: [0, 0, 1] }),
      text: 'A question and its answer need 10 seconds. So people check a plan, and the robot does it alone.',
      facts: [['Distance to the collector', () => '1.5 million km'], ['Question and answer', () => num(w.delay(), 2) + ' seconds'], ['People in space', () => '0'], ['Collectors in the first group', () => '24']],
      more: [['Which software runs here?', 'Most of it exists and is free: Yamcs from Belgium to talk to the craft, NASA Open MCT for the screens, NASA cFS on board. We must write a map of millions of tiles, the rules of the beam, and nine panels that fly as one. The research file has the full list, under Build it.'],
        ['What if the signal is lost?', 'The collector must look after itself. In our plan it should switch the lasers off, keep facing the Sun and wait for a call.'],
        ['Who may switch the beam on?', 'Nobody alone. In our plan the relay must see the guide signal, people on the ground must say yes, and the first beam is weak. The rules for this do not exist yet.'],
        ['What if something new breaks?', 'A robot cannot think of new tricks as a repair team can. So the parts are made to be swapped, and there are spare collectors. When something is wrong, the collector should switch itself to a quiet state.']],
      show: { room: true }, enter: () => { S.rate = 1; }, note: 'The screens show an example.', way: 'Down to the ground.' },

    { id: 'steward', real: 'Planned, not built', sway: 0.055, short: 'Robots and size', title: 'Robots, and how big it all is', focus: 'steward', dist: 9, fov: d => { const x = Math.log10(d), s = (a, b) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); }; return 42 * (1.35 / 42) ** (s(2.85, 3.85) * (1 - s(4.85, 5.95))); }, min: 2, max: 5e11, fixed: true, coronaGain: 0.02, stars: 0.6,
      exposure: d => d < 70 ? 1.5 : d < 3.5e3 ? 1.6 : d < 1.4e5 ? 0.8 : 1, sunGain: d => d < 3.5e3 ? 60 : d < 1.4e5 ? 1.1 : d < 3e9 ? 60 : 30,
      basis: () => ({ up: [0, 1, 0], front: V.norm(w.hero()) }),
      path: d => { const k = [[0, -62, 10], [1.2, -58, 12], [2, -46, 14], [2.75, -26, 10], [3.65, 0, 0], [4.95, 0, 0], [7.5, 0, 0.3], [9.2, 4, 4], [10.4, 10, 30], [11.7, 14, 48]], x = Math.log10(d); let i = 0; while (i < k.length - 2 && x > k[i + 1][0]) i++; const u = Math.min(1, Math.max(0, (x - k[i][0]) / (k[i + 1][0] - k[i][0]))), e = u * u * (3 - 2 * u); return [rad(k[i][1] + (k[i + 1][1] - k[i][1]) * e), rad(k[i][2] + (k[i + 1][2] - k[i][2]) * e)]; },
      text: '', caption: d => S.adamInfo ? 'David, 1.75 m tall. He is not really there. He shows how big the robot is. Nobody travels to a collector.'
        : d < 24 ? 'The Steward, a robot 2.8 m long, changes worn parts. David, 1.75 m tall, is there only to show the size.'
        : d < 60 ? 'It holds on beside the laser frame, on the side that looks at the Earth. While it works, the lasers are off.'
        : d < 1.4e3 ? 'The collector is 205 m across, 117 times as tall as David. It faces the Sun.'
        : d < 1.4e5 ? 'Closer than about 22 km the collector can hide the whole Sun. Farther away it cannot.'
        : d < 1e9 ? 'The collector is far too small to see now. The Sun still looks the same.'
        : d < 5e9 ? 'Now we pass the Earth. It is 1.5 million km behind the collector.'
        : 'The Sun is as wide as 6.8 million collectors side by side.',
      controls: [{ id: 'pull', label: 'How far away we look from', range: [Math.log10(2), Math.log10(5e11), 0.005], get: () => Math.log10(w.aimDist()), set: v => { S.adamInfo = false; w.setDist(10 ** v, 6); }, fmt: v => metres(10 ** v) }, { buttons: [[() => S.adamInfo ? 'Close' : 'Who is David?', () => { S.adamInfo = !S.adamInfo; if (S.adamInfo) w.setDist(6); }], ...[['Beside the robot', 17], ['Beside the collector', 480], ['Against the Sun', 4e4]].map(([t, d]) => [t, () => { S.adamInfo = false; w.setDist(d === 480 && innerWidth < innerHeight * 0.8 ? 950 : d); }])] }],
      facts: [['David', () => '1.75 m'], ['Robot', () => '1.6 x 1.6 x 2.8 m'], ['Collector', () => '205 m'], ['Earth', () => '12,756 km'], ['Sun', () => '1,391,400 km']],
      more: [['How does the robot get there?', 'It needs its own rocket flight, which is not worked out yet. It goes from collector to collector and changes worn parts. Our plan is two robots for the first 24 collectors, and none for the very first.'],
        ['When it is old', 'The film gets weaker in the light. After ten years it gives about 61% of its first power, and the lasers switch off for good. It keeps 6 kg of argon to leave its place, so that it does not become rubbish.'],
        ['And if it is already dead?', 'A clock should let two corners of the film go. Then the sunlight pushes it out of balance and it drifts away towards the Sun. The best place for old collectors is not worked out yet.'],
        ['What if a stone or a solar storm hits it?', 'A small stone makes a small hole, and the rest of the film goes on working. By our sum stones of 1 mm or more hit the film about 36 times a year. In a bad solar storm the lasers can be switched off.']],
      show: { figure: true, get orbit() { return w.cam.dist > 2e9; } }, turn: d => d > 3.5e3 && d < 1e8 ? 0.15 : 1,
      labels: (_, c) => c.dist > 5e9 ? [['Sun', [0, 0, 0]], ['Earth', w.earth()], ['This collector', w.hero()]] : c.dist > 300 && c.dist < 9e3 ? [['Robot and David', w.steward()]] : c.dist < 24 ? [['David, only to show the size', V.add(w.steward(), [0, 1.1, 0])]] : [], enter: () => { S.rate = 1; S.year = 10; S.mode = 'white'; S.wind = 0; S.loops = 0; }, leave: () => { S.mode = S.band; S.adamInfo = false; }, way: f => f?.id === 'flight' || f?.id === 'control' || f?.id === 'power' ? 'Back to the collector, 1.5 million km from Earth. A robot has arrived with spare parts.' : 'To the first collector, 1.5 million km from Earth.' },

    { id: 'flight', real: 'Real distance, planned collector', sway: 0.0, short: 'Fly to the Sun', title: 'Fly to the Sun', focus: 'sun', dist: F0, fixed: true, fov: 40, min: 3 * R, max: F0 + 5e3, coronaGain: 1, stars: 0.6, turn: d => d > 0.97 * C.AU ? 0 : 1,
      exposure: d => d > F0 - 1e8 ? 1.5 : 0.75, sunGain: () => 1,
      basis: () => ({ up: [0, 1, 0], front: V.norm(w.hero()) }), path: d => { const k = Math.min(1, Math.max(0, (d - 0.9 * F0) / (0.1 * F0))), tall = innerWidth < innerHeight * 0.8; return [(tall ? 0 : 217) / d * k, (tall ? 145 : 91) / d * k]; },
      text: 'This is the real distance: 148 million km. Nothing is made bigger. You start behind one collector.',
      controls: [{ id: 'fly', label: 'Flight', range: [0, 1, 0.001], get: () => w.goal('fly'), set: v => { S.flyWait = false; w.ease('fly', v, 1e-4); }, fmt: () => metres(Math.round(Math.max(0, F0 - w.cam.dist))) + ' flown' }, { buttons: [['Fly again', () => { S.flyWait = false; w.play('fly', 0, 1, 34); }]] }],
      facts: [['Distance to the Sun’s surface', () => metres(w.cam.dist - R)], ['Width of the Sun in the sky', () => num(2 * Math.asin(R / w.cam.dist) * 180 / Math.PI, 3) + '°'], ['Sunlight here', () => watts(M.flux(w.cam.dist)) + '/m²'], ['Light needs, for this trip', () => '8.2 minutes'], ['An airliner would need', () => 'about 19 years']],
      show: {}, enter: () => { S.fly = 0; S.flyWait = true; S.rate = 240; S.wind = 1; S.loops = 1; S.year = 10; S.mode = S.band; }, note: 'A real collector would fail long before it came this close.',
      tick: () => { if (w.travelling()) return; if (S.flyWait) { S.flyWait = false; w.play('fly', 0, 1, 34); } const T = F0 - 3 * R, x0 = Math.log(10 / T), x1 = Math.log(T / (0.25 * R)), e = Math.exp(x0 + (x1 - x0) * S.fly); w.putDist(F0 - Math.max(0, T * e / (1 + e) - 10)); } },

    { id: 'first', flight: { mode: 'swarm' }, sway: 0.09, short: 'First steps', title: 'First steps of the swarm', focus: 'earth', dist: 6.2e10, az: 0.35, el: 0.62, fov: 42, min: 2e7, max: 6e11, exposure: 1, sunGain: 30, coronaGain: 0.15, stars: 0.8, basis: () => ({ up: [0, 1, 0], front: V.norm(w.earth()) }), text: '', show: { orbit: true } },

    { id: 'arc', real: 'Our first plan, not planned now', sway: 0.09, short: 'The arc', title: 'The arc, much later', focus: 'earth', wide: 2.7, dist: 6.2e10, az: 0.35, el: 0.62, fov: 42, min: 2e7, max: 6e11, exposure: 1, sunGain: 30, coronaGain: 0.15, stars: 0.8,
      basis: () => ({ up: [0, 1, 0], front: V.norm(w.earth()) }),
      text: 'Much later, collectors could spread along our path, 21 to 26 million km away. It is not our plan now.',
      controls: [{ id: 'year', label: 'Our first plan (700 m)', range: [0, 10, 0.05], get: () => w.goal('year'), set: v => w.ease('year', v), fmt: v => v >= 10 ? 'End of year 10' : 'Year ' + (Math.floor(v) + 1) }, scen, { id: 'mk', label: 'How to draw them', seg: [[1, 'As red points'], [0, 'In true size']], get: () => S.markers, set: v => { S.markers = +v; } }],
      facts: [['Collectors of 700 m launched', () => num(Math.round(w.leaves()), 4)], ['Film', () => num(w.leaves() * LEAF.area / 1e6) + ' km²'], ['Power one year after launch', () => { const n = M.leavesAt(S.year - 1, S.scenario); return n < 1 ? 'none yet' : watts(n * M.leafGrid); }], ['Share of world electricity', () => pct(M.leavesAt(S.year - 1, S.scenario) * M.leafGrid / world1)], ['Distance between two', () => w.leaves() < 1 ? '–' : metres((PLAN.arc[1] - PLAN.arc[0]) * Math.PI / 180 * C.AU / (w.leaves() / 2))]],
      more: [['Where is it?', `${PLAN.arc[0]} to ${PLAN.arc[1]} degrees ahead of the Earth and behind it. This picture gave Arc One its name.`],
        ['Why did we drop it?', 'The laser beam spreads too much over that distance, and the thin film could not aim it. The air could not take so many rocket launches, and it costs too much. The first collectors now stand 16 times closer, and they are smaller.'],
        ['What are these numbers?', 'They belong to our first plan: 110,088 collectors of 700 m in ten years. Our own estimate was less than 1 chance in 100. The exhaust of 40,000 rocket flights a year would also be too much for the air.'],
        ['What moves here?', 'Collectors on their way from the Earth, much faster than real. In true size nobody could see them from here.']],
      labels: () => [['Earth', w.earth()], ['Sun', [0, 0, 0]], ['Ahead of the Earth', w.onOrbit(w.earthAngle() + rad(PLAN.arc[1]))], ['Behind the Earth', w.onOrbit(w.earthAngle() - rad(PLAN.arc[1]))]],
      show: { swarm: true, orbit: true, stream: true, swarmGhost: 0.6 }, enter: () => { w.play('year', 0, 10, 18); S.rate = 1; S.wind = 0; S.loops = 0; }, note: 'The red points only show where the collectors are.', way: 'Much later.' },

    { id: 'sphere', real: 'Only an idea', drift: 0.018, sway: 0.05, short: 'Full sphere', title: 'The full sphere, far future', focus: 'sun', dist: 8.4 * C.AU, az: 0.6, el: 0.38, fov: 40, min: 0.3 * C.AU, max: 25 * C.AU, exposure: 1.25, sunGain: 40, coronaGain: 0.1, stars: 0.9,
      text: 'A cloud of many rings, not a hard ball. They must be more than twice as far from the Sun as the Earth.',
      controls: [{ id: 'after', label: 'Years after a full arc', range: [0, 200, 1], get: () => w.goal('after'), set: v => w.ease('after', v, 0.02), fmt: v => num(v, 3) + ' years' }, { id: 'dbl', label: 'The number doubles every', range: [1, 10, 0.5], get: () => S.doubling, set: v => { S.doubling = v; }, fmt: v => num(v, 2) + ' years' }],
      facts: [['Finished', () => { const f = w.fillFraction(); return f >= 1 ? '100%' : f < 1e-6 ? 'less than 0.0001%' : num(f * 100, 3) + '%'; }], ['Weight', () => num(w.fillFraction() * M.sphere().mass) + ' kg'], ['Part of the planet Mercury', () => { const m = w.fillFraction() * M.sphere().mercuries * 100; return m < 1e-4 ? 'almost nothing' : num(m, 3) + '%'; }], ['Sunlight caught', () => watts(w.fillFraction() * C.sun.L)], ['Full after', () => 'about ' + num(Math.log2(1 / f0()) * S.doubling, 2) + ' years']],
      more: [['Why so far out?', 'Closer in, their waste heat would make the Earth too hot. So the collectors near us are only practice.'],
        ['Who would build it?', 'Factories in space, with material from the planet Mercury. Such factories do not exist. Nobody knows when they will, or if.'],
        ['Is this a forecast?', 'No. It is only a sum: what happens if the number of collectors doubles again and again. For most of that time you would see almost nothing.'],
        ['Why not a hard ball?', 'Its own weight would press it together about 1,600 times harder than steel can stand. And nothing would keep the Sun in its middle.'],
        ['What else flies there?', 'Mars goes round inside this sphere, and asteroids and comets cross it. So a full swarm would need free lanes and collectors that move out of the way.']],
      labels: () => [['Earth and the first collectors', w.earth()], ['Sun', [0, 0, 0]], ['Path of the Earth', w.onOrbit(w.earthAngle() + rad(150))], ['Full sphere, 2.13 times as far out', V.mul(V.norm([0.35, 0.93, 0.1]), M.FULL_R)]], show: { template: true, orbit: true }, enter: () => { S.scenario = 0; w.play('after', 60, 95, 22); S.rate = 1; S.wind = 0; S.loops = 0; }, note: 'A sketch: 144 rings stand for thousands.', way: 'The far end of the idea.' },

    { id: 'balance', real: 'Real place, calculated', in: 'gravity', drift: 0.006, sway: 0.03, short: 'Balance point', title: 'The balance point', focus: 'mid', wide: 2.5, dist: 3.6e9, az: -1.3, el: 0.55, fov: 40, min: 2e8, max: 2e10, exposure: 1, sunGain: 30, coronaGain: 0.1, stars: 0.7,
      basis: () => ({ up: [0, 1, 0], front: V.mul(V.norm(w.earth()), -1) }),
      text: 'A place between the Sun and the Earth where a collector goes round the Sun in one year, just like us.',
      controls: [{ buttons: [[() => W.balance?.state.on ? 'Switch the engines off' : 'Switch the engines on', () => W.balance?.let(!W.balance.state.on)]] }],
      facts: [['Distance from the Earth', () => '1.5 million km'], ['Four times as far as', () => 'the Moon'], ['Engines', () => W.balance?.state.on ? 'on' : 'off for ' + Math.round(W.balance?.state.t / 86400) + ' days'], ['Distance from the place', () => metres(Math.round((W.balance?.off ?? 0) / 1e6) * 1e6)]],
      more: [['Why does it work?', 'A thing closer to the Sun normally goes round faster. Here the Earth pulls it back a little. So it stays between us and the Sun.'],
        ['Why does it not stay by itself?', 'It is like a ball on top of a hill: it slowly rolls away. With the engines off it is far away after about three months. So small engines must push it back from time to time.'],
        ['Does it make a shadow on us?', 'No. The first collectors do stand between us and the Sun, but the full shadow of one is only about 22 km long.'],
        ['What is left out?', 'The Moon, the sunlight on the film and the slightly oval path of the Earth. The points are only marks.']],
      labels: () => { const b = W.balance, E = w.earth(), a = w.earthAngle(), c = Math.cos(a), s = Math.sin(a), at = p => V.add(E, [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]); return [['Earth', E], ['Moon', w.moon()], ['Balance point', V.mul(V.norm(E), V.len(E) - BALANCE)], ...(b && b.off > 6e7 ? [['The collector drifts away', at(b.pos())]] : []), ['This way to the Sun', V.mul(V.norm(E), V.len(E) - 2.25e9)]]; },
      show: { balance: true, orbit: true }, enter: () => { S.rate = 6 * 86400; S.wind = 0; S.loops = 0; S.mode = 'white'; W.balance?.let(true); }, leave: () => { S.mode = S.band; S.t %= 86400 * 365; }, note: 'Six days pass each second.', way: 'Closer to home: 1.5 million km from the Earth.' },

    { id: 'collector', real: 'Planned, not built', in: 'power', flight: { at: 11.9, play: false }, short: 'First collectors', title: 'One collector at its place', focus: 'hero', dist: 300, az: 2.55, el: 0.42, fov: 40, min: 14, max: 3e6, exposure: 0.95, sunGain: 45, coronaGain: 0, stars: 0.6,
      basis: () => ({ up: [0, 1, 0], front: V.norm(w.hero()) }), text: 'One collector at its place, 1.5 million km from the Earth. Click on a part to see what it does.', show: {}, way: 'To the collectors.' },
    { id: 'field', real: 'Planned, not built', in: 'power', lazy: true, sway: 0.05, short: 'Ground station', title: 'The ground station', focus: 'field', dist: 1500, az: 0.6, el: 0.42, fov: 48, min: 14, max: 9000, cut: true, closed: true, exposure: 0.85, sunGain: 45, coronaGain: 0, stars: 0,
      basis: () => { const g = w.ground(); return { up: g.up, front: g.north }; },
      text: 'A net of small antennas on posts, about 3.6 km wide. It turns the microwaves into electricity.',
      facts: [['Size', () => '3.2 x 5.2 km'], ['Power, averaged over a year', () => 'about 9 MW'], ['For each m² of land', () => 'about 0.5 W']],
      more: [['What is below the net?', 'Sun and rain go through it, so plants can grow there.'],
        ['Is that not very little power?', 'Yes. Solar panels on the same field would give more and cost much less today. We do it to learn how to build large things in space.'],
        ['Is it worked out?', 'Not yet for the new plan. The size comes from our older sum, and the place is only an example. Nobody has said yes to a field like this.']],
      show: { field: true }, enter: () => { S.rate = 1; w.toHour(10); }, note: 'A drawing, not a real place.', way: 'Down to the ground.' },
  ];
  const st = () => { try { return W.launch?.stateAt(S.launchT); } catch { return null; } };
  function syncClock() { if (W.launch?.t0 != null) S.t = (typeof W.launch.t0 === 'function' ? W.launch.t0(S.theta0) : W.launch.t0) + S.launchT; }
  return list;
}
