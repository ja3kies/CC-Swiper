// Relais de métadonnées et compteurs d’audience (Cloudflare Worker).
// GET /api/meta?url=…  : lit les métadonnées d’une page publique connue, jamais la page.
// POST /api/event     : range un compteur agrégé (événement + page + langue), sans cookie ni contenu.
import { parsePageMetadata } from './assets/js/core/page-meta.js';
import { parseLink, safeUrl } from './assets/js/core/links.js';

const SITE = 'https://ja3kies.github.io';
const MAX_BYTES = 800000;
const MAX_URL_LENGTH = 2000;
const MAX_EVENT_BYTES = 2048;
const HOP_TIMEOUT_MS = 6000;
const REQUEST_BUDGET_MS = 9000;
const BLOGS = /\.(wordpress|blogspot)\.com$/;
// Domaines propres des créateurs déjà référencés dans scripts/creator-profiles.json (jamais un domaine inconnu).
const CREATOR_HOSTS = new Set(['sunberrysims.com', 'platinumluxesims.co.uk']);
const isCreatorHost = (host) => CREATOR_HOSTS.has(host.toLowerCase().replace(/^www\./, ''));
const EVENTS = new Set(['page_view', 'search', 'detail_open', 'favorite', 'error']);
const ROUTES = new Set(['decouvrir', 'boutique', 'cabine', 'createurs', 'vault', 'mods', 'connexions', 'item', 'autre']);
// Langue affichée (code à deux lettres) ; tout le reste compte comme « autre ».
const LANGS = new Set(['fr', 'en', 'es', 'ko', 'ru', 'zh']);

export function allowedTarget(raw) {
  if (typeof raw !== 'string' || !raw || raw.length > MAX_URL_LENGTH) return null;
  const found = parseLink(raw);
  if (!found) return null;
  const u = new URL(found.url);
  if (u.username || u.password || u.port) return null;
  return found.platform !== 'web' || BLOGS.test(u.hostname) || isCreatorHost(u.hostname) ? u : null;
}

/* Lecture bornée en octets : on ne dépasse jamais MAX_BYTES, même au dernier morceau. */
async function readHtml(res) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let html = '', size = 0;
  try {
    while (size < MAX_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      const room = MAX_BYTES - size;
      const chunk = value.byteLength > room ? value.subarray(0, room) : value;
      size += chunk.byteLength;
      html += decoder.decode(chunk, { stream: true });
      if (chunk.byteLength < value.byteLength) break;
    }
    html += decoder.decode();
  } finally {
    reader.cancel().catch(() => {});
  }
  return html;
}

async function readPage(target, fetcher, signal) {
  let url = target;
  for (let hop = 0; hop < 5; hop++) {
    const res = await fetcher(url.href, {
      redirect: 'manual', signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; OobegaBot/1.0; +https://ja3kies.github.io/Oobega/)', Accept: 'text/html' },
    });
    if (res.status >= 300 && res.status < 400) {
      // Chaque redirection est revérifiée avec la même liste.
      url = allowedTarget(new URL(res.headers.get('location') || '', url).href);
      if (!url) return null;
      continue;
    }
    if (!res.ok || !/html/i.test(res.headers.get('content-type') || '') || !res.body) return null;
    return { html: await readHtml(res), url: url.href };
  }
  return null;
}

/* Un seul délai pour toute la lecture (redirections et seconde page comprises). */
export async function describe(target, fetcher = fetch, { signal, budgetMs = REQUEST_BUDGET_MS } = {}) {
  // Minuteur explicite : il garde la boucle d’événements occupée pendant l’attente (Node 22 laisse filer AbortSignal.timeout).
  const timer = new AbortController();
  const deadline = setTimeout(() => timer.abort(new DOMException('délai dépassé', 'TimeoutError')), budgetMs);
  const total = signal ? AbortSignal.any([signal, timer.signal]) : timer.signal;
  try {
    const page = await readPage(target, fetcher, total);
    if (!page) return null;
    const meta = parsePageMetadata(page.html, page.url);
    if (parseLink(page.url)?.platform !== 'pinterest') return meta;
    // Une épingle : on suit le lien vers la page du CC, une seule fois.
    const json = page.html.match(/"link"\s*:\s*("https?:(?:[^"\\]|\\.){0,2000}")/);
    let linked = meta.sourceUrl;
    if (!linked && json) { try { linked = JSON.parse(json[1]); } catch { /* pas de lien */ } }
    const next = linked && allowedTarget(linked);
    if (!next || parseLink(next.href).platform === 'pinterest') return { ...meta, creator: '', sourceUrl: safeUrl(linked) };
    const cc = await readPage(next, fetcher, total).catch(() => null);
    const found = cc ? parsePageMetadata(cc.html, cc.url) : null;
    return found
      ? { ...found, url: meta.url, title: found.title === 'Sans titre' ? meta.title : found.title, cover: found.cover || meta.cover, sourceUrl: next.href }
      : { ...meta, creator: '', sourceUrl: next.href };
  } finally {
    clearTimeout(deadline);
  }
}

