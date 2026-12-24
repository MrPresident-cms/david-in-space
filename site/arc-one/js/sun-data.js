// Solar physics used by the Sun renderer. Pure functions, no three.js, so they can be tested in node.
import { C } from './model.js';

export const R = C.sun.R;                       // m
export const G_SURF = C.sun.GM / (R * R);       // 274 m/s2

// ---------------------------------------------------------------- blackbody colour
const h = 6.62607015e-34, c = C.c, kB = C.kB;
export const planck = (nm, T) => { const l = nm * 1e-9; return 2 * h * c * c / l ** 5 / (Math.exp(h * c / (l * kB * T)) - 1); };
// CIE 1931 2-degree matching functions, multi-lobe fit of Wyman, Sloan and Shirley (2013)
const lobe = (x, a, m, s1, s2) => a * Math.exp(-0.5 * ((x - m) / (x < m ? s1 : s2)) ** 2);
export const cie = nm => [
  lobe(nm, 1.056, 599.8, 37.9, 31.0) + lobe(nm, 0.362, 442.0, 16.0, 26.7) + lobe(nm, -0.065, 501.1, 20.4, 26.2),
  lobe(nm, 0.821, 568.8, 46.9, 40.5) + lobe(nm, 0.286, 530.9, 16.3, 31.1),
  lobe(nm, 1.217, 437.0, 11.8, 36.0) + lobe(nm, 0.681, 459.0, 26.0, 13.8)];
export const xyz2rgb = ([X, Y, Z]) => [
  3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z,
  -0.9692660 * X + 1.8760108 * Y + 0.0415560 * Z,
  0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z];
export function spectrumToXYZ(f) {
  const o = [0, 0, 0];
  for (let nm = 380; nm <= 780; nm += 5) { const s = f(nm), m = cie(nm); for (let i = 0; i < 3; i++) o[i] += s * m[i] * 5e-9; }
  return o;
}
const Y0 = spectrumToXYZ(l => planck(l, C.sun.Teff))[1];
/** Linear sRGB of a blackbody, scaled so that 5772 K has luminance 1. */
export const blackbodyRGB = T => xyz2rgb(spectrumToXYZ(l => planck(l, T)).map(v => v / Y0));

// ---------------------------------------------------------------- limb darkening
// Continuum limb darkening I(mu)/I(1) = sum A_i mu^i. Coefficients of Neckel & Labs (1994) in the
// analytic form of Neckel (2005), wavelength in micrometres.
export function limbCoeff(nm) {
  const l = Math.max(385, Math.min(1100, nm)) / 1000, a = 1 / l, b = 1 / l ** 5;
  return l < 0.422
    ? [0.09900 + 0.010643 * a, 1.96884 - 0.010643 * a - 0.009166 * b, -2.80511 + 0.024873 * b, 3.32780 - 0.029317 * b, -2.17878 + 0.018273 * b, 0.58825 - 0.004663 * b]
    : [0.75267 - 0.265577 * a, 0.93874 + 0.265577 * a - 0.004095 * b, -1.89287 + 0.012582 * b, 2.42234 - 0.017117 * b, -1.71150 + 0.011977 * b, 0.49062 - 0.003347 * b];
}
export const limb = (nm, mu) => { const A = limbCoeff(nm); let s = 0; for (let i = 5; i >= 0; i--) s = s * mu + A[i]; return s; };
/** Disc average over disc centre. */
export const limbMean = nm => limbCoeff(nm).reduce((s, a, i) => s + 2 * a / (i + 2), 0);
// The disc average is the 5772 K blackbody, so the centre is a little bluer and the limb redder.
const YC = spectrumToXYZ(l => planck(l, C.sun.Teff) / limbMean(l))[1];
/** Linear sRGB of the quiet photosphere at cos(angle) mu, scaled so that disc centre has luminance 1. */
export const discRGB = mu => xyz2rgb(spectrumToXYZ(l => planck(l, C.sun.Teff) / limbMean(l) * limb(l, mu)).map(v => v / YC));

