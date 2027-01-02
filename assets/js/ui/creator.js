// Liens d’une fiche créateur (Patreon, Tumblr…), gardés sur cet appareil.
import { html, set, $, toast } from './dom.js';
import { state, changed, store } from './state.js';
import { creatorProfileUrl, normalizeCreatorName, withScheme, creatorPageUpdate, safeUrl } from '../core/links.js';
import { fetchPageMetadata } from '../core/page-meta.js';
import { siteOf } from '../core/sites.js';
import * as db from '../core/db.js';
import { pagesOf } from '../core/library.js';

// Toutes les graphies d’un même nom désignent la même entrée.
const forget = (name) => { for (const n of [...state.creatorPages.keys()]) if (normalizeCreatorName(n) === normalizeCreatorName(name)) state.creatorPages.delete(n); };

function paint(name) {
  const urls = pagesOf(state.creatorPages, name);
  set($('#creatorLinksList'), urls.length
    ? html`<ul class="files">${urls.map((url) => html`<li><a class="path" href="${url}" target="_blank" rel="noopener noreferrer">${siteOf(url).name}</a>
      <button type="button" class="btn small" data-action="creator-unlink" data-url="${url}" aria-label="Retirer la page ${siteOf(url).name} de ce créateur">Retirer la page</button></li>`)}</ul>`
    : html`<p class="note">Aucun lien ajouté par toi.</p>`);
}
export function openCreator(name, { addPage = false } = {}) {
  const dialog = $('#creatorDialog');
  dialog.dataset.name = name;
  $('#creatorTitle').textContent = name;
  $('[data-rename-form]', dialog).dataset.name = name;
  $('#creatorNewName').value = name;
  $('#creatorRenameBox').open = false;
  paint(name);
  if (!dialog.open) dialog.showModal();
  // Chemin court : « Ajouter sa page » ouvre la fenêtre, curseur déjà dans le champ du lien.
  if (addPage) {
    const input = $('#creatorUrl');
    input.focus({ preventScroll: true });
    input.scrollIntoView?.({ block: 'nearest' });
  }
}
async function save(name, urls) {
  forget(name);
  if (urls.length) state.creatorPages.set(name, urls);
  // Les nouveaux logos de profil sont affichés à côté de l’avatar existant ; ne pas l’effacer.
  await store.save('creatorPages', [...state.creatorPages]);
  await changed();
  paint(name);
}
const keyOf = (value) => normalizeCreatorName(value);
function localAvatarOf(name) {
  const key = keyOf(name);
  for (const [n, url] of state.avatars) if (keyOf(n) === key) return url;
  return '';
}
function siteAvatarsOf(name) {
  const key = keyOf(name);
  return [...state.catalog, ...state.entries].filter((row) => keyOf(row.creator) === key && safeUrl(row.creatorAvatar))
    .map((row) => safeUrl(row.creatorAvatar));
}
function catalogAvatarOf(name) {
  const key = keyOf(name);
  return state.catalog.find((row) => keyOf(row.creator) === key && safeUrl(row.creatorAvatar))?.creatorAvatar || '';
}
async function queueCreatorNameReview(task) {
  const queue = await db.pref('identityReviewQueue', []);
  await store.save('identityReviewQueue', [...queue.filter((item) => item.id !== task.id), task].slice(-500));
}
/* Ajoute une page publique à un créateur. Renvoie null si l’adresse n’est pas une page de profil. */
export async function addCreatorPage(name, value) {
  const profileUrl = creatorProfileUrl(withScheme(value), true);
  if (!profileUrl) { toast('Cette adresse ne ressemble pas à une page de profil créateur. Colle sa page publique, pas une page de téléchargement.'); return null; }
  const current = pagesOf(state.creatorPages, name);
  if (current.includes(profileUrl)) { toast('Cette page créateur est déjà liée.'); return { name, url: profileUrl, existing: true }; }
  // Le dernier ajouté passe devant : c’est lui que ses CC utilisent.
  await save(name, [profileUrl, ...current.filter((u) => u !== profileUrl)].slice(0, 6));
  // La page reste ajoutée même si sa lecture échoue (blocage entre sites, délai, page vide).
  const meta = await fetchPageMetadata(profileUrl).catch(() => null);
  const plan = creatorPageUpdate({
    currentName: name, meta, profileUrl,
    localAvatar: localAvatarOf(name), catalogAvatar: catalogAvatarOf(name), siteAvatars: siteAvatarsOf(name),
  });
  if (plan.avatarChanged) {
    state.avatars.set(name, plan.avatar);
    await store.save('avatars', [...state.avatars]);
  }
  if (plan.renameTo) {
    await applyCreatorRename(name, plan.renameTo);
  } else if (plan.review) {
    await queueCreatorNameReview(plan.review);
  }
  if (plan.avatarChanged && !plan.renameTo) await changed();
  toast(plan.changed ? 'Photo et nom mis à jour' : 'Page ajoutée, rien à mettre à jour');
  return { name: plan.renameTo || name, url: profileUrl, existing: false, updated: plan.changed, proposedName: plan.proposedName };
}
export async function addCreatorLink(form) {
  // Le formulaire de la page créateur porte son nom ; celui de la fenêtre l’emprunte à la fenêtre.
  const name = form.dataset.name || $('#creatorDialog').dataset.name;
  const result = await addCreatorPage(name, new FormData(form).get('url'));
  if (result) { form.reset(); form.closest('dialog')?.close(); }
  return result;
}
export async function removeCreatorLink(url, from) {
  const name = from || $('#creatorDialog').dataset.name;
  await save(name, pagesOf(state.creatorPages, name).filter((u) => u !== url));
  toast('Page retirée de ce créateur.');
}

