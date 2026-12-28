// Suggestions pendant la frappe dans la recherche du haut.
import { html, set, $ } from './dom.js';
import { media } from './card.js';
import { state, link } from './state.js';
import { query } from '../core/library.js';

export function bindSuggest() {
  const input = $('#globalSearch'), box = $('#suggest'), form = $('#searchForm');
  let timer;
  const close = () => { box.hidden = true; };
  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) return close();
    form.classList.add('busy');
    timer = setTimeout(() => {
      form.classList.remove('busy');
      const rows = query([...state.items.values()], { q }).slice(0, 5);
      set(box, rows.length ? rows.map((it) => html`<a href="${link({ item: it.id })}"><span class="card-media">${media(it)}</span><span><strong>${it.title}</strong><small>${it.creator || it.category}</small></span></a>`)
        : html`<p class="note">Rien trouvé pour « ${q} ».</p>`);
      box.hidden = false;
    }, 220);
  });
  form.addEventListener('focusout', (e) => { if (!form.contains(e.relatedTarget)) setTimeout(() => { if (!form.contains(document.activeElement)) close(); }, 150); });
  form.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  form.addEventListener('submit', () => { clearTimeout(timer); close(); input.blur(); });
  box.addEventListener('click', (e) => { if (e.target.closest('a')) { close(); input.blur(); } });
}
