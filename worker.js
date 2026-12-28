// Relais de métadonnées (Cloudflare Worker) : GET /api/meta?url=…
// Ne lit que des plateformes connues, et ne renvoie que des métadonnées, jamais la page.
import { parsePageMetadata } from './assets/js/core/page-meta.js';
import { parseLink, safeUrl } from './assets/js/core/links.js';

const SITE = 'https://ja3kies.github.io';
const MAX_BYTES = 800000;
const BLOGS = /\.(wordpress|blogspot)\.com$/;

export function allowedTarget(raw) {
  const found = parseLink(raw);
  if (!found) return null;
  const u = new URL(found.url);
  if (u.username || u.password || u.port) return null;
  return found.platform !== 'web' || BLOGS.test(u.hostname) ? u : null;
}

async function readPage(target, fetcher) {
  let url = target;
  for (let hop = 0; hop < 5; hop++) {
    const res = await fetcher(url.href, { redirect: 'manual', signal: AbortSignal.timeout(8000),
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; OobegaBot/1.0; +https://ja3kies.github.io/CC-Swiper/)', Accept: 'text/html' } });
    if (res.status >= 300 && res.status < 400) {
      // Chaque redirection est revérifiée avec la même liste.
      url = allowedTarget(new URL(res.headers.get('location') || '', url).href);
      if (!url) return null;
      continue;
    }
    if (!res.ok || !/html/i.test(res.headers.get('content-type') || '') || !res.body) return null;
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let html = '', size = 0;
    while (size < MAX_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      html += decoder.decode(value, { stream: true });
    }
    reader.cancel().catch(() => {});
    return { html, url: url.href };
  }
  return null;
}

export async function describe(target, fetcher = fetch) {
  const page = await readPage(target, fetcher);
  if (!page) return null;
  const meta = parsePageMetadata(page.html, page.url);
  if (parseLink(page.url)?.platform !== 'pinterest') return meta;
  // Une épingle : on suit le lien vers la page du CC, une seule fois.
  const json = page.html.match(/"link"\s*:\s*("https?:(?:[^"\\]|\\.){0,2000}")/);
  let linked = meta.sourceUrl;
  if (!linked && json) { try { linked = JSON.parse(json[1]); } catch { /* pas de lien */ } }
  const next = linked && allowedTarget(linked);
  if (!next || parseLink(next.href).platform === 'pinterest') return { ...meta, creator: '', sourceUrl: safeUrl(linked) };
  const cc = await readPage(next, fetcher).catch(() => null);
  const found = cc ? parsePageMetadata(cc.html, cc.url) : null;
  return found
    ? { ...found, url: meta.url, title: found.title === 'Sans titre' ? meta.title : found.title, cover: found.cover || meta.cover, sourceUrl: next.href }
    : { ...meta, creator: '', sourceUrl: next.href };
}

export default {
  async fetch(request, env = {}) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/meta') return new Response('Introuvable', { status: 404 });
    const origin = request.headers.get('Origin') || '';
    const allowed = origin === SITE || origin === url.origin || request.headers.get('Sec-Fetch-Site') === 'same-origin';
    const headers = { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=3600', Vary: 'Origin' };
    if (origin === SITE) headers['Access-Control-Allow-Origin'] = origin;
    const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers });
    if (request.method !== 'GET' || !allowed) return reply({ error: 'refusé' }, 403);
    const ip = request.headers.get('CF-Connecting-IP') || 'inconnu';
    if (env.LIMIT && !(await env.LIMIT.limit({ key: ip })).success) return reply({ error: 'trop de demandes' }, 429);
    const target = allowedTarget(url.searchParams.get('url') || '');
    if (!target) return reply({ error: 'adresse refusée' }, 400);
    const meta = await describe(target).catch(() => null);
    return reply(meta || { error: 'page illisible' });
  },
};
