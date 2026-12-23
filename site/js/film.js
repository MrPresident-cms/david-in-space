// Opens one of the drawn films in a box. Used by the site (js/main.js) and by the page of the film (introduction/video/).
export const filmId = w => /^(money|all|\d+)$/.test(w) ? w : 'story';
export async function openFilm(host, which, { onPick, onClose, reduced, site, ready = () => true } = {}) {
  const json = n => fetch(new URL(`../data/${n}.json`, import.meta.url)).then(r => r.ok ? r.json() : {}).catch(() => ({})), [m, ask, data, voice] = await Promise.all([import('./story.js'), import('./story-ask.js'), json('questions'), json('voice')]); if (!ready()) return null;
  const id = filmId(which), film = id === 'money' ? { ...(await import('./story-money.js')).default } : id === 'story' ? undefined : ask.askFilm(data, id), list = data.groups.flatMap(g => g.items), next = ask.NEXT[id].map(n => ({ id: String(n), title: n === 'story' ? 'The simple story: what is Arc One?' : n === 'money' ? 'Who pays for it?' : list[n].q }));
  if (!ready()) return null; host.hidden = false; const link = new URL('../introduction/video/' + (id === 'story' ? '' : '#' + id), import.meta.url).href.replace(/\/$/, '');
  return m.openStory(host, { film, next, thumb: ask.thumb, voice, onPick, onClose, reduced, site, link });
}
