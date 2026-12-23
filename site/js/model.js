// Single source of truth. SI units throughout (m, kg, s, W, K) unless a name says otherwise.
// Every page, panel and 3D scene reads its numbers from here.

export const C = {
  G: 6.67430e-11, c: 299792458, sigma: 5.670374419e-8, g0: 9.80665, kB: 1.380649e-23, mp: 1.67262192e-27,
  AU: 1.495978707e11,
  sun: { R: 6.957e8, M: 1.98841e30, GM: 1.32712440018e20, L: 3.828e26, Teff: 5772, Tcore: 1.57e7, rhoCore: 1.622e5, pCore: 2.477e16,
         age: 4.6e9, X: 0.7346, Y: 0.2485, Z: 0.0169, tilt: 7.25, fusedPerS: 6.1e11, core: 0.25, radiative: 0.713 },
  earth: { R: 6.371e6, Req: 6.3781e6, GM: 3.986004418e14, J2: 1.08263e-3, day: 86164.0905, tilt: 23.4393, a: 1.495978707e11 },
  moon: { R: 1.7374e6, M: 7.346e22, a: 3.844e8 },
  mercury: { M: 3.3011e23, R: 2.4397e6, a: 5.791e10 },
  year: 365.25 * 86400,
};

// The plan of today: one collector of 205 m at the balance point. Numbers from the design book, Rev F, and js/sizemodel.js (ride 'direct', body 'wide').
export const NEAR = {
  side: 205, area: 41881, boom: 144.957,      // m, m2 in the light (the open middle of 12 m is left out), m
  dry: 12.5e3, massLaunch: 15.0e3, argon: 0.62e3, thrust: 9, engines: 60, atWork: 44,   // kg (at launch with 15% spare weight and argon), N
  dist: 1.5e9,               // m from Earth, towards the Sun
  sun: 57.0e6, cells: 10.5e6, used: 9.0e6, light: 3.63e6, grid: 0.096e6,      // W, new film. 85% of the power is used, so that the lasers stay cool enough
  brake: [8, 13], arrive: [36, 50],           // days of push, day of arrival
  first: 24, cloud: 5000, covers: 22e3,      // collectors; m behind it where it still hides the whole Sun
};
// Sunlight to wall socket for this collector, new, in the best hour. Collector: data/laserlink.json. Relay of 616 m and half field: relay/chain.py. Before 23 December 2026 we wrote 0.87% (0.5 MW).
export const NEAR_CHAIN = [['Film that makes power', 0.925], ['Solar cells', 0.20], ['Part that works, so that the lasers stay cool', 0.85], ['Electronics on board', 0.90], ['Small lasers on the film', 0.60], ['Glass threads that gather the light', 0.91], ['Glass fibres to the frame', 0.97], ['19 lasers in the frame', 0.85], ['Light that lands on the relay', 0.645], ['Relay: weak laser light to electricity', 0.213], ['Relay: electricity to microwaves', 0.63], ['Way down through the air', 0.815], ['Part that falls on the half field', 0.735], ['Ground station to the grid', 0.509]];
// The first relay (3 x 3 panels) with 24 collectors and the half field, W. Most of it comes from the relay's own solar cells.
export const RELAY = { best: 11.6e6, mean: 8.7e6, lasers: 0.20, side: 616, land: 16.4 };

// Our first plan (700 m), kept for the arc and the pages of the first plan. One collector, the "Leaf".
export const LEAF = {
  side: 700,                 // m, square
  arealDry: 0.150,           // kg/m2, everything except propellant
  massLaunch: 107.8e3,         // kg at lift-off: dry collector, argon, launch adapter
  isp: 2500, dv: 8720,       // s, m/s : spiral to escape, phasing to the arc, 15 years of station-keeping: 8,534 needed, about 2% margin
  tilt: 45,                  // degrees off the Sun line, so the rear face can see the relays
  epPower: 3e6, epEff: 0.50, // W into thrusters, thruster efficiency
  absorb: 0.85, emit: 0.85, fill: 0.95,
  // mass budget, kg
  mass: { film: 14.7e3, tiles: 24.5e3, booms: 14.0e3, harness: 4.3e3, hub: 5.0e3, ep: 9.0e3, control: 2.0e3 },
};
LEAF.area = LEAF.side ** 2;
LEAF.dry = LEAF.arealDry * LEAF.area;
LEAF.prop = LEAF.dry * (Math.exp(LEAF.dv / (LEAF.isp * C.g0)) - 1);
LEAF.thrust = 2 * LEAF.epEff * LEAF.epPower / (LEAF.isp * C.g0);
LEAF.accel = LEAF.thrust / LEAF.massLaunch;
LEAF.spiralDays = LEAF.prop * LEAF.isp * C.g0 / LEAF.thrust / 86400;

