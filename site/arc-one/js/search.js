// One search for everything: places in 3D, close views, theories, films and all parts of the research file. The words of the research file come from data/search.json (test/search_index.cjs).
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), flat = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
let world0, box, list, idx, sel = 0, hits = [];
const VIEWS = [['theory', 'ways', 'Four ways home', 'One relay, a halfway station, many relays or a ring of panels. Beam, laser, cloud, 5,000 collectors, rock, asteroid, dust'], ['theory', 'bubble', 'The bubble that needs a pilot', 'Dyson bubble, mirrors on sunlight, McInnes'], ['theory', 'ring', 'The ringworld that can stay', 'Ringworld round one star or two, Niven, McInnes'], ['theory', 'alone', 'The swarm that nobody steers', 'Jupiter, crashes, Kozai, Lacki, collisions'],
  ['look', 'relay', 'Inside the relay station', 'Nine sheets, booms, core, corner ring, tile, chip, layers. Microwaves'], ['look', 'field', 'Inside the ground station', 'Receiving field, antenna net, diode, desert, module, power path, rectenna'], ['scene', 'collector', 'One collector at its place', 'Leaf, film, laser frame, cooling wings, engines, boom']];
async function load(world) {
  if (idx) return idx; const get = f => fetch(`./data/${f}.json`).then(r => r.json()).catch(() => null), [r, q] = await Promise.all([get('search'), get('questions')]), out = [];
  for (const s of world.scenes?.() ?? []) if (s.short && s.id !== 'collector') out.push({ k: 'Place in 3D', t: s.title ?? s.short, s: s.text || '', w: s.short, go: () => { world.leave?.(); world.goId(s.id); }, up: 3 });
  for (const [k, id, t, w] of VIEWS) out.push({ k: k === 'theory' ? 'Theory' : 'Close view', t, s: w.split('. ')[0], w, go: () => { if (k === 'theory') world.theory(id); else { world.leave?.(); k === 'look' ? world.look(id) : world.goId(id); } }, up: 4 });
  const films = q?.groups?.flatMap(g => g.items) ?? []; films.forEach((f, i) => out.push({ k: 'Film', t: f.q, s: f.short ?? '', w: f.adult ?? '', go: () => world.openSimple(String(i)), up: 1 })); out.push({ k: 'Film', t: 'The simple story: what is Arc One?', s: 'The whole idea in 2 minutes, with voice', w: '', go: () => world.openSimple(), up: 3 }, { k: 'Film', t: 'Who pays for it?', s: 'Money', w: '', go: () => world.openSimple('money'), up: 1 });
  for (const [key, name, parts] of r?.pages ?? []) { out.push({ k: 'Research', t: name, s: parts[0]?.[1] ?? '', w: '', go: () => world.openPlan(key), up: 2.5 }); for (const [h, s, w] of parts) if (h !== name) out.push({ k: name, t: h, s, w: name + ' ' + key + ' ' + w, go: () => world.openPlan.at(key, h), up: 0 }); }
  for (const e of out) { e.ft = flat(e.t); e.fs = flat(e.s); e.fw = ' ' + flat(e.w); } return idx = out;
}
// a word counts most in the title, then in the first line, then anywhere in that part. Every word must be found
function find(q) { const W = flat(q).split(/[^a-z0-9]+/).filter((x, i, a) => x.length > 1 && (!/^(of|the|in|to|is|and|for|it|on|do|we|how|are|does|can|you)$/.test(x) || a.length < 3 && a.every(y => y.length < 4))).map(x => x.length > 4 ? x.replace(/(ies|es|s)$/, '') : x); if (!W.length) return []; const o = []; for (const e of idx) { let p = 0; for (const w of W) { const a = e.ft.indexOf(w), v = a >= 0 ? (a === 0 || e.ft[a - 1] === ' ' ? 10 : 6) : e.fs.includes(w) ? 4 : e.fw.includes(' ' + w) ? 2 : -99; p += v; } if (p > 0) o.push([p + e.up * (p > 2 * W.length ? 1 : .3), e]); } return o.sort((a, b) => b[0] - a[0]).slice(0, 24).map(x => x[1]); }
const mark = (t, q) => { const W = q.trim().split(/\s+/).filter(x => x.length > 1).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); return W.length ? esc(t).replace(new RegExp(`(${W.join('|')})`, 'gi'), '<mark>$1</mark>') : esc(t); };
function show(q) {
  const first = !q.trim(); hits = first ? idx.filter(e => ['Theory', 'Close view'].includes(e.k)) : find(q); sel = 0; list.innerHTML = hits.map((e, i) => `<li><button type="button" data-i="${i}"${i ? '' : ' aria-current="true"'}><i>${esc(e.k)}</i><b>${mark(e.t, q)}</b>${e.s ? `<span>${mark(e.s.length > 130 ? e.s.slice(0, 126) + ' …' : e.s, q)}</span>` : ''}</button></li>`).join('');
  box.querySelector('.fn').textContent = first ? 'Try: asteroid, relay, price, Moon' : hits.length ? '' : 'Nothing found. Try one simple word.'; list.scrollTop = 0;
}
const pick = i => { const e = hits[i]; if (!e) return; box.close(); world0.tidy?.(); e.go(); };
export async function openSearch(world) {
  world0 = world;
  if (!box) {
    box = document.createElement('dialog'); box.id = 'find'; box.setAttribute('aria-label', 'Search'); box.innerHTML = '<div class="fb"><div class="fi"><input type="search" placeholder="Search the whole website" aria-label="Search the whole website" autocomplete="off" spellcheck="false"><button type="button" class="fx">Close</button></div><ul></ul><p class="fn" role="status">Loading</p></div>'; document.body.append(box); list = box.querySelector('ul'); const f = box.querySelector('input'); let z;
    f.oninput = () => { clearTimeout(z); z = setTimeout(() => idx && show(f.value), 60); }; box.querySelector('.fx').onclick = () => box.close(); box.onclick = e => { if (e.target === box) box.close(); const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i); };
    box.addEventListener('keydown', e => { e.stopPropagation(); const n = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (n && hits.length) { e.preventDefault(); const bs = list.querySelectorAll('button'); bs[sel].removeAttribute('aria-current'); sel = (sel + n + hits.length) % hits.length; bs[sel].setAttribute('aria-current', 'true'); bs[sel].scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter' && e.target === f) { e.preventDefault(); if (idx) { show2(f.value); pick(sel); } } });
    let was = ''; const show2 = v => { if (v !== was) { clearTimeout(z); const s = sel; show(v); sel = Math.min(s, hits.length - 1); } }; f.addEventListener('input', () => { was = f.value; });
  }
  if (!box.open) box.showModal(); const f = box.querySelector('input'); f.select(); f.focus(); await load(world); show(f.value);
}
