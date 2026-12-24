// Numbers and units as text, shared by every page.
import { C } from './model.js';
export const sup = n => String(n).replace(/./g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] ?? (c === '-' ? '⁻' : c));
export function num(x, d = 3) { if (!isFinite(x)) return '–'; if (x === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(x))); if (e >= 7 || e < -3) { const m = (x / 10 ** e).toFixed(Math.max(0, d - 1)); return `${m} × 10${sup(e)}`; } return x.toLocaleString('en-GB', { maximumSignificantDigits: Math.max(d, e >= 3 ? Math.min(e + 1, 6) : d) }); }
export const metres = m => m < 1000 ? num(m) + ' m' : m < 1e9 ? num(m / 1e3) + ' km' : m < 0.1 * C.AU ? num(m / 1e9) + ' million km' : num(m / C.AU) + ' au';
export const watts = w => { const u = ['W', 'kW', 'MW', 'GW', 'TW', 'PW', 'EW', 'ZW', 'YW']; let i = 0; while (w >= 1000 && i < 8) { w /= 1000; i++; } return num(w) + ' ' + u[i]; };
export const seconds = s => s < 90 ? num(s) + ' s' : s < 5400 ? num(s / 60) + ' min' : s < 172800 ? num(s / 3600) + ' h' : num(s / 86400) + ' d';