// Sunlight to wall socket. Each step multiplies.
export const CHAIN = [
  { id: 'fill',  name: 'Active-area fraction', eff: 0.95 },
  { id: 'pv',    name: 'Photovoltaic conversion', eff: 0.20 },
  { id: 'dcdc',  name: 'On-orbit DC-to-DC conversion', eff: 0.90 },
  { id: 'laser', name: 'Laser wall-plug efficiency', eff: 0.50 },
  { id: 'link',  name: 'Optical beam collection', eff: 0.70 },
  { id: 'relay', name: 'Laser power converters', eff: 0.50 },
  { id: 'rf',    name: 'DC-to-RF conversion', eff: 0.60 },
  { id: 'path',  name: 'Beam collection and atmosphere', eff: 0.82 },
  { id: 'rect',  name: 'Rectenna and grid conversion', eff: 0.74 },
];
export const chainEff = CHAIN.reduce((p, s) => p * s.eff, 1);

export const PLAN = {
  // heavy-lift flights a year, programme years 1..10
  scenarios: [
    { id: 'crash', name: 'Crash programme', flights: [0, 0, 100, 600, 2400, 7000, 15000, 25000, 35000, 40000] },
    { id: 'steady', name: 'Industrial growth', flights: [0, 0, 20, 50, 110, 200, 320, 480, 700, 1000] },
    { id: 'today', name: '2026 launch rate', flights: [29, 29, 29, 29, 29, 29, 29, 29, 29, 29] },
  ],
  overhead: 0.12,            // share of flights that carry relays, crews, spares and tugs
  propPerFlight: 5250e3, of: 3.6,   // kg methane + oxygen, oxidiser to fuel ratio
  arc: [8, 10],               // degrees ahead of and behind Earth; station-keeping 74 m/s a year or less (15-year integration)
  worldElecTWh: 31750,       // TWh a year
};

export const flux = r => C.sun.L / (4 * Math.PI * r * r);
export const gSun = r => C.sun.GM / (r * r);
export const vCirc = (r, GM = C.sun.GM) => Math.sqrt(GM / r);
export const vEsc = (r, GM = C.sun.GM) => Math.sqrt(2 * GM / r);
export const angDiam = r => 2 * Math.asin(Math.min(1, C.sun.R / r));
export const radPressure = (r, refl = 0) => flux(r) / C.c * (1 + refl);
export const tPlate = (r, abs = 0.85, em = 0.85, sides = 2, exported = 0) => ((flux(r) * abs - exported) / (sides * em * C.sigma)) ** 0.25;
export const spot = (lambda, L, D) => 2.44 * lambda * L / D;          // first-null diameter of a diffraction-limited beam

// Power one Leaf delivers to the grid from the arc, W.
export const leafGrid = LEAF.area * flux(C.AU) * Math.cos(LEAF.tilt * Math.PI / 180) * chainEff;
// Averaged over a ten-year service life: relay slewing 0.90, beam inhibit when Earth lies behind a relay 0.975, membrane ageing 0.79.
export const LIFE_AVG = 0.90 * 0.975 * 0.79;
// Leaves count toward power one year after launch: the spiral takes weeks, phasing along the orbit up to a year.
export function programme(scenario = 0, plan = PLAN) {
  let launched = 0, flights = 0; const rows = [];
  plan.scenarios[scenario].flights.forEach((f, i) => { const n = Math.round(f * (1 - plan.overhead)), onStation = launched; launched += n; flights += f;
    rows.push({ year: i + 1, flights: f, newLeaves: n, leaves: launched, onStation, flightsTotal: flights, area: launched * LEAF.area, grid: onStation * leafGrid }); });
  return rows;
}
export function leavesAt(year, scenario = 0) {              // launched by programme time `year`, steady rate within each year
  const p = programme(scenario), y = Math.min(10, Math.max(0, year)), i = Math.floor(y), before = i ? p[i - 1].leaves : 0;
  return i >= 10 ? p[9].leaves : before + (y - i) * p[i].newLeaves;
}
export const peakLeaves = () => Math.max(...PLAN.scenarios.map((_, i) => leavesAt(10, i)));
// The full sphere sits outside Earth's orbit: at 2.13 au its waste heat leaves Earth habitable (Peters 2025).
export const FULL_R = 2.13 * C.AU;
export function sphere(r = FULL_R, areal = LEAF.arealDry) {
  const area = 4 * Math.PI * r * r, mass = area * areal;
  return { area, mass, mercuries: mass / C.mercury.M, moons: mass / C.moon.M, leaves: area / LEAF.area,
    rigidStress: rho => rho * C.sun.GM / (2 * r) };   // Pa, compressive, self-weight of a static thin shell
}
