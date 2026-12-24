// David on this page: where the star stands, where the words are, and what he plays at each step. All the rest is ../mascot/companion.js of the hub.
const PLAY = { hero: 'walk', y1960: 'peer', reply: 'think', shell: 'walk', swarm: 'swim', hold: 'push', strong: 'jump', mass: 'lift', cross: 'duck', launch: 'salute', weave: 'orbit' };
const HOT = [2.6, 1.7, .95, .9], SOFT = [.9, .62, .40, .7], CORE = .2312, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export async function david({ THREE, keys, txt, now, state }) {
  const { companion } = await import('../../mascot/companion.js'), rail = document.getElementById('rail'), head = document.querySelector('header a'); let boxes = [], at = -1e9, last = '';
  /** the words that can be read now, the way back, the line at the bottom */
  const words = (W, H, tall) => {
    const t = performance.now(), i = Math.round(now.p), k = `${i}|${W}|${H}`; if (k === last && t - at < 120) return boxes; last = k; at = t; const L = [], add = r => r.width && L.push({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }); add(head.getBoundingClientRect()); add(rail.getBoundingClientRect());
    let a = H, b = 0, x = 0; for (const n of [i - 1, i, i + 1]) { const e = txt[n]; if (!e || n !== i && e.classList.contains('off')) continue; const f = e.firstElementChild.getBoundingClientRect(), g = e.lastElementChild.getBoundingClientRect(); a = Math.min(a, f.top); b = Math.max(b, g.bottom); x = Math.max(x, e.getBoundingClientRect().right); }
    L.push(tall ? { x0: 0, y0: clamp(a - 8, H * .3, H), x1: W, y1: H } : { x0: 0, y0: 0, x1: x + 10, y1: H }); return boxes = L;      // wide: the whole column is for reading, tall: everything from the first word down
  };
  const scene = () => {
    const W = innerWidth, H = innerHeight, tall = H > W, p = now.p, c = state(p), i = Math.round(p), one = H / 2 / .24933, u = tall ? c.tr * W : c.r * H, dist = one / u; let x = (tall ? .5 : c.x) * W, y = (tall ? c.ty : c.y) * H, r = u / Math.sqrt(1 - 1 / (dist * dist)) || u; r *= 1.015;
    const film = c.film > .5 && now.ball > 0, shell = Math.max(c.hub, clamp(c.b * 2.4), c.fa > 1 ? 1 - (c.fb > 1 ? 0 : c.m) : c.fb > 1 ? c.m : 0), closed = clamp(Math.max(c.hub, (c.b - .8) * 5)) * (1 - c.crack * .6); let core = u * CORE;
    if (c.drift > 0) { const k = c.drift * .6, z = dist / (dist - k * (tall ? .978 : .158)); x += k * (tall ? .178 : .983) * u * z; y -= k * (tall ? .107 : .095) * u * z; r *= z; }
    r = film ? now.ball : u * CORE + (r - u * CORE) * shell; if (film) core = now.ball; if (c.crack > 1) r *= 1 + .12 * (c.crack - 1);
    const things = [{ name: 'star', x, y, r, core, glow: closed > .5 ? SOFT : HOT }]; if (c.earth > .6) things.push({ name: 'earth', x: (tall ? .40 : .84) * W, y: ((tall ? .60 : .98) + 1 - c.earth) * H, r: (tall ? .56 * W / H * 1.05 : .60) * H / 2, glow: [.12 * c.day, .22 * c.day, .5 * c.day, .8] });
    return { things, avoid: words(W, H, tall), sun: closed > .5 ? [W * .30, -H * .05] : null, play: Math.abs(p - i) < .36 && Math.abs(now.v) < .9 ? PLAY[keys[i]] || null : null };      // a closed shell keeps its light inside, then the light comes from the left above, as on the plates
  };
  return companion({ scene, THREE, quality: Math.min(innerWidth, innerHeight) < 600 || matchMedia('(pointer: coarse)').matches ? 0 : 1 });
}
