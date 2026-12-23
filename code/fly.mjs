// Fly the whole mission many times.  node fly.mjs 5000     (words you can add: old, old-fixed, new-rocket, luck=3)
import { many, STEPS, PLANS } from './missionlab.js';
const a = process.argv.slice(2), n = +a[0] || 1000, o = { ...PLANS[a.includes('old') ? 'old' : a.includes('old-fixed') ? 'fixed' : 'today'], proven: !a.includes('new-rocket'), luck: +(a.find(x => x.startsWith('luck='))?.slice(5) ?? 1) }, m = many(n, o), p = x => (x / n * 100).toFixed(1) + '%';
console.log(o); console.log('close to the plan', p(m.good), '| works, but weaker', p(m.weak), '| lost', p(m.lost)); STEPS.forEach((s, i) => console.log(s.padEnd(14), p(m.by[i])));
