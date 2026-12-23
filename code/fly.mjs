// Fly the whole mission many times.  node fly.mjs 5000 fixed     (words you can add: fixed, new-rocket, luck=3)
import { many, STEPS } from './missionlab.js';
const a = process.argv.slice(2), n = +a[0] || 1000, o = { fixed: a.includes('fixed'), proven: !a.includes('new-rocket'), luck: +(a.find(x => x.startsWith('luck='))?.slice(5) ?? 1) }, m = many(n, o), p = x => (x / n * 100).toFixed(1) + '%';
console.log(o); console.log('close to the plan', p(m.good), '| works, but weaker', p(m.weak), '| lost', p(m.lost)); STEPS.forEach((s, i) => console.log(s.padEnd(14), p(m.by[i])));