async function readTextLimited(request, maxBytes) {
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) return null;
  if (!request.body) return '';
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = '', size = 0;
  try {
    while (size <= maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) return null;
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    reader.releaseLock?.();
  }
}

let missingBindingLogged = false;

/* Compteur d’audience agrégé : aucun cookie, aucune adresse IP ni contenu de recherche dans la donnée. */
async function recordEvent(request, env, reply) {
  const body = await readTextLimited(request, MAX_EVENT_BYTES);
  if (body === null) return reply({ error: 'événement trop long' }, 413);
  let data;
  try { data = JSON.parse(body); } catch { return reply({ error: 'événement invalide' }, 400); }
  const event = data && typeof data.e === 'string' ? data.e : '';
  const route = data && typeof data.r === 'string' ? data.r : '';
  const lang = data && typeof data.l === 'string' && LANGS.has(data.l) ? data.l : 'autre';
  if (!EVENTS.has(event) || !ROUTES.has(route)) return reply({ error: 'événement refusé' }, 400);
  if (env.ANALYTICS && typeof env.ANALYTICS.writeDataPoint === 'function') {
    try {
      env.ANALYTICS.writeDataPoint({ blobs: [event, route, lang], indexes: [new Date().toISOString().slice(0, 10)], doubles: [] });
    } catch (error) {
      console.warn(JSON.stringify({ msg: 'analytics_write_failed', error: String(error) }));
    }
  } else if (!missingBindingLogged) {
    missingBindingLogged = true;
    console.warn(JSON.stringify({ msg: 'analytics_binding_missing' }));
  }
  return reply(null, 204);
}

export default {
  async fetch(request, env = {}) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/meta' && url.pathname !== '/api/event') {
      return new Response('Introuvable', { status: 404, headers: { 'X-Content-Type-Options': 'nosniff' } });
    }
    const origin = request.headers.get('Origin') || '';
    const allowed = origin === SITE || origin === url.origin || request.headers.get('Sec-Fetch-Site') === 'same-origin';
    const cors = origin === SITE ? { 'Access-Control-Allow-Origin': origin } : {};
    const headers = {
      'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=3600', Vary: 'Origin', ...cors,
    };
    const reply = (body, status = 200, extra = {}) => new Response(status === 204 ? null : JSON.stringify(body), {
      status, headers: { ...headers, ...(status === 429 ? { 'Retry-After': '60' } : {}), ...extra },
    });
    if (!allowed) return reply({ error: 'refusé' }, 403);
    const method = url.pathname === '/api/event' ? 'POST' : 'GET';
    if (request.method !== method) return reply({ error: 'méthode refusée' }, 405, { Allow: method });
    const ip = request.headers.get('CF-Connecting-IP') || 'inconnu';
    // Échoue fermé : sans compteur, on refuse de servir (pas de relais ni de compteur sans limite).
    if (!env.LIMIT || typeof env.LIMIT.limit !== 'function') return reply({ error: 'limite indisponible' }, 503, { 'Cache-Control': 'no-store', 'Retry-After': '60' });
    if (!(await env.LIMIT.limit({ key: ip })).success) return reply({ error: 'trop de demandes' }, 429);
    if (url.pathname === '/api/event') return recordEvent(request, env, (body, status = 200) => reply(body, status, status === 204 ? { 'Cache-Control': 'no-store' } : {}));

    const target = allowedTarget(url.searchParams.get('url') || '');
    if (!target) return reply({ error: 'adresse refusée' }, 400);
    const started = Date.now();
    const meta = await describe(target).catch((error) => {
      console.warn(JSON.stringify({ msg: 'relay_fetch_failed', host: target.hostname, error: String(error?.name || error) }));
      return null;
    });
    const ms = Date.now() - started;
    if (!meta) {
      // Seul le nom d’hôte et la durée sont journalisés : jamais l’adresse complète.
      console.warn(JSON.stringify({ msg: 'relay_unreadable', host: target.hostname, ms }));
      return reply({ error: 'page illisible' }, 502, { 'Server-Timing': `relay;dur=${ms}` });
    }
    return reply(meta, 200, { 'Server-Timing': `relay;dur=${ms}` });
  },
};
