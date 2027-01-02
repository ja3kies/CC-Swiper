// Connexions : Raindrop, CurseForge, cache du jeu, sauvegarde. Et l’ajout manuel de liens.
import { html, set, $, icon, toast, plural, nf, askConfirm } from './dom.js';
import { state, changed, link, store } from './state.js';
import { skeleton } from './card.js';
import * as db from '../core/db.js';
import { readIndex, readResource, alfaMask, imageMime, thumbIdsFor, THUMB_TYPES, hex32, instanceHex } from '../core/dbpf.js';
import { entryFromBookmark, mergeEntry, parseLink, withScheme, enrichEntryFromCatalog, sanitizeBatchItems, safeUrl, needsMeta, applyMeta, findDuplicateCandidates, propagateCreatorMetadata, resolveCreatorIdentity, applyCreatorIdentity, createIdentityReview } from '../core/links.js';
import { fetchPageMetadata } from '../core/page-meta.js';
import * as secrets from '../core/secrets.js';
import * as raindrop from '../connectors/raindrop.js';
import { getLang } from '../core/i18n.js';

export async function saveEntries(incoming, { force = false } = {}) {
  const existing = new Map((await db.getAll('entries')).map((e) => [e.id, e]));
  const ignored = new Set(await db.pref('ignoredLinks', []));
  let added = 0, updated = 0;
  const rows = [];
  for (const raw of incoming.filter(Boolean)) {
    const entry = enrichEntryFromCatalog(raw, state.catalog);
    if (!force && ignored.has(entry.id)) continue;
    ignored.delete(entry.id);
    const before = existing.get(entry.id);
    const merged = mergeEntry(before, entry);
    before ? updated++ : added++;
    existing.set(entry.id, merged);
    rows.push(merged);
  }
  const propagated = new Map();
  for (const entry of rows) {
    for (const update of propagateCreatorMetadata(entry, [...existing.values()])) propagated.set(update.id, update);
  }
  const writes = [...rows, ...propagated.values()];
  await db.putMany('entries', writes);
  await store.save('ignoredLinks', [...ignored]);
  return { added, updated, propagated: propagated.size };
}
/* Résolution commune aux ajouts manuels, imports et enrichissements différés.
   Une identité confirmée par des indices forts complète les champs automatiques ; les cas ambigus restent à valider. */
async function resolveAndQueueIdentity(entry, existingRows = null) {
  const rows = existingRows || await db.getAll('entries');
  const resolution = resolveCreatorIdentity(entry, state.catalog);
  const duplicates = findDuplicateCandidates(entry, rows);
  entry = applyCreatorIdentity(entry, resolution);
  const reviewResolution = resolution.status === 'unresolved' && !duplicates.length ? { ...resolution, status: 'none' } : resolution;
  const review = createIdentityReview(entry, reviewResolution, duplicates);
  if (review) {
    const queue = await db.pref('identityReviewQueue', []);
    const previous = queue.find((item) => item.id === review.id && item.status === 'pending');
    const next = previous ? { ...review, createdAt: previous.createdAt } : review;
    await store.save('identityReviewQueue', [...queue.filter((item) => item.id !== review.id), next].slice(-500));
  }
  return { entry, resolution, duplicates };
}

export async function deleteEntry(id) {
  await db.del('entries', id);
  // Une synchronisation Raindrop ne doit pas ressusciter un lien supprimé ici.
  await store.save('ignoredLinks', [...new Set([...await db.pref('ignoredLinks', []), id])]);
}

