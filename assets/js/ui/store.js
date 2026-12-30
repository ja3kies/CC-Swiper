// Magasin local : favoris, panier, pages et notes. Seule zone qui écrit ces préférences et redessine.
import { parseLink } from '../core/links.js';

/* Adaptateur db attendu : { setPref(key, value), setPrefs?(entries) }. Le magasin se teste avec un faux en Node. */
export function createStore({ db, state, rebuild = () => {}, redraw = () => state.rerender?.() }) {
  let notesDirty = false;
  const chains = new Map();
  const refresh = (withRebuild = false) => { if (withRebuild) rebuild(); redraw(); };

  /* Une file par clé : deux clics rapides écrivent dans l’ordre où ils ont eu lieu. */
  function enqueue(key, task) {
    const previous = chains.get(key) || Promise.resolve();
    const run = previous.catch(() => {}).then(task);
    const tracked = run.catch(() => {});
    chains.set(key, tracked);
    tracked.then(() => { if (chains.get(key) === tracked) chains.delete(key); });
    return run;
  }
  const write = (key, value) => enqueue(key, () => db.setPref(key, value));
  const flush = () => Promise.all([...chains.values()]).then(() => {});
  async function writeMany(entries) {
    if (typeof db.setPrefs === 'function') { await flush(); return db.setPrefs(entries); }
    for (const [key, value] of entries) await write(key, value);
  }

  async function toggleFavorite(id) {
    const before = new Set(state.favorites);
    const had = state.favorites.has(id);
    had ? state.favorites.delete(id) : state.favorites.add(id);
    try { await write('favorites', [...state.favorites]); }
    catch (err) { state.favorites = before; throw err; }
    refresh(true);
    return !had;
  }

  async function toggleCart(id) {
    const before = new Set(state.cart);
    const had = state.cart.has(id);
    had ? state.cart.delete(id) : state.cart.add(id);
    try { await write('cart', [...state.cart]); }
    catch (err) { state.cart = before; throw err; }
    refresh();
    return !had;
  }

  async function addToCart(ids = []) {
    const before = new Set(state.cart);
    const fresh = [...new Set(ids)].filter((id) => !state.cart.has(id));
    if (!fresh.length) return 0;
    fresh.forEach((id) => state.cart.add(id));
    try { await write('cart', [...state.cart]); }
    catch (err) { state.cart = before; throw err; }
    refresh();
    return fresh.length;
  }

  async function emptyCart() {
    if (!state.cart.size) return;
    const before = new Set(state.cart);
    state.cart.clear();
    try { await write('cart', []); }
    catch (err) { state.cart = before; throw err; }
    refresh();
  }

  function setNote(id, value) {
    value ? state.notes.set(id, value) : state.notes.delete(id);
    notesDirty = true;
  }

  async function flushNotes() {
    if (!notesDirty) return;
    const snapshot = [...state.notes];
    notesDirty = false;
    try { await write('notes', snapshot); }
    catch (err) { notesDirty = true; throw err; }
  }

  const pendingNotes = () => (notesDirty ? new Map(state.notes) : null);

  async function linkPage(id, url) {
    const clean = parseLink(url)?.url || url;
    const before = new Map(state.pages);
    const current = state.pages.get(id) || [];
    if (current.includes(clean) || current.length >= 3) return false;
    state.pages.set(id, [...current, clean]);
    try { await write('pages', [...state.pages]); }
    catch (err) { state.pages = before; throw err; }
    refresh(true);
    return true;
  }

  async function unlinkPage(id, url) {
    const before = new Map(state.pages);
    const current = state.pages.get(id) || [];
    const key = parseLink(url)?.url || url;
    const rest = current.filter((u) => (parseLink(u)?.url || u) !== key);
    if (rest.length === current.length) return false;
    rest.length ? state.pages.set(id, rest) : state.pages.delete(id);
    try { await write('pages', [...state.pages]); }
    catch (err) { state.pages = before; throw err; }
    refresh(true);
    return true;
  }

  /* Préférences secondaires (créateurs, avatars, cabine…) : même file d’écriture, sans retour arrière automatique. */
  const save = (key, value) => write(key, value);

  /* Restauration d’une sauvegarde : ajoute sans effacer (les notes et pages déjà là restent). */
  async function restore({ favorites = [], notes = [], pages = [], cart = [] } = {}) {
    const before = { favorites: state.favorites, notes: state.notes, pages: state.pages, cart: state.cart };
    state.favorites = new Set([...before.favorites, ...favorites.filter((v) => typeof v === 'string')]);
    state.notes = new Map(before.notes);
    for (const row of notes) if (Array.isArray(row) && typeof row[0] === 'string' && typeof row[1] === 'string' && !state.notes.has(row[0])) state.notes.set(row[0], row[1].slice(0, 4000));
    state.pages = new Map(before.pages);
    for (const row of pages) {
      if (!Array.isArray(row) || typeof row[0] !== 'string') continue;
      const clean = (Array.isArray(row[1]) ? row[1] : []).map((u) => parseLink(u)?.url).filter(Boolean);
      if (clean.length) state.pages.set(row[0], [...new Set([...(state.pages.get(row[0]) || []), ...clean])].slice(0, 3));
    }
    state.cart = new Set([...before.cart, ...cart.filter((v) => typeof v === 'string')]);
    try {
      await writeMany([
        ['favorites', [...state.favorites]], ['notes', [...state.notes]],
        ['pages', [...state.pages]], ['cart', [...state.cart]],
      ]);
    } catch (err) {
      Object.assign(state, before);
      throw err;
    }
    refresh(true);
  }

  return { toggleFavorite, toggleCart, addToCart, emptyCart, setNote, flushNotes, pendingNotes, linkPage, unlinkPage, save, flush, restore };
}
