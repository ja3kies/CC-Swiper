// Lecture des métadonnées d’une page publique, côté site (sans extension).
// Le navigateur ne peut pas lire une autre origine directement : on passe par des lecteurs
// publics (HTML brut, puis API de métadonnées) et on analyse seulement le texte reçu.
// Aucun HTML reçu n’est injecté tel quel : seuls des textes et des adresses https sont gardés.
import { parseLink, splitCreator, cleanTitle, avatarForProfile, safeUrl } from './links.js';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (value) => String(value || '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
  const key = code.toLowerCase();
  if (key.startsWith('#x') || key.startsWith('#')) {
    const n = parseInt(key.slice(key.startsWith('#x') ? 2 : 1), key.startsWith('#x') ? 16 : 10);
    return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : match;
  }
  return ENTITIES[key] ?? match;
});
const clean = (value, max = 600) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const stripTags = (value) => clean(decode(String(value || '').replace(/<[^>]*>/g, ' ')), 400);
const attrsOf = (tag) => {
  const out = Object.create(null);
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let m;
  while ((m = re.exec(tag))) { const key = m[1].toLowerCase(); if (!(key in out)) out[key] = decode(m[2] ?? m[3] ?? m[4] ?? ''); }
  return out;
};
const absUrl = (value, base) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const u = new URL(raw, base);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch { return ''; }
};
const AGGREGATOR = new Set(['sims4finds', 'simsfinds', 'pinterest']);

function jsonLdNodes(html) {
  const nodes = [];
  const walk = (value, depth = 0) => {
    if (!value || depth > 6) return;
    if (Array.isArray(value)) { value.forEach((v) => walk(v, depth + 1)); return; }
    if (typeof value === 'object') {
      nodes.push(value);
      if (value['@graph']) walk(value['@graph'], depth + 1);
    }
  };
  for (const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { walk(JSON.parse(m[1].trim())); } catch { /* JSON-LD invalide : ignoré */ }
  }
  return nodes;
}

function findCreatorPage(html, base) {
  let count = 0;
  for (const m of html.matchAll(/<a\b[^>]*>/gi)) {
    if (++count > 6000) break;
    const a = attrsOf(m[0]);
    if (!/author|creator/i.test(`${a.rel || ''} ${a.class || ''} ${a.id || ''} ${a.itemprop || ''}`)) continue;
    const parsed = parseLink(absUrl(a.href, base));
    if (parsed?.isCreatorPage) return parsed.url;
  }
  return '';
}
function findAvatar(html, base, creatorPage, authorImage) {
  const tumblr = avatarForProfile(creatorPage);
  if (tumblr) return tumblr;
  if (safeUrl(authorImage)) return safeUrl(authorImage);
  let count = 0;
  for (const tag of html.match(/<img\b[^>]*>/gi) || []) {
    if (++count > 400) break;
    const a = attrsOf(tag);
    const hint = `${a.class || ''} ${a.id || ''} ${a.alt || ''} ${a.src || ''} ${a['data-src'] || ''}`;
    if (!/(avatar|userpic|profile[-_ ]?(pic|picture|image|img)|\bpfp\b)/i.test(hint)) continue;
    const srcset = String(a.srcset || '').split(',').pop()?.trim().split(/\s+/)[0] || '';
    const src = absUrl(a.src || a['data-src'] || srcset, base);
    if (safeUrl(src)) return safeUrl(src);
  }
  return '';
}

