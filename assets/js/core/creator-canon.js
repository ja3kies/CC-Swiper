// Canonicalisation des noms de créateurs : variantes, page names, overrides.
import { normalizeCreatorName } from './links.js';

export function creatorKey(v) {
  return normalizeCreatorName(v);
}

export function nameDetail(s) {
  return [...String(s || '')].reduce((n, ch) => n + (ch !== ch.toLowerCase() ? 1 : 0) + (ch.normalize('NFD') !== ch ? 1 : 0), 0);
}

const PAGE_NAME_OK = /^[\p{L}\p{N}][\p{L}\p{N} .'’_&()\-–]*$/u;
const PAGE_NAME_DECOR = /[\u{1D400}-\u{1D7FF}\uFE00-\uFE0F\uFF00-\uFFEF\u2000-\u200F]/u;

export function buildCreatorNames(catalog) {
  const names = new Map();
  for (const c of catalog || []) {
    if (!c.creator || c.creator === 'Non identifié') continue;
    const k = creatorKey(c.creator);
    if (!k) continue;
    const variants = names.get(k) || new Map();
    if (!names.has(k)) names.set(k, variants);
    variants.set(c.creator, (variants.get(c.creator) || 0) + 1);
  }
  return names;
}

export function buildCreatorCanon(names) {
  const canon = new Map();
  for (const [k, variants] of (names || new Map())) {
    canon.set(k, [...variants].sort((a, b) => b[1] - a[1])[0][0]);
  }
  return canon;
}

export function buildPageNamesByKey(pageNames) {
  const result = new Map();
  for (const [name, written] of Object.entries(pageNames?.creators || {})) {
    const key = creatorKey(name);
    const clean = String(written || '').trim().replace(/\\s+/g, ' ');
    if (!key || !clean || !PAGE_NAME_OK.test(clean) || PAGE_NAME_DECOR.test(clean)) continue;
    if (creatorKey(clean) !== key) continue;
    result.set(key, clean);
  }
  return result;
}

export function spelling(key, base, page) {
  if (!page) return base || '';
  if (!base) return page;
  return nameDetail(page) > nameDetail(base) ? page : base;
}

export function createCanonical({ canon = new Map(), pageNamesByKey = new Map(), overrides = new Map() } = {}) {
  const cache = new Map();
  return (name) => {
    if (!name || name === 'Non identifié') return '';
    if (cache.has(name)) return cache.get(name);
    const key = creatorKey(name);
    const result = overrides.get(key) || spelling(key, canon.get(key) || '', pageNamesByKey.get(key)) || name;
    cache.set(name, result);
    return result;
  };
}