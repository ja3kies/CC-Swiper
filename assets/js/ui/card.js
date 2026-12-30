import { html, icon } from './dom.js';
import { STATES, displayCategory } from '../core/library.js';
import { state, thumbUrl, link } from './state.js';

export const tint = (text) => { let h = 0; for (const c of String(text)) h = (h * 31 + c.codePointAt(0)) >>> 0; return h % 6; };

/* Sans image, la fiche devient une affiche : le nom de la pièce est le visuel. */
export function poster(it) {
  const words = it.title.replace(/[_\[\]【】]+/g, ' ').trim();
  return html`<span class="poster t${tint(it.creator || it.title)}${words.length > 34 ? ' long' : ''}" aria-hidden="true">
    <span class="poster-by">${it.creator || displayCategory(it.category) || 'CC'}</span><span class="poster-name">${words}</span></span>`;
}
/* Image de la page du créateur d’abord ; la vignette du jeu reste dessous, au cas où l’adresse meurt. */
export function media(it, { eager = false } = {}) {
  const local = it.thumbIds.map(thumbUrl).find(Boolean);
  const first = it.images[0];
  const remote = first?.url;
  // Image locale du cache : l’adresse distante reste en secours si le fichier local manque.
  const fallback = first?.remoteUrl && first.remoteUrl !== remote ? first.remoteUrl : '';
  return html`${poster(it)}${local ? html`<img class="from-game" src="${local}" alt="" width="64" height="64" loading="lazy" decoding="async">` : ''}${remote
    ? html`<img src="${remote}" alt="" width="640" height="640" loading="${eager ? 'eager' : 'lazy'}" fetchpriority="${eager ? 'high' : 'auto'}" decoding="async" referrerpolicy="no-referrer"${fallback ? html` data-fallback="${fallback}"` : ''}>` : ''}`;
}

export const highest = (it) => it.installed ? 'Installé' : it.disabled ? 'Désactivé' : it.downloaded ? 'Téléchargé'
  : it.entry?.kind === 'inspiration' ? 'Inspiration' : it.saved ? 'Enregistré' : it.source ? 'En ligne' : it.creatorSource ? 'Chez le créateur' : 'Sans source';

/* Repère de type d’image sur la carte : image de la page du créateur ou vignette du jeu. */
export const imageCue = (it) => (it.images[0]?.url ? 'Aperçu' : it.thumbIds.length ? 'Vignette jeu' : '');
/* Couleur du point d’état, de la même famille que les losanges (saved, source, downloaded, installed). */
export const stateKey = (it) => (it.installed ? 'installed' : it.disabled || it.downloaded ? 'downloaded'
  : it.saved || it.entry?.kind === 'inspiration' ? 'saved' : it.source || it.creatorSource ? 'source' : 'none');

export const hem = (it) => html`<span class="hem" aria-hidden="true">${STATES.map((s) => html`<i class="${it[s.key] ? 'on ' + s.key : ''}"></i>`)}</span>`;

export function card(it) {
  const cue = imageCue(it);
  return html`<article class="card">
    <a class="card-link" href="${link({ item: it.id })}" title="${it.title}">
      <span class="card-media">${media(it)}${cue ? html`<span class="cue-img">${cue}</span>` : ''}</span>
      ${hem(it)}
      <h3 class="card-title">${it.title}</h3>
      <span class="card-meta">${it.creator || 'Créateur inconnu'}</span>
      <span class="card-state"><i class="cue-dot ${stateKey(it)}" aria-hidden="true"></i>${highest(it)}</span>
    </a>
    <button type="button" class="fav" data-action="favorite" data-id="${it.id}" aria-pressed="${String(!!(it.favorite))}" aria-label="${it.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} : ${it.title}" title="${it.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}">${icon('heart')}</button>
    <button type="button" class="cart-btn" data-action="cart" data-id="${it.id}" aria-pressed="${String(!!(state.cart.has(it.id)))}" aria-label="${state.cart.has(it.id) ? 'Retirer du panier' : 'Ajouter au panier'} : ${it.title}" title="${state.cart.has(it.id) ? 'Retirer du panier' : 'Ajouter au panier'}">${icon('cart')}</button>
  </article>`;
}

export const grid = (items) => html`<div class="grid">${items.map(card)}</div>`;

/* Chargement : des blocs gris qui brillent, puis le contenu prend la place. */
const skLines = html`<span class="sk sk-line"></span><span class="sk sk-line short"></span>`;
const skCard = html`<div class="sk-card"><span class="sk sk-media"></span>${skLines}</div>`;
const skTile = html`<div class="sk-tile"><span class="sk sk-portrait"></span>${skLines}</div>`;
const skRow = html`<div class="sk-row"><span class="sk sk-thumb"></span><span class="sk sk-line"></span><span class="sk sk-line short"></span></div>`;
export const skeleton = (kind = 'cards', n = 12, label = '') => html`<div class="sk-block" aria-busy="true">${label ? html`<span class="visually-hidden" role="status">${label}</span>` : ''}${kind === 'tiles'
  ? html`<div class="maker-grid" aria-hidden="true">${Array.from({ length: n }, () => skTile)}</div>`
  : kind === 'rows' ? html`<div class="sk-rows" aria-hidden="true">${Array.from({ length: n }, () => skRow)}</div>`
    : html`<div class="grid" aria-hidden="true">${Array.from({ length: n }, () => skCard)}</div>`}</div>`;

/* Émoticônes de la mascotte pour les états : bookmark, error, filter, refresh, searching, settings, success, upload.
   error (plumbob qui tourne) et refresh (boucle qui tourne) ont une variante animée ; <picture> garde l’image fixe
   quand « réduire les animations » est actif (les SVG animés sont dans assets/brand/emotes/*-spin.svg). */
const emoteImg = (name, cls, size) => html`<img class="state-emote ${cls}" src="./assets/brand/emotes/emote-${name}.svg" alt="" width="${size}" height="${size}" decoding="async">`;
const emotePicture = (name, cls, size) => html`<picture><source srcset="./assets/brand/emotes/emote-${name}-spin.svg" media="(prefers-reduced-motion: no-preference)">${emoteImg(name, cls, size)}</picture>`;
export const emote = (name, cls = '') => (name === 'error' ? emotePicture(name, cls, 128) : emoteImg(name, cls, 128));
export const loadingState = (label) => html`<p class="loading-state" role="status">${emotePicture('refresh', 'refresh', 96)}<span>${label}</span></p>`;
export const empty = (title, text, actions = '', face = 'upload') => html`<div class="empty">${emote(face)}<h2>${title}</h2><p>${text}</p><div class="row">${actions}</div></div>`;
