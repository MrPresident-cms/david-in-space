// "Send your idea": a small form on the page. GitHub is the letter box: the button opens the ready form there, filled in. Nothing is sent or stored by this website.
const REPO = 'https://github.com/MrPresident-cms/david-in-space', API = 'https://api.github.com/repos/MrPresident-cms/david-in-space/issues';
export const ABOUT = ['The film', 'The booms', 'The lasers', 'The heat', 'The rocket and the trip', 'Power to the Earth', 'The robots', 'Money and rules', 'The website and the films', 'Something else'];
export const ideaLink = (idea, about, risk) => { const u = new URL(REPO + '/issues/new'), t = idea.trim().replace(/\s+/g, ' '); u.searchParams.set('template', '1-idea.yml'); u.searchParams.set('title', 'Idea: ' + (t.length > 60 ? t.slice(0, 57) + '...' : t)); if (about) u.searchParams.set('f0', about); u.searchParams.set('f1', idea.trim()); if (risk?.trim()) u.searchParams.set('f2', risk.trim()); return u.href; };
let n = 0;
export function ideaBox(el) {
  const id = 'idea' + ++n; el.classList.add('ideabox');
  el.innerHTML = `<label for="${id}t">Your idea, in one or two sentences</label><textarea id="${id}t" rows="4" maxlength="1200" placeholder="For example: fold the film like a map, not like a roll"></textarea>
    <div class="idrow"><div><label for="${id}s">What is it about?</label><select id="${id}s">${ABOUT.map(a => `<option>${a}</option>`).join('')}</select></div><div><label for="${id}r">What could go wrong with it? (optional)</label><input id="${id}r" maxlength="300" autocomplete="off"></div></div>
    <button type="button" class="idgo">Continue on GitHub</button><p class="idsay" role="status"></p>
    <p class="fine">You need a free GitHub account. Nothing is sent until you press the last button there. Everybody can read your idea.</p>
    <p class="idmore"><a href="${REPO}/issues?q=is%3Aissue+label%3Aidea" target="_blank" rel="noopener">See the ideas of others</a> <a href="${REPO}#pick-a-problem" target="_blank" rel="noopener">Pick an open problem</a> <a href="${REPO}/issues/new?template=3-wrong.yml" target="_blank" rel="noopener">Tell us what is wrong</a></p><ul class="idlist" hidden></ul>`;
  const $ = s => el.querySelector(s), t = $('textarea'), say = $('.idsay');
  $('.idgo').onclick = () => { if (t.value.trim().length < 8) { say.textContent = 'Write your idea first.'; t.focus(); return; } const url = ideaLink(t.value, $('select').value, $('input').value), w = window.open(url, '_blank', 'noopener'); say.innerHTML = 'GitHub opens in a new tab. Nothing there? '; say.append(Object.assign(document.createElement('a'), { href: url, target: '_blank', rel: 'noopener', textContent: 'Open the form' })); };
  // Ideas that David has read and marked "on the website" are shown here. They are written by visitors, so they are only ever shown as plain text.
  const list = $('.idlist'), show = () => fetch(API + '?labels=' + encodeURIComponent('on the website') + '&state=all&per_page=6').then(r => r.ok ? r.json() : []).then(a => { for (const x of a) { if (x.pull_request) continue; const li = document.createElement('li'), l = document.createElement('a'); l.href = REPO + '/issues/' + Number(x.number); l.target = '_blank'; l.rel = 'noopener'; l.textContent = String(x.title).replace(/^Idea:\s*/i, '').slice(0, 140); li.append(l, ' from ' + String(x.user?.login ?? 'a visitor').slice(0, 40)); list.append(li); } list.hidden = !list.children.length; }).catch(() => {});
  new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); show(); } }).observe(el);
}
