// Numbers of the Sun, SI units. The numbers of the Weave stand in scenes.js with the text that uses them.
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
export const flux = r => C.sun.L / (4 * Math.PI * r * r);
export const gSun = r => C.sun.GM / (r * r);
export const vEsc = r => Math.sqrt(2 * C.sun.GM / r);
export const vCirc = r => Math.sqrt(C.sun.GM / r);