/* Les vignettes du jeu portent leur transparence dans un masque séparé : on la réapplique. */
async function thumbBlob(bytes) {
  const type = imageMime(bytes);
  if (!type) return null;
  const mask = alfaMask(bytes);
  const blob = new Blob([bytes], { type });
  if (!mask) return blob;
  try {
    const [image, alpha] = await Promise.all([createImageBitmap(blob), createImageBitmap(new Blob([mask], { type: 'image/png' }))]);
    const canvas = new OffscreenCanvas(image.width, image.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(alpha, 0, 0, image.width, image.height);
    const a = ctx.getImageData(0, 0, image.width, image.height);
    ctx.drawImage(image, 0, 0);
    const out = ctx.getImageData(0, 0, image.width, image.height);
    for (let i = 3; i < out.data.length; i += 4) out.data[i] = a.data[i - 3];
    ctx.putImageData(out, 0, 0);
    return await canvas.convertToBlob({ type: 'image/png' });
  } catch { return blob; }
}

export async function importCache(file, onProgress) {
  const entries = (await readIndex(file)).filter((e) => THUMB_TYPES.has(e.type) && e.compressedSize > 0 && e.offset + e.compressedSize <= file.size);
  if (!entries.length) throw new Error('Aucune vignette trouvée. Choisis le fichier localthumbcache.package.');
  const rows = [];
  let skipped = 0;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    try {
      const blob = await thumbBlob(await readResource(file, e));
      const instance = instanceHex(e.hi, e.lo);
      if (blob) rows.push({ id: `${hex32(e.type)}-${hex32(e.group)}-${instance}`, type: e.type, group: hex32(e.group), instance, blob, bytes: blob.size });
      else skipped++;
    } catch { skipped++; }
    if (i % 50 === 0) onProgress(i, entries.length);
  }
  if (!rows.length) throw new Error('Les vignettes n’ont pas pu être décodées.');
  await db.replaceWhere('thumbs', () => true, rows);
  // Les pièces de l’ancien scan retrouvent leurs vignettes.
  const byInstance = new Map();
  for (const t of rows) { if (!byInstance.has(t.instance)) byInstance.set(t.instance, []); byInstance.get(t.instance).push(t); }
  await db.putMany('matches', (await db.getAll('matches')).map((m) => ({ ...m, thumbIds: thumbIdsFor(m, byInstance) })));
  return { count: rows.length, skipped };
}

export async function exportBackup() {
  const payload = { version: 2, exportedAt: new Date().toISOString(), favorites: [...state.favorites], notes: [...state.notes],
    matches: state.matches, entries: state.entries, collections: state.collections, pages: [...state.pages], cart: [...state.cart], creatorPages: [...state.creatorPages] };
  const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: 'oobega-sauvegarde.json' });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast('Sauvegarde exportée (sans tes jetons de connexion).');
}

/* La restauration ajoute : rien de ce qui est déjà là n’est effacé. */
export async function restoreBackup(file) {
  if (file.size > 25 * 1024 * 1024) throw new Error('La sauvegarde dépasse 25 Mo.');
  let data;
  // Un objet { toString: 1 } ferait planter l’application à chaque ouverture : on écarte ces clés.
  try { data = JSON.parse(await file.text(), (k, v) => (['toString', 'valueOf', '__proto__'].includes(k) ? undefined : v)); } catch { throw new Error('Ce fichier n’est pas une sauvegarde Oobega.'); }
  if (data?.version !== 1 && data?.version !== 2) throw new Error('Version de sauvegarde inconnue.');
  const list = (v) => (Array.isArray(v) ? v : []);
  await store.restore({ favorites: list(data.favorites), notes: list(data.notes), pages: list(data.pages), cart: list(data.cart) });
  const have = new Set(state.matches.map((m) => m.itemId));
  await db.putMany('matches', list(data.matches).filter((m) => m && typeof m.itemId === 'string' && !have.has(m.itemId) && Array.isArray(m.thumbIds)));
  const restored = list(data.entries).map((e) => {
    const main = parseLink(e?.url);
    if (!main) return null;
    const source = parseLink(e.sourceUrl);
    return { ...entryFromBookmark({ link: e.url, title: e.title, cover: e.coverUrl, tags: list(e.tags), raindropId: e.raindropId, created: e.addedAt,
        creator: String(e.creator || ''), category: String(e.category || ''), description: String(e.description || ''),
        creatorPage: String(e.creatorPage || ''), creatorAvatar: String(e.creatorAvatar || ''), sourceUrl: e.sourceUrl || '' }),
      id: `link:${main.url}`, sourceUrl: source?.url || safeUrl(e.sourceUrl) || '', platform: (source || main).platform, kind: e.kind === 'cc' ? 'cc' : 'inspiration',
      pinUrl: main.platform === 'pinterest' ? main.url : '', creator: String(e.creator || ''), category: String(e.category || ''),
      creatorPage: safeUrl(e.creatorPage), creatorAvatar: safeUrl(e.creatorAvatar), userSource: !!e.userSource };
  });
  await saveEntries(restored, { force: true });
  const people = new Map(state.creatorPages);
  for (const [name, urls] of list(data.creatorPages)) {
    const clean = list(urls).map((u) => parseLink(u)?.url).filter(Boolean);
    if (typeof name === 'string' && clean.length) people.set(name.slice(0, 80), [...new Set([...(people.get(name) || []), ...clean])].slice(0, 6));
  }
  await store.save('creatorPages', [...people]);
  const mine = new Map(state.collections.map((c) => [c.id, c]));
  await db.putMany('collections', list(data.collections).filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string').map((c) => ({
    id: c.id, name: mine.get(c.id)?.name || c.name.slice(0, 80), itemIds: [...new Set([...(mine.get(c.id)?.itemIds || []), ...list(c.itemIds).filter((i) => typeof i === 'string')])] })));
}

