// Fiche produit, ouverte par ?item=…
import { html, set, $, icon, toast, fileSize } from './dom.js';
import { card, media, tint } from './card.js';
import { state, link, thumbUrl, changed, store } from './state.js';
import { STATES, displayCategory, displaySubcategory } from '../core/library.js';
import { parseLink, safeUrl } from '../core/links.js';
import { siteOf, webSearch, creatorSearch, tumblrAvatar } from '../core/sites.js';
import { norm } from '../core/library.js';
import { track } from '../core/analytics.js';
import { sfsLabel, sfsSourceNote } from '../core/sfs.js';

const LINK_LABEL = { 'cc-page': 'Page du CC', 'creator-profile': 'Profil du créateur', 'creator-shop': 'Boutique du créateur',
  'creator-downloads': 'Téléchargements du créateur', 'preview-source': 'Source de l’image', collection: 'Collection d’origine',
  'sfs-download': 'Téléchargement direct' };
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
const pageButton = (url, primary = false) => { const site = siteOf(url); return html`<a class="btn page-btn${primary ? ' primary' : ''}" href="${url}" target="_blank" rel="noopener noreferrer">${icon(site.icon)} Télécharger sur ${site.name} ${icon('external-link')}</a>`; };

export function detail(it) {
  const images = [...it.images, ...it.thumbIds.map((id) => ({ url: thumbUrl(id), credit: 'Vignette de ton jeu' })).filter((i) => i.url)];
  const modsFiles = it.files.filter((f) => f.root === 'mods' && !f.removed);
  const download = it.files.find((f) => f.root === 'downloads');
  const stored = state.blobs.filter((b) => b.itemId === it.id);
  const sfs = it.sfs || null;
  const main = stored.length === 1 ? html`<button type="button" class="btn primary" data-action="download-stored" data-id="${stored[0].id}">${icon('download-01')} Télécharger depuis mon coffre</button>`
    : stored.length > 1 ? ''
      : modsFiles[0] && state.handles.has('mods') ? html`<button type="button" class="btn primary" data-action="download-local" data-key="${modsFiles[0].key}">${icon('download-01')} Télécharger depuis mes Mods</button>`
        : !it.installed && download ? html`<button type="button" class="btn primary" data-action="install-download" data-key="${download.key}">${icon('download-01')} Installer dans mes Mods</button>` : '';
  const sfsButton = sfs ? html`<a class="btn page-btn sfs-download${main ? '' : ' primary'}" href="${sfs.url}" target="_blank" rel="noopener noreferrer" data-sfs-id="${sfs.id}">${icon('download-01')} ${sfsLabel(sfs)}</a><small class="note sfs-source">${sfsSourceNote(sfs)}</small>` : '';
  const profile = it.links.find((l) => l.kind === 'creator-profile')?.url;
  const ownSearch = profile && creatorSearch(profile, it.title);
  const found = suggestions(it);
  const more = sameCreator(it);
  return html`<article class="detail">
    <div class="detail-top">
    <div class="detail-gallery">
      <div class="card-media big" id="bigImage">${media(it)}</div>
      ${images.length > 1 ? html`<div class="thumbs">${images.map((im, i) => html`<button type="button" data-action="gallery" data-url="${im.url}"${im.remoteUrl ? html` data-fallback="${im.remoteUrl}"` : ''} data-credit="${im.credit || ''}" aria-label="Afficher l’image ${i + 1}" title="Afficher l’image ${i + 1}" aria-pressed="${String(!!(i === 0))}"><img src="${im.url}" alt="" width="64" height="80" loading="lazy" decoding="async" referrerpolicy="no-referrer"></button>`)}</div>` : ''}
      <p class="note" id="imageCredit">${images.length ? images[0].credit ? `Image : ${images[0].credit}` : '' : 'Pas d’image disponible pour cette pièce.'}</p>
    </div>
    <div class="detail-info">
      <header class="detail-head">
        <h2 id="detailTitle">${it.title}</h2>
        <p class="byline">${it.creator ? html`<a class="byline-creator" href="${`#/createurs?name=${encodeURIComponent(it.creator)}`}"><span class="initial t${tint(it.creator)}"><span aria-hidden="true">${[...it.creator][0]}</span>${(() => { const avatar = it.creatorAvatar || it.links.map((l) => l.url).map(tumblrAvatar).find(Boolean); return avatar ? html`<img src="${avatar}" alt="" width="28" height="28" referrerpolicy="no-referrer">` : ''; })()}</span>${it.creator}</a>` : 'Créateur inconnu'}
          ${displayCategory(it.category) ? html` · ${displayCategory(it.category)}` : ''}${displaySubcategory(it.subcategory) ? html` · ${displaySubcategory(it.subcategory)}` : ''}</p>
        ${it.inCatalogue && it.status !== 'confirmed' ? html`<p class="detail-tag">Fiche non vérifiée : le titre et le créateur sont des pistes tirées du nom de fichier.</p>` : ''}
      </header>
      ${it.disabled ? html`<p class="warn">Ce CC est désactivé : le jeu ne le charge pas.</p>` : ''}
      <section class="detail-get">
        <div class="downloads-stack">${sfsButton}${main}${it.pages.map((url, i) => pageButton(url, !main && !sfs && i === 0))}${it.creatorSource ? html`<a class="btn page-btn" href="${it.creatorSource.url}" target="_blank" rel="noopener noreferrer">${it.creatorSource.search ? 'Chercher ce CC chez' : 'Voir la page de'} ${it.creator} ${icon('external-link')}</a>` : ''}</div>
        <div class="row actions">
          <button type="button" class="btn" data-action="favorite" data-id="${it.id}" aria-pressed="${String(!!(it.favorite))}">${icon('heart')} ${it.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}</button>
          <button type="button" class="btn" data-action="cart" data-id="${it.id}" aria-pressed="${String(!!(state.cart.has(it.id)))}">${icon('cart')} ${state.cart.has(it.id) ? 'Retirer du panier' : 'Ajouter au panier'}</button></div>
      </section>
      ${it.description ? html`<p class="detail-desc">${it.description}</p>` : ''}
      <ol class="states">${STATES.map((s) => html`<li class="${it[s.key] ? 'on ' + s.key : ''}"><i class="gem" aria-hidden="true"></i><span>${s.label}</span><small>${it[s.key] ? 'oui' : 'non'}</small></li>`)}</ol>
      <section class="detail-group">
        <h3>Dans ton coffre</h3>
        ${!stored.length ? html`<p class="note">Aucun fichier rangé ici pour ce CC.</p>` : ''}
        ${stored.length ? html`<ul class="files">${stored.map((b) => html`<li><span class="path">${b.name}</span><small>${fileSize(b.size)}</small>
          <span class="row">${stored.length > 1 ? html`<button type="button" class="btn small" data-action="download-stored" data-id="${b.id}" aria-label="Télécharger ${b.name}">Télécharger ce fichier</button>` : ''}<button type="button" class="btn small danger" data-action="remove-stored" data-id="${b.id}" aria-label="Retirer ${b.name} du coffre">Retirer du coffre</button></span></li>`)}</ul>` : ''}
        <label class="btn small">${icon('upload-01')} Ajouter un fichier au coffre<input type="file" data-files="coffre" data-item="${it.id}" accept=".package,.ts4script,.zip" class="visually-hidden"></label>
      </section>
      <section class="detail-group">
        <h3>Collections</h3>
        <div class="chips">${state.collections.map((c) => html`<button type="button" class="chip" data-action="toggle-collection" data-collection="${c.id}" data-id="${it.id}" aria-pressed="${String(!!(c.itemIds.includes(it.id)))}" title="${c.itemIds.includes(it.id) ? 'Retirer de la collection' : 'Ajouter à la collection'} : ${c.name}">${c.name}</button>`)}
          <button type="button" class="chip add" data-action="new-collection" data-id="${it.id}">Créer une collection</button></div>
      </section>
      ${it.files.length || it.filename ? html`<section class="detail-group"><h3>Fichiers</h3>${it.files.length ? html`<ul class="files">${it.files.map((f) => html`<li><span class="path">${f.path}</span>
        <small>${fileSize(f.size || 0)} · ${f.root === 'downloads' ? 'téléchargements' : f.removed ? 'retiré' : f.disabled ? 'désactivé' : 'actif'}${f.error ? ' · ' + f.error : ''}</small>
        ${f.root === 'mods' && !f.removed && state.handles.has('mods') ? html`<span class="row"><button type="button" class="btn small" data-action="file-op" data-op="${f.disabled ? 'enable' : 'disable'}" data-key="${f.key}" aria-label="${f.disabled ? 'Réactiver' : 'Désactiver'} ${f.name}">${f.disabled ? 'Réactiver' : 'Désactiver'}</button>
          <button type="button" class="btn small danger" data-action="file-op" data-op="remove" data-key="${f.key}" aria-label="Retirer ${f.name} de Mods">Retirer de Mods</button></span>` : ''}</li>`)}</ul>`
        : html`<p class="path">${it.filename}</p>`}${modsFiles.length > 1 ? html`<p class="warn">Plusieurs copies de ce nom sont dans tes Mods.</p>` : ''}</section>` : ''}
      <section class="detail-group">
        <div class="notes-head"><label class="notes" for="notes">Mes notes</label><span class="note" id="noteStatus" role="status"></span></div>
        <textarea id="notes" data-note="${it.id}" maxlength="4000" placeholder="Version, pack requis, idée de tenue">${it.note}</textarea>
      </section>
      <section class="detail-group">
        <h3>Pages et liens</h3>
        ${it.userPages.length ? html`<ul class="files">${it.userPages.map((url) => html`<li><span class="path">${icon(siteOf(url).icon)} ${siteOf(url).name} : page ajoutée par toi</span>
          <button type="button" class="btn small" data-action="unlink" data-id="${it.id}" data-url="${url}" aria-label="Retirer la page ${siteOf(url).name} de ce CC">Retirer la page</button></li>`)}</ul>` : ''}
        <div class="links">
          ${it.pinUrl ? external(it.pinUrl, 'Épingle Pinterest') : ''}
          ${it.links.map((l) => safeUrl(l.url) && !it.pages.includes(safeUrl(l.url)) ? external(safeUrl(l.url), `${LINK_LABEL[l.kind] || 'Source'} : ${siteOf(l.url).name}`) : '')}
        </div>
        ${it.pages.length < 3 ? html`<form class="source-form" data-source="${it.id}"><label for="sourceUrl">${it.pages.length ? 'Ce CC est aussi sur un autre site ?' : 'Tu as trouvé la page de ce CC ?'}</label>
          <div class="row"><input id="sourceUrl" name="url" type="url" required placeholder="https://…"><button class="btn">${icon('plus')} Lier cette page</button></div>
          <p class="note">${ownSearch ? html`<a href="${ownSearch}" target="_blank" rel="noopener noreferrer">Chercher chez ${it.creator || 'le créateur'}</a> · ` : ''}<a href="${webSearch(it.title, it.creator)}" target="_blank" rel="noopener noreferrer">Chercher sur le web</a></p></form>` : ''}
        ${found.length ? html`<div class="chips"><span class="note">Lier à une page proche :</span>${found.map((x) => html`<button type="button" class="chip" data-action="link-suggestion" data-id="${it.id}" data-url="${x.pageUrl}" title="Lier cette page à ce CC">Lier : ${x.title} (${x.creator || siteOf(x.pageUrl).name})</button>`)}</div>` : ''}
      </section>
    </div>
    </div>
    ${more.length ? html`<section class="detail-more"><h3>Du même créateur</h3><div class="rail">${more.map(card)}</div></section>` : ''}
    <footer class="detail-foot">
      <p class="report"><a class="quiet" href="${`./signaler.html?item=${encodeURIComponent(it.id)}&title=${encodeURIComponent(it.title)}`}" target="_blank" rel="noopener noreferrer">Signaler cette fiche (lien mort, erreur, retrait)</a></p>
      ${it.entry ? html`<p class="remove-entry"><button type="button" class="btn small danger" data-action="delete-entry" data-id="${it.entry.id}">Supprimer ce lien du coffre</button></p>` : ''}
    </footer>
  </article>`;
}

