// État partagé : données locales chargées une fois, bibliothèque recalculée à chaque changement.
import * as db from '../core/db.js';
import { buildLibrary } from '../core/library.js';
import { createStore } from './store.js';
import { runMigrations } from './migrations.js';

export const state = {
  catalog: [], previewCache: new Map(), entries: [], files: [], matches: [], collections: [], thumbs: new Map(), blobs: [],
  favorites: new Set(), notes: new Map(), pages: new Map(), cart: new Set(), avatars: new Map(), creatorPages: new Map(), creatorNameOverrides: new Map(), items: new Map(), handles: new Map(), rerender: () => {},
};

const urls = new Map();
export function thumbUrl(id) {
  if (!urls.has(id)) {
    const row = state.thumbs.get(id);
    if (!row) return '';
    urls.set(id, URL.createObjectURL(row.blob));
  }
  return urls.get(id);
}

export function rebuild() {
  const byInstance = new Map();
  for (const t of state.thumbs.values()) {
    if (!byInstance.has(t.instance)) byInstance.set(t.instance, []);
    byInstance.get(t.instance).push(t);
  }
  state.items = buildLibrary({ ...state, thumbsByInstance: byInstance });
}

export const store = createStore({ db, state, rebuild, redraw: () => state.rerender() });

export async function loadState() {
  // Une note en cours d’écriture ne doit pas être écrasée par l’ancienne valeur relue.
  if (store.pendingNotes()) { try { await store.flushNotes(); } catch { /* on garde les notes en mémoire */ } }
  const pendingNotes = store.pendingNotes();
  // Les favoris, le panier et les pages en cours d’écriture sont finis avant de relire la base.
  await store.flush().catch(() => {});
  const [thumbs, matches, entries, files, collections, handles, favorites, notes, blobs, pages, cart, avatars, creatorPages, creatorNameOverrides] = await Promise.all([
    db.getAll('thumbs'), db.getAll('matches'), db.getAll('entries'), db.getAll('files'), db.getAll('collections'),
    db.getAll('handles'), db.pref('favorites', []), db.pref('notes', []), db.getAll('blobs'), db.pref('pages', []), db.pref('cart', []), db.pref('avatars', []), db.pref('creatorPages', []), db.pref('creatorNameOverrides', []),
  ]);
  return { thumbs, matches, entries, files, collections, handles, favorites, notes, blobs, pages, cart, avatars, creatorPages, creatorNameOverrides, pendingNotes };
}

export function applyState(data) {
  for (const u of urls.values()) URL.revokeObjectURL(u);
  urls.clear();
  Object.assign(state, { thumbs: new Map(data.thumbs.map((t) => [t.id, t])), matches: data.matches, entries: data.entries, files: data.files, collections: data.collections, blobs: data.blobs,
    handles: new Map(data.handles.map((h) => [h.key, h.handle])), favorites: new Set(data.favorites), notes: new Map(data.notes), pages: new Map(data.pages), cart: new Set(data.cart), avatars: new Map(data.avatars), creatorPages: new Map(data.creatorPages), creatorNameOverrides: new Map(data.creatorNameOverrides) });
  if (data.pendingNotes) for (const [k, v] of data.pendingNotes) state.notes.set(k, v);
  rebuild();
}

export async function reload() {
  const data = await loadState();
  applyState(data);
  const fixed = await runMigrations(state, store, db);
  if (fixed) rebuild();
}

/* Avant la v3, lier une page créait une deuxième fiche sans image. On rattache la page à la fiche d’origine. */
async function repairLinks() {
  const broken = state.entries.filter((e) => e.userSource && e.origin === 'manual' && !e.pinUrl && e.url === e.sourceUrl);
  let fixed = 0;
  for (const e of broken) {
    const twins = [...state.items.values()].filter((i) => !i.entry && !i.pageUrl && i.title === e.title);
    if (twins.length !== 1) continue;
    state.pages.set(twins[0].id, [e.sourceUrl]);
    state.entries = state.entries.filter((x) => x !== e);
    await db.del('entries', e.id);
    fixed++;
  }
  if (!fixed) return;
  await store.save('pages', [...state.pages]);
  rebuild();
}

export async function changed() { await reload(); state.rerender(); }

/* Nombre de lignes affichées : n ne peut pas être négatif ni démesuré. */
export const shownCount = (n, pageSize) => Math.min(10000, Math.max(pageSize, Number(n) || pageSize));

/* Routage par ancre : #/boutique?q=robe&item=abc */
const MULTI_PARAMS = new Set(['subcategory', 'creator', 'who']);
export function route() {
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const params = {};
  for (const [k, v] of new URLSearchParams(query)) {
    if (MULTI_PARAMS.has(k)) {
      (params[k] = params[k] || []).push(v);
    } else {
      params[k] = v;
    }
  }
  return { path: path || 'decouvrir', params };
}
export function link(changes, path) {
  const current = route();
  const params = path && path !== current.path ? {} : { ...current.params };
  Object.assign(params, changes);
  for (const [k, v] of Object.entries(params)) if (v === '' || v == null || v === false || (Array.isArray(v) && v.length === 0)) delete params[k];
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (Array.isArray(v)) v.forEach((item) => search.append(k, item));
    else search.append(k, v);
  }
  const query = search.toString();
  return `#/${path || current.path}${query ? '?' + query : ''}`;
}
export const go = (changes, path, replace = false) => {
  const target = link(changes, path);
  if (replace) { history.replaceState(history.state, '', target); state.rerender(); }
  else location.hash = target;
};