/* Métadonnées d’une page publique, lues par le site lui-même (relais Oobega, sinon lecteurs publics). */
const metaCache = new Map();
const pendingMeta = new Map();
const prefillGeneration = new WeakMap();
const META_SUCCESS_TTL = 24 * 60 * 60 * 1000;
const META_FAILURE_TTL = 5 * 60 * 1000;
const META_CACHE_LIMIT = 500;
function rememberMeta(key, meta, now = Date.now()) {
  metaCache.delete(key);
  metaCache.set(key, { at: now, meta });
  while (metaCache.size > META_CACHE_LIMIT) metaCache.delete(metaCache.keys().next().value);
}
async function metadataFor(url) {
  const key = parseLink(url)?.url;
  if (!key) return null;
  const now = Date.now();
  const hit = metaCache.get(key);
  if (hit) {
    const ttl = hit.meta ? META_SUCCESS_TTL : META_FAILURE_TTL;
    if (now - hit.at < ttl) {
      metaCache.delete(key);
      metaCache.set(key, hit);
      return hit.meta;
    }
    metaCache.delete(key);
  }
  if (pendingMeta.has(key)) return pendingMeta.get(key);
  const job = (async () => {
    let meta = null;
    try { meta = await fetchPageMetadata(key); } catch { meta = null; }
    rememberMeta(key, meta);
    return meta;
  })();
  pendingMeta.set(key, job);
  try { return await job; } finally { pendingMeta.delete(key); }
}

let enriching = false;
/* Liens déjà dans le coffre (import Raindrop, anciens ajouts) : lit leurs pages, 3 à la fois. */
export async function enrichPending() {
  if (enriching) return;
  enriching = true;
  const say = (s) => { syncStatus = s; const el = $('#raindropStatus'); if (el) el.textContent = s; };
  try {
    // Au plus 60 par passage : les lecteurs de pages ont des quotas.
    const todo = (await db.getAll('entries')).filter((e) => needsMeta(e)).slice(0, 60);
    let done = 0;
    for (let i = 0; i < todo.length; i += 3) {
      await Promise.all(todo.slice(i, i + 3).map(async (e) => {
        const meta = await metadataFor(e.sourceUrl || e.url);
        const fresh = await db.get('entries', e.id);
        if (!fresh) return;
        let next = enrichEntryFromCatalog(applyMeta(fresh, meta), state.catalog);
        if (next.creatorPage && !next.creatorAvatar && next.creatorPage !== next.url) {
          const profile = await metadataFor(next.creatorPage);
          next.creatorAvatar = safeUrl(profile?.creatorAvatar) || safeUrl(profile?.cover);
        }
        const { entry: resolved } = await resolveAndQueueIdentity(next);
        await db.put('entries', resolved);
        if (resolved.creator || resolved.coverUrl) done++;
      }));
      say(`Lecture des pages : ${Math.min(i + 3, todo.length)} sur ${todo.length}`);
      if (i % 15 === 12) await changed();
    }
    if (!todo.length) return;
    await changed();
    say(`${done} lien${done > 1 ? 's' : ''} sur ${todo.length} avec des informations.`);
  } finally { enriching = false; }
}

