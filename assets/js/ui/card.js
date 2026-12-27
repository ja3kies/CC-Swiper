import { html, icon } from './dom.js';
import { STATES } from '../core/library.js';
import { thumbUrl, link } from './state.js';

export const tint = (text) => { let h = 0; for (const c of String(text)) h = (h * 31 + c.codePointAt(0)) >>> 0; return h % 6; };

/* Sans image, la fiche devient une affiche : le nom de la pièce est le visuel. */
export function poster(it) {
  const words = it.title.replace(/[_\[\]【】]+/g, ' ').trim();
  return html`<span class="poster t${tint(it.creator || it.title)}${words.length > 34 ? ' long' : ''}" aria-hidden="true">
    <span class="poster-by">${it.creator || it.category || 'CC'}</span><span class="poster-name">${words}</span></span>`;
}
export function media(it) {
  const local = it.thumbIds.map(thumbUrl).find(Boolean);
  const src = local || it.images[0]?.url;
  if (!src) return poster(it);
  return html`${poster(it)}<img class="${local ? 'from-game' : ''}" src="${src}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;
}

export const highest = (it) => it.installed ? 'Installé' : it.disabled ? 'Désactivé' : it.downloaded ? 'Téléchargé'
  : it.entry?.kind === 'inspiration' ? 'Inspiration' : it.saved ? 'Enregistré' : it.source ? 'En ligne' : 'Sans source';

export const hem = (it) => html`<span class="hem" aria-hidden="true">${STATES.map((s) => html`<i class="${it[s.key] ? 'on ' + s.key : ''}"></i>`)}</span>`;

export function card(it) {
  return html`<article class="card">
    <a class="card-link" href="${link({ item: it.id })}">
      <span class="card-media">${media(it)}</span>
      ${hem(it)}
      <span class="card-title">${it.title}</span>
      <span class="card-meta">${it.creator || 'Créateur inconnu'}</span>
      <span class="card-state">${highest(it)}</span>
    </a>
    <button type="button" class="fav" data-action="favorite" data-id="${it.id}" aria-pressed="${it.favorite}" aria-label="${it.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} : ${it.title}">${icon('heart')}</button>
  </article>`;
}

export const grid = (items) => html`<div class="grid">${items.map(card)}</div>`;

export const empty = (title, text, actions = '') => html`<div class="empty"><h2>${title}</h2><p>${text}</p><div class="row">${actions}</div></div>`;
