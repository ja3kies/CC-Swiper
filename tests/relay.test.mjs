import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { allowedTarget, describe } from '../worker.js';
import { entryFromBookmark, applyMeta, mergeEntry, needsMeta } from '../assets/js/core/links.js';

const page = (body) => new Response(`<html><head>${body}</head></html>`, { headers: { 'content-type': 'text/html' } });
const call = (url, headers = { Origin: 'https://ja3kies.github.io' }, env) =>
  worker.fetch(new Request(`https://oobega.example.workers.dev/api/meta?url=${encodeURIComponent(url)}`, { headers }), env);

test('le relais refuse les adresses hors liste et les autres sites appelants', async () => {
  for (const bad of ['https://127.0.0.1/', 'https://localhost/', 'https://evil.example/', 'file:///etc/passwd', 'https://u:p@patreon.com/']) {
    assert.equal(allowedTarget(bad), null, bad);
  }
  assert.ok(allowedTarget('https://www.patreon.com/posts/robe-123'));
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
