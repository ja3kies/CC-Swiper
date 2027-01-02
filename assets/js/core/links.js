// Reconnaissance d’URL et métadonnées. Aucune requête réseau : tout vient de l’adresse elle-même,
// des métadonnées fournies par l’extension ou du catalogue local.
export const PLATFORMS = {
  curseforge: 'CurseForge', tsr: 'The Sims Resource', nexus: 'Nexus Mods', patreon: 'Patreon', tumblr: 'Tumblr',
  modthesims: 'Mod The Sims', simfileshare: 'SimFileShare', pinterest: 'Pinterest', simsfinds: 'SimsFinds',
  sims4finds: 'Sims 4 Finds', sims4mods: 'Sims4Mods', boosty: 'Boosty', blogspot: 'Blogspot', wordpress: 'WordPress',
  modshost: 'ModsHost', web: 'Web',
};
const TRACKING = /^(utm_|fbclid|gclid|igsh|ref$|ref_|amp$|source$|si$)/i;
const words = (slug) => {
  let s = slug;
  try { s = decodeURIComponent(slug); } catch { /* slug mal encodé : gardé tel quel */ }
  s = s.replace(/[-_+]+/g, ' ').trim();
  return s ? s[0].toUpperCase() + s.slice(1) : '';
};
const TSR_CATEGORY = [[/hair/i, 'Cheveux'], [/clothing|shoes/i, 'Vêtements'], [/makeup|skin|eyecolor/i, 'Maquillage et peau'],
  [/accessor/i, 'Accessoires'], [/objects|walls|floors|sets/i, 'Build & Buy'], [/mods/i, 'Gameplay']];
// Liste des noms de site — extraite pour éviter les chaînes codées en dur
const SITE_NAMES = [
  'The Sims 4 Custom Content',
  'The Sims Resource',
  'SimsFinds',
  'Sims 4 Finds',
  'Sims4Mods',
  'Patreon',
  'Tumblr',
  'CurseForge',
  'Nexus Mods',
  'ModsHost',
];
// Construction du suffixe de site depuis la liste SITE_NAMES (pas de chaîne codée en dur dans le regex)
const SITE_PATTERNS = SITE_NAMES.map((name) =>
  name.replace(/[.*+?^${}()|[\]\\\\]/g, '\\$&')
);
const SITE_SUFFIX = new RegExp(
  '\\s+(?:[-|–—]\\s*)?(?:' + SITE_PATTERNS.join('|') + ')\\s*$'
);
const BY_CREATOR = /\s+(?:by|par)\s+([\p{L}\p{N}][\p{L}\p{N}._\- ]{1,39})$/iu;

export function cleanTitle(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().replace(SITE_SUFFIX, '').trim();
}

/* « Robe d’été by Ada » → { title: 'Robe d’été', creator: 'Ada' } */
export function splitCreator(value) {
  const title = cleanTitle(value);
  const match = title.match(BY_CREATOR);
  if (!match) return { title, creator: '' };
  const name = match[1].trim();
  if (name.length < 2 || /^\d+$/.test(name) || /^(the )?sims( 4)?$/i.test(name)) return { title, creator: '' };
  return { title: title.slice(0, match.index).trim() || title, creator: name };
}

const isHost = (host, domain) => host === domain || host.endsWith('.' + domain);

/* « patreon.com/ada » collé sans protocole : on ajoute https://. Tout le reste est laissé tel quel. */
export const withScheme = (value) => {
  const s = String(value || '').trim();
  return /^([a-z0-9-]+\.)+[a-z]{2,}([/?]\S*)?$/i.test(s) ? `https://${s}` : s;
};

