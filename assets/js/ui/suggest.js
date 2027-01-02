// Suggestions pendant la frappe dans la recherche du haut.
import { html, set, $, policy } from './dom.js';
import { media } from './card.js';
import { state, link } from './state.js';
import { query, displayCategory, norm } from '../core/library.js';

const RECENT = 'oobega.recent';
const readRecent = () => { try { return [].concat(JSON.parse(localStorage.getItem(RECENT)) || []).filter((q) => typeof q === 'string').slice(0, 5); } catch { return []; } };
const writeRecent = (list) => { try { localStorage.setItem(RECENT, JSON.stringify(list)); } catch { /* stockage refusé : pas d’historique */ } };
const shopHref = (q) => `#/boutique?${new URLSearchParams({ q })}`;
const creatorHref = (name) => `#/createurs?name=${encodeURIComponent(name)}`;
/* Classement de secours : les titres qui contiennent plus de mots de la requête passent avant. */
const titleHits = (it, q) => q.trim().toLowerCase().split(/\s+/).filter(Boolean).filter((w) => norm(it.title).includes(norm(w))).length;

/* Index MiniSearch chargé à la demande (premier usage du champ). */
let miniSearch = null;
let searchPromise = null;
const loadSearch = () => {
  if (miniSearch) return Promise.resolve(miniSearch);
  if (searchPromise) return searchPromise;
  searchPromise = new Promise((resolve) => {
    const build = (Ctor) => {
      fetch('./assets/search-index.json', { signal: AbortSignal.timeout(15000) })
        .then((res) => { if (!res.ok) throw new Error(`index : ${res.status}`); return res.json(); })
        .then((data) => {
          const ms = new Ctor({
            fields: ['title', 'creator', 'type', 'kit', 'filename', 'description'],
            storeFields: ['id', 'title', 'creator', 'type', 'kit', 'filename', 'hasPage', 'kind', 'count'],
            searchOptions: { fuzzy: 0.2, prefix: true, boost: { title: 2, creator: 2 } },
          });
          const docs = (data.records || []).map((r) => ({ ...r, kind: 'record' }));
          for (const c of (data.creators || [])) {
            docs.push({ id: `creator:${c.name}`, kind: 'creator', title: c.name, creator: c.name, type: '', kit: '', filename: '', description: '', hasPage: false, count: c.count });
          }
          ms.addAll(docs);
          resolve(ms);
        })
        .catch(() => resolve(null));
    };
    if (globalThis.MiniSearch) { build(globalThis.MiniSearch); return; }
    const script = document.createElement('script');
    script.src = policy.createScriptURL('./assets/js/lib/minisearch.js');
    script.type = 'text/javascript';
    script.onload = () => (globalThis.MiniSearch ? build(globalThis.MiniSearch) : resolve(null));
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  }).then((ms) => { if (ms) miniSearch = ms; return ms; });
  return searchPromise;
};