/* Photo de profil des créateurs dont on a la page mais pas l’image. */
const askedAvatars = new Map();
const AVATAR_RETRY_MS = 6 * 60 * 60 * 1000;
export async function fetchAvatars(people) {
  const now = Date.now();
  const todo = people.filter((c) => !c.avatar && !state.avatars.has(c.name)
    && now - (askedAvatars.get(c.name) || 0) >= AVATAR_RETRY_MS && c.links.size).slice(0, 12);
  if (!todo.length) return;
  let news = false;
  let cursor = 0;
  const worker = async () => {
    while (cursor < todo.length) {
      const c = todo[cursor++];
      askedAvatars.set(c.name, now);
      // Une page peut refuser les lecteurs publics alors qu'une autre expose son avatar.
      for (const url of c.links.keys()) {
        const meta = await metadataFor(url);
        const image = safeUrl(meta?.creatorAvatar) || safeUrl(meta?.cover);
        if (!image) continue;
        state.avatars.set(c.name, image);
        news = true;
        break;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(3, todo.length) }, worker));
  if (!news) return;
  await store.save('avatars', [...state.avatars]);
  // Mise à jour sur place : la liste garde son défilement, le clavier et les aperçus déjà chargés.
  for (const slot of document.querySelectorAll('[data-avatar]')) {
    const url = state.avatars.get(slot.dataset.avatar);
    if (!url) continue;
    let img = slot.querySelector('img');
    if (!img) {
      img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      slot.append(img);
    }
    if (img.getAttribute('src') !== url) img.src = url;
  }
}

const entryFields = (entry) => ({
  title: entry.title && entry.title !== 'Sans titre' ? entry.title : '',
  creator: entry.creator || '',
  creatorPage: entry.creatorPage || '',
  cover: entry.coverUrl || '',
  description: entry.description || '',
  category: entry.category || '',
  creatorAvatar: entry.creatorAvatar || '',
  sourceUrl: entry.sourceUrl || '',
});
const autoFields = (form) => {
  try { return JSON.parse(form.dataset.auto || '{}') || {}; } catch { return {}; }
};
function fillAuto(form, fields) {
  const auto = autoFields(form);
  for (const [name, value] of Object.entries(fields)) {
    const el = form.elements[name];
    if (!el || !value) continue;
    if (el.value.trim() && auto[name] !== el.value) continue;
    const next = String(value).slice(0, 2000);
    el.value = next;
    auto[name] = next;
  }
  form.dataset.auto = JSON.stringify(auto);
}

/* Remplit le formulaire « Ajouter un lien » avec ce que le site lit sur la page.
   Un champ déjà rempli par l’utilisateur n’est jamais écrasé. */
export function tidyLinkForm(form) {
  for (const name of ['url', 'creatorPage']) {
    const el = form.elements[name];
    if (el) el.value = withScheme(el.value);
  }
}
export async function prefillLinkForm(form, { force = false } = {}) {
  const status = $('#linkStatus');
  const generation = (prefillGeneration.get(form) || 0) + 1;
  prefillGeneration.set(form, generation);
  const url = String(form.elements.url?.value || '').trim();
  if (!parseLink(url)) { if (status) status.textContent = ''; return null; }
  const previous = form.dataset.fetchedUrl || '';
  if (previous && previous !== url && !force) {
    const auto = autoFields(form);
    for (const [name, value] of Object.entries(auto)) {
      const el = form.elements[name];
      if (el && el.value === value) el.value = '';
    }
    form.dataset.auto = '{}';
  }
  form.dataset.fetchedUrl = url;
  if (status) status.textContent = 'Lecture de la page…';
  const meta = await metadataFor(url);
  if (prefillGeneration.get(form) !== generation || String(form.elements.url?.value || '').trim() !== url) return null;
  if (!meta) {
    const entry = enrichEntryFromCatalog(entryFromBookmark({ link: url }), state.catalog);
    fillAuto(form, entryFields(entry));
    if (status) status.textContent = 'Page non lisible par le site. Le lien reste reconnu par son adresse.';
    return entry;
  }
  const entry = enrichEntryFromCatalog(entryFromBookmark({ link: url, ...meta }), state.catalog);
  fillAuto(form, entryFields(entry));
  if (status) {
    const found = [entry.title !== 'Sans titre' ? entry.title : '', entry.creator].filter(Boolean);
    status.textContent = found.length
      ? `Informations trouvées : ${found.join(' · ')}. Tu peux les modifier.`
      : 'Aucune information trouvée sur cette page. Le lien reste reconnu par son adresse.';
  }
  return entry;
}

