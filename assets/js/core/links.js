// Reconnaissance d’URL. Aucune requête réseau : tout vient de l’adresse elle-même.
export const PLATFORMS = {
  curseforge: 'CurseForge', tsr: 'The Sims Resource', nexus: 'Nexus Mods', patreon: 'Patreon', tumblr: 'Tumblr',
  modthesims: 'Mod The Sims', simfileshare: 'SimFileShare', pinterest: 'Pinterest', web: 'Web',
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

export function parseLink(input) {
  let u;
  try { u = new URL(String(input).trim()); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  u.protocol = 'https:';
  u.hash = '';
  for (const key of [...u.searchParams.keys()]) if (TRACKING.test(key)) u.searchParams.delete(key);
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  u.hostname = host;
  const path = u.pathname.replace(/\/+$/, '');
  const seg = path.split('/').filter(Boolean);
  const out = { platform: 'web', url: u.href, title: '', creator: '', category: '', externalId: '', isItemPage: false };
  const is = (d) => host === d || host.endsWith('.' + d);

  if (host === 'pin.it' || /(^|\.)pinterest\.[a-z.]{2,6}$/.test(host)) {
    out.platform = 'pinterest';
    const id = seg[0] === 'pin' ? (seg[1] || '').split('--').pop() : '';
    if (id) { out.externalId = id; out.url = `https://pinterest.com/pin/${id}`; }
  } else if (is('curseforge.com')) {
    out.platform = 'curseforge';
    if (seg[0] === 'sims4' && seg[2] && seg[1] !== 'search') {
      out.isItemPage = true; out.externalId = seg[2]; out.title = words(seg[2]);
      out.url = `https://curseforge.com/sims4/${seg[1]}/${seg[2]}`;
    }
  } else if (is('thesimsresource.com')) {
    out.platform = 'tsr';
    const at = (name) => { const i = seg.indexOf(name); return i >= 0 ? seg[i + 1] || '' : ''; };
    if (seg[0] === 'downloads' && at('id')) {
      out.isItemPage = true; out.externalId = at('id'); out.title = words(at('title'));
      out.category = TSR_CATEGORY.find(([re]) => re.test(at('category')))?.[1] || '';
      out.url = `https://thesimsresource.com${path}`;
    }
    out.creator = seg[0] === 'members' || seg[0] === 'artists' ? seg[1] || '' : '';
  } else if (is('nexusmods.com')) {
    out.platform = 'nexus';
    if (seg[0] === 'thesims4' && seg[1] === 'mods' && /^\d+$/.test(seg[2] || '')) {
      out.isItemPage = true; out.externalId = seg[2]; out.url = `https://nexusmods.com/thesims4/mods/${seg[2]}`;
    }
  } else if (is('patreon.com')) {
    out.platform = 'patreon';
    if (seg[0] === 'posts' && seg[1]) { out.isItemPage = true; out.title = words(seg[1].replace(/-?\d+$/, '')); }
    else out.creator = seg[0] === 'cw' || seg[0] === 'c' ? seg[1] || '' : seg[0] || '';
  } else if (is('tumblr.com')) {
    out.platform = 'tumblr';
    out.creator = host === 'tumblr.com' ? seg[0] || '' : host.split('.')[0];
    out.isItemPage = seg.some((s) => /^\d{6,}$/.test(s));
  } else if (is('modthesims.info')) {
    out.platform = 'modthesims';
    out.isItemPage = seg[0] === 'd' || path.endsWith('/download.php');
  } else if (is('simfileshare.net')) {
    out.platform = 'simfileshare';
    out.isItemPage = seg[0] === 'download' || seg[0] === 'folder';
  }
  return out;
}

export const extractUrls = (text) => (String(text || '').match(/https?:\/\/[^\s<>"'()\[\]]+/g) || []).map((s) => s.replace(/[.,;!?]+$/, ''));

export const safeUrl = (value) => {
  try { const u = new URL(String(value || '')); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; }
};

/* Un favori (Raindrop ou collé à la main) → une entrée du coffre.
   Une épingle reste une inspiration tant qu’aucune page de CC n’est connue. */
export function entryFromBookmark({ link, title = '', excerpt = '', note = '', cover = '', tags = [], raindropId = null, created = '' }) {
  const main = parseLink(link);
  if (!main) return null;
  let source = main.platform !== 'pinterest' ? main : null;
  if (!source) {
    source = extractUrls(`${note}\n${excerpt}\n${title}`).map(parseLink).find((l) => l && l.platform !== 'pinterest') || null;
  }
  const kind = source && source.isItemPage ? 'cc' : 'inspiration';
  return {
    id: `link:${main.url}`,
    url: main.url,
    sourceUrl: source?.url || '',
    pinUrl: main.platform === 'pinterest' ? main.url : '',
    platform: (source || main).platform,
    kind,
    title: String(title || source?.title || main.title || 'Sans titre').slice(0, 200),
    creator: source?.creator || '',
    category: source?.category || '',
    coverUrl: safeUrl(cover),
    tags: tags.map(String).slice(0, 20),
    origin: raindropId ? 'raindrop' : 'manual',
    raindropId,
    addedAt: created || new Date().toISOString(),
  };
}

/* Fusion à la synchronisation : les choix de l’utilisateur ne sont jamais écrasés. */
export function mergeEntry(existing, incoming) {
  if (!existing) return incoming;
  const keepSource = existing.userSource;
  return {
    ...incoming,
    id: existing.id,
    addedAt: existing.addedAt,
    ...(keepSource ? { sourceUrl: existing.sourceUrl, platform: existing.platform, kind: existing.kind, userSource: true } : {}),
    ...(existing.userTitle ? { title: existing.title, userTitle: true } : {}),
  };
}
