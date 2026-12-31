// Page d’arrivée du partage : le lien reçu du téléphone, lu par le relais, confirmé d’un bouton.
import { html, set, $, toast, icon } from './dom.js';
import { state, link } from './state.js';
import { parseLink, withScheme, safeUrl, normalizeCreatorName } from '../core/links.js';
import { guessShareKind } from '../core/share.js';
import { siteOf } from '../core/sites.js';
import { addCreatorPage } from './creator.js';
import * as conn from './connections.js';

const metas = new Map();
let loadToken = 0;

const siteName = (url) => siteOf(url).name || 'Web';

function missing(message) {
  return html`<article class="share-card">
    <p class="note">${message}</p>
    <div class="row"><button type="button" class="btn primary" data-action="add-link">Ajouter un lien</button>
      <a class="btn" href="#/vault">Annuler</a></div></article>`;
}

function paintForm(url, parsed, meta) {
  const title = meta?.title || parsed.title || '';
  const creator = meta?.creator || parsed.creator || '';
  const cover = safeUrl(meta?.cover) || safeUrl(meta?.creatorAvatar);
  const kind = guessShareKind(parsed.url);
  set($('#shareBody'), html`<form class="share-form" data-share-form novalidate>
    <article class="share-preview">
      ${cover
        ? html`<span class="share-photo"><img src="${cover}" alt="" width="96" height="96" decoding="async" referrerpolicy="no-referrer"></span>`
        : html`<span class="share-photo" aria-hidden="true">${icon(siteOf(parsed.url).icon)}</span>`}
      <div class="share-meta">
        <strong>${title || 'Sans titre'}</strong>
        <small>${[creator, siteName(parsed.url)].filter(Boolean).join(' · ')}</small>
        <a class="path" href="${parsed.url}" target="_blank" rel="noopener noreferrer">${parsed.url}</a>
      </div>
    </article>
    ${meta ? '' : html`<p class="note">Page non lisible par le site. Le lien reste reconnu par son adresse.</p>`}
    <fieldset class="share-kind">
      <legend>Qu’est-ce que ce lien ?</legend>
      <label class="share-option"><input type="radio" name="kind" value="creator" ${kind === 'creator' ? 'checked' : ''}>
        <span><strong>Page de créateur</strong><small>Le profil public de la créatrice ou du créateur.</small></span></label>
      <label class="share-option"><input type="radio" name="kind" value="cc" ${kind === 'cc' ? 'checked' : ''}>
        <span><strong>CC</strong><small>Une pièce à ranger dans ton coffre.</small></span></label>
    </fieldset>
    <label class="share-name" ${kind === 'cc' ? 'hidden' : ''}>Nom du créateur
      <input name="creatorName" maxlength="80" autocomplete="off" value="${creator}"></label>
    <input type="hidden" name="url" value="${parsed.url}">
    <div class="row end"><a class="btn" href="#/vault">Annuler</a>
      <button type="submit" class="btn primary">${kind === 'creator' ? 'Ajouter cette page' : 'Ajouter ce CC à mon coffre'}</button></div>
  </form>`);
}

async function load(p) {
  const token = ++loadToken;
  const body = $('#shareBody');
  if (!body) return;
  const raw = String(p.url || '').trim();
  const parsed = parseLink(withScheme(raw));
  if (!parsed) return set(body, missing('Aucun lien trouvé dans ce partage. Colle une adresse pour l’ajouter.'));
  if (metas.has(parsed.url)) return paintForm(parsed.url, parsed, metas.get(parsed.url));
  set(body, html`<article class="share-form" aria-busy="true">
    <p class="path">${parsed.url}</p>
    <p class="note" role="status">Lecture de la page…</p>
    <div class="sk sk-line" aria-hidden="true"></div><div class="sk sk-line short" aria-hidden="true"></div></article>`);
  const meta = await conn.siteItem(parsed.url).catch(() => null);
  if (token !== loadToken) return;
  const now = parseLink(routeUrl());
  if (!now || now.url !== parsed.url) return;
  metas.set(parsed.url, meta);
  paintForm(parsed.url, parsed, meta);
}

/* L’adresse affichée est celle de la vue en cours : un autre partage a pu arriver entre-temps. */
function routeUrl() {
  const query = location.hash.replace(/^#\/?/, '').split('?')[1] || '';
  return new URLSearchParams(query).get('url') || '';
}

export const shareView = {
  title: 'Ajouter à Oobega',
  key: (p) => p.url || '',
  shell: () => html`<section class="share-arrival" aria-labelledby="shareTitle">
    <header class="page-head"><div><h1 id="shareTitle">Ajouter à Oobega</h1>
      <p>Vérifie le lien partagé, puis ajoute-le d’un bouton. Tout reste sur ton appareil.</p></div></header>
    <div id="shareBody"></div></section>`,
  update: (p) => load(p),
};

/* Le choix « Page de créateur » ou « CC » règle le champ du nom et le libellé du bouton. */
export function toggleShareKind(form) {
  const kind = new FormData(form).get('kind') === 'creator' ? 'creator' : 'cc';
  const name = form.querySelector('.share-name');
  if (name) name.hidden = kind !== 'creator';
  const submit = form.querySelector('button[type="submit"]');
  if (submit) submit.textContent = kind === 'creator' ? 'Ajouter cette page' : 'Ajouter ce CC à mon coffre';
}

export async function confirmShare(form) {
  const data = new FormData(form);
  const parsed = parseLink(withScheme(String(data.get('url') || '')));
  if (!parsed) return toast('Cette adresse n’est pas valide. Elle doit commencer par https://');
  const kind = data.get('kind') === 'creator' ? 'creator' : 'cc';
  if (kind === 'creator') {
    const name = String(data.get('creatorName') || '').trim().slice(0, 80) || parsed.creator || '';
    if (!name) return toast('Indique le nom du créateur.');
    const result = await addCreatorPage(name, parsed.url);
    if (!result) return;
    const known = state.catalog.find((row) => row.creator && normalizeCreatorName(row.creator) === normalizeCreatorName(name));
    location.hash = known ? `#/createurs?${new URLSearchParams({ name: known.creator })}` : '#/createurs';
    return;
  }
  const result = await conn.addSharedEntry({ url: parsed.url, meta: metas.get(parsed.url) || null });
  if (!result.ok) return toast(result.message);
  metas.delete(parsed.url);
  location.hash = '#/vault';
  if (result.duplicates.length) {
    const best = result.duplicates[0];
    toast(`Ajout effectué. Possible doublon : ${best.title || best.creator || 'fiche existante'} (${best.score} %).`,
      { label: 'Comparer', run: () => { location.hash = link({ item: best.id }); } });
  } else {
    toast(result.added ? 'Page de CC ajoutée à ton coffre.' : 'Ce lien était déjà dans ton coffre : mis à jour.',
      { label: 'Voir', run: () => { location.hash = link({ item: result.entry.id }); } });
  }
}
