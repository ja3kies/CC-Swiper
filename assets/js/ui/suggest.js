// Suggestions pendant la frappe dans la recherche du haut.
import { html, set, $ } from './dom.js';
import { media } from './card.js';
import { state, link } from './state.js';
import { query, displayCategory } from '../core/library.js';

/* Portée choisie dans la barre → filtres du catalogue (suggestions et page Boutique). */
export const scopeFilters = (scope) => ({
  buildbuy: { category: 'Build & Buy' }, cascat: { category: 'CAS' }, poses: { category: 'CAS', subcategory: 'Poses & animations' },
}[scope] || {});

const RECENT = 'oobega.recent';
const readRecent = () => { try { return [].concat(JSON.parse(localStorage.getItem(RECENT)) || []).filter((q) => typeof q === 'string').slice(0, 5); } catch { return []; } };
const writeRecent = (list) => { try { localStorage.setItem(RECENT, JSON.stringify(list)); } catch { /* stockage refusé : pas d’historique */ } };
const shopHref = (q, scope) => `#/boutique?${new URLSearchParams({ q, ...scopeFilters(scope) })}`;

export function bindSuggest() {
  const input = $('#globalSearch'), box = $('#suggest'), form = $('#searchForm'), scope = $('#searchScope');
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
      ${list.map((q, i) => html`<a id="suggest-${i}" role="option" aria-selected="false" tabindex="-1" href="${shopHref(q, scope.value)}" data-q="${q}"><span data-i18n-skip>${q}</span></a>`)}`);
  };
  const showResults = (q) => {
    const all = query([...state.items.values()], { q, ...scopeFilters(scope.value) });
    open(all.length ? html`${all.slice(0, 5).map((it, i) => html`<a id="suggest-${i}" role="option" aria-selected="false" tabindex="-1" href="${link({ item: it.id })}"><span class="card-media">${media(it)}</span><span><strong>${it.title}</strong><small>${it.creator || displayCategory(it.category) || 'CC'}</small></span></a>`)}
        <a id="suggest-all" class="suggest-all" role="option" aria-selected="false" tabindex="-1" href="${shopHref(q, scope.value)}" data-q="${q}"><span>Voir tous les résultats</span><small>${all.length}</small></a>`
      : html`<p class="note" role="status">Rien trouvé pour « ${q} ».</p>`);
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
  scope.addEventListener('change', () => { input.focus(); refresh(); });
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
