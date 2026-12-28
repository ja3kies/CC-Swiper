// Nom et icône d’un site à partir d’une adresse ; avatar public quand le site en propose un.
import { parseLink, PLATFORMS } from './links.js';
const ICONS = { tumblr: 'tumblr', patreon: 'patreon', curseforge: 'curseforge', pinterest: 'pinterest', nexus: 'package' };

export function siteOf(url) {
  const found = parseLink(url);
  if (!found) return { name: 'Page', icon: 'globe' };
  const name = found.platform === 'web' ? new URL(found.url).hostname : PLATFORMS[found.platform];
  return { name, icon: ICONS[found.platform] || 'globe' };
}
export function tumblrAvatar(url) {
  const found = parseLink(url);
  if (found?.platform !== 'tumblr' || !/^[a-z0-9-]+$/i.test(found.creator) || found.creator === 'blog') return '';
  return `https://api.tumblr.com/v2/blog/${found.creator}.tumblr.com/avatar/128`;
}
export const webSearch = (...terms) => `https://duckduckgo.com/?q=${encodeURIComponent([...terms, 'sims4cc'].filter(Boolean).join(' '))}`;
/* Recherche du titre directement chez le créateur quand c’est un Tumblr. */
export function creatorSearch(profile, title) {
  const found = parseLink(profile);
  return found?.platform === 'tumblr' && found.creator && found.creator !== 'blog'
    ? `https://${found.creator}.tumblr.com/search/${encodeURIComponent(title)}` : '';
}
