// Enrichissement des fiches depuis les liens ajoutés par l'utilisateur.
import { creatorKey } from './creator-canon.js';

const PROFILE_KINDS = ['creator-profile', 'creator-shop', 'creator-downloads'];

export function enrichFromCatalog(it, e, index) {
  if (!e || !e.sourceUrl) return null;
  return index.byPage(e.sourceUrl);
}

export function applyMeta(it, e, { pages, localImage, cleanUrl, linkTitle }) {
  it.saved = true;
  it.entry = e;
  it.pinUrl = e.pinUrl || it.pinUrl;
  it.tags = [...new Set([...(it.tags || []), ...(e.tags || [])])];
  it.addedAt = it.addedAt || (typeof e.addedAt === 'string' ? e.addedAt : '');
  it.creator = it.creator || e.creator || '';
  it.description = it.description || e.description || '';
  if (cleanUrl(e.creatorAvatar)) it.creatorAvatar = cleanUrl(e.creatorAvatar);
  if (cleanUrl(e.creatorPage)) {
    it.creatorPage = cleanUrl(e.creatorPage);
    if (!it.links.some((l) => cleanUrl(l.url) === it.creatorPage)) {
      it.links = [...it.links, { kind: 'creator-profile', label: 'Profil du créateur', url: it.creatorPage }];
    }
  }
  const cover = localImage(e.coverUrl);
  if (cover && !it.images.some((i) => i.url === cover)) {
    const remoteCover = cleanUrl(e.coverUrl);
    it.images.push({ url: cover, credit: e.pinUrl ? 'Pinterest' : '', ...(remoteCover && remoteCover !== cover ? { remoteUrl: remoteCover } : {}) });
  }
  return it;
}

export function applyCreatorIdentity(it, profiles, cleanUrl) {
  const key = creatorKey(it.creator);
  const profile = profiles.get(key);
  const cu = cleanUrl || ((v) => String(v || ''));
  if (profile && !it.links.some((item) => PROFILE_KINDS.includes(item.kind) && cu(item.url) === profile)) {
    it.links = [...it.links, { kind: 'creator-profile', label: 'Profil du créateur', url: profile }];
  }
  return it;
}