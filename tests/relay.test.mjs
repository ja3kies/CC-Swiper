import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { allowedTarget, describe } from '../worker.js';
import { entryFromBookmark, applyMeta, mergeEntry, needsMeta } from '../assets/js/core/links.js';

const page = (body) => new Response(`<html><head>${body}</head></html>`, { headers: { 'content-type': 'text/html' } });
const allowLimit = { limit: async () => ({ success: true }) };
const call = (url, headers = { Origin: 'https://ja3kies.github.io' }, env = { LIMIT: allowLimit }) =>
  worker.fetch(new Request(`https://oobega.example.workers.dev/api/meta?url=${encodeURIComponent(url)}`, { headers }), env);

const eventCall = (body, headers = { Origin: 'https://ja3kies.github.io' }, env = { LIMIT: allowLimit }) =>
  worker.fetch(new Request('https://oobega.example.workers.dev/api/event', { method: 'POST', headers, body }), env);

class FakeAnalytics {
  constructor() { this.points = []; this.fail = false; }
  writeDataPoint(point) { if (this.fail) throw new Error('quota'); this.points.push(point); }
}

test('compteur d’audience : accepte seulement les événements et pages de la liste, sans IP ni contenu', async () => {
  const analytics = new FakeAnalytics();
  const res = await eventCall(JSON.stringify({ e: 'page_view', r: 'boutique' }), undefined, { LIMIT: allowLimit, ANALYTICS: analytics });
  assert.equal(res.status, 204);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.deepEqual(analytics.points, [{ blobs: ['page_view', 'boutique', 'autre'], indexes: [new Date().toISOString().slice(0, 10)], doubles: [] }]);
  // La langue affichée est gardée si elle est connue, sinon « autre » ; le reste du corps ne change pas.
  assert.equal((await eventCall(JSON.stringify({ e: 'page_view', r: 'boutique', l: 'ru' }), undefined, { LIMIT: allowLimit, ANALYTICS: analytics })).status, 204);
  assert.equal((await eventCall(JSON.stringify({ e: 'page_view', r: 'boutique', l: 'de' }), undefined, { LIMIT: allowLimit, ANALYTICS: analytics })).status, 204);
  assert.deepEqual(analytics.points.slice(1).map((p) => p.blobs), [['page_view', 'boutique', 'ru'], ['page_view', 'boutique', 'autre']]);
  for (const bad of [{ e: 'inconnu', r: 'boutique' }, { e: 'page_view', r: 'item/123' }, { e: 'page_view' }, { e: 1, r: 2 }]) {
    const response = await eventCall(JSON.stringify(bad), undefined, { LIMIT: allowLimit, ANALYTICS: analytics });
    assert.equal(response.status, 400, JSON.stringify(bad));
  }
  assert.equal((await eventCall('pas du json', undefined, { LIMIT: allowLimit, ANALYTICS: analytics })).status, 400);
  assert.equal((await eventCall('x'.repeat(3000), { Origin: 'https://ja3kies.github.io', 'Content-Length': '3000' }, { LIMIT: allowLimit, ANALYTICS: analytics })).status, 413);
  assert.equal((await eventCall(JSON.stringify({ e: 'page_view', r: 'vault' }), { Origin: 'https://evil.example' }, { LIMIT: allowLimit, ANALYTICS: analytics })).status, 403);
  assert.equal((await eventCall('{}', { Origin: 'https://ja3kies.github.io' }, { LIMIT: { limit: async () => ({ success: false }) } })).status, 429);
  assert.equal(analytics.points.length, 3);
});

test('compteur d’audience : méthode stricte, liaison absente ou en panne ne cassent jamais la page', async () => {
  const get = await worker.fetch(new Request('https://oobega.example.workers.dev/api/event', { headers: { Origin: 'https://ja3kies.github.io' } }), {});
  assert.equal(get.status, 405);
  assert.equal(get.headers.get('allow'), 'POST');
  assert.equal((await eventCall(JSON.stringify({ e: 'error', r: 'autre' }), undefined, { LIMIT: allowLimit })).status, 204);
  const broken = new FakeAnalytics(); broken.fail = true;
  assert.equal((await eventCall(JSON.stringify({ e: 'error', r: 'autre' }), undefined, { LIMIT: allowLimit, ANALYTICS: broken })).status, 204);
});

test('relais et compteur échouent fermé quand le compteur LIMIT manque', async () => {
  const meta = await call('https://patreon.com/andirz', undefined, {});
  assert.equal(meta.status, 503);
  assert.equal(meta.headers.get('cache-control'), 'no-store');
  assert.equal(meta.headers.get('retry-after'), '60');
  const event = await eventCall(JSON.stringify({ e: 'page_view', r: 'boutique' }), undefined, {});
  assert.equal(event.status, 503);
});

