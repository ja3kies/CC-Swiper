// Onglets CurseForge, Nexus Mods et TSR de la Boutique. Résultats gardés en mémoire seulement.
import { html, set, $, icon, toast, plural } from './dom.js';
import { empty, poster, skeleton, loadingState } from './card.js';
import { state, route, link, changed } from './state.js';
import * as curseforge from '../connectors/curseforge.js';
import * as nexus from '../connectors/nexus.js';
import { entryFromBookmark, parseLink, safeUrl } from '../core/links.js';
import * as secrets from '../core/secrets.js';
import * as db from '../core/db.js';
import { norm } from '../core/library.js';

let results = new Map();
let run = 0;

const installedNames = () => new Set(state.files.filter((f) => f.root === 'mods' && !f.removed).map((f) => norm(f.name)));

const platformName = (r) => r.platform === 'nexus' ? 'Nexus Mods' : 'CurseForge';
const isSaved = (r) => state.entries.some((e) => e.sourceUrl && parseLink(e.sourceUrl)?.url === parseLink(r.pageUrl)?.url);
function remoteCard(r, installed, saved) {
  const has = (Array.isArray(r.fileNames) ? r.fileNames : []).some((n) => installed.has(norm(n)));
  const kept = saved.has(parseLink(r.pageUrl)?.url);
  return html`<article class="card">
    <a class="card-link" href="${r.pageUrl}" data-action="preview-remote" data-id="${r.externalId}">
      <span class="card-media">${poster({ title: r.title, creator: r.creator, category: r.category })}${r.image ? html`<img src="${r.image}" alt="" width="640" height="640" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}</span>
      <span class="card-title">${r.title}</span>
      <span class="card-meta">${r.creator || 'Créateur inconnu'}${r.category ? ' · ' + r.category : ''}</span>
      <span class="card-state">${has ? 'Fichier présent dans tes Mods' : r.downloads != null ? plural(r.downloads, 'téléchargement') : ''}</span>
    </a>
    ${r.summary ? html`<p class="card-summary">${r.summary}</p>` : ''}
    <div class="row">
      <button type="button" class="btn small" data-action="save-remote" data-id="${r.externalId}" ${kept ? 'disabled' : ''}>${kept ? 'Dans ton coffre' : 'Ajouter à mon coffre'}</button>
      ${r.downloadUrl ? html`<a class="btn small" href="${r.downloadUrl}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Télécharger sur ${platformName(r)}</a>` : ''}
      ${r.creatorUrl ? html`<a class="quiet" href="${r.creatorUrl}" target="_blank" rel="noopener noreferrer">Profil du créateur ${icon('external-link')}</a>` : ''}
    </div></article>`;
}

export async function saveRemote(externalId) {
  const r = results.get(externalId);
  if (!r) return;
  const entry = entryFromBookmark({ link: r.pageUrl, title: r.title });
  if (!entry) return toast('Adresse de pièce illisible.');
  // CurseForge interdit la mise en cache : on ne garde que l’adresse (le titre en est déduit).
  if (r.platform === 'curseforge') entry.title = parseLink(r.pageUrl)?.title || entry.title;
  else Object.assign(entry, { title: r.title, creator: r.creator, coverUrl: r.image });
  entry.kind = 'cc';
  entry.sourceUrl = entry.url;
  await db.put('entries', entry);
  await changed();
  const dialogButton = $(`#remoteDialog [data-action="save-remote"][data-id="${CSS.escape(externalId)}"]`);
  if (dialogButton) { dialogButton.disabled = true; dialogButton.textContent = 'Dans ton coffre'; }
  toast('Ajouté à ton coffre.');
}

const searchForm = (p, sorts, extra = '') => html`<form class="remote-search" data-remote>
  <input type="search" name="rq" value="${p.rq || ''}" placeholder="Chercher sur ${p.source === 'curseforge' ? 'CurseForge' : 'Nexus Mods'}" aria-label="Chercher sur ${p.source === 'curseforge' ? 'CurseForge' : 'Nexus Mods'}">
  ${extra}<select name="rsort" aria-label="Trier">${Object.entries(sorts).map(([k, v]) => html`<option value="${k}" ${p.rsort === k ? 'selected' : ''}>${Array.isArray(v) ? v[1] : v}</option>`)}</select>
  <button class="btn primary">Chercher sur ${p.source === 'curseforge' ? 'CurseForge' : 'Nexus Mods'}</button></form>`;

