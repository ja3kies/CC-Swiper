// Liens d’une fiche créateur (Patreon, Tumblr…), gardés sur cet appareil.
import { html, set, $, toast } from './dom.js';
import { state, changed } from './state.js';
import { creatorProfileUrl } from '../core/links.js';
import { siteOf } from '../core/sites.js';
import * as db from '../core/db.js';

function paint(name) {
  const urls = state.creatorPages.get(name) || [];
  set($('#creatorLinksList'), urls.length
    ? html`<ul class="files">${urls.map((url) => html`<li><a class="path" href="${url}" target="_blank" rel="noopener noreferrer">${siteOf(url).name}</a>
      <button type="button" class="btn small" data-action="creator-unlink" data-url="${url}">Retirer</button></li>`)}</ul>`
    : html`<p class="note">Aucun lien ajouté par toi.</p>`);
}
export function openCreator(name) {
  const dialog = $('#creatorDialog');
  dialog.dataset.name = name;
  $('#creatorTitle').textContent = name;
  paint(name);
  if (!dialog.open) dialog.showModal();
}
async function save(name, urls) {
  urls.length ? state.creatorPages.set(name, urls) : state.creatorPages.delete(name);
  // Les nouveaux logos de profil sont affichés à côté de l’avatar existant ; ne pas l’effacer.
  await db.setPref('creatorPages', [...state.creatorPages]);
  await changed();
  paint(name);
}
export async function addCreatorLink(form) {
  const name = $('#creatorDialog').dataset.name;
  const profileUrl = creatorProfileUrl(new FormData(form).get('url'));
  if (!profileUrl) return toast('Cette adresse ne ressemble pas à une page de profil créateur. Colle sa page publique, pas une page de téléchargement.');
  const current = state.creatorPages.get(name) || [];
  if (current.includes(profileUrl)) { form.reset(); return toast('Cette page créateur est déjà liée.'); }
  form.reset();
  // Le dernier ajouté passe devant : c’est lui que ses CC utilisent.
  await save(name, [profileUrl, ...current.filter((u) => u !== profileUrl)].slice(0, 4));
  toast('Lien ajouté à tous ses CC sans page.');
}
export const removeCreatorLink = (url) => {
  const name = $('#creatorDialog').dataset.name;
  return save(name, (state.creatorPages.get(name) || []).filter((u) => u !== url));
};