export function bindSuggest() {
  const input = $('#globalSearch'), box = $('#suggest'), form = $('#searchForm');
  let timer, active = -1;
  const options = () => [...box.querySelectorAll('a')];
  const close = () => { box.hidden = true; active = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
  const setActive = (next) => {
    const links = options();
    if (!links.length) return;
    active = (next + links.length) % links.length;
    links.forEach((a, i) => a.setAttribute('aria-selected', String(i === active)));
    input.setAttribute('aria-activedescendant', links[active].id);
  };
  const open = (content) => { set(box, content); active = -1; box.hidden = false; input.setAttribute('aria-expanded', 'true'); };
  const showRecent = () => {
    const list = readRecent();
    if (!list.length) return close();
    open(html`<p class="suggest-head"><span>Recherches récentes</span><button type="button" data-clear>Effacer</button></p>
      ${list.map((q, i) => html`<a id="suggest-${i}" role="option" aria-selected="false" tabindex="-1" href="${shopHref(q)}" data-q="${q}"><span data-i18n-skip>${q}</span></a>`)}`);
  };
  const recordRow = (it, i) => html`<a id="suggest-${i}" role="option" aria-selected="false" tabindex="-1" href="${link({ item: it.id })}"><span class="card-media">${media(it)}</span><span><strong>${it.title}</strong><small>${it.creator || displayCategory(it.category) || 'CC'}</small></span></a>`;
  const showLocal = (q) => {
    const rows = query([...state.items.values()], { q });
    const all = [...rows].sort((a, b) => titleHits(b, q) - titleHits(a, q));
    open(all.length ? html`${all.slice(0, 5).map(recordRow)}
        <a id="suggest-all" class="suggest-all" role="option" aria-selected="false" tabindex="-1" href="${shopHref(q)}" data-q="${q}"><span>Voir tous les résultats</span><small>${all.length}</small></a>`
      : html`<p class="note" role="status">Rien trouvé pour « ${q} ».</p>`);
  };
  const renderResults = (q, ms) => {
    const hits = ms.search(q);
    const records = hits.filter((h) => h.kind !== 'creator').length;
    const top = hits.slice(0, 5);
    open(top.length ? html`${top.map((h, i) => {
      if (h.kind === 'creator') return html`<a id="suggest-${i}" role="option" aria-selected="false" tabindex="-1" href="${creatorHref(h.title)}"><span><strong>${h.title}</strong><small>${h.count} pièce${h.count > 1 ? 's' : ''}</small></span></a>`;
      const it = state.items.get(h.id);
      return it ? recordRow(it, i) : html`<a id="suggest-${i}" role="option" aria-selected="false" tabindex="-1" href="${link({ item: h.id })}"><span><strong>${h.title}</strong><small>${h.creator || displayCategory(h.type) || 'CC'}</small></span></a>`;
    })}${records ? html`<a id="suggest-all" class="suggest-all" role="option" aria-selected="false" tabindex="-1" href="${shopHref(q)}" data-q="${q}"><span>Voir tous les résultats</span><small>${records}</small></a>` : ''}`
      : html`<p class="note" role="status">Rien trouvé pour « ${q} ».</p>`);
  };
  const showResults = (q) => {
    if (miniSearch) { renderResults(q, miniSearch); return; }
    showLocal(q);
    loadSearch().then((ms) => {
      if (!ms || input.value.trim() !== q || box.hidden) return;
      renderResults(q, ms);
    });
  };
  const refresh = (delay = 0) => {
    clearTimeout(timer);
    const q = input.value.trim();
    form.classList.remove('busy');
    if (!q) return showRecent();
    if (q.length < 2) return close();
    form.classList.add('busy');
    timer = setTimeout(() => { form.classList.remove('busy'); showResults(q); }, delay);
  };
  const remember = (q) => { if (q) writeRecent([q, ...readRecent().filter((x) => x !== q)].slice(0, 5)); };
  input.addEventListener('input', () => refresh(220));
  input.addEventListener('focus', () => refresh());
  form.addEventListener('focusout', (e) => { if (!form.contains(e.relatedTarget)) setTimeout(() => { if (!form.contains(document.activeElement)) close(); }, 150); });
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return close();
    if (box.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active <= 0 ? options().length - 1 : active - 1); }
    if (e.key === 'Enter' && active >= 0) { e.preventDefault(); options()[active]?.click(); }
  });
  form.addEventListener('submit', () => { clearTimeout(timer); form.classList.remove('busy'); remember(input.value.trim()); close(); input.blur(); });
  box.addEventListener('click', (e) => {
    if (e.target.closest('[data-clear]')) { writeRecent([]); close(); input.focus(); return; }
    const a = e.target.closest('a');
    if (a) { remember(a.dataset.q); close(); input.blur(); }
  });
  // Permettre le défilement dans la liste sans fermer la recherche ni perdre le focus.
  box.addEventListener('wheel', (e) => { e.stopPropagation(); }, { passive: true });
  box.addEventListener('touchmove', (e) => { e.stopPropagation(); }, { passive: true });
  // Ne pas fermer la recherche lors du défilement de la page.
  let scrollTimer;
  window.addEventListener('scroll', () => {
    if (input === document.activeElement && !box.hidden) {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => { input.focus(); }, 100);
    }
  }, { passive: true });
}
