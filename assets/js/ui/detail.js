// Fiche produit, ouverte par ?item=…
import { html, set, $, icon, toast, fileSize } from './dom.js';
import { media } from './card.js';
import { state, link, thumbUrl, changed } from './state.js';
import { STATES } from '../core/library.js';
import { PLATFORMS, parseLink, safeUrl } from '../core/links.js';
import * as db from '../core/db.js';

const LINK_LABEL = { 'cc-page': 'Page du CC', 'creator-profile': 'Profil du créateur', 'creator-shop': 'Boutique du créateur',
  'creator-downloads': 'Téléchargements du créateur', 'preview-source': 'Source de l’image', collection: 'Collection d’origine' };
const external = (url, label, cls = 'quiet') => html`<a class="${cls}" href="${url}" target="_blank" rel="noopener noreferrer">${label} ${icon('external-link')}</a>`;

export function detail(it) {
  const images = [...it.thumbIds.map((id) => ({ url: thumbUrl(id), credit: 'Vignette de ton jeu' })).filter((i) => i.url), ...it.images];
  const modsFiles = it.files.filter((f) => f.root === 'mods' && !f.removed);
  const download = it.files.find((f) => f.root === 'downloads');
  const platform = it.platform === 'web' ? '' : PLATFORMS[it.platform] || '';
  const stored = state.blobs.filter((b) => b.itemId === it.id);
  const get = stored.length ? html`<button type="button" class="btn primary" data-action="download-stored" data-id="${stored[0].id}">${icon('download-01')} Télécharger</button>`
    : modsFiles[0] && state.handles.has('mods') ? html`<button type="button" class="btn primary" data-action="download-local" data-key="${modsFiles[0].key}">${icon('download-01')} Télécharger</button>` : '';
  const main = get ? get : !it.installed && download ? html`<button type="button" class="btn primary" data-action="install-download" data-key="${download.key}">Installer dans mes Mods</button>`
    : it.pageUrl ? external(it.pageUrl, it.downloaded ? `Voir sur ${platform || 'la page du CC'}` : `Télécharger chez ${platform || 'le créateur'}`, 'btn primary') : '';
  return html`<div class="detail">
    <div class="detail-gallery">
      <div class="card-media big" id="bigImage">${media(it)}</div>
      ${images.length > 1 ? html`<div class="thumbs">${images.map((im, i) => html`<button type="button" data-action="gallery" data-url="${im.url}" aria-label="Image ${i + 1}" aria-pressed="${i === 0}"><img src="${im.url}" alt="" referrerpolicy="no-referrer"></button>`)}</div>` : ''}
      <p class="note">${images.length ? images[0].credit ? `Image : ${images[0].credit}` : '' : 'Pas d’image disponible pour cette pièce.'}</p>
    </div>
    <div class="detail-info">
      <h2 id="detailTitle">${it.title}</h2>
      <p class="byline">${it.creator ? html`<a href="${`#/boutique?creator=${encodeURIComponent(it.creator)}`}">${it.creator}</a>` : 'Créateur inconnu'}
        ${it.category ? html` · ${it.category}` : ''}${it.subcategory ? html` · ${it.subcategory}` : ''}</p>
      <ol class="states">${STATES.map((s) => html`<li class="${it[s.key] ? 'on ' + s.key : ''}"><span>${s.label}</span><small>${it[s.key] ? 'oui' : 'non'}</small></li>`)}</ol>
      ${it.disabled ? html`<p class="warn">Ce CC est désactivé : le jeu ne le charge pas.</p>` : ''}
      <div class="row actions">${main}
        <button type="button" class="btn" data-action="favorite" data-id="${it.id}" aria-pressed="${it.favorite}">${icon('heart')} ${it.favorite ? 'Favori' : 'Ajouter aux favoris'}</button></div>
      ${it.description ? html`<p>${it.description}</p>` : ''}
      ${it.inCatalogue && it.status !== 'confirmed' ? html`<p class="note">Fiche non vérifiée : le titre et le créateur sont des pistes tirées du nom de fichier.</p>` : ''}
      ${!it.pageUrl ? html`<form class="source-form" data-source="${it.id}"><label for="sourceUrl">Tu as trouvé la page de ce CC ?</label>
        <div class="row"><input id="sourceUrl" name="url" type="url" required placeholder="https://…"><button class="btn">Lier la page</button></div></form>` : ''}
      <div class="links">
        ${it.pinUrl ? external(it.pinUrl, 'Épingle Pinterest') : ''}
        ${it.entry && it.entry.url !== it.pinUrl && it.entry.url !== it.pageUrl ? external(safeUrl(it.entry.url), 'Lien enregistré') : ''}
        ${it.links.map((l) => safeUrl(l.url) && safeUrl(l.url) !== it.pageUrl ? external(safeUrl(l.url), LINK_LABEL[l.kind] || 'Source') : '')}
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
      <div class="chips">${state.collections.map((c) => html`<button type="button" class="chip" data-action="toggle-collection" data-collection="${c.id}" data-id="${it.id}" aria-pressed="${c.itemIds.includes(it.id)}">${c.name}</button>`)}
        <button type="button" class="chip add" data-action="new-collection" data-id="${it.id}">Nouvelle collection</button></div>
      <label class="notes" for="notes">Mes notes</label>
      <textarea id="notes" data-note="${it.id}" maxlength="4000" placeholder="Version, pack requis, idée de tenue">${it.note}</textarea>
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
  const entry = it.entry || { id: `link:${found.url}`, url: found.url, title: it.title, creator: it.creator, category: it.category,
    pinUrl: '', coverUrl: '', tags: [], origin: 'manual', raindropId: null, addedAt: new Date().toISOString() };
  Object.assign(entry, { sourceUrl: found.url, platform: found.platform, kind: 'cc', userSource: true });
  await db.put('entries', entry);
  // La fiche peut changer d’identifiant en rejoignant le catalogue.
  await changed();
  const merged = [...state.items.values()].find((x) => x.entry?.id === entry.id);
  if (merged && merged.id !== id) history.replaceState(history.state, '', link({ item: merged.id }));
  state.rerender();
  toast('Page liée.');
}
