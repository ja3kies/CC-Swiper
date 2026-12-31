// Mesure d’audience sans cookie ni traceur : seuls des compteurs agrégés (événement + page + langue) partent.
// Aucune recherche, aucun identifiant, aucune donnée stockée dans le navigateur.
import { RELAY } from './page-meta.js';

const EVENTS = new Set(['page_view', 'search', 'detail_open', 'favorite', 'error']);
const ROUTES = new Set(['decouvrir', 'boutique', 'cabine', 'createurs', 'vault', 'mods', 'connexions', 'item', 'autre']);
const LANGS = new Set(['fr', 'en', 'es', 'ko', 'ru', 'zh']);

/* Respecte « Ne pas me pister » et le signal mondial de confidentialité (GPC). */
function optedOut() {
  const nav = globalThis.navigator || {};
  return nav.doNotTrack === '1' || nav.globalPrivacyControl === true || globalThis.doNotTrack === '1';
}

/* Nom de page grossier : une fiche devient « item », jamais son identifiant. */
export function routeName(path, params = {}) {
  if (params && params.item) return 'item';
  return ROUTES.has(path) ? path : 'autre';
}

/* Langue affichée par la page (posée sur <html lang> par i18n.js) : code à deux lettres, sinon « autre ». */
export function language(root = globalThis.document) {
  const raw = String(root?.documentElement?.lang || '').toLowerCase().split('-')[0];
  return LANGS.has(raw) ? raw : 'autre';
}

export function track(event, route = 'autre') {
  if (!RELAY || !EVENTS.has(event) || !ROUTES.has(route) || optedOut()) return;
  try {
    const url = `${RELAY}/api/event`;
    const body = JSON.stringify({ e: event, r: route, l: language() });
    if (typeof navigator.sendBeacon === 'function') {
      navigator.sendBeacon(url, body);
      return;
    }
    fetch(url, { method: 'POST', body, keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => {});
  } catch { /* la mesure ne gêne jamais le site */ }
}
