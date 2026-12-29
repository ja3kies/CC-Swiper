// Magasin local : favoris, panier, pages et notes. Seule zone qui écrit ces préférences et redessine.
import { parseLink } from '../core/links.js';

/* Adaptateur db attendu : { setPref(key, value) }. Le magasin se teste avec un faux en Node. */
export function createStore({ db, state, rebuild = () => {}, redraw = () => state.rerender?.() }) {
  let notesDirty = false;
  const write = (key, value) => db.setPref(key, value);
  const refresh = (withRebuild = false) => { if (withRebuild) rebuild(); redraw(); };

  async function toggleFavorite(id) {
    const had = state.favorites.has(id);
    had ? state.favorites.delete(id) : state.favorites.add(id);
    try { await write('favorites', [...state.favorites]); }
    catch (err) { had ? state.favorites.add(id) : state.favorites.delete(id); throw err; }
    refresh(true);
    return !had;
  }

  async function toggleCart(id) {
    const had = state.cart.has(id);
    had ? state.cart.delete(id) : state.cart.add(id);
    try { await write('cart', [...state.cart]); }
    catch (err) { had ? state.cart.add(id) : state.cart.delete(id); throw err; }
    refresh();
    return !had;
  }

  async function addToCart(ids = []) {
    const fresh = [...new Set(ids)].filter((id) => !state.cart.has(id));
    if (!fresh.length) return 0;
    fresh.forEach((id) => state.cart.add(id));
    try { await write('cart', [...state.cart]); }
    catch (err) { fresh.forEach((id) => state.cart.delete(id)); throw err; }
    refresh();
    return fresh.length;
  }

  async function emptyCart() {
    if (!state.cart.size) return;
    const before = [...state.cart];
    state.cart.clear();
    try { await write('cart', []); }
    catch (err) { before.forEach((id) => state.cart.add(id)); throw err; }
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
    const current = state.pages.get(id) || [];
    if (current.includes(clean) || current.length >= 3) return false;
    state.pages.set(id, [...current, clean]);
    try { await write('pages', [...state.pages]); }
    catch (err) { current.length ? state.pages.set(id, current) : state.pages.delete(id); throw err; }
    refresh(true);
    return true;
  }

  async function unlinkPage(id, url) {
    const current = state.pages.get(id) || [];
    const key = parseLink(url)?.url || url;
    const rest = current.filter((u) => (parseLink(u)?.url || u) !== key);
    if (rest.length === current.length) return false;
    rest.length ? state.pages.set(id, rest) : state.pages.delete(id);
    try { await write('pages', [...state.pages]); }
    catch (err) { state.pages.set(id, current); throw err; }
    refresh(true);
    return true;
  }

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
      await write('favorites', [...state.favorites]);
      await write('notes', [...state.notes]);
      await write('pages', [...state.pages]);
      await write('cart', [...state.cart]);
    } catch (err) {
      Object.assign(state, before);
      throw err;
    }
    refresh(true);
  }

  return { toggleFavorite, toggleCart, addToCart, emptyCart, setNote, flushNotes, pendingNotes, linkPage, unlinkPage, restore };
}
