// Règles du service worker : cache d’abord pour les adresses versionnées (?v=), réseau d’abord sinon.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SCOPE = 'https://ja3kies.github.io/Oobega/';
const CHUNK = `${SCOPE}assets/catalogue-01.ndjson`;
const CACHE_NAME = readFileSync(new URL('../sw.js', import.meta.url), 'utf8').match(/const CACHE = '([^']+)'/)[1];

/* Charge sw.js dans un bac à sable : caches et fetch sont des faux. */
function loadSw({ fetchImpl = async () => { throw new Error('hors ligne'); }, entries = [] } = {}) {
  const handlers = {};
  const store = new Map(entries);
  const calls = { fetch: [], init: [], put: [], req: [] };
  const stats = { skipWaiting: 0, claimed: 0 };
  const cache = {
    async addAll() {},
    async put(req, res) {
      const url = typeof req === 'string' ? new URL(req, SCOPE).href : req.url;
      calls.put.push(url);
      store.set(url, res);
    },
    async match(req, opts = {}) {
      const url = typeof req === 'string' ? new URL(req, SCOPE).href : req.url;
      if (store.has(url)) return store.get(url).clone();
      if (opts.ignoreSearch) {
        const base = url.split('?')[0];
        for (const [key, value] of store) if (key.split('?')[0] === base) return value.clone();
      }
      return undefined;
    },
  };
  const context = {
    URL, Request, Response, console: { warn() {}, error: console.error, log: console.log },
    location: { origin: 'https://ja3kies.github.io' },
    caches: { async open() { return cache; }, async keys() { return [CACHE_NAME]; }, async delete() { return true; } },
    fetch: async (req, init) => {
      const url = typeof req === 'string' ? req : req.url;
      calls.fetch.push(url);
      calls.init.push(init);
      calls.req.push(req);
      return fetchImpl(url, init, req);
    },
    self: {
      registration: { scope: SCOPE },
      addEventListener: (type, fn) => { handlers[type] = fn; },
      skipWaiting: async () => { stats.skipWaiting++; },
      clients: { claim: async () => { stats.claimed++; } },
    },
  };
  vm.runInNewContext(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), context);
  async function request(url, method = 'GET', mode) {
    let responded = null;
    const event = { request: { url, method, mode }, respondWith(promise) { responded = promise; } };
    handlers.fetch(event);
    return responded ? await responded : null;
  }
  async function install() {
    let done = null;
    handlers.install({ waitUntil: (promise) => { done = promise; } });
    await done;
  }
  return { request, calls, store, install, stats };
}

test('sw : adresse versionnée déjà en cache → servie sans réseau', async () => {
  const url = `${CHUNK}?v=abc123`;
  const sw = loadSw({ entries: [[url, new Response('ancien morceau')]], fetchImpl: async () => new Response('réseau') });
  const res = await sw.request(url);
  assert.equal(await res.text(), 'ancien morceau');
  assert.deepEqual(sw.calls.fetch, []);
});

test('sw : adresse versionnée absente du cache → un appel réseau, puis rangée', async () => {
  const url = `${CHUNK}?v=abc123`;
  const sw = loadSw({ fetchImpl: async () => new Response('frais') });
  const res = await sw.request(url);
  assert.equal(await res.text(), 'frais');
  assert.deepEqual(sw.calls.fetch, [url]);
  assert.deepEqual(sw.calls.put, [url]);
  assert.equal(await sw.store.get(url).clone().text(), 'frais');
});

test('sw : fichier sans ?v= → réseau d’abord, même s’il est en cache', async () => {
  const url = `${SCOPE}assets/preview-index.ndjson`;
  const sw = loadSw({ entries: [[url, new Response('vieux')]], fetchImpl: async () => new Response('neuf') });
  const res = await sw.request(url);
  assert.equal(await res.text(), 'neuf');
  assert.deepEqual(sw.calls.fetch, [url]);
});

test('sw : fichier sans ?v= → réseau sans cache HTTP (cache: no-cache)', async () => {
  const url = `${SCOPE}assets/app.js`;
  const sw = loadSw({ entries: [[url, new Response('vieux')]], fetchImpl: async () => new Response('neuf') });
  const res = await sw.request(url);
  assert.equal(await res.text(), 'neuf');
  assert.equal(sw.calls.init.length, 1);
  assert.equal(sw.calls.init[0]?.cache, 'no-cache');
});