// ---------------------------------------------------------------- rotation (Snodgrass and Ulrich 1990, sidereal)
export const ROT = [14.713, -2.396, -1.787];    // degrees a day
/** rad/s at a given sin(latitude) */
export const omega = s => (ROT[0] + ROT[1] * s * s + ROT[2] * s ** 4) * Math.PI / 180 / 86400;
export const periodDays = latDeg => 360 / (ROT[0] + ROT[1] * Math.sin(latDeg * Math.PI / 180) ** 2 + ROT[2] * Math.sin(latDeg * Math.PI / 180) ** 4);

/** Solar axis in world axes: 7.25 degree tilt, ascending node of the equator at ecliptic longitude 75.8 degrees. */
export function solarAxes() {
  const i = C.sun.tilt * Math.PI / 180, lon = (75.8 - 90) * Math.PI / 180;
  // ecliptic longitude L maps to world (cos L, 0, -sin L)
  const Z = [Math.sin(i) * Math.cos(lon), Math.cos(i), -Math.sin(i) * Math.sin(lon)];
  let X = [1 - Z[0] * Z[0], -Z[0] * Z[1], -Z[0] * Z[2]]; const n = Math.hypot(...X); X = X.map(v => v / n);
  const Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]];
  return { X, Y, Z };                           // right handed; longitude increases with rotation
}

// ---------------------------------------------------------------- solar wind (Parker 1958, isothermal, then coasting)
export const WIND = { T: 1.8e6, mu: 0.6, rCoast: 20 };
export const windCs = () => Math.sqrt(kB * WIND.T / (WIND.mu * C.mp));
export const windRc = () => C.sun.GM / (2 * windCs() ** 2);      // m, sonic point
/** Radial speed in m/s at r in metres. Transonic solution of M^2 - ln M^2 = 4 ln(r/rc) + 4 rc/r - 3. */
export function windSpeed(r) {
  const cs = windCs(), x = Math.min(r, WIND.rCoast * R) / windRc(), rhs = 4 * Math.log(x) + 4 / x - 3;
  if (Math.abs(x - 1) < 1e-6) return cs;
  let lo = x < 1 ? 1e-9 : 1, hi = x < 1 ? 1 : 50;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2, f = m * m - Math.log(m * m); if ((f > rhs) === (x < 1)) lo = m; else hi = m; }
  return cs * (lo + hi) / 2;
}

// ---------------------------------------------------------------- interior (standard solar model)
// Bahcall, Pinsonneault and Basu 2001 (BP2000). Density from their electron density table and temperature
// from their sound speed table, with the model's hydrogen fraction. The top 5 % is the adiabatic envelope.
const RR = [0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95];
const NE = [1.956, 1.827, 1.662, 1.468, 1.249, 1.012, 0.7687, 0.5269, 0.2914, 0.06466, -0.1527, -0.3605, -0.5585, -0.7428, -0.9098, -1.099, -1.330, -1.642, -2.164];
const CS = [5.101, 5.078, 4.870, 4.550, 4.210, 3.898, 3.627, 3.389, 3.179, 2.990, 2.817, 2.651, 2.483, 2.295, 2.035, 1.761, 1.476, 1.162, 0.778];
const XH = [0.402, 0.532, 0.634, 0.687, 0.706, 0.711, 0.713, 0.715, 0.717, 0.719, 0.721, 0.724, 0.729, 0.735, 0.738, 0.738, 0.738, 0.738, 0.738];
const tab = RR.map((r, i) => {
  const mu = 4 / (3 + 5 * XH[i] - 0.018);
  return { r, T: (CS[i] * 1e5) ** 2 * mu * C.mp / (5 / 3 * kB), rho: 10 ** NE[i] * 2 / (1 + XH[i]) * 1000 };
});
tab.unshift({ r: 0, T: C.sun.Tcore, rho: 1.53e5 });
tab.push({ r: 0.98, T: 1.1e5, rho: 2.9 }, { r: 0.99, T: 5.5e4, rho: 0.95 }, { r: 0.998, T: 1.7e4, rho: 0.02 }, { r: 1, T: C.sun.Teff, rho: 2e-4 });
export const SOLAR_MODEL = tab;
const interp = key => r => {
  r = Math.min(1, Math.max(0, r)); let i = 1; while (i < tab.length - 1 && tab[i].r < r) i++;
  const a = tab[i - 1], b = tab[i], f = (r - a.r) / (b.r - a.r);
  return Math.exp(Math.log(a[key]) * (1 - f) + Math.log(b[key]) * f);
};
export const interiorT = interp('T'), interiorRho = interp('rho');

