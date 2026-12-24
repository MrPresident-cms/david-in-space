// The close views: one wheel, the opening, the strips, the station and the field. A second picture lies over the big one and is drawn only while its place is open.
export function createMachine(world) {
  const root = document.createElement('div'); root.id = 'mroot'; root.innerHTML = '<canvas id="machine" data-m="view" tabindex="-1" aria-label="Three-dimensional view of the machine. Drag to turn, scroll or pinch to come closer, click a part to see its name."></canvas><svg id="mlines" data-m="lines" aria-hidden="true"></svg><div id="mlabels" data-m="labels" aria-hidden="true"></div><div id="mtag" data-m="tag" role="status" hidden></div><p id="mload" data-m="load" role="status"></p><div hidden>' + ['title', 'text', 'hud', 'seg', 'facts', 'rname', 'rout', 'rail', 'slide'].map(n => `<div data-m="${n}"></div>`).join('') + '<input data-m="range" type="range" min="0" max="1000" tabindex="-1"></div>';
  document.getElementById('labels').after(root); globalThis.__machineRoot = root;
  let api = null, guest = null, job = null, cur = null, shown = 0, on = false, busy = false, token = 0; const cv = root.querySelector('canvas');
  const load = () => job ??= import('../machine/main.js').then(m => { api = m.api; guest = m.guest; mc.api = api; mc.guest = guest; return m; }).catch(e => { job = null; throw e; });
  const mc = {
    root, api, guest, load, get on() { return on; }, get busy() { return busy; }, get wants() { return !!cur; },
    // is the machine the only thing on the screen? Then the big picture rests.
    full: () => on && shown >= 1, scene(sc, now) { const my = ++token, was = cur; cur = sc.machine && (sc.machineOn?.() ?? true) ? sc : null; if (!cur) { if (on || was) { on = false; api?.stop(); api?.clear(); root.classList.remove('on'); cv.tabIndex = -1; } return; }
      if (on && was && api) { start(sc, my, false); return; } busy = true; load().then(() => my === token && start(sc, my, now)).catch(e => { console.error(e); root.querySelector('#mload').textContent = 'This part did not load. Please try again.'; }); },
    async view(tab, k, now) { if (!api) return; const my = token; busy = true; if (api.tabId !== tab) await api.tab(tab, k, now); else await api.view(k, now); if (my === token) busy = false; },
    tick(ms, dt) { if (!api || !cur) return; const t = world.travelling(); if (!on && !busy && !t) { on = true; root.classList.add('on'); cv.tabIndex = 0; } if (on && shown < 1) shown = Math.min(1, shown + dt / .8); if (!on) shown = 0; if (on || !busy) { cur.mtick?.(world, dt, mc); api.tick(ms); } },
    async still() { while (busy) await new Promise(r => setTimeout(r, 30)); on = true; shown = 1; root.classList.add('on'); cur.mtick?.(world, .001, mc); if (globalThis.__manual) for (let i = 0; i < 3; i++) { cur.mtick?.(world, .001, mc); api.sync(); api.draw(); } world.ui.live(); return api.draw(); }, resize() { api?.resize(); },
  };
  async function start(sc, my, now) { busy = true; guest.before = null; guest.quiet = false; guest.group.clear(); try { await sc.machine(world, mc, now || !on); } catch (e) { console.error(e); } if (my === token) { busy = false; world.ui.live(); } }
  return mc;
}