export function parseLink(input) {
  let u;
  try { u = new URL(String(input).trim()); } catch { return null; }
  if ((u.protocol !== 'https:' && u.protocol !== 'http:') || u.username || u.password) return null;
  u.protocol = 'https:';
  u.hash = '';
  for (const key of [...u.searchParams.keys()]) if (TRACKING.test(key)) u.searchParams.delete(key);
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  u.hostname = host;
  const path = u.pathname.replace(/\/+$/, '');
  const seg = path.split('/').filter(Boolean);
  const out = { platform: 'web', url: u.href, title: '', creator: '', category: '', externalId: '',
    isItemPage: false, isCreatorPage: false };

  if (host === 'pin.it' || /(^|\.)pinterest\.[a-z.]{2,6}$/.test(host)) {
    out.platform = 'pinterest';
    const id = seg[0] === 'pin' ? (seg[1] || '').split('--').pop() : '';
    if (id) { out.externalId = id; out.url = `https://pinterest.com/pin/${id}`; }
  } else if (isHost(host, 'curseforge.com')) {
    out.platform = 'curseforge';
    if (seg[0] === 'members' && seg[1]) {
      out.isCreatorPage = true; out.creator = seg[1];
      out.url = `https://curseforge.com/members/${seg[1]}/projects`;
    } else if (seg[0] === 'sims4' && seg[2] && seg[1] !== 'search') {
      out.isItemPage = true; out.externalId = seg[2]; out.title = words(seg[2]);
      out.url = `https://curseforge.com/sims4/${seg[1]}/${seg[2]}`;
    }
  } else if (isHost(host, 'thesimsresource.com')) {
    out.platform = 'tsr';
    const at = (name) => { const i = seg.indexOf(name); return i >= 0 ? seg[i + 1] || '' : ''; };
    if ((seg[0] === 'members' || seg[0] === 'artists') && seg[1]) {
      out.isCreatorPage = true; out.creator = seg[1];
      out.url = `https://www.thesimsresource.com/members/${seg[1]}`;
    } else if (seg[0] === 'downloads' && at('id')) {
      out.isItemPage = true; out.externalId = at('id'); out.title = words(at('title'));
      out.category = TSR_CATEGORY.find(([re]) => re.test(at('category')))?.[1] || '';
      out.url = `https://www.thesimsresource.com${path}`;
    } else if (seg[0] === 'downloads' && seg.includes('members')) {
      out.creator = seg[seg.indexOf('members') + 1] || '';
    }
  } else if (isHost(host, 'nexusmods.com')) {
    out.platform = 'nexus';
    if (seg[0] === 'users' && seg[1]) {
      out.isCreatorPage = true; out.creator = seg[1]; out.url = `https://nexusmods.com/users/${seg[1]}`;
    } else if (seg[0] === 'thesims4' && seg[1] === 'mods' && /^\d+$/.test(seg[2] || '')) {
      out.isItemPage = true; out.externalId = seg[2]; out.url = `https://nexusmods.com/thesims4/mods/${seg[2]}`;
    }
  } else if (isHost(host, 'patreon.com')) {
    out.platform = 'patreon';
    if (seg[0] === 'posts' && seg[1]) {
      out.isItemPage = true; out.externalId = (seg[1].match(/(\d+)$/) || [])[1] || '';
      out.title = words(seg[1].replace(/-?\d+$/, ''));
      out.creator = ''; // un billet Patreon ne porte pas le nom du créateur dans l’adresse
    } else if (seg[0] === 'cw' || seg[0] === 'c') {
      out.creator = seg[1] || '';
      if (seg[1] && !['posts', 'home', 'about', 'membership', 'collections', 'shop'].includes(seg[2] || '')) out.isCreatorPage = true;
    } else if (seg[0] && !['home', 'login', 'join', 'explore', 'search', 'legal', 'policy', 'privacy'].includes(seg[0]) && !seg[1]) {
      out.creator = seg[0]; out.isCreatorPage = true;
    } else if (seg[0] && !['home', 'login', 'join', 'explore', 'search', 'legal', 'policy', 'privacy'].includes(seg[0])) {
      out.creator = seg[0];
    }
    if (out.isCreatorPage && out.creator) out.url = `https://www.patreon.com/${out.creator}`;
  } else if (isHost(host, 'tumblr.com')) {
    out.platform = 'tumblr';
    out.creator = host === 'tumblr.com' ? seg[0] || '' : host.split('.')[0];
    out.isItemPage = seg.some((s) => /^\d{6,}$/.test(s));
    if (!out.isItemPage && seg.length === 0 && host !== 'tumblr.com') out.isCreatorPage = true;
    if (host === 'tumblr.com' && seg.length === 1) out.isCreatorPage = true;
    if (out.isCreatorPage && out.creator) out.url = `https://${out.creator}.tumblr.com/`;
  } else if (isHost(host, 'modthesims.info')) {
    out.platform = 'modthesims';
    out.isItemPage = seg[0] === 'd' || path.endsWith('/download.php');
  } else if (isHost(host, 'simfileshare.net')) {
    out.platform = 'simfileshare';
    out.isItemPage = seg[0] === 'download' || seg[0] === 'folder';
  } else if (isHost(host, 'simsfinds.com')) {
    out.platform = 'simsfinds';
    if (seg[0] === 'downloads' && /^\d+$/.test(seg[1] || '')) {
      out.isItemPage = true; out.externalId = seg[1];
      const slug = (seg[2] || '').replace(/-sims4$/i, '');
      const split = splitCreator(words(slug));
      out.title = split.title.replace(/^Alpha\s+/i, '');
      out.creator = split.creator;
      out.url = `https://simsfinds.com${path}`;
    } else if (seg[0] === 'user' && seg[1]) {
      out.isCreatorPage = true; out.creator = seg[1];
      out.url = `https://simsfinds.com${path}`;
    }
  } else if (isHost(host, 'sims4finds.com')) {
    out.platform = 'sims4finds';
    const listing = ['', 'maxis-match-cc', 'alpha-cc', 'new-sims-cc', 'category', 'page', 'about', 'contact', 'privacy'];
    if (seg.length === 1 && !listing.includes(seg[0])) {
      out.isItemPage = true;
      const split = splitCreator(words(seg[0]));
      out.title = split.title; out.creator = split.creator;
      out.url = `https://sims4finds.com${path}/`;
    }
  } else if (host === 'boosty.to') {
    out.platform = 'boosty';
    out.isItemPage = seg[1] === 'posts' && !!seg[2];
    if (seg.length === 1) { out.isCreatorPage = true; out.creator = seg[0]; out.url = `https://boosty.to/${seg[0]}`; }
  } else if (/^[a-z0-9-]+\.(blogspot\.[a-z.]{2,6}|wordpress\.com)$/.test(host)) {
    out.platform = host.includes('.blogspot.') ? 'blogspot' : 'wordpress';
    out.isItemPage = /^\d{4}$/.test(seg[0] || '') && seg.length > 2;
    if (!seg.length) { out.isCreatorPage = true; out.creator = host.split('.')[0]; out.url = `https://${host}/`; }
  } else if (isHost(host, 'sims4mods.cc')) {
    out.platform = 'sims4mods';
    if (seg[0] === 'mod' && seg[1]) {
      out.isItemPage = true; out.title = words(seg[1]); out.url = `https://sims4mods.cc${path}`;
    } else if (seg[0] === 'creators' && seg[1]) {
      out.isCreatorPage = true; out.creator = seg[1]; out.url = `https://sims4mods.cc${path}`;
    }
  } else if (isHost(host, 'modshost.co')) {
    out.platform = 'modshost';
    // modshost.co/sims4/<catégorie>/<slug>/ : une fiche de CC.
    if (seg[0] === 'sims4' && seg.length >= 3 && seg[1] !== 'search' && seg[1] !== 'page') {
      out.isItemPage = true;
      const split = splitCreator(words(seg[2]));
      out.title = split.title; out.creator = split.creator;
      out.url = `https://modshost.co${path}/`;
    }
  }
  return out;
}