/** Layers for labels. from/to in solar radii; tempK and densityKgM3 are [inner edge, outer edge].
 *  anchor: point on the open cut face in solar radii, world axes. createSun() keeps it up to date. */
export const layers = [
  { name: 'Core', from: 0, to: 0.25, text: `Hydrogen fuses into helium, mainly by the proton-proton chain: about ${Math.round(C.sun.fusedPerS / 1e9)} million tonnes of hydrogen a second, of which ${(C.sun.L / C.c ** 2 / 1e9).toFixed(1)} million tonnes is converted to energy.` },
  { name: 'Radiative zone', from: 0.25, to: 0.713, text: 'Energy moves outward by radiative diffusion. Photons are absorbed, scattered and re-emitted; the energy takes of the order of 100,000 years to cross.' },
  { name: 'Tachocline', from: 0.693, to: 0.733, text: 'Shear layer between the near-uniform rotation of the radiative interior and the differential rotation of the convection zone. A likely seat of the solar dynamo.' },
  { name: 'Convection zone', from: 0.713, to: 0.9995, text: 'The plasma is too opaque for radiation alone, so convection carries the energy: hot plasma rises, cools at the surface and sinks.' },
  { name: 'Photosphere', from: 0.9995, to: 1, tempK: [6600, 5772], densityKgM3: [3e-4, 2e-4], text: 'The visible surface, a few hundred kilometres deep, with an effective temperature of 5,772 K. Its light reaches Earth in 8 minutes 19 seconds.' },
  { name: 'Chromosphere', from: 1, to: 1.003, tempK: [4400, 25000], densityKgM3: [5e-6, 1e-10], text: 'A layer about 2,000 km thick, seen in H-alpha light. Jets called spicules rise from it to about 10,000 km.' },
  { name: 'Corona', from: 1.003, to: 5, tempK: [1e6, 2e6], densityKgM3: [1e-12, 1e-17], text: 'Tenuous plasma at 1 to 2 million kelvin. It expands outward as the solar wind.' },
];
for (const l of layers) if (!l.tempK) {
  l.tempK = [l.from, l.to].map(r => +interiorT(r).toPrecision(3));
  l.densityKgM3 = [l.from, l.to].map(r => +interiorRho(r).toPrecision(3));
}

const nice = T => T >= 1e6 ? +(T / 1e6).toPrecision(3) + ' million K' : Math.round(+T.toPrecision(T < 1e4 ? 4 : 2)).toLocaleString('en-GB') + ' K';
for (const l of layers) l.tempLabel = l.name === 'Core' ? '15.7 million K at the centre' : l.name === 'Photosphere' ? '5,772 K' : `${nice(l.tempK[0])} to ${nice(l.tempK[1])}`;

// ---------------------------------------------------------------- corona brightness, in units of 1e-6 of disc centre
// Baumbach (1937): 0.0532 r^-2.5 is dust-scattered light (F corona), the rest is electron-scattered (K corona).
// 0.2 r^-3 stands in for the electron light of the outflowing wind, which matters beyond 3 radii.
export const coronaF = r => 0.0532 * r ** -2.5;
export const coronaK = r => 1.425 * r ** -7 + 2.565 * r ** -17 + 0.2 * r ** -3;
export const CORONA_LIMB = coronaF(1) + coronaK(1);
