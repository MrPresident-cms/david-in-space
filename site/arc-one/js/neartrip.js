// The way of one collector from the Earth to the balance point, and the first steps of the swarm, drawn round the Earth of the main 3D view.
// Distances are true. The dots are only marks: the real things are far too small to see from here. The path comes from the same sum as in the flight.
import * as THREE from '../vendor/three.module.min.js';
import { NEAR } from './model.js';
import { V } from './camera.js';
import { SPI, spiAt, OFF, DAYS, TURNS } from '../flight/trip.js';
export { OFF, DAYS, TURNS };
// scroll or time (0 to 1) -> day. Straight away: thrown by the rocket, film open on day 1 to 3, braking to day 9, glide to day 33, second braking, there
const WHEN = [[0, 0], [0.05, 0], [0.1, 0.02], [0.14, 0.12], [0.19, 0.5], [0.24, 1], [0.34, 3], [0.5, 9], [0.68, 33], [0.82, DAYS], [1, DAYS]];
const K = 1e6, PLACE = NEAR.dist, { min, max, sin, cos, round } = Math, cl = (x, a = 0, b = 1) => min(b, max(a, x)), sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
export const key = (k, p) => { let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++; const u = cl((p - k[i][0]) / (k[i + 1][0] - k[i][0])); return k[i][1] + (k[i + 1][1] - k[i][1]) * u; };
export function createNearTrip(world, sc) {
  // The scene "first" lends its camera to these pictures: from the side, with the Sun on the left.
  world.near = () => V.add(world.earth(), world.nearOff ?? [0, 0, 0]); Object.assign(sc, { focus: 'near', dist: 6e7, az: -1.35, el: 0.5, sway: 0.05, fov: 42, min: 2e7, max: 6e11, exposure: 1, sunGain: 30, coronaGain: 0.15, stars: 0.8, basis: () => ({ up: [0, 1, 0], front: V.norm(world.earth()) }), labels: () => world.nearLabels(), show: {} });
  const at = (km, th) => [km * 1e3 * cos(th), 0, -km * 1e3 * sin(th)];      // +x is the direction of the Sun (angle 0 in SPI)
  const g = new THREE.Group(), still = new THREE.Group(), all = new THREE.Group(); all.add(g, still); all.visible = false; world.W.earth.object3D.add(all);
  const line = (n, color, opacity) => { const l = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)), new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false })); l.frustumCulled = false; return l; };
  const put = (l, i, p) => l.geometry.attributes.position.setXYZ(i, p[0] / K, p[1] / K, p[2] / K);
  const path = line(SPI.length, 0xffffff, 1), col = new Float32Array(SPI.length * 3); SPI.forEach((x, i) => { put(path, i, at(x[1], x[2])); const k = min(1, 0.12 + (x[1] / 7e4) ** 1.2); col.set(x[3] > 0.1 ? [1.9 * k, 0.75 * k, 0.38 * k] : [0.6 * k, 0.8 * k, 1.5 * k], i * 3);     // orange where the engines push
    }); path.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); path.material.vertexColors = true;
  const beam = line(2, 0xff5a36, 0.85), low = line(181, 0x8fa6e8, 0.8), moonWay = line(241, 0x7f8db8, 0.5), a = world.C.moon.a; for (let i = 0; i <= 240; i++) { const u = i / 240 * 2 * Math.PI; put(moonWay, i, [a * cos(u), a * 0.0896 * sin(u), -a * sin(u)]); } for (let i = 0; i <= 180; i++) put(low, i, at(6371 + 200, i / 90 * Math.PI));
  const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.45, '#fff'); q.addColorStop(0.65, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const dots = (n, color, size) => { const d = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)), new THREE.PointsMaterial({ map: tex, color, size, sizeAttenuation: false, transparent: true, depthWrite: false, toneMapped: false })); d.frustumCulled = false; return d; };
  const N = 2500, one = dots(1, new THREE.Color(1.8, 0.8, 0.45), 12), home = dots(1, 0x9fb0d8, 7), earth = dots(1, new THREE.Color(0.35, 0.75, 1.6), 9), cloud = dots(N, 0x9ab4ff, 5), moon = dots(1, 0xc8c8c4, 8);
  let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, gs = () => rnd() + rnd() + rnd() + rnd() - 2;
  for (let i = 0; i < N; i++) { const w = i < 24 ? 5 : 1; put(cloud, i, [PLACE + gs() * 1.4e8 / w, gs() * 3.7e8 / w, gs() * 3.7e8 / w]); } put(home, 0, [PLACE, 0, 0]);
  g.add(path, low, beam, one, home, cloud); still.add(moonWay, moon, earth); for (const o of [...g.children, ...still.children]) o.scale.setScalar(K);
  const rot = v => { const u = world.earthAngle() + Math.PI, c = cos(u), d = sin(u); return [v[0] * c + v[2] * d, v[1], -v[0] * d + v[2] * c]; };
  const TOP = [0, 1e7, 0]; let mode = '', labels = [], day = 0; const wide = () => { const r = innerWidth / innerHeight; return r < 1 ? 1.5 / max(r, 0.45) : r < 1.5 ? 1.5 / r : 1; };
  world.nearLabels = () => all.visible ? labels.map(([t, p, abs]) => [t, V.add(world.earth(), abs ? p : rot(p))]) : [];
  const look = (near, off, dist, travelling) => { const o = rot(off), n = world.nearOff ?? [0, 0, 0]; world.nearOff = travelling ? n : n.map((x, i) => near(x, o[i])); if (!travelling) world.putDist(near(world.cam.dist, dist * wide(), true)); };
  const base = () => { g.rotation.y = world.earthAngle() + Math.PI; const m = V.sub(world.moon(), world.earth()); put(moon, 0, m); moon.geometry.attributes.position.needsUpdate = true; all.visible = true; document.body.classList.add('near'); return m; };
  return {
    hide() { if (all.visible) { all.visible = false; mode = ''; world.nearOff = null; document.body.classList.remove('near'); } },
    /* the trip: p from 0 to 1. Returns the day and the distance from the middle of the Earth in km */
    trip(p, near, travelling) { const m = base(); if (mode !== 'trip') { mode = 'trip'; day = 0; cloud.visible = beam.visible = false; path.visible = one.visible = home.visible = true; }
      day = near(day, key(WHEN, p)); if (DAYS - day < 0.05) day = DAYS; const [r, th, i] = spiAt(day), P = at(r, th); path.geometry.setDrawRange(0, day >= DAYS ? SPI.length : i + 1); put(one, 0, P); one.geometry.attributes.position.needsUpdate = true;
      const u = sm((r - 1.5e5) / 9e5), far = r > 1.2e5; low.visible = r < 6e4; moonWay.visible = moon.visible = far; home.visible = r > 3e5; earth.visible = r > 1.2e5;
      look(near, [r * 1e3 * 0.5 * u, 0, 0], max(3.4e7, r * 1e3 * (3.4 + (2.2 - 3.4) * u)), travelling);
      labels = [['Collector', P], ...(far ? [['Earth', TOP], ['Moon', m, true]] : []), ...(r > 3e5 && day < DAYS ? [['Balance point', [PLACE, 0, 0]]] : [])]; return { day, km: r }; },
    /* the steps: 0 one collector, 1 light for the Moon, 2 the first 24, 3 about 5,000 */
    steps(k, near, travelling) { const m = base(); mode = 'steps' + k; path.visible = low.visible = false; moonWay.visible = moon.visible = earth.visible = true; home.visible = false; cloud.visible = k > 1; cloud.geometry.setDrawRange(0, k === 2 ? 24 : N); cloud.material.size = k === 2 ? 9 : 5; one.visible = k < 2; beam.visible = k > 0; const mu = world.earthAngle() + Math.PI, mc = cos(-mu), md = sin(-mu), ml = [m[0] * mc + m[2] * md, m[1], -m[0] * md + m[2] * mc];
      const c = k === 1 ? ml.map(x => x * (1 - 6e7 / V.len(ml))) : [PLACE, 0, 0]; put(one, 0, c); one.geometry.attributes.position.needsUpdate = true; put(beam, 0, c); put(beam, 1, k === 1 ? ml : [0, 0, 0]); beam.geometry.attributes.position.needsUpdate = true;
      look(near, k === 1 ? ml.map(x => x * 0.82) : [PLACE * 0.5, 0, 0], k === 1 ? 3.6e8 : 3.3e9, travelling);
      labels = [['Earth', TOP], ['Moon', m, true], ...(k === 1 ? [['Collector with a small film', c]] : k === 0 ? [['One collector', c]] : [['Balance point', [PLACE, k === 2 ? 1.2e8 : 7.5e8, 0]]])]; },
  };
}
