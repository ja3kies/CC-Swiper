// Suggestions pendant la frappe dans la recherche du haut.
import { html, set, $ } from './dom.js';
import { media } from './card.js';
import { state, link } from './state.js';
import { query, displayCategory } from '../core/library.js';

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
  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) return close();
    form.classList.add('busy');
    timer = setTimeout(() => {
      form.classList.remove('busy');
      const rows = query([...state.items.values()], { q }).slice(0, 5);
      set(box, rows.length ? rows.map((it, i) => html`<a id="suggest-${i}" role="option" aria-selected="false" tabindex="-1" href="${link({ item: it.id })}"><span class="card-media">${media(it)}</span><span><strong>${it.title}</strong><small>${it.creator || displayCategory(it.category) || 'CC'}</small></span></a>`)
        : html`<p class="note" role="status">Rien trouvé pour « ${q} ».</p>`);
      active = -1;
      box.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }, 220);
  });
  form.addEventListener('focusout', (e) => { if (!form.contains(e.relatedTarget)) setTimeout(() => { if (!form.contains(document.activeElement)) close(); }, 150); });
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return close();
    if (box.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active <= 0 ? options().length - 1 : active - 1); }
    if (e.key === 'Enter' && active >= 0) { e.preventDefault(); options()[active]?.click(); }
  });
  form.addEventListener('submit', () => { clearTimeout(timer); close(); input.blur(); });
  box.addEventListener('click', (e) => { if (e.target.closest('a')) { close(); input.blur(); } });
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