export const extractUrls = (text) => (String(text || '').match(/https?:\/\/[^\s<>"'()\[\]]+/g) || []).map((s) => s.replace(/[.,;!?]+$/, ''));

/* Un lien de créateur doit réellement pointer vers une page de profil reconnue. */
export function creatorProfileUrl(value, own = false) {
  const found = parseLink(value);
  if (found?.isCreatorPage) return found.url;
  // own : adresse saisie à la main. Le blog sur son propre domaine est alors accepté (racine, /blog ou blog.…).
  if (!own || found?.platform !== 'web') return '';
  const { hostname, pathname, search } = new URL(found.url);
  return !search && hostname.includes('.') && /^\/(blog\/?)?$/.test(pathname) ? found.url : '';
}

export const safeUrl = (value) => {
  try { const u = new URL(String(value || '')); return u.protocol === 'https:' && !u.username && !u.password ? u.href : ''; } catch { return ''; }
};

/* Photo de profil publique d’un blog Tumblr, déduite de son adresse. */
export function avatarForProfile(url) {
  const found = parseLink(url);
  if (found?.platform !== 'tumblr' || !/^[a-z0-9-]+$/i.test(found.creator) || found.creator === 'blog') return '';
  return `https://api.tumblr.com/v2/blog/${found.creator}.tumblr.com/avatar/128`;
}
const text = (value, max) => String(value ?? '').replace(/\0/g, '').trim().slice(0, max);

/* Un favori (Raindrop, extension ou collé à la main) → une entrée du coffre.
   Les métadonnées fournies (titre, créateur, image, avatar, description) sont conservées.
   Une épingle reste une inspiration tant qu’aucune page de CC n’est connue. */
export function entryFromBookmark({
  link, title = '', excerpt = '', note = '', cover = '', coverUrl = '', tags = [], raindropId = null, created = '',
  creator = '', creatorPage = '', creatorAvatar = '', category = '', description = '', sourceUrl = '',
}) {
  const main = parseLink(link);
  if (!main) return null;
  let source = main.platform !== 'pinterest' ? main : null;
  const given = safeUrl(sourceUrl);
  if (given) {
    const parsed = parseLink(given);
    if (parsed && parsed.platform !== 'pinterest') source = parsed;
  }
  if (!source) {
    source = extractUrls(`${note}\n${excerpt}\n${title}`).map(parseLink).find((l) => l && l.platform !== 'pinterest') || null;
  }
  const rawTitle = title || source?.title || main.title || '';
  const split = splitCreator(rawTitle);
  const cleanName = split.creator && !creator ? split.creator : '';
  const profile = source?.isCreatorPage ? source.url : main.isCreatorPage ? main.url : safeUrl(creatorPage);
  const kind = source && source.isItemPage ? 'cc' : 'inspiration';
  const avatar = safeUrl(creatorAvatar) || (main.isCreatorPage ? safeUrl(cover) : '') || avatarForProfile(profile || main.url);
  return {
    id: `link:${main.url}`,
    url: main.url,
    sourceUrl: source?.url || given || '',
    pinUrl: main.platform === 'pinterest' ? main.url : '',
    platform: (source || main).platform,
    kind,
    title: text(split.title || rawTitle || 'Sans titre', 200) || 'Sans titre',
    creator: text(creator || cleanName || source?.creator || main.creator || '', 80),
    category: text(category || source?.category || main.category || '', 60),
    description: text(description || excerpt || '', 600),
    coverUrl: safeUrl(coverUrl || cover),
    creatorPage: safeUrl(profile),
    creatorAvatar: avatar,
    tags: [...new Set((Array.isArray(tags) ? tags : []).map((tag) => text(typeof tag === 'string' ? tag : tag?.name, 60)).filter(Boolean))].slice(0, 20),
    origin: typeof raindropId === 'string' || typeof raindropId === 'number' ? 'raindrop' : 'manual',
    raindropId: (typeof raindropId === 'string' || typeof raindropId === 'number') ? String(raindropId).slice(0, 100) : null,
    addedAt: typeof created === 'string' && created.length <= 40 ? created : new Date().toISOString(),
  };
}

/* Fusion à la synchronisation : les choix de l’utilisateur ne sont jamais écrasés,
   et une métadonnée déjà connue n’est pas effacée par une source qui l’ignore. */
export function mergeEntry(existing, incoming) {
  if (!existing) return incoming;
  const keepSource = existing.userSource;
  const merged = {
    ...incoming,
    id: existing.id,
    addedAt: existing.addedAt,
    ...(keepSource ? { sourceUrl: existing.sourceUrl, platform: existing.platform, kind: existing.kind, userSource: true } : {}),
    ...(existing.userTitle ? { title: existing.title, userTitle: true } : {}),
    ...(existing.userCreator ? { creator: existing.creator, userCreator: true } : {}),
    ...(existing.userCategory ? { category: existing.category, userCategory: true } : {}),
    ...(existing.userDescription ? { description: existing.description, userDescription: true } : {}),
    ...(existing.userCreatorPage ? { creatorPage: existing.creatorPage, userCreatorPage: true } : {}),
    ...(existing.userCreatorAvatar ? { creatorAvatar: existing.creatorAvatar, userCreatorAvatar: true } : {}),
    ...(existing.userCover ? { coverUrl: existing.coverUrl, userCover: true } : {}),
    // Titre lu sur la page : une nouvelle synchronisation ne le remplace pas par celui du favori.
    ...(existing.metaTitle && !existing.userTitle ? { title: existing.title, metaTitle: true } : {}),
    ...(existing.metaTried ? { metaTried: existing.metaTried } : {}),
    ...(Number.isFinite(existing.metaAttemptCount) ? { metaAttemptCount: existing.metaAttemptCount } : {}),
    ...(Number.isFinite(existing.metaNextRetryAt) ? { metaNextRetryAt: existing.metaNextRetryAt } : {}),
  };
  for (const field of ['creator', 'category', 'description', 'creatorAvatar', 'creatorPage', 'coverUrl', 'sourceUrl', 'pinUrl']) {
    if (!merged[field] && existing[field]) merged[field] = existing[field];
  }
  return merged;
}

const META_RETRY_BASE_MS = 5 * 60 * 1000;
const META_RETRY_MAX_MS = 6 * 60 * 60 * 1000;
const META_REFRESH_MS = 24 * 60 * 60 * 1000;
export const metadataRetryDelay = (attempt) => Math.min(META_RETRY_MAX_MS,
  META_RETRY_BASE_MS * (2 ** Math.max(0, Math.min(10, Number(attempt || 1) - 1))));

export const needsMeta = (e, now = Date.now()) => {
  const missing = !!(!e.creator || !e.coverUrl || e.title === 'Sans titre' || (e.creatorPage && !e.creatorAvatar));
  if (!missing) return false;
  if (Number.isFinite(e.metaNextRetryAt)) return e.metaNextRetryAt <= now;
  // Compatibilité avec les fiches enregistrées par les anciennes versions.
  return !(e.metaTried > now - 86400000);
};

/* Complète une entrée avec ce qui a été lu sur sa page, sans écraser les choix de la personne.
   Un échec réseau déclenche un backoff progressif au lieu de bloquer la fiche 24 heures. */
export function applyMeta(entry, meta, now = Date.now()) {
  const found = meta && entryFromBookmark({ ...meta, link: entry.url, sourceUrl: meta.sourceUrl || entry.sourceUrl });
  if (!found) {
    const attempts = Math.min(12, Math.max(0, Number(entry.metaAttemptCount) || 0) + 1);
    return { ...entry, metaTried: now, metaAttemptCount: attempts,
      metaNextRetryAt: now + metadataRetryDelay(attempts) };
  }
  const next = { ...entry, metaTried: now, metaAttemptCount: 0, metaNextRetryAt: now + META_REFRESH_MS };
  for (const field of ['creator', 'category', 'description', 'creatorAvatar', 'creatorPage', 'coverUrl']) {
    const flag = ({ creator: 'userCreator', category: 'userCategory', description: 'userDescription', creatorAvatar: 'userCreatorAvatar', creatorPage: 'userCreatorPage', coverUrl: 'userCover' })[field];
    if (!entry[flag] && !next[field]) next[field] = found[field];
  }
  if (!entry.userTitle && found.title !== 'Sans titre') Object.assign(next, { title: found.title, metaTitle: true });
  if (!entry.userSource && entry.kind !== 'cc' && found.kind === 'cc') {
    Object.assign(next, { sourceUrl: found.sourceUrl, platform: found.platform, kind: 'cc' });
  }
  return next;
}

/* Complète une entrée avec le catalogue local : page de CC connue, créateur connu.
   Purement local, aucun appel réseau. */
const catalogIndexes = new WeakMap();
function indexesFor(catalog) {
  if (catalogIndexes.has(catalog)) return catalogIndexes.get(catalog);
  const byPage = new Map();
  const byProfile = new Map();
  const byTitle = new Map();
  const people = new Map();
  for (const record of catalog) {
    const titleKey = normText(record.title || '');
    if (titleKey.length >= 6 && !byTitle.has(titleKey)) byTitle.set(titleKey, record);
    const links = record.links || [];
    let creatorLink = '';
    for (const l of links) {
      const parsed = parseLink(l.url);
      if (!parsed) continue;
      if (l.kind === 'cc-page' || l.kind === 'preview-source') byPage.set(parsed.url, record);
      if (l.kind === 'creator-profile' || l.kind === 'creator-shop' || l.kind === 'creator-downloads') {
        byProfile.set(parsed.url, record);
        if (!creatorLink) creatorLink = parsed.url;
      }
    }
    if (record.creator && record.creator !== 'Non identifié') {
      const key = normText(record.creator);
      const prev = people.get(key);
      people.set(key, {
        key,
        name: prev?.name || record.creator,
        avatar: safeUrl(record.creatorAvatar) || prev?.avatar || '',
        page: prev?.page || creatorLink || '',
      });
    }
  }
  const names = [...people.values()].sort((a, b) => b.key.length - a.key.length);
  const index = { byPage, byProfile, byTitle, names, people };
  catalogIndexes.set(catalog, index);
  return index;
}
const normText = (v) => String(v || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const hasName = (haystack, name) => {
  if (!name || name.length < 3) return false;
  const padded = ` ${normText(haystack)} `;
  return padded.includes(` ${name} `);
};

export function enrichEntryFromCatalog(entry, catalog) {
  if (!entry || !Array.isArray(catalog) || !catalog.length) return entry;
  const { byPage, byProfile, byTitle, names, people } = indexesFor(catalog);
  const page = entry.sourceUrl ? parseLink(entry.sourceUrl) : null;
  let record = (page && byPage.get(page.url)) || byPage.get(parseLink(entry.url)?.url || '');
  if (!record && entry.title) {
    const key = normText(entry.title);
    record = byTitle.get(key);
    // Fuzzy matching is allowed only for a unique, high-overlap candidate.
    // A short/common title must never silently attach another creator's CC.
    if (!record && key.length >= 12) {
      const tokens = new Set(key.split(' ').filter((token) => token.length >= 3));
      const candidates = [...byTitle.entries()].map(([candidate, value]) => {
        const words = candidate.split(' ').filter((token) => token.length >= 3);
        const overlap = words.filter((token) => tokens.has(token)).length / Math.max(words.length, tokens.size);
        return { value, overlap, length: Math.abs(candidate.length - key.length) };
      }).filter((candidate) => candidate.overlap >= 0.82 && candidate.length <= Math.max(12, key.length * 0.18))
        .sort((a, b) => b.overlap - a.overlap || a.length - b.length);
      if (candidates.length && (candidates.length === 1 || candidates[0].overlap > candidates[1].overlap + 0.12)) {
        record = candidates[0].value;
      }
    }
  }
  const profile = entry.creatorPage ? byProfile.get(parseLink(entry.creatorPage)?.url || '') : null;
  if (record) {
    if (!entry.userCreator && record.creator && record.creator !== 'Non identifié') entry.creator = record.creator;
    if (!entry.userCategory && !entry.category && record.category) entry.category = record.category;
    if (!entry.userDescription && !entry.description && record.description) entry.description = text(record.description, 600);
    if (!entry.userCover && !entry.coverUrl && safeUrl(record.previewUrl)) entry.coverUrl = safeUrl(record.previewUrl);
    if (!entry.userCreatorAvatar && !entry.creatorAvatar && safeUrl(record.creatorAvatar)) entry.creatorAvatar = safeUrl(record.creatorAvatar);
  }
  if (!entry.userCreator && profile && profile.creator && profile.creator !== 'Non identifié') entry.creator = profile.creator;
  if (!entry.creator) {
    const hay = `${entry.title || ''} ${entry.description || ''} ${(entry.tags || []).join(' ')}`;
    const found = names.find((n) => hasName(hay, n.key));
    if (found) entry.creator = found.name;
  }
  if (!entry.creator && entry.creatorPage) entry.creator = parseLink(entry.creatorPage)?.creator || '';
  const known = entry.creator ? people.get(normText(entry.creator)) : null;
  if (!entry.userCreatorPage && !entry.creatorPage && known?.page) entry.creatorPage = known.page;
  if (!entry.userCreatorAvatar && !entry.creatorAvatar) entry.creatorAvatar = safeUrl(known?.avatar) || avatarForProfile(entry.creatorPage);
  return entry;
}

export function findCatalogMatch(entry, catalog) {
  if (!entry || !Array.isArray(catalog)) return null;
  const copy = { ...entry };
  enrichEntryFromCatalog(copy, catalog);
  const creator = copy.creator && copy.creator !== 'Non identifié' ? copy.creator : '';
  return creator ? { creator, creatorPage: copy.creatorPage || '', creatorAvatar: copy.creatorAvatar || '' } : null;
}



const CREATOR_SUFFIX = /(?:[_ .-]?(?:sims ?4|cc|official|creates?|designs?))+$/i;
export function normalizeCreatorName(value) {
  return String(value || '').normalize('NFKC').normalize('NFD').replace(/\p{M}/gu, '')
    .toLowerCase().replace(/^@/, '').replace(CREATOR_SUFFIX, '').replace(/[^\p{L}\p{N}]+/gu, '').trim();
}
/* Nom d’affichage lu sur une page de créateur : nom du profil ou titre nettoyé de la décoration du site.
   Sans nom écrit sur la page, on ne déduit rien de l’adresse. */
export function creatorPageProfile(meta, currentName = '') {
  const avatar = safeUrl(meta?.creatorAvatar) || safeUrl(meta?.cover) || '';
  const names = [];
  if (meta && Object.prototype.hasOwnProperty.call(meta, 'displayName')) {
    const clean = cleanTitle(String(meta.displayName ?? '').replace(/\s+/g, ' ').trim());
    if (clean && !/^sans titre$/i.test(clean)) names.push(clean.slice(0, 80));
  } else {
    const title = cleanTitle(String(meta?.title ?? '').replace(/\s+/g, ' ').trim());
    if (title && !/^sans titre$/i.test(title)) names.push(title.slice(0, 80));
    const author = cleanTitle(String(meta?.creator ?? '').replace(/^@+/, '').replace(/\s+/g, ' ').trim());
    if (author) names.push(author.slice(0, 80));
  }
  const key = normalizeCreatorName(currentName);
  const same = key ? names.find((name) => normalizeCreatorName(name) === key) : '';
  return { avatar, name: same || names[0] || '' };
}

/* Décision complète après lecture de la page d’un créateur : photo à adopter, graphie à corriger ou à proposer.
   Une photo locale qui ne vient pas d’un site connu est un choix de la personne : on n’y touche pas. */
export function creatorPageUpdate({ currentName = '', meta = null, localAvatar = '', catalogAvatar = '', siteAvatars = [], profileUrl = '', now = Date.now() } = {}) {
  const profile = creatorPageProfile(meta, currentName);
  const local = safeUrl(localAvatar);
  const catalog = safeUrl(catalogAvatar);
  const incoming = profile.avatar;
  let avatar = local || catalog;
  let avatarChanged = false;
  if (incoming) {
    if (local) {
      const fromSite = local === catalog || local === avatarForProfile(profileUrl)
        || siteAvatars.some((url) => safeUrl(url) === local);
      if (local === incoming) avatar = local;
      else if (fromSite) { avatar = incoming; avatarChanged = true; }
      else avatar = local;
    } else if (catalog !== incoming) {
      avatar = incoming;
      avatarChanged = true;
    } else {
      avatar = catalog;
    }
  }
  const oldKey = normalizeCreatorName(currentName);
  const newKey = normalizeCreatorName(profile.name);
  let renameTo = '';
  let review = null;
  if (profile.name && profile.name !== currentName) {
    if (oldKey && newKey && oldKey === newKey) renameTo = profile.name;
    else {
      review = {
        id: `creator-name:${oldKey || currentName}`,
        type: 'creator-name',
        title: currentName,
        creator: currentName,
        createdAt: now,
        status: 'pending',
        identityStatus: 'name-mismatch',
        suggestions: [{ creator: profile.name, creatorPage: creatorProfileUrl(profileUrl, true) || safeUrl(profileUrl) || '', score: 0, reasons: ['nom-different-sur-la-page'] }],
        duplicates: [],
      };
    }
  }
  return { avatar, avatarChanged, proposedName: profile.name, renameTo, review, changed: avatarChanged || !!renameTo };
}

export function creatorNameAliases(value) {
  const raw = String(value || '').trim();
  const normalized = normalizeCreatorName(raw);
  if (!normalized) return [];
  const aliases = new Set([normalized]);
  const noDigits = normalized.replace(/\d+$/g, '');
  if (noDigits.length >= 3) aliases.add(noDigits);
  const wordsOnly = raw.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/\b(?:the sims? ?4?|official|cc)\b/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  if (wordsOnly) aliases.add(wordsOnly.replace(/\s+/g, ''));
  return [...aliases].filter((x) => x.length >= 3);
}
export function detectCreatorVariants(catalog) {
  const groups = new Map();
  for (const row of catalog || []) {
    const name = String(row.creator || '').trim();
    const key = normalizeCreatorName(name);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, { canonical: name, variants: new Set(), itemIds: [], profiles: new Set(), avatars: new Set() });
    const group = groups.get(key);
    group.variants.add(name);
    if (row.id) group.itemIds.push(row.id);
    if (safeUrl(row.creatorAvatar)) group.avatars.add(safeUrl(row.creatorAvatar));
    for (const item of row.links || []) {
      if (!['creator-profile', 'creator-shop', 'creator-downloads'].includes(item.kind)) continue;
      const parsed = parseLink(item.url);
      if (parsed?.isCreatorPage) group.profiles.add(parsed.url);
    }
    if (group.canonical.length > name.length) group.canonical = name;
  }
  return [...groups.values()].map((g) => ({ canonical: g.canonical, variants: [...g.variants].sort(),
    itemIds: [...new Set(g.itemIds)], profiles: [...g.profiles], avatars: [...g.avatars],
    needsReview: g.variants.size > 1 || g.profiles.size > 1 || g.avatars.size > 1 }))
    .filter((g) => g.itemIds.length);
}
export function buildCreatorDirectory(catalog, personalPages = []) {
  const groups = new Map();
  for (const row of catalog || []) {
    const name = String(row.creator || '').trim();
    const key = normalizeCreatorName(name);
    if (!key) continue;
    const g = groups.get(key) || { id: key, name, aliases: new Set(), itemIds: new Set(), profiles: new Set(), avatars: new Set(), categories: new Set() };
    if (name.length < g.name.length) g.name = name;
    g.aliases.add(name);
    if (row.id) g.itemIds.add(row.id);
    if (row.category) g.categories.add(row.category);
    if (safeUrl(row.creatorAvatar)) g.avatars.add(safeUrl(row.creatorAvatar));
    if (row.creatorPage && creatorProfileUrl(row.creatorPage)) g.profiles.add(creatorProfileUrl(row.creatorPage));
    for (const item of row.links || []) if (['creator-profile', 'creator-shop', 'creator-downloads'].includes(item.kind)) {
      const url = creatorProfileUrl(item.url); if (url) g.profiles.add(url);
    }
    groups.set(key, g);
  }
  for (const [name, urls] of personalPages || []) {
    const key = normalizeCreatorName(name);
    const g = groups.get(key);
    if (!g) continue;
    for (const url of urls || []) { const valid = creatorProfileUrl(url, true); if (valid) g.profiles.add(valid); }
  }
  return [...groups.values()].map((g) => ({
    id: g.id, name: g.name, aliases: [...g.aliases].sort(), itemIds: [...g.itemIds],
    profiles: [...g.profiles], avatars: [...g.avatars], categories: [...g.categories].sort(),
    needsReview: g.profiles.size > 1 || g.avatars.size > 1,
  })).sort((a, b) => a.name.localeCompare(b.name));
}
export function detectCreationVariants(entry, entries = []) {
  if (!entry?.title) return [];
  const normalize = (value) => normText(value)
    .replace(/\b(?:recolor|recolour|retexture|override|default|non default|default replacement|conversion|updated|update|v\d+)\b/g, ' ')
    .replace(/\b(?:set|collection)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const base = normalize(entry.title);
  if (base.length < 5) return [];
  const creator = normalizeCreatorName(entry.creator);
  return entries.filter((other) => other?.id !== entry.id && other?.title && normalize(other.title) === base
    && (!creator || !other.creator || normalizeCreatorName(other.creator) === creator))
    .map((other) => ({ id: other.id, title: other.title, creator: other.creator || '', relation: /recolou?r|retexture/i.test(other.title) || /recolou?r|retexture/i.test(entry.title) ? 'recolor-or-retexture' : 'title-variant' }));
}

export function propagateCreatorMetadata(entry, entries = []) {
  const key = normalizeCreatorName(entry?.creator);
  if (!key) return [];
  const page = creatorProfileUrl(entry.creatorPage);
  const avatar = safeUrl(entry.creatorAvatar);
  if (!page && !avatar) return [];
  const updates = [];
  for (const row of entries) {
    if (!row?.id || row.id === entry.id || normalizeCreatorName(row.creator) !== key) continue;
    const next = { ...row };
    let changed = false;
    if (page && !next.creatorPage && !next.userCreatorPage) { next.creatorPage = page; changed = true; }
    if (avatar && !next.creatorAvatar && !next.userCreatorAvatar) { next.creatorAvatar = avatar; changed = true; }
    if (changed) updates.push(next);
  }
  return updates;
}

export function createIdentityReview(entry, resolution, duplicateCandidates = []) {
  if (!entry?.id) return null;
  if (resolution?.status !== 'ambiguous' && resolution?.status !== 'unresolved' && !duplicateCandidates.length) return null;
  return { id: entry.id, title: entry.title || '', creator: entry.creator || '', createdAt: Date.now(),
    status: 'pending', identityStatus: resolution?.status || 'unresolved',
    suggestions: (resolution?.suggestions || []).slice(0, 3), duplicates: duplicateCandidates.slice(0, 5) };
}

/* Résolution d'identité explicable : les suggestions ne fusionnent jamais les fiches seules. */
export function resolveCreatorIdentity(entry, catalog) {
  if (!entry || !Array.isArray(catalog) || !catalog.length) return { status: 'unresolved', confidence: 0, candidate: null, reasons: [] };
  const page = parseLink(entry.creatorPage || '')?.url || '';
  const source = parseLink(entry.sourceUrl || entry.url || '')?.url || '';
  const creatorKey = normText(entry.creator || '');
  const titleKey = normText(entry.title || '');
  const candidates = new Map();
  const add = (record, points, reason) => {
    if (!record?.creator || record.creator === 'Non identifié') return;
    const key = normText(record.creator);
    const current = candidates.get(key) || { creator: record.creator, creatorPage: '', creatorAvatar: '', score: 0, reasons: [] };
    if (!current.reasons.includes(reason)) {
      current.score = Math.min(100, current.score + points);
      current.reasons.push(reason);
    }
    for (const item of record.links || []) {
      const parsed = parseLink(item.url);
      if (parsed && ['creator-profile', 'creator-shop', 'creator-downloads'].includes(item.kind) && !current.creatorPage) current.creatorPage = parsed.url;
    }
    current.creatorAvatar ||= safeUrl(record.creatorAvatar);
    candidates.set(key, current);
  };
  for (const record of catalog) {
    const links = record.links || [];
    const hasSource = source && links.some((item) => ['cc-page', 'preview-source'].includes(item.kind) && parseLink(item.url)?.url === source);
    const hasProfile = page && links.some((item) => ['creator-profile', 'creator-shop', 'creator-downloads'].includes(item.kind) && parseLink(item.url)?.url === page);
    const sameCreator = creatorKey && normText(record.creator || '') === creatorKey;
    const sameTitle = titleKey && normText(record.title || '') === titleKey;
    if (hasSource) add(record, 100, 'page-cc-identique');
    if (hasProfile) add(record, 100, 'profil-créateur-identique');
    if (sameCreator) add(record, 65, 'nom-créateur-identique');
    if (sameTitle) add(record, 35, 'titre-identique');
  }
  const ranked = [...candidates.values()].sort((a, b) => b.score - a.score);
  if (!ranked.length) return { status: 'unresolved', confidence: 0, candidate: null, reasons: [] };
  const top = ranked[0], second = ranked[1];
  const margin = top.score - (second?.score || 0);
  const confidence = Math.min(100, top.score);
  const status = confidence >= 80 && margin >= 20 ? 'matched' : 'ambiguous';
  return { status, confidence, candidate: status === 'matched' ? {
    creator: top.creator, creatorPage: top.creatorPage, creatorAvatar: top.creatorAvatar,
  } : null, suggestions: ranked.slice(0, 3).map(({ creator, creatorPage, score, reasons }) => ({ creator, creatorPage, score: Math.min(100, score), reasons })), reasons: top.reasons };
}

/* Applique uniquement une identité à forte confiance ; les champs manuels et déjà renseignés restent prioritaires. */
export function applyCreatorIdentity(entry, resolution) {
  if (!entry || resolution?.status !== 'matched' || !resolution.candidate?.creator) return entry;
  const candidate = resolution.candidate;
  const next = { ...entry };
  if (!next.userCreator && !next.creator) next.creator = text(candidate.creator, 80);
  if (!next.userCreatorPage && !next.creatorPage) next.creatorPage = creatorProfileUrl(candidate.creatorPage);
  if (!next.userCreatorAvatar && !next.creatorAvatar) next.creatorAvatar = safeUrl(candidate.creatorAvatar);
  return next;
}

/* Détecte des doublons potentiels sans fusion destructive. */
export function findDuplicateCandidates(entry, entries = []) {
  if (!entry) return [];
  const source = parseLink(entry.sourceUrl || '')?.url || '';
  const parsed = parseLink(entry.url || '');
  const title = normText(entry.title || '');
  const creator = normText(entry.creator || '');
  const results = [];
  for (const other of entries) {
    if (!other || other.id === entry.id) continue;
    const otherSource = parseLink(other.sourceUrl || '')?.url || '';
    const otherParsed = parseLink(other.url || '');
    let score = 0;
    const reasons = [];
    if (source && (source === otherSource || source === otherParsed?.url)) { score = 100; reasons.push('même-page-source'); }
    if (parsed?.platform && parsed.platform === otherParsed?.platform && parsed.externalId && parsed.externalId === otherParsed.externalId) {
      score = Math.max(score, 100); reasons.push('même-identifiant-externe');
    }
    if (title && title !== 'sans titre' && title === normText(other.title || '')) {
      score = Math.max(score, creator && creator === normText(other.creator || '') ? 95 : 65);
      reasons.push(creator && creator === normText(other.creator || '') ? 'même-titre-et-créateur' : 'même-titre');
    }
    if (score >= 90) results.push({ id: other.id, title: other.title || '', creator: other.creator || '', score, reasons });
  }
  return results.sort((a, b) => b.score - a.score);
}

/* Lot reçu de l’extension : on ne fait confiance à aucun champ, on borne tout. */
export const MAX_BATCH = 50;
export function sanitizeBatchItems(items) {
  if (!Array.isArray(items)) return [];
  const out = [];
  const seen = new Set();
  for (const item of items.slice(0, MAX_BATCH * 2)) {
    if (!item || typeof item !== 'object') continue;
    const parsed = parseLink(item.url);
    if (!parsed || seen.has(parsed.url)) continue;
    seen.add(parsed.url);
    out.push({
      url: parsed.url,
      title: text(item.title, 200),
      cover: safeUrl(item.cover),
      creator: text(item.creator, 80),
      creatorPage: safeUrl(item.creatorPage),
      creatorAvatar: safeUrl(item.creatorAvatar),
      category: text(item.category, 60),
      description: text(item.description, 600),
      sourceUrl: safeUrl(item.sourceUrl),
      note: text(item.note, 2000),
    });
    if (out.length >= MAX_BATCH) break;
  }
  return out;
}