test('relais : statuts honnêtes, en-têtes de diagnostic et journal sans adresse complète', async () => {
  const failing = async () => new Response('blocked', { status: 403, headers: { 'content-type': 'text/html' } });
  assert.equal(await describe(allowedTarget('https://patreon.com/andirz'), failing), null);
  const original = globalThis.fetch;
  const logs = [];
  const originalWarn = console.warn;
  console.warn = (...args) => logs.push(args.join(' '));
  globalThis.fetch = failing;
  try {
    const res = await call('https://www.patreon.com/posts/robe-123');
    assert.equal(res.status, 502);
    assert.deepEqual(await res.json(), { error: 'page illisible' });
    assert.match(res.headers.get('server-timing') || '', /^relay;dur=\d+$/);
    assert.equal((await call(`https://patreon.com/${'a'.repeat(2100)}`)).status, 400);
    const limited = await call('https://patreon.com/andirz', undefined, { LIMIT: { limit: async () => ({ success: false }) } });
    assert.equal(limited.status, 429);
    assert.equal(limited.headers.get('retry-after'), '60');
    const wrongMethod = await worker.fetch(new Request('https://oobega.example.workers.dev/api/meta?url=https%3A%2F%2Fpatreon.com%2Fandirz', { method: 'POST', headers: { Origin: 'https://ja3kies.github.io' } }));
    assert.equal(wrongMethod.status, 405);
  } finally { globalThis.fetch = original; console.warn = originalWarn; }
  assert.ok(logs.some((line) => line.includes('relay_unreadable') && line.includes('patreon.com')));
  assert.ok(logs.every((line) => !line.includes('robe-123')), 'adresse complète journalisée');
});

test('relais : un seul délai borne toutes les lectures (redirections et seconde page)', async () => {
  let seenSignal = null;
  const hanging = (url, init) => new Promise((resolve, reject) => {
    seenSignal = init.signal;
    init.signal.addEventListener('abort', () => reject(init.signal.reason || new Error('abort')));
  });
  await assert.rejects(() => describe(allowedTarget('https://patreon.com/andirz'), hanging, { budgetMs: 15 }));
  assert.equal(seenSignal.aborted, true);
});

test('le relais refuse les adresses hors liste et les autres sites appelants', async () => {
  for (const bad of ['https://127.0.0.1/', 'https://localhost/', 'https://evil.example/', 'file:///etc/passwd', 'https://u:p@patreon.com/']) {
    assert.equal(allowedTarget(bad), null, bad);
  }
  assert.ok(allowedTarget('https://www.patreon.com/posts/robe-123'));
  assert.ok(allowedTarget('https://sunberrysims.com/'));
  assert.ok(allowedTarget('https://www.platinumluxesims.co.uk/'));
  assert.equal((await call('https://patreon.com/andirz', { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await call('https://evil.example/')).status, 400);
  assert.equal((await call('https://patreon.com/andirz', undefined, { LIMIT: { limit: async () => ({ success: false }) } })).status, 429);
});

test('une redirection vers une adresse hors liste est abandonnée', async () => {
  const fetcher = async () => new Response(null, { status: 302, headers: { location: 'https://127.0.0.1/' } });
  assert.equal(await describe(allowedTarget('https://patreon.com/andirz'), fetcher), null);
});

test('une épingle mène à la page du CC', async () => {
  const fetcher = async (url) => url.includes('pinterest')
    ? page('<meta property="og:title" content="Jolie robe"><meta property="og:see_also" content="https://www.patreon.com/posts/lace-dress-99">')
    : page('<meta property="og:title" content="Lace Dress by Andirz"><meta property="og:image" content="https://img.example/a.jpg">');
  const meta = await describe(allowedTarget('https://www.pinterest.com/pin/1/'), fetcher);
  assert.equal(meta.title, 'Lace Dress');
  assert.equal(meta.creator, 'Andirz');
  assert.equal(meta.sourceUrl, 'https://patreon.com/posts/lace-dress-99');
});

test('un favori importé est complété, et une nouvelle synchronisation ne l’efface pas', () => {
  const link = 'https://www.pinterest.com/pin/1/';
  const bare = entryFromBookmark({ link, title: 'Pin', raindropId: 1 });
  assert.ok(needsMeta(bare));
  const full = applyMeta(bare, { title: 'Lace Dress', creator: 'Andirz', cover: 'https://img.example/a.jpg', sourceUrl: 'https://patreon.com/posts/lace-dress-99' });
  assert.equal(full.title, 'Lace Dress');
  assert.equal(full.creator, 'Andirz');
  assert.equal(full.kind, 'cc');
  assert.equal(needsMeta(full), false);
  const again = mergeEntry(full, entryFromBookmark({ link, title: 'Pin', raindropId: 1 }));
  assert.equal(again.title, 'Lace Dress');
  assert.equal(again.creator, 'Andirz');
});

test('la page d’un créateur sert à tous ses CC sans page, et la recherche coupe les mots collés', async () => {
  const { buildLibrary, query } = await import('../assets/js/core/library.js');
  const catalog = [{ id: 'a', title: 'ElviraDress2', creator: 'Zed', links: [] }, { id: 'b', title: 'Hat', creator: 'Zed', links: [] }];
  const items = [...buildLibrary({ catalog, creatorPages: new Map([['Zed', ['https://zed.tumblr.com/']]]) }).values()];
  assert.ok(items.every((i) => i.creatorSource?.search && !i.source));
  assert.equal(query(items, { q: 'robe' }).length, 1);
  assert.equal(query(items, { q: 'elviradress' }).length, 1);
});
