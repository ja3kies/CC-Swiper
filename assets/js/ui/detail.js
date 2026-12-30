// Fiche produit, ouverte par ?item=…
import { html, set, $, icon, toast, fileSize } from './dom.js';
import { card, media, tint } from './card.js';
import { state, link, thumbUrl, changed } from './state.js';
import { STATES } from '../core/library.js';
import { parseLink, safeUrl } from '../core/links.js';
import { siteOf, webSearch, creatorSearch, tumblrAvatar } from '../core/sites.js';
import { norm } from '../core/library.js';
import * as db from '../core/db.js';

const LINK_LABEL = { 'cc-page': 'Page du CC', 'creator-profile': 'Profil du créateur', 'creator-shop': 'Boutique du créateur',
  'creator-downloads': 'Téléchargements du créateur', 'preview-source': 'Source de l’image', collection: 'Collection d’origine' };
const external = (url, label, cls = 'quiet') => html`<a class="${cls}" href="${url}" target="_blank" rel="noopener noreferrer">${label} ${icon('external-link')}</a>`;

/* Une épingle sans page : pièces du catalogue dont le titre reprend les mêmes mots. */
function suggestions(it) {
  if (it.source || !it.entry) return [];
  const words = norm(it.title).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && w !== 'sims' && w !== 'hair');
  if (!words.length) return [];
  return [...state.items.values()].filter((x) => x.inCatalogue && x.pageUrl && words.every((w) => x.search.includes(w))).slice(0, 3);
}
/* Autres pièces du même créateur, celles avec une image d’abord. */
function sameCreator(it) {
  if (!it.creator || it.creator === 'Non identifié') return [];
  return [...state.items.values()].filter((x) => x.creator === it.creator && x.id !== it.id && x.inCatalogue)
    .sort((a, b) => b.images.length - a.images.length).slice(0, 8);
}
const pageButton = (url) => { const site = siteOf(url); return html`<a class="btn page-btn" href="${url}" target="_blank" rel="noopener noreferrer">${icon(site.icon)} Télécharger sur ${site.name} ${icon('external-link')}</a>`; };

