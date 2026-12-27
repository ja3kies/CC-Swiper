// État partagé : données locales chargées une fois, bibliothèque recalculée à chaque changement.
import * as db from '../core/db.js';
import { buildLibrary } from '../core/library.js';

export const state = {
  catalog: [], previews: new Map(), entries: [], files: [], matches: [], collections: [], thumbs: new Map(), blobs: [],
  favorites: new Set(), notes: new Map(), items: new Map(), handles: new Map(), rerender: () => {},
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

export async function reload() {
  const [thumbs, matches, entries, files, collections, handles, favorites, notes, blobs] = await Promise.all([
    db.getAll('thumbs'), db.getAll('matches'), db.getAll('entries'), db.getAll('files'), db.getAll('collections'),
    db.getAll('handles'), db.pref('favorites', []), db.pref('notes', []), db.getAll('blobs'),
  ]);
  for (const u of urls.values()) URL.revokeObjectURL(u);
  urls.clear();
  Object.assign(state, { thumbs: new Map(thumbs.map((t) => [t.id, t])), matches, entries, files, collections, blobs,
    handles: new Map(handles.map((h) => [h.key, h.handle])), favorites: new Set(favorites), notes: new Map(notes) });
  rebuild();
}

export async function changed() { await reload(); state.rerender(); }

/* Routage par ancre : #/boutique?q=robe&item=abc */
export function route() {
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  return { path: path || 'decouvrir', params: Object.fromEntries(new URLSearchParams(query)) };
}
export function link(changes, path) {
  const current = route();
  const params = path && path !== current.path ? {} : { ...current.params };
  Object.assign(params, changes);
  for (const [k, v] of Object.entries(params)) if (v === '' || v == null || v === false) delete params[k];
  const query = new URLSearchParams(params).toString();
  return `#/${path || current.path}${query ? '?' + query : ''}`;
}
export const go = (changes, path, replace = false) => {
  const target = link(changes, path);
  if (replace) { history.replaceState(history.state, '', target); state.rerender(); }
  else location.hash = target;
};