/* HTML d’une page → métadonnées. Fonction pure, sans accès réseau. */
export function parsePageMetadata(html, url) {
  const text = String(html || '').slice(0, 800000);
  const base = String(url || '');
  const metas = new Map();
  for (const tag of text.match(/<meta\b[^>]*>/gi) || []) {
    const a = attrsOf(tag);
    const content = clean(a.content, 2000);
    if (!content) continue;
    for (const key of [a.property, a.name, a.itemprop]) {
      const k = String(key || '').toLowerCase();
      if (k && !metas.has(k)) metas.set(k, content);
    }
  }
  const meta = (...names) => {
    for (const name of names) { const v = metas.get(name); if (v) return v; }
    return '';
  };

  const ld = { title: '', description: '', image: '', author: '', authorPage: '', authorImage: '', category: '' };
  for (const node of jsonLdNodes(text)) {
    if (!ld.title) ld.title = clean(node.headline || node.name, 300);
    if (!ld.description) ld.description = clean(node.description, 600);
    if (!ld.category) ld.category = clean(typeof node.articleSection === 'string' ? node.articleSection : '', 60);
    if (!ld.image) {
      const img = Array.isArray(node.image) ? node.image[0] : node.image;
      ld.image = absUrl(typeof img === 'string' ? img : img?.url || img?.contentUrl, base);
    }
    const author = Array.isArray(node.author) ? node.author[0] : node.author || node.creator;
    if (author && !ld.author) {
      const first = Array.isArray(author) ? author[0] : author;
      ld.author = clean(typeof first === 'string' ? first : first?.name || first?.alternateName, 80);
      if (typeof first === 'object') {
        if (!ld.authorPage) ld.authorPage = absUrl(first.url || first.sameAs, base);
        if (!ld.authorImage) {
          const img = first.image;
          ld.authorImage = absUrl(typeof img === 'string' ? img : img?.url || img?.contentUrl, base);
        }
      }
    }
  }

  const parsedUrl = parseLink(base);
  const platform = parsedUrl?.platform || 'web';
  let creatorPage = parsedUrl?.isCreatorPage ? parsedUrl.url : '';
  if (!creatorPage) creatorPage = findCreatorPage(text, base);
  if (!creatorPage && ld.authorPage) {
    const p = parseLink(ld.authorPage);
    if (p?.isCreatorPage) creatorPage = p.url;
  }

  let rawTitle = cleanTitle(meta('og:title', 'twitter:title'));
  if (!rawTitle) {
    const h1 = text.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
    if (h1) rawTitle = cleanTitle(stripTags(h1[1]));
  }
  if (!rawTitle) {
    const titleTag = text.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    if (titleTag) rawTitle = cleanTitle(stripTags(titleTag[1]));
  }
  if (!rawTitle) rawTitle = cleanTitle(ld.title);
  const split = splitCreator(rawTitle);
  // Nom tel qu’il est écrit sur la page (titre nettoyé, ou auteur déclaré), jamais déduit de l’adresse.
  let displayName = cleanTitle(rawTitle);

  let creator = split.creator;
  if (!creator && !AGGREGATOR.has(platform)) {
    const rawAuthor = clean(meta('author', 'article:author', 'twitter:creator'), 80);
    if (rawAuthor && !/^https?:/i.test(rawAuthor)) creator = rawAuthor.replace(/^@/, '');
    if (!creator) creator = clean(ld.author, 80);
    if (!displayName) displayName = creator;
  }
  if (!creator && parsedUrl?.creator) creator = parsedUrl.creator;
  if (!creator && creatorPage) creator = parseLink(creatorPage)?.creator || '';

  const avatar = findAvatar(text, base, creatorPage, ld.authorImage);
  const image = safeUrl(absUrl(meta('og:image', 'og:image:secure_url', 'twitter:image'), base))
    || safeUrl(ld.image);
  const isCreator = !!parsedUrl?.isCreatorPage;

  let sourceUrl = '';
  if (platform === 'pinterest') {
    const candidate = parseLink(absUrl(meta('og:see_also', 'pinterestapp:source'), base));
    if (candidate && candidate.platform !== 'pinterest') sourceUrl = candidate.url;
  }

  return {
    url: base,
    title: (split.title || rawTitle || 'Sans titre').slice(0, 200),
    displayName: displayName.slice(0, 80),
    cover: isCreator ? (avatar || image || '') : image,
    creator: clean(creator, 80),
    creatorPage,
    creatorAvatar: avatar,
    description: clean(meta('og:description', 'description', 'twitter:description') || ld.description, 600),
    category: ld.category,
    sourceUrl,
  };
}