let shownId = '';
let opener = null;
let openerHref = '';
export function restoreDetailFocus() {
  const target = (opener?.isConnected && opener) || (openerHref && document.querySelector(`#view a[href="${CSS.escape(openerHref)}"]`)) || $('#view .card-link') || $('#view');
  opener = null; openerHref = '';
  target?.focus?.({ preventScroll: true });
}
export function syncDetail(id, returnTo = null) {
  const dialog = $('#detailDialog');
  const it = id && state.items.get(id);
  if (!it) { shownId = ''; if (dialog.open) dialog.close(); return; }
  // Ne pas reconstruire la fiche pendant qu’on écrit dedans (un fichier choisi doit rafraîchir la liste).
  const active = document.activeElement;
  if (dialog.open && shownId === id && dialog.contains(active) && active.matches('textarea, input:not([type=file])')) return;
  const wasFile = active?.matches?.('input[type=file]') && dialog.contains(active);
  const scroll = shownId === id ? $('#detailBody').scrollTop : 0;
  if (!dialog.open && returnTo instanceof HTMLElement && !returnTo.closest('dialog')) {
    opener = returnTo;
    openerHref = returnTo.getAttribute('href') || '';
  }
  set($('#detailBody'), detail(it));
  if (!dialog.open) { dialog.showModal(); track('detail_open', 'item'); }
  $('#detailBody').scrollTop = scroll;
  // La pastille de la galerie se pose sur la vignette active.
  const thumb = $('#detailBody .thumbs [aria-pressed="true"]');
  if (thumb) thumb.parentElement.style.setProperty('--thumb-x', `${thumb.offsetLeft}px`);
  shownId = id;
  if (wasFile) $('#detailBody input[data-files="coffre"]')?.focus({ preventScroll: true });
}

/* Secousse courte sur le champ fautif, retirée dès la fin de l’animation. */
function shake(el) {
  if (!el) return;
  el.classList.remove('shake');
  el.addEventListener('animationend', () => el.classList.remove('shake'), { once: true });
  // Force le navigateur à rejouer l’animation si elle vient d’être jouée.
  void el.offsetWidth;
  el.classList.add('shake');
}
export async function linkSource(id, value) {
  const found = parseLink(value);
  if (!found || found.platform === 'pinterest') {
    shake(document.querySelector('#detailBody #sourceUrl'));
    return toast('Colle l’adresse de la page du CC, pas une épingle.');
  }
  const it = state.items.get(id);
  if (it.pages.includes(found.url)) return toast('Cette page est déjà liée.');
  if (it.pages.length >= 3) return toast('3 pages au maximum.');
  document.activeElement?.blur();
  if (!(await store.linkPage(id, found.url))) return;
  toast(`Page ${siteOf(found.url).name} liée à ce CC.`);
}
export async function unlinkSource(id, url) {
  await store.unlinkPage(id, url);
  toast('Page retirée de ce CC.');
}