/* Fiche dans Oobega ; on ne part sur la plateforme que sur demande. */
export function previewRemote(id) {
  const r = results.get(id);
  if (!r) return;
  const site = platformName(r);
  const kept = isSaved(r);
  set($('#remoteBody'), html`${r.image ? html`<img src="${r.image}" alt="" width="640" height="480" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}
    <h2 id="remoteTitle">${r.title}</h2><p class="note">${r.creator || 'Créateur inconnu'}${r.category ? ' · ' + r.category : ''}${r.downloads != null ? ' · ' + plural(r.downloads, 'téléchargement') : ''}</p>
    <p>${r.summary || ''}</p><div class="row"><a class="btn primary" href="${r.pageUrl}" target="_blank" rel="noopener noreferrer">Télécharger sur ${site} ${icon('external-link')}</a>
    <button type="button" class="btn" data-action="save-remote" data-id="${r.externalId}" ${kept ? 'disabled' : ''}>${kept ? 'Dans ton coffre' : 'Ajouter à mon coffre'}</button></div>`);
  $('#remoteDialog').showModal();
}

export const remote = {
  shell(p) {
    if (p.source === 'tsr') return html`<div class="panel">
      <h2 data-keep-case>The Sims Resource n’a pas d’API publique</h2>
      <p>Oobega ne copie pas son catalogue. Parcours TSR sur son site, puis colle ici l’adresse d’une pièce : le titre et le numéro sont lus dans l’adresse, et la fiche garde le lien d’origine.</p>
      <div class="row"><a class="btn primary" href="https://www.thesimsresource.com/downloads/browse/category/sims4/" target="_blank" rel="noopener noreferrer">Parcourir TSR ${icon('external-link')}</a>
      <button type="button" class="btn" data-action="add-link">Coller une adresse TSR</button></div></div>
      <div id="remote"></div>`;
    if (p.source === 'curseforge') return html`<div id="remoteHead"></div><div id="remote"></div>`;
    return html`${searchForm(p, nexus.SORTS)}<p class="note">Lecture publique de Nexus Mods. Les fichiers se téléchargent sur leur site, avec ton compte.</p><div id="remote" aria-live="polite"></div>`;
  },

  async update(p) {
    const token = ++run;
    const box = $('#remote');
    const saved = new Set(state.entries.map((e) => e.sourceUrl && parseLink(e.sourceUrl)?.url));
    if (p.source === 'tsr') {
      const mine = state.entries.filter((e) => e.platform === 'tsr');
      return set(box, mine.length ? html`<h2>Tes pièces TSR</h2><ul class="list">${mine.map((e) => html`<li><a href="${link({ item: e.id })}">${e.title}</a><a class="quiet" href="${safeUrl(e.sourceUrl)}" target="_blank" rel="noopener noreferrer">Page TSR ${icon('external-link')}</a></li>`)}</ul>` : '');
    }
    const page = Math.max(0, Number(p.page) || 0);
    const signature = JSON.stringify([p.source, p.rq, p.rsort, p.rcat, page]);
    const paint = (data) => {
      const installed = installedNames();
      const rows = Array.isArray(data?.results) ? data.results : [];
      results = new Map(rows.map((r) => [r.externalId, r]));
      set(box, rows.length ? html`<p class="note">${plural(data.total ?? rows.length, 'résultat')}</p>
        <div class="grid">${rows.map((r) => remoteCard(r, installed, saved))}</div>
        <p class="more">${page > 0 ? html`<a class="btn" href="${link({ page: page - 1 || '' })}">Page précédente</a>` : ''}${data.more ? html`<a class="btn" href="${link({ page: page + 1 })}">Page suivante</a>` : ''}</p>`
        : empty('Aucun résultat', 'Essaie un autre mot-clé.', '', 'searching'));
    };
    if (box.dataset.signature === signature && box.cache) return paint(box.cache);
    set(box, html`${loadingState(p.source === 'curseforge' ? 'Recherche sur CurseForge…' : 'Recherche sur Nexus Mods…')}${skeleton('cards', 8)}`);
    try {
      let data;
      if (p.source === 'curseforge') {
        const key = await secrets.get('curseforgeKey');
        if (token !== run) return;
        if (!key) return set(box, empty('Connecte ta clé CurseForge', 'CurseForge demande une clé personnelle, gratuite, créée dans leur console développeur. Elle reste dans ce navigateur.', html`<a class="btn primary" href="#/connexions">Ajouter ma clé CurseForge</a>`, 'settings'));
        const cats = await curseforge.categories(key);
        if (token !== run) return;
        set($('#remoteHead'), searchForm(p, curseforge.SORTS, html`<select name="rcat" aria-label="Catégorie"><option value="">Toutes les catégories</option>${cats.map((c) => html`<option value="${c.id}" ${String(c.id) === p.rcat ? 'selected' : ''}>${c.name}</option>`)}</select>`));
        data = await curseforge.search(key, { q: p.rq, category: p.rcat, sort: p.rsort, page });
      } else {
        data = await nexus.search({ q: p.rq, sort: p.rsort, page });
      }
      if (token !== run || route().params.source !== p.source) return;
      box.dataset.signature = signature;
      box.cache = data;
      paint(data);
    } catch (err) {
      if (token !== run) return;
      const site = p.source === 'curseforge' ? 'https://www.curseforge.com/sims4' : 'https://www.nexusmods.com/thesims4';
      set(box, empty('Recherche impossible', err.message, html`<button type="button" class="btn primary" data-action="retry">Réessayer</button><a class="btn" href="${site}" target="_blank" rel="noopener noreferrer">Ouvrir le site ${icon('external-link')}</a>`, 'error'));
    }
  },
};