export function detail(it) {
  const images = [...it.images, ...it.thumbIds.map((id) => ({ url: thumbUrl(id), credit: 'Vignette de ton jeu' })).filter((i) => i.url)];
  const modsFiles = it.files.filter((f) => f.root === 'mods' && !f.removed);
  const download = it.files.find((f) => f.root === 'downloads');
  const stored = state.blobs.filter((b) => b.itemId === it.id);
  const main = stored.length ? html`<button type="button" class="btn primary" data-action="download-stored" data-id="${stored[0].id}">${icon('download-01')} Télécharger depuis mon coffre</button>`
    : modsFiles[0] && state.handles.has('mods') ? html`<button type="button" class="btn primary" data-action="download-local" data-key="${modsFiles[0].key}">${icon('download-01')} Télécharger depuis mes Mods</button>`
      : !it.installed && download ? html`<button type="button" class="btn primary" data-action="install-download" data-key="${download.key}">Installer dans mes Mods</button>` : '';
  const profile = it.links.find((l) => l.kind === 'creator-profile')?.url;
  const ownSearch = profile && creatorSearch(profile, it.title);
  const found = suggestions(it);
  const more = sameCreator(it);
  return html`<div class="detail">
    <div class="detail-gallery">
      <div class="card-media big" id="bigImage">${media(it)}</div>
      ${images.length > 1 ? html`<div class="thumbs">${images.map((im, i) => html`<button type="button" data-action="gallery" data-url="${im.url}" aria-label="Image ${i + 1}" aria-pressed="${String(!!(i === 0))}"><img src="${im.url}" alt="" referrerpolicy="no-referrer"></button>`)}</div>` : ''}
      <p class="note">${images.length ? images[0].credit ? `Image : ${images[0].credit}` : '' : 'Pas d’image disponible pour cette pièce.'}</p>
    </div>
    <div class="detail-info">
      <h2 id="detailTitle">${it.title}</h2>
      <p class="byline">${it.creator ? html`<a class="byline-creator" href="${`#/createurs?name=${encodeURIComponent(it.creator)}`}"><span class="initial t${tint(it.creator)}">${[...it.creator][0]}${(() => { const avatar = it.creatorAvatar || it.links.map((l) => l.url).map(tumblrAvatar).find(Boolean); return avatar ? html`<img src="${avatar}" alt="" referrerpolicy="no-referrer">` : ''; })()}</span>${it.creator}</a>` : 'Créateur inconnu'}
        ${it.category ? html` · ${it.category}` : ''}${it.subcategory ? html` · ${it.subcategory}` : ''}</p>
      <ol class="states">${STATES.map((s) => html`<li class="${it[s.key] ? 'on ' + s.key : ''}"><span>${s.label}</span><small>${it[s.key] ? 'oui' : 'non'}</small></li>`)}</ol>
      ${it.disabled ? html`<p class="warn">Ce CC est désactivé : le jeu ne le charge pas.</p>` : ''}
      <div class="downloads-stack">${main}${it.pages.map(pageButton)}${it.creatorSource ? html`<a class="btn page-btn" href="${it.creatorSource.url}" target="_blank" rel="noopener noreferrer">${it.creatorSource.search ? 'Chercher ce CC chez' : 'Voir la page de'} ${it.creator} ${icon('external-link')}</a>` : ''}</div>
      <div class="row actions">
        <button type="button" class="btn" data-action="favorite" data-id="${it.id}" aria-pressed="${String(!!(it.favorite))}">${icon('heart')} ${it.favorite ? 'Favori' : 'Ajouter aux favoris'}</button>
        <button type="button" class="btn" data-action="cart" data-id="${it.id}" aria-pressed="${String(!!(state.cart.has(it.id)))}">${icon('cart')} ${state.cart.has(it.id) ? 'Dans le panier' : 'Au panier'}</button></div>
      ${it.description ? html`<p>${it.description}</p>` : ''}
      ${it.inCatalogue && it.status !== 'confirmed' ? html`<p class="note">Fiche non vérifiée : le titre et le créateur sont des pistes tirées du nom de fichier.</p>` : ''}
      ${it.userPages.length ? html`<ul class="files">${it.userPages.map((url) => html`<li><span class="path">${icon(siteOf(url).icon)} ${siteOf(url).name} : page ajoutée par toi</span>
        <button type="button" class="btn small" data-action="unlink" data-id="${it.id}" data-url="${url}">Délier</button></li>`)}</ul>` : ''}
      ${found.length ? html`<div class="chips"><span class="note">C’est peut-être :</span>${found.map((x) => html`<button type="button" class="chip" data-action="link-suggestion" data-id="${it.id}" data-url="${x.pageUrl}">${x.title} (${x.creator || siteOf(x.pageUrl).name})</button>`)}</div>` : ''}
      ${it.pages.length < 3 ? html`<form class="source-form" data-source="${it.id}"><label for="sourceUrl">${it.pages.length ? 'Ce CC est aussi sur un autre site ?' : 'Tu as trouvé la page de ce CC ?'}</label>
        <div class="row"><input id="sourceUrl" name="url" type="url" required placeholder="https://…"><button class="btn">${icon('plus')} Lier la page</button></div>
        <p class="note">${ownSearch ? html`<a href="${ownSearch}" target="_blank" rel="noopener noreferrer">Chercher chez ${it.creator || 'le créateur'}</a> · ` : ''}<a href="${webSearch(it.title, it.creator)}" target="_blank" rel="noopener noreferrer">Chercher sur le web</a></p></form>` : ''}
      <div class="links">
        ${it.pinUrl ? external(it.pinUrl, 'Épingle Pinterest') : ''}
        ${it.links.map((l) => safeUrl(l.url) && !it.pages.includes(safeUrl(l.url)) ? external(safeUrl(l.url), `${LINK_LABEL[l.kind] || 'Source'} : ${siteOf(l.url).name}`) : '')}
      </div>
      ${it.files.length || it.filename ? html`<h3>Fichiers</h3>${it.files.length ? html`<ul class="files">${it.files.map((f) => html`<li><span class="path">${f.path}</span>
        <small>${fileSize(f.size || 0)} · ${f.root === 'downloads' ? 'téléchargements' : f.removed ? 'retiré' : f.disabled ? 'désactivé' : 'actif'}${f.error ? ' · ' + f.error : ''}</small>
        ${f.root === 'mods' && !f.removed && state.handles.has('mods') ? html`<span class="row"><button type="button" class="btn small" data-action="file-op" data-op="${f.disabled ? 'enable' : 'disable'}" data-key="${f.key}">${f.disabled ? 'Réactiver' : 'Désactiver'}</button>
          <button type="button" class="btn small danger" data-action="file-op" data-op="remove" data-key="${f.key}">Retirer</button></span>` : ''}</li>`)}</ul>`
        : html`<p class="path">${it.filename}</p>`}${modsFiles.length > 1 ? html`<p class="warn">Plusieurs copies de ce nom sont dans tes Mods.</p>` : ''}` : ''}
      <h3>Dans ton coffre</h3>
      ${stored.length ? html`<ul class="files">${stored.map((b) => html`<li><span class="path">${b.name}</span><small>${fileSize(b.size)}</small>
        <span class="row"><button type="button" class="btn small" data-action="download-stored" data-id="${b.id}">Télécharger</button><button type="button" class="btn small danger" data-action="remove-stored" data-id="${b.id}">Retirer du coffre</button></span></li>`)}</ul>` : ''}
      <label class="btn small">${icon('upload-01')} Ajouter le fichier que j’ai<input type="file" data-files="coffre" data-item="${it.id}" accept=".package,.ts4script,.zip" hidden></label>
      <h3>Collections</h3>
      <div class="chips">${state.collections.map((c) => html`<button type="button" class="chip" data-action="toggle-collection" data-collection="${c.id}" data-id="${it.id}" aria-pressed="${String(!!(c.itemIds.includes(it.id)))}">${c.name}</button>`)}
        <button type="button" class="chip add" data-action="new-collection" data-id="${it.id}">Nouvelle collection</button></div>
      <p class="report"><a class="quiet" href="${`./signaler.html?item=${encodeURIComponent(it.id)}&title=${encodeURIComponent(it.title)}`}" target="_blank" rel="noopener noreferrer">Signaler cette fiche (lien mort, erreur, retrait)</a></p>
      <label class="notes" for="notes">Mes notes</label>
      <textarea id="notes" data-note="${it.id}" maxlength="4000" placeholder="Version, pack requis, idée de tenue">${it.note}</textarea>
      ${more.length ? html`<h3>Du même créateur</h3><div class="rail">${more.map(card)}</div>` : ''}
      ${it.entry ? html`<p class="remove-entry"><button type="button" class="btn small danger" data-action="delete-entry" data-id="${it.entry.id}">Supprimer ce lien du coffre</button></p>` : ''}
    </div></div>`;
}

