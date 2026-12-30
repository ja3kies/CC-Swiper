// Index du catalogue : retrouver une fiche par page URL ou par nom de fichier.
import { parseLink } from './links.js';

const norm = (v) => String(v || '').normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();

const urlKey = (url) => {
  try { return parseLink(url)?.url || String(url || ''); } catch { return String(url || ''); }
};

export function createCatalogIndex() {
  const byPageMap = new Map();
  const byNameMap = new Map();
  return {
    byPage(url) { return byPageMap.get(urlKey(url)); },
    byName(filename) { return byNameMap.get(norm(filename)); },
    setPage(url, item) { byPageMap.set(urlKey(url), item); },
    setName(filename, item) { byNameMap.set(norm(filename), item); },
    // Accès aux maps sous-jacentes pour itération
    get byPageMap() { return byPageMap; },
    get byNameMap() { return byNameMap; },
  };
}