/* Un lien collé dans le site → métadonnées prêtes pour le lot. */
export async function siteItem(url) {
  const meta = await metadataFor(url);
  const entry = enrichEntryFromCatalog(entryFromBookmark(meta ? { link: url, ...meta } : { link: url }), state.catalog);
  if (!entry) return null;
  return {
    url: entry.url,
    title: entry.title === 'Sans titre' ? '' : entry.title,
    cover: entry.coverUrl || '',
    creator: entry.creator || '',
    creatorPage: entry.creatorPage || '',
    creatorAvatar: entry.creatorAvatar || '',
    category: entry.category || '',
    description: entry.description || '',
    sourceUrl: entry.sourceUrl || '',
    note: '',
  };
}

/* Contrôles d’identité puis fusion avec le coffre : commun à l’ajout manuel et au partage. */
async function saveNewEntry(entry) {
  const existingRows = await db.getAll('entries');
  const { entry: resolved, duplicates } = await resolveAndQueueIdentity(entry, existingRows);
  const { added } = await saveEntries([resolved], { force: true });
  return { added, entry: resolved, duplicates };
}

/* Lien partagé depuis le téléphone : mêmes contrôles et même fusion que l’ajout manuel. */
export async function addSharedEntry({ url, meta = null }) {
  const clean = parseLink(withScheme(url));
  if (!clean) return { ok: false, message: 'Cette adresse n’est pas valide. Elle doit commencer par https://' };
  const entry = enrichEntryFromCatalog(entryFromBookmark(meta ? { link: clean.url, ...meta } : { link: clean.url }), state.catalog);
  if (!entry) return { ok: false, message: 'Cette adresse n’est pas valide. Elle doit commencer par https://' };
  const saved = await saveNewEntry(entry);
  await changed();
  return { ok: true, ...saved };
}

export async function submitLink(form) {
  tidyLinkForm(form);
  const first = new FormData(form);
  const rawUrl = String(first.get('url') || '').trim();
  if (parseLink(rawUrl) && form.dataset.fetchedUrl !== rawUrl) await prefillLinkForm(form);
  const data = new FormData(form);
  const entry = entryFromBookmark({
    link: data.get('url'), title: String(data.get('title') || '').trim(), note: data.get('note'), cover: data.get('cover'),
    creator: data.get('creator'), category: data.get('category'), description: data.get('description'),
    creatorPage: data.get('creatorPage'), creatorAvatar: data.get('creatorAvatar'), sourceUrl: data.get('sourceUrl'),
  });
  if (!entry) return toast('Cette adresse n’est pas valide. Elle doit commencer par https://');
  const auto = autoFields(form);
  const fields = { title: 'userTitle', creator: 'userCreator', category: 'userCategory', description: 'userDescription',
    creatorPage: 'userCreatorPage', creatorAvatar: 'userCreatorAvatar', cover: 'userCover' };
  for (const [field, flag] of Object.entries(fields)) {
    const value = String(data.get(field) || '').trim();
    if (value && auto[field] !== value) entry[flag] = true;
  }
  const { added, duplicates } = await saveNewEntry(entry);
  form.reset();
  delete form.dataset.auto;
  delete form.dataset.fetchedUrl;
  if ($('#linkStatus')) $('#linkStatus').textContent = '';
  form.closest('dialog').close();
  await changed();
  if (duplicates.length) {
    const best = duplicates[0];
    toast(`Ajout effectué. Possible doublon : ${best.title || best.creator || 'fiche existante'} (${best.score} %).`,
      { label: 'Comparer', run: () => { location.hash = link({ item: best.id }); } });
  } else {
    toast(added ? (entry.kind === 'cc' ? 'Page de CC ajoutée à ton coffre.' : 'Ajouté dans tes inspirations.') : 'Ce lien était déjà dans ton coffre : mis à jour.',
      { label: 'Voir', run: () => { location.hash = link({ item: entry.id }); } });
  }
}

/* Lot envoyé par l’extension : tout est revalidé ici, rien n’est ajouté sans confirmation. */
export async function submitBatch(items) {
  const rows = sanitizeBatchItems(items).map((it) => entryFromBookmark({
    link: it.url, title: it.title, cover: it.cover, creator: it.creator, creatorPage: it.creatorPage,
    creatorAvatar: it.creatorAvatar, category: it.category, description: it.description,
    sourceUrl: it.sourceUrl, note: it.note,
  })).filter(Boolean);
  if (!rows.length) return { added: 0, updated: 0, total: 0 };
  const existingRows = await db.getAll('entries');
  const resolvedRows = [];
  for (const row of rows) {
    const { entry } = await resolveAndQueueIdentity(row, [...existingRows, ...resolvedRows]);
    resolvedRows.push(entry);
  }
  const { added, updated } = await saveEntries(resolvedRows, { force: true });
  await changed();
  return { added, updated, total: rows.length };
}