async function applyCreatorRename(oldName, newName, { allowDifferent = false } = {}) {
  const name = String(newName || '').trim().slice(0, 80);
  const oldKey = normalizeCreatorName(oldName), newKey = normalizeCreatorName(name);
  if (!name || !oldName || name === oldName || !oldKey || !newKey) return { ok: false, updated: 0 };
  if (!allowDifferent && oldKey !== newKey) return { ok: false, updated: 0 };
  state.creatorNameOverrides.set(oldKey, name);
  await store.save('creatorNameOverrides', [...state.creatorNameOverrides]);
  const rows = await db.getAll('entries');
  const updates = rows.filter((row) => normalizeCreatorName(row.creator) === oldKey && !row.userCreator)
    .map((row) => ({ ...row, creator: name, userCreator: true }));
  if (updates.length) await db.putMany('entries', updates);
  const pages = pagesOf(state.creatorPages, oldName);
  if (pages.length) {
    forget(oldName);
    state.creatorPages.set(name, pages.slice(0, 6));
    await store.save('creatorPages', [...state.creatorPages]);
  }
  const oldAvatar = localAvatarOf(oldName);
  if (oldAvatar && !localAvatarOf(name)) {
    for (const n of [...state.avatars.keys()]) if (keyOf(n) === oldKey) state.avatars.delete(n);
    state.avatars.set(name, oldAvatar);
    await store.save('avatars', [...state.avatars]);
  }
  await changed();
  return { ok: true, updated: updates.length };
}
export async function renameCreator(oldName, newName) {
  const name = String(newName || '').trim().slice(0, 80);
  if (!name || !oldName || name === oldName) { toast('Indique un nouveau nom de créateur.'); return false; }
  const oldKey = normalizeCreatorName(oldName), newKey = normalizeCreatorName(name);
  if (!oldKey || !newKey) { toast('Nom de créateur invalide.'); return false; }
  if (oldKey !== newKey) { toast('Pour éviter de fusionner deux créateurs différents, cette correction ne peut modifier que la graphie du même nom.'); return false; }
  const result = await applyCreatorRename(oldName, name);
  toast(`Nom corrigé sur ${result.updated} fiche(s).`);
  return true;
}
export async function reviewIdentity(id, decision, creatorName = '') {
  const queue = await db.pref('identityReviewQueue', []);
  const task = queue.find((item) => item.id === id);
  if (!task) return toast('Cette vérification n’existe plus.');
  if (decision === 'accept') {
    const chosen = String(creatorName || task.suggestions?.[0]?.creator || '').trim();
    if (!chosen) return toast('Aucun créateur proposé à valider.');
    if (task.type === 'creator-name') {
      await applyCreatorRename(task.creator || task.title, chosen, { allowDifferent: true });
    } else {
      const row = await db.get('entries', id);
      if (!row) return toast('La fiche n’existe plus.');
      await db.put('entries', { ...row, creator: chosen, userCreator: true });
    }
  }
  await db.setPref('identityReviewQueue', queue.filter((item) => item.id !== id));
  await changed();
  toast(decision === 'accept' ? 'Créateur confirmé.' : 'Suggestion écartée.');
}