let shownId = '';
export function syncDetail(id) {
  const dialog = $('#detailDialog');
  const it = id && state.items.get(id);
  if (!it) { shownId = ''; if (dialog.open) dialog.close(); return; }
  // Ne pas reconstruire la fiche pendant qu’on écrit dedans.
  if (dialog.open && shownId === id && dialog.contains(document.activeElement) && document.activeElement.matches('textarea, input')) return;
  const scroll = shownId === id ? $('#detailBody').scrollTop : 0;
  set($('#detailBody'), detail(it));
  if (!dialog.open) dialog.showModal();
  $('#detailBody').scrollTop = scroll;
  shownId = id;
}

export async function linkSource(id, value) {
  const found = parseLink(value);
  if (!found || found.platform === 'pinterest') return toast('Colle l’adresse de la page du créateur, pas une épingle.');
  const it = state.items.get(id);
  if (it.pages.includes(found.url)) return toast('Cette page est déjà liée.');
  if (it.pages.length >= 3) return toast('3 pages au maximum.');
  state.pages.set(id, [...(state.pages.get(id) || []), found.url]);
  await db.setPref('pages', [...state.pages]);
  document.activeElement?.blur();
  await changed();
  toast(`Page ${siteOf(found.url).name} liée.`);
}
export async function unlinkSource(id, url) {
  const rest = (state.pages.get(id) || []).filter((u) => (parseLink(u)?.url || u) !== url);
  rest.length ? state.pages.set(id, rest) : state.pages.delete(id);
  await db.setPref('pages', [...state.pages]);
  await changed();
  toast('Page déliée.');
}