let syncStatus = '';
export async function syncRaindrop() {
  const token = await secrets.get('raindropToken');
  const collection = await db.pref('raindropCollection', 0);
  const say = (s) => { syncStatus = s; const el = $('#raindropStatus'); if (el) el.textContent = s; };
  try {
    if (!token) throw new Error('Déverrouille tes jetons, plus bas, puis réessaie.');
    say('Lecture de tes favoris…');
    const bookmarks = await raindrop.bookmarks(token, collection, (n, total) => say(`${nf.format(n)} favoris lus${total ? ` sur ${nf.format(total)}` : ''}`));
    const { added, updated } = await saveEntries(bookmarks.map((b) => enrichEntryFromCatalog(entryFromBookmark(b), state.catalog)));
    await store.save('raindropSyncedAt', Date.now());
    syncStatus = '';
    await changed();
    enrichPending();
    toast(`${plural(added, 'nouveau lien', 'nouveaux liens')}, ${updated} mis à jour.`, { label: 'Voir', run: () => { location.hash = '#/vault?sort=recent'; } });
  } catch (err) { say(err.message); }
}

let raindropCollections = null;
export async function loadRaindropCollections(token) {
  raindropCollections = await raindrop.collections(token);
}
export async function disconnect(key) {
  await db.del('prefs', key);
  if (key === 'raindropToken') raindropCollections = null;
  await changed();
  toast(key === 'raindropToken' ? 'Raindrop déconnecté. Tes fiches restent dans le coffre.' : 'Clé CurseForge oubliée.');
}

export async function clearThumbs() {
  const ok = await askConfirm({
    title: 'Supprimer les vignettes importées du jeu ?',
    body: 'Les vignettes importées du jeu seront supprimées. Tes fiches, favoris et fichiers restent. Cette action est définitive.',
    ok: 'Supprimer les vignettes',
    cancel: 'Annuler',
    danger: true,
    run: async () => {
      await db.replaceWhere('thumbs', () => true, []);
      await db.putMany('matches', (await db.getAll('matches')).map((m) => ({ ...m, thumbIds: [] })));
      await changed();
    },
  });
  if (!ok) return;
  toast('Vignettes supprimées.');
}