test('sw : navigation → requête sans cache HTTP (GitHub Pages répond max-age=600)', async () => {
  const url = `${SCOPE}`;
  const sw = loadSw({ fetchImpl: async () => new Response('neuf') });
  const res = await sw.request(url, 'GET', 'navigate');
  assert.equal(await res.text(), 'neuf');
  assert.equal(sw.calls.req[0].cache, 'no-cache');
});

test('sw : adresse versionnée → pas de nouvelle requête sans cache', async () => {
  const url = `${CHUNK}?v=abc123`;
  const sw = loadSw({ fetchImpl: async () => new Response('frais') });
  await sw.request(url);
  assert.equal(sw.calls.init[0], undefined);
});

test('sw : hors ligne, fichier sans ?v= → copie en cache', async () => {
  const url = `${SCOPE}assets/preview-index.ndjson`;
  const sw = loadSw({ entries: [[url, new Response('vieux')]] });
  const res = await sw.request(url);
  assert.equal(await res.text(), 'vieux');
});

test('sw : hors ligne, adresse versionnée absente → erreur, jamais un ancien morceau', async () => {
  const sw = loadSw({ entries: [[`${CHUNK}?v=old`, new Response('ancien')]] });
  await assert.rejects(() => sw.request(`${CHUNK}?v=new`));
});

test('sw : hors ligne, adresse versionnée en cache → servie', async () => {
  const url = `${CHUNK}?v=abc123`;
  const sw = loadSw({ entries: [[url, new Response('morceau')]] });
  assert.equal(await (await sw.request(url)).text(), 'morceau');
});

test('sw : ?v= hors de assets/ reste en réseau d’abord', async () => {
  const url = `${SCOPE}index.html?v=1`;
  const sw = loadSw({ entries: [[url, new Response('vieux')]], fetchImpl: async () => new Response('neuf') });
  const res = await sw.request(url);
  assert.equal(await res.text(), 'neuf');
  assert.deepEqual(sw.calls.fetch, [url]);
});

test('sw : autre origine et requêtes non GET ne sont pas touchées', async () => {
  const sw = loadSw();
  assert.equal(await sw.request('https://img.example/a.jpg?v=1'), null);
  assert.equal(await sw.request(`${CHUNK}?v=abc123`, 'POST'), null);
  const api = `${new URL('/', SCOPE).href}api/meta?url=https%3A%2F%2Fpatreon.com%2Fandirz`;
  assert.equal(await sw.request(api), null);
  assert.deepEqual(sw.calls.fetch, []);
  assert.deepEqual(sw.calls.put, []);
  const failed = await sw.request(`${SCOPE}assets/styles.css`).catch((e) => e.message);
  assert.match(failed, /hors ligne/);
});

test('sw : installation robuste — un fichier en échec ne bloque pas la mise à jour', async () => {
  const failing = `${SCOPE}assets/fonts/dm-sans-latin.woff2`;
  const fetchImpl = async (url) => {
    if (url.endsWith('catalogue-manifest.json')) {
      return new Response(JSON.stringify({ files: ['assets/catalogue-01.ndjson'], sha256: 'abc' }), { headers: { 'Content-Type': 'application/json' } });
    }
    if (url === failing) return new Response('absent', { status: 404 });
    return new Response('ok');
  };
  const sw = loadSw({ fetchImpl });
  await sw.install();
  assert.equal(sw.stats.skipWaiting, 1);
  assert.ok(sw.calls.put.includes(`${SCOPE}assets/app.js`), 'app.js absent du cache');
  assert.ok(sw.calls.put.includes(`${SCOPE}index.html`), 'index.html absent du cache');
  assert.ok(sw.calls.put.includes(`${SCOPE}assets/fonts/bricolage-grotesque-latin.woff2`), 'police restante absente du cache');
  assert.equal(sw.calls.put.includes(failing), false, 'fichier en échec rangé en cache');
  assert.ok(sw.calls.put.some((u) => u.includes('catalogue-01.ndjson?v=abc')), 'morceau versionné absent');
  const manifestIndex = sw.calls.fetch.findIndex((u) => u.endsWith('catalogue-manifest.json'));
  assert.equal(sw.calls.init[manifestIndex]?.cache, 'no-store');
  const chunkIndex = sw.calls.fetch.findIndex((u) => u.includes('catalogue-01.ndjson?v=abc'));
  assert.equal(sw.calls.init[chunkIndex]?.cache, 'no-store');
  const assetIndex = sw.calls.fetch.indexOf(`${SCOPE}assets/app.js`);
  assert.equal(sw.calls.init[assetIndex]?.cache, 'no-cache');
});
