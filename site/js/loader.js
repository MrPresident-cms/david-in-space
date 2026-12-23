// The opening screen. It is a small script of its own, so it is there before the large files arrive.
// The number is real: files that have arrived, and parts of the 3D world that are finished. window.__load is used by main.js.
(() => {
  const el = document.getElementById('loader'); if (!el) return; const $ = s => el.querySelector(s), cl = (x, a, b) => Math.min(b, Math.max(a, x));
  // name, words, share of the whole time (measured on a computer with a normal graphics card)
  const PARTS = [['files', 'Getting the files', 14], ['page', 'Building the page', 4], ['sun', 'Lighting the Sun', 42], ['basic', 'Drawing the paths round the Sun', 3], ['earth', 'Making the Earth and the Moon', 11], ['craft', 'Unpacking the collector and the robot', 22], ['launch', 'Rolling out the rocket', 4]];
  const FACTS = ['The Sun on the next page is not a video. Your own computer calculates it right now.', 'The light that you see from the Sun is 8 minutes old.', 'The film of our collector is thinner than a human hair, and 205 m wide.', 'All 44 engines together push only as hard as 0.9 kg weighs in your hand. In space, that is enough.', 'The collector should fly 1.5 million km. That is four times as far as the Moon.', 'We write down our mistakes too. You find them in the research file.'];
  const sum = PARTS.reduce((a, p) => a + p[2], 0), part = Object.fromEntries(PARTS.map(([id, text, w], i) => [id, { i, text, w: w / sum, at: 0, seen: 0 }])), bar = $('.lbar'); let shown = 0, over = false, last = performance.now(), now = PARTS[0][0], since = last, skip = null;
  bar.innerHTML = PARTS.map(p => `<i style="flex:${p[2]}"><b></b></i>`).join(''); const fill = [...bar.querySelectorAll('b')], num = $('.lnum'), what = $('.lwhat'), fact = $('.lfact'), go = $('.lgo');
  let old = false; try { old = localStorage.getItem('arc-seen') === '1'; } catch {} if (old) $('.lfirst').textContent = 'Your browser builds the 3D world itself. Your next places will then open at once.';
  const api = window.__load = {
    at(id, k) { const p = part[id]; if (!p || over) return; if (k > p.at) { p.at = cl(k, 0, 1); p.seen = performance.now(); } if (id !== now && p.at < 1 && p.i >= part[now].i) { now = id; since = performance.now(); what.textContent = p.text; } },
    done(id) { const p = part[id]; if (!p || over) return; p.at = 1; if (id === now) { const n = PARTS.find(q => part[q[0]].at < 1); if (n) { now = n[0]; since = performance.now(); what.textContent = n[1]; } } },
    open(f) { skip = f; setTimeout(() => { if (!over) go.hidden = false; }, 2500); },                      // from now on the visitor may go in early
    finish(quick, then) { if (over) return; over = true; try { localStorage.setItem('arc-seen', '1'); } catch {} go.hidden = true; if (!quick) { what.textContent = 'Ready'; for (const f of fill) f.style.transform = 'scaleX(1)'; num.textContent = '100%'; el.setAttribute('aria-valuenow', 100); window.__boot?.({ k: 1 }); }
      setTimeout(() => { then?.(); document.body.classList.remove('loading'); el.classList.add('gone'); setTimeout(() => el.remove(), 900); }, quick ? 0 : 650); },
  };
  go.addEventListener('click', () => skip?.());
  function tick(t) {
    if (over) return; let k = 0; const c = part[now], wait = (t - Math.max(since, c.seen)) / 1000;
    for (const [id, , ] of PARTS) { const p = part[id]; let a = p.at; if (id === now && a < 1) a += (0.96 - a) * 0.45 * (1 - Math.exp(-wait / 7)); a = cl(a, 0, 1); p.show = Math.max(p.show ?? 0, a); k += p.w * p.show; fill[p.i].style.transform = `scaleX(${p.show.toFixed(3)})`; }
    const dt = Math.min(0.1, (t - last) / 1000); last = t; shown += (k - shown) * (1 - Math.exp(-dt * 5)); const n = Math.min(99, Math.round(shown * 100)); if (num.textContent !== n + '%') { num.textContent = n + '%'; el.setAttribute('aria-valuenow', n); } window.__boot?.({ k: cl(shown, 0.02, 0.985) });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  let f = Math.floor(Math.random() * FACTS.length); const turn = () => { if (over) return; fact.classList.add('off'); setTimeout(() => { fact.textContent = FACTS[f++ % FACTS.length]; fact.classList.remove('off'); }, 350); setTimeout(turn, 6500); }; fact.textContent = FACTS[f++ % FACTS.length]; setTimeout(turn, 6500);
  // files: every module that the page needs is asked for at once (see the list in index.html), and counted when it arrives
  const want = [...document.querySelectorAll('link[rel=modulepreload]')].map(l => l.href), got = new Set(), count = () => { for (const e of performance.getEntriesByType('resource')) if (want.includes(e.name) && e.responseEnd) got.add(e.name); api.at('files', want.length ? got.size / want.length * 0.98 : 0); if (got.size < want.length && !part.files.end) setTimeout(count, 120); else maps(); };
  try { performance.setResourceTimingBufferSize(800); } catch {}
  let asked = false; const maps = () => { if (asked) return; asked = true; for (const n of ['earth-blue-marble.jpg', 'earth-night.jpg', 'earth-water.png', 'earth-topology.png']) { const m = new Image(); m.crossOrigin = 'anonymous'; m.fetchPriority = 'low'; m.src = 'img/' + n; } }; window.__maps = maps; count();
})();