export const connections = {
  title: 'Connexions et réglages',
  shell: () => html`<header class="page-head"><h1>Connexions et réglages</h1><p>Tout reste dans ce navigateur. Oobega n’a ni compte ni serveur.</p></header><div id="connectionsBody">${skeleton('rows', 6, 'Chargement des connexions…')}</div>`,
  async update() {
    const [lockState, chosen, syncedAt] = await Promise.all([secrets.status(), db.pref('raindropCollection', 0), db.pref('raindropSyncedAt', 0)]);
    const { raindropToken: token, curseforgeKey: key } = lockState.has;
    const plainTokens = lockState.plain.length > 0;
    const body = $('#connectionsBody');
    if (!body || body.contains(document.activeElement) && document.activeElement.matches('input:not([type=file]), select')) return;
    const pill = (on) => html`<span class="pill ${on ? 'on' : ''}">${on ? 'Connecté' : 'Non connecté'}</span>`;
    set(body, html`
      <section class="conn"><div><h2>Langue</h2></div><div>
        <p>Choisis la langue de l’interface. Les titres et noms des CC ne sont pas traduits.</p>
        <select data-lang-select aria-label="Langue"><option value="fr" ${getLang() === 'fr' ? 'selected' : ''}>Français</option><option value="en" ${getLang() === 'en' ? 'selected' : ''}>English</option><option value="ko" ${getLang() === 'ko' ? 'selected' : ''}>한국어</option><option value="ru" ${getLang() === 'ru' ? 'selected' : ''}>Русский</option><option value="zh" ${getLang() === 'zh' ? 'selected' : ''}>中文</option><option value="es" ${getLang() === 'es' ? 'selected' : ''}>Español</option></select></div></section>

      <section class="conn"><div><h2>Apparence</h2></div><div>
        <p>Choisis la couleur d’accent du site. Le changement s’applique tout de suite.</p>
        <div class="accent-picker" role="radiogroup" aria-label="Couleur d’accent">
          ${[['violet', 'Violet et lime', '#6B2BEC', '#9BFF0A'], ['blue', 'Bleu roi et ambre', '#1E40AF', '#F59E0B'], ['raspberry', 'Framboise et menthe', '#BE185D', '#10B981']].map(([key, label, c1, c2]) => html`<button type="button" class="accent-card" data-action="set-accent" data-accent="${key}" role="radio" aria-checked="${(window.oobegaTheme?.currentAccent?.() || 'violet') === key}" tabindex="${(window.oobegaTheme?.currentAccent?.() || 'violet') === key ? '0' : '-1'}">
            <span class="accent-dots"><span style="background:${c1}"></span><span style="background:${c2}"></span></span>
            <span class="accent-preview"><button type="button" class="btn primary small" tabindex="-1">Bouton</button><span class="pill on">Pastille</span></span>
            <span class="accent-label">${label}</span>
          </button>`).join('')}
        </div></div></section>

      <section class="conn"><div><h2>Raindrop.io</h2>${pill(token)}</div><div>
        <p>Enregistre tes épingles Pinterest dans une collection Raindrop, puis importe-les. Une épingle reste une inspiration tant que la page du CC n’est pas connue. Pour qu’elle soit reliée automatiquement, colle l’adresse de la page dans la note du favori.</p>
        ${token ? html`<div class="row"><select data-pref="raindropCollection" aria-label="Collection à importer">${(raindropCollections || [{ id: chosen, title: chosen ? 'Collection choisie' : 'Tous les favoris' }]).map((c) => html`<option value="${c.id}" ${c.id === chosen ? 'selected' : ''}>${c.title}</option>`)}</select>
            <button type="button" class="btn primary" data-action="sync">Importer maintenant</button>
            ${raindropCollections ? '' : html`<button type="button" class="btn" data-action="load-collections">Charger mes collections</button>`}
            <button type="button" class="btn" data-action="disconnect" data-key="raindropToken">Déconnecter Raindrop</button></div>
            ${syncedAt ? html`<p class="note">Dernier import : ${new Date(syncedAt).toLocaleString(document.documentElement.lang)}</p>` : ''}`
          : html`<form data-token="raindropToken"><label for="rdToken">Jeton de test</label><div class="row"><input id="rdToken" name="token" type="password" autocomplete="off" required><button class="btn primary">Connecter Raindrop</button></div></form>
            <p class="note">Dans <a href="https://app.raindrop.io/settings/integrations" target="_blank" rel="noopener noreferrer">les intégrations Raindrop</a>, crée une application puis copie son « test token ». Il ne donne accès qu’à ton compte.</p>`}
        <p id="raindropStatus" role="status">${syncStatus}</p></div></section>

      <section class="conn"><div><h2>CurseForge</h2>${pill(key)}</div><div>
        <p>Recherche dans le catalogue Sims 4 avec ta propre clé. Les conditions de CurseForge interdisent de stocker ses données : seule l’adresse des pièces enregistrées est conservée.</p>
        ${key ? html`<div class="row"><a class="btn primary" href="#/boutique?source=curseforge">Chercher sur CurseForge</a><button type="button" class="btn" data-action="disconnect" data-key="curseforgeKey">Oublier la clé</button></div>`
          : html`<form data-token="curseforgeKey"><label for="cfKey">Clé API</label><div class="row"><input id="cfKey" name="token" type="password" autocomplete="off" required><button class="btn primary">Enregistrer la clé</button></div></form>
            <p class="note">À créer dans la <a href="https://console.curseforge.com/" target="_blank" rel="noopener noreferrer">console CurseForge</a>. Ne la partage pas.</p>`}</div></section>

      <section class="conn"><div><h2>Vignettes du jeu</h2>${state.thumbs.size ? html`<span class="pill on">${nf.format(state.thumbs.size)} images</span>` : html`<span class="pill">Non importé</span>`}</div><div>
        <p>Le fichier <code>localthumbcache.package</code>, à côté du dossier Mods, contient les images que le jeu a déjà créées. Elles illustrent tes CC installés quand leur identifiant correspond ; toutes n’ont pas d’image.</p>
        <label class="btn primary">${state.thumbs.size ? 'Remplacer par un nouveau cache' : 'Importer le cache'}<input type="file" data-files="cache" accept=".package" class="visually-hidden"></label>
        ${state.thumbs.size ? html`<button type="button" class="btn danger" data-action="clear-thumbs">Supprimer les vignettes</button>` : ''}<p id="cacheStatus" role="status"></p></div></section>

      <section class="conn"><div><h2>Nexus Mods</h2><span class="pill on">Sans compte</span></div><div>
        <p>Recherche publique. Les liens de fichiers par API sont réservés aux comptes Premium : le téléchargement se fait sur leur site.</p>
        <a class="btn" href="#/boutique?source=nexus">Chercher sur Nexus Mods</a></div></section>

      <section class="conn"><div><h2>The Sims Resource et Pinterest</h2><span class="pill">Liens seulement</span></div><div>
        <p>Ni TSR ni Pinterest ne permettent à un site comme celui-ci de lire leurs catalogues. Ajoute leurs adresses : Oobega lit le titre, l’image, le créateur et sa photo sur la page publique, ou passe par Raindrop.</p>
        <div class="row"><button type="button" class="btn primary" data-action="add-link">Ajouter un lien</button></div>
        <p class="note">Pour lire une page collée à la main, Oobega passe par son relais Cloudflare, qui reçoit seulement l’adresse de la page. Sans relais, il utilise un lecteur public (Microlink, AllOrigins, CodeTabs).</p></div></section>

      <section class="conn"><div><h2>Sims 4 Mod Manager</h2><span class="pill">Même dossier</span></div><div>
        <p>S4MM n’a pas d’API. Oobega lit le même dossier Mods, reconnaît les fichiers désactivés (.off, .disabled) et ne change rien sans ta demande. Actualise « Mes Mods » après avoir utilisé S4MM.</p>
        <div class="row"><a class="btn" href="#/mods">Ouvrir Mes Mods</a></div></div></section>

      <section class="conn"><div><h2>Protection des jetons</h2>${plainTokens ? html`<span class="pill">À chiffrer</span>` : lockState.sealed ? html`<span class="pill on">${lockState.locked ? 'Verrouillés' : 'Chiffrés'}</span>` : lockState.unlocked ? html`<span class="pill on">Chiffrés</span>` : html`<span class="pill">Mot de passe requis</span>`}</div><div>
        <p>Un mot de passe chiffre ton jeton Raindrop et ta clé CurseForge dans ce navigateur. Il n’est enregistré nulle part : oublié, il faut déconnecter puis ressaisir les jetons.</p>
        ${plainTokens ? html`<p class="warn" role="status">Des jetons sont enregistrés en clair. Choisis un mot de passe pour les chiffrer maintenant.</p>` : ''}
        ${lockState.unlocked && !plainTokens ? html`<div class="row"><button type="button" class="btn" data-action="lock-secrets">Verrouiller</button></div>`
          : html`<form data-password="${lockState.locked && !plainTokens ? 'unlock' : 'protect'}"><label for="pw">${lockState.locked && !plainTokens ? 'Mot de passe' : 'Nouveau mot de passe (8 caractères minimum)'}</label>${!plainTokens && !lockState.locked ? html`<p class="note">Choisis un mot de passe avant d’enregistrer un jeton ou une clé.</p>` : ''}<div class="row"><input id="pw" name="password" type="password" minlength="8" required autocomplete="${lockState.locked && !plainTokens ? 'current-password' : 'new-password'}"><button class="btn primary">${lockState.locked && !plainTokens ? 'Déverrouiller' : 'Chiffrer mes jetons'}</button></div></form>`}</div></section>

      <section class="conn"><div><h2>Sauvegarde</h2></div><div>
        <p>Favoris, notes, liens, collections, panier et pages de créateurs. La restauration ajoute à ce qui existe, sans rien effacer.</p>
        <div class="row"><button type="button" class="btn" data-action="backup">${icon('download-01')} Exporter la sauvegarde</button>
        <label class="btn">${icon('upload-01')} Restaurer une sauvegarde<input type="file" data-files="backup" accept=".json,application/json" class="visually-hidden"></label></div></div></section>

      <section class="conn"><div><h2>Mes données</h2></div><div>
        <p>Efface de ce navigateur tes jetons, favoris, notes, liens, collections et ton coffre de fichiers. Ton dossier Mods n’est pas touché.</p>
        <button type="button" class="btn danger" data-action="wipe">Effacer mes données</button></div></section>`);
  },
};
