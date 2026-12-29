// Liens d'une fiche créateur (Patreon, Tumblr…), gardés sur cet appareil.
import { html, set, $, toast, icon } from './dom.js';
import { state, changed } from './state.js';
import { parseLink } from '../core/links.js';
import { siteOf } from '../core/sites.js';
import * as db from '../core/db.js';

function paint(name) {
  const urls = state.creatorPages.get(name) || [];
  set($('#creatorLinksList'), urls.length
    ? html`<ul class="files">${urls.map((url) => html`<li><a class="path" href="${url}" target="_blank" rel="noopener noreferrer">${icon(siteOf(url).icon)} ${siteOf(url).name}</a>
      <button type="button" class="btn small" data-action="creator-unlink" data-url="${url}">Retirer</button></li>`)}</ul>`
    : html`<p class="note">Aucun lien ajouté par toi.</p>`);
}

function validateUrl(url) {
  try {
    const found = parseLink(url);
    return found && found.platform !== 'pinterest' && found.platform !== 'unknown';
  } catch {
    return false;
  }
}

export function openCreator(name) {
  const dialog = $('#creatorDialog');
  dialog.dataset.name = name;
  $('#creatorTitle').textContent = name;
  paint(name);
  const $urlInput = $('#creatorUrl');
  $urlInput.value = '';
  $urlInput.focus();
  if (!dialog.open) dialog.showModal();
}

async function save(name, urls) {
  urls.length ? state.creatorPages.set(name, urls) : state.creatorPages.delete(name);
  state.avatars.delete(name);
  await db.setPref('creatorPages', [...state.creatorPages]);
  await changed();
  paint(name);
}

export async function addCreatorLink(form) {
  const name = $('#creatorDialog').dataset.name;
  const urlInput = $('#creatorUrl');
  const raw = urlInput.value.trim();
  if (!raw) return toast('Entrez une adresse web.');
  if (!validateUrl(raw)) return toast('Colle l’adresse https de la page du créateur (pas une épingle Pinterest).');
  const found = parseLink(raw);
  form.reset();
  // Le dernier ajouté passe devant : c’est lui que ses CC utilisent.
  await save(name, [found.url, ...(state.creatorPages.get(name) || []).filter((u) => u !== found.url)].slice(0, 4));
  urlInput.value = '';
  toast('Lien ajouté à tous ses CC sans page.');
}
export const removeCreatorLink = (url) => {
  const name = $('#creatorDialog').dataset.name;
  return save(name, (state.creatorPages.get(name) || []).filter((u) => u !== url));
}
