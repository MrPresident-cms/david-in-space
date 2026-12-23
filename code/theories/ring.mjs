// Does the ring in the browser fall at the same time as visions/scout1_check/ring.c?  node test/ring.mjs
import { ringSim, CASES } from './theory-ring.js';
import { execFileSync, execSync } from 'child_process';
import { fileURLToPath } from 'url';
const src = fileURLToPath(new URL('../visions/scout1_check/ring.c', import.meta.url)), bin = '/tmp/ring_check'; execSync(`gcc -O2 -o ${bin} "${src}" -lm`);
const S = ringSim(); let bad = 0;
function both(name, o, turns) {
  S.set(o); const n = turns * 400; let i = 0; for (; i < n && !S.lost; i++) S.step(); const js = S.lost ? 'HIT orbit ' + S.out.toFixed(1) : `OK ${turns} orbits`, c = execFileSync(bin, [o.mu, o.R, 0, o.tilt, o.spin, o.disp, turns].map(String)).toString().trim();
  const ok = c.startsWith(js + ' '); if (!ok) bad++; console.log(ok ? 'same ' : 'OTHER', name.padEnd(34), '| here:', js, S.hit ? '(touches)' : '', '| ring.c:', c);
}
for (const spin of [0, 1]) both('one star, spin ' + spin, { ...CASES.one, spin }, 10);
both('one star, push 2%', { mu: 1, R: 1, tilt: 0, disp: .02, spin: 0 }, 10);
both('pair, flat, small push', { ...CASES.pair, spin: 0 }, 200);
for (const d of [-.003, -.004, .002, .003, .004]) both('pair, flat, push ' + d, { ...CASES.pair, spin: 0, disp: d }, 100);
for (const spin of [0, .1, .2, .3, .35, .4, .45, .5, .6, .8, 1, 1.5, 2]) both('pair, tilt 1 degree, spin ' + spin, { ...CASES.tilt, spin }, 100);
both('pair, tilt 0.01 degree', { ...CASES.tilt, tilt: .01, spin: 0 }, 100);
both('paper: share 0.0043, R 0.464', { mu: .0043, R: .464, tilt: 0, disp: 0, spin: 0 }, 200);
S.set({ ...CASES.tilt, spin: 1 }); const t = performance.now(); for (let i = 0; i < 4000; i++) S.step(); console.log('ms for one step', ((performance.now() - t) / 4000).toFixed(4));
// what happens after the star is not inside any more
for (const spin of [0, .3]) { S.set({ ...CASES.tilt, spin }); let k = 0; while (!S.lost) S.step(); const a = S.out; let m = 9; while (S.t / 6.2832 < a + 2 && !S.hit) { S.step(); m = Math.min(m, S.near); } console.log('spin', spin, 'left at', a.toFixed(2), 'then nearest', m.toFixed(3), 'ring radii, touches:', S.hit, 'at', (S.t / 6.2832).toFixed(2)); }
console.log(bad ? bad + ' differ' : 'all the same'); process.exit(bad ? 1 : 0);