function fromMicrolink(data, raw) {
  const target = parseLink(raw);
  const platform = target?.platform || 'web';
  const rawTitle = cleanTitle(clean(data.title, 300));
  const split = splitCreator(rawTitle);
  let creator = split.creator;
  const author = clean(typeof data.author === 'string' ? data.author : data.author?.name || '', 80);
  if (!creator && author && !AGGREGATOR.has(platform)) creator = author;
  if (!creator && target?.creator) creator = target.creator;
  const imageUrl = String(data.image?.url || '');
  const logoUrl = String(data.logo?.url || '');
  const weakImage = !imageUrl || imageUrl === logoUrl || /logo|favicon|sprite/i.test(imageUrl)
    || (Number(data.image?.width) > 0 && Number(data.image.width) < 180);
  const contentImage = safeUrl(absUrl(data.pic, raw));
  const picked = contentImage || (weakImage ? '' : safeUrl(imageUrl));
  const isCreator = !!target?.isCreatorPage;
  return {
    url: raw,
    title: (split.title || rawTitle || 'Sans titre').slice(0, 200),
    cover: isCreator ? avatarForProfile(target?.url) || picked : picked,
    creator: clean(creator, 80),
    creatorPage: isCreator ? target.url : '',
    creatorAvatar: isCreator ? avatarForProfile(target.url) : '',
    description: clean(data.description, 600),
    category: '',
    sourceUrl: '',
  };
}

// Adresse du Worker « oobega » (voir worker.js et .github/workflows/deploy-worker.yml). Renseignée : plus aucun lecteur tiers.
export const RELAY = 'https://oobega.ja3kies.workers.dev';
export const relayBase = () => RELAY || (globalThis.location?.hostname.endsWith('.workers.dev') ? globalThis.location.origin : '');

const READERS = [
  { kind: 'html', url: (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}` },
  { kind: 'html', url: (u) => `https://api.codetabs.com/v1/proxy/?quest=${encodeURIComponent(u)}` },
  { kind: 'microlink', url: (u) => `https://api.microlink.io/?url=${encodeURIComponent(u)}&data.pic.selector=${encodeURIComponent('article img')}&data.pic.attr=src` },
];

const MAX_HTML_BYTES = 800_000;
const MAX_JSON_BYTES = 1_000_000;

/* Lit une réponse avec une borne réelle en mémoire ; .text().slice() lit trop tard. */
export async function readResponseTextLimited(response, maxBytes) {
  const declared = Number(response.headers?.get?.('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) throw new Error('Réponse de métadonnées trop volumineuse.');
  if (!response.body?.getReader) {
    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > maxBytes) throw new Error('Réponse de métadonnées trop volumineuse.');
    return text;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let total = 0, output = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error('Réponse de métadonnées trop volumineuse.');
      }
      output += decoder.decode(value, { stream: true });
    }
    return output + decoder.decode();
  } finally {
    reader.releaseLock?.();
  }
}

async function get(url, outerSignal) {
  // Le signal reste actif pendant la lecture du corps, pas seulement jusqu'aux en-têtes.
  const timeoutSignal = AbortSignal.timeout(8000);
  const signal = outerSignal ? AbortSignal.any([outerSignal, timeoutSignal]) : timeoutSignal;
  return fetch(url, { signal, referrerPolicy: 'no-referrer', headers: { Accept: '*/*' } });
}

/* Adresse d’une page publique → métadonnées (ou null si aucun lecteur ne répond). */
export async function fetchPageMetadata(input, { signal } = {}) {
  const parsed = parseLink(input);
  if (!parsed) return null;
  const raw = String(input).trim();
  const relay = relayBase();
  if (relay) {
    try {
      const res = await get(`${relay}/api/meta?url=${encodeURIComponent(raw)}`, signal);
      const data = res.ok ? JSON.parse(await readResponseTextLimited(res, MAX_JSON_BYTES)) : null;
      return data && !data.error ? data : null;
    } catch { return null; }
  }
  for (const reader of READERS) {
    if (signal?.aborted) return null;
    try {
      const res = await get(reader.url(raw), signal);
      if (!res.ok) continue;
      if (reader.kind === 'html') {
        const html = await readResponseTextLimited(res, MAX_HTML_BYTES);
        if (!/<(?:html|head|body|meta|title)\b/i.test(html)) continue;
        const meta = parsePageMetadata(html, raw);
        if (meta.title === 'Sans titre' && !meta.cover && !meta.creator && !meta.description) continue;
        return meta;
      }
      const json = await readResponseTextLimited(res, MAX_JSON_BYTES).then((body) => JSON.parse(body)).catch(() => null);
      if (!json || json.status !== 'success' || !json.data) continue;
      return fromMicrolink(json.data, raw);
    } catch { /* lecteur suivant */ }
  }
  return null;
}
