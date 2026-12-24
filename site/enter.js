/* David in Space: the join between the hub and a project page. Classic script, put it first in <head>.
   Project page:  <script src="../enter.js" data-page="arc-two"></script>   and   DIS.ready()  after its first picture is drawn.
   See HANDOVER.md */
(function () {
  var S = document.currentScript, page = S && S.dataset.page, root = document.documentElement, css = document.createElement('style');
  // Where the thing stands when the flight ends: centre x and y as part of the window, radius as part of the height (wide) or width (tall)
  var wide = { x: .61, y: .5, r: .33 }, tall = { x: .5, y: .34, r: .4 };
  var own = { 'arc-one': { wide: { x: .609, y: .5, r: .34 } }, 'arc-two': { wide: { x: .61, y: .5, r: .4 }, tall: { x: .5, y: .34, r: .46 } } };
  var store = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { sessionStorage.setItem(k, v); return true; } catch (e) { return false; } }, del: function (k) { try { sessionStorage.removeItem(k); } catch (e) {} } };
  var D = window.DIS = {
    page: page, base: S ? new URL('.', S.src).href : './', names: ['dyson-sphere', 'arc-one', 'arc-two'], store: store,
    place: function (n, w, h) { var t = h > w, o = (own[n] || {})[t ? 'tall' : 'wide'] || (t ? tall : wide); return { x: o.x * w, y: o.y * h, r: o.r * (t ? w : h) }; },
    keep: function (n, pic, t, clean) { store.set('dis', JSON.stringify({ n: n, t: t, w: innerWidth, h: innerHeight, at: Date.now() })); if (!pic || !store.set('dis-pic', pic)) store.del('dis-pic'); if (!clean || !store.set('dis-clean', clean)) store.del('dis-clean'); },
    kept: function (n) { var o; try { o = JSON.parse(store.get('dis')); } catch (e) {} if (!o || o.n !== n) return null; o.pic = Math.abs(o.w - innerWidth) < 24 && Math.abs(o.h - innerHeight) < 90 ? store.get('dis-pic') : null; o.clean = o.pic && Date.now() - o.at < 15000 ? store.get('dis-clean') : null; return o; },
    cover: null, ready: function () { var c = D.cover; if (!c) return; D.cover = null; c.style.opacity = 0; setTimeout(function () { c.remove(); }, 800); }
  };
  css.textContent = '@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}::view-transition-group(root){animation-duration:.35s}.dis-cover{position:fixed;inset:0;z-index:2147483000;background:#000 center/cover no-repeat;transition:opacity .7s ease;pointer-events:none}@media print{.dis-cover{display:none}}';
  document.head.appendChild(css);
  if (!page) return;
  var k = D.kept(page);
  if (k && k.pic && Date.now() - k.at < 15000) {
    var c = D.cover = document.createElement('div'); c.className = 'dis-cover'; c.setAttribute('aria-hidden', 'true'); c.style.backgroundImage = 'url(' + k.pic + ')'; root.appendChild(c); root.dataset.fromHub = '';
    addEventListener('load', function () { setTimeout(D.ready, 4000); });      // never stays, also when the page forgets to call ready()
  }
  addEventListener('pageshow', function (e) { if (e.persisted) { var c = D.cover; D.cover = null; if (c) c.remove(); } });
})();
