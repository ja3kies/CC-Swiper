// Partage natif du téléphone : Oobega reçoit un lien depuis le menu Partager.
// Fonctions pures, sans accès réseau ni DOM : testables sous Node.
import { extractUrls, parseLink, withScheme } from './links.js';

const firstLink = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const direct = parseLink(withScheme(raw));
  if (direct) return direct.url;
  for (const found of extractUrls(raw)) {
    const parsed = parseLink(withScheme(found));
    if (parsed) return parsed.url;
  }
  return '';
};

/* Paramètres d’arrivée du partage (url, text, title) → lien normalisé. */
export function sharedLinkFromSearch(search) {
  const params = new URLSearchParams(String(search || ''));
  const keys = ['url', 'text', 'title'];
  if (!keys.some((key) => params.get(key))) return null;
  const text = String(params.get('text') || '').slice(0, 2000);
  const title = String(params.get('title') || '').trim().slice(0, 200);
  const url = firstLink(params.get('url')) || firstLink(text) || firstLink(title);
  return { url, title, text };
}

/* Page de créateur ou CC ? Le type reconnu par l’adresse sert de choix par défaut. */
export function guessShareKind(url) {
  const parsed = parseLink(withScheme(url));
  return parsed?.isCreatorPage ? 'creator' : 'cc';
}
