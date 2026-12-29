// Réseau d’abord, cache en secours hors ligne. Seuls les fichiers du site sont mis en cache :
// jamais les réponses des plateformes (CurseForge l’interdit, et elles sont personnelles).
const CACHE = 'oobega-v123741776469076';
const ASSETS = ['./', './index.html', './confidentialite.html', './signaler.html', './manifest.webmanifest', './assets/styles.css', './assets/app.js', './assets/icon.svg', './assets/signaler.js', './assets/catalogue-manifest.json',
   './assets/fonts/dmsans.woff', './assets/fonts/poppins.woff', './assets/brand/oobega-icon-192.png', './assets/brand/oobega-mark.svg', './assets/preview-index.ndjson', './assets/preview-cache.json', './assets/creator-pages.json',
  ...['bookmark', 'error', 'filter', 'refresh', 'searching', 'settings', 'success', 'upload'].map((n) => `./assets/brand/emotes/emote-${n}.svg`),
  ...['coffre', 'kind', 'sites', 'secrets', 'outfit', 'dbpf', 'db', 'files', 'library', 'links', 'ndjson', 'page-meta', 'zip'].map((n) => `./assets/js/core/${n}.js`),
  ...['curseforge', 'http', 'nexus', 'raindrop'].map((n) => `./assets/js/connectors/${n}.js`),
  ...['cabine', 'cart', 'suggest', 'coffre', 'card', 'connections', 'detail', 'creator', 'dom', 'mods', 'remote', 'state', 'views'].map((n) => `./assets/js/ui/${n}.js`)];

self.addEventListener('install', (e) => e.waitUntil(// La liste des morceaux du catalogue vient du manifeste.
  fetch('./assets/catalogue-manifest.json', { cache: 'no-store' }).then((r) => r.json())
    .then((m) => caches.open(CACHE).then((c) => c.addAll([...ASSETS, ...m.files.map((file) => `${file}?v=${m.sha256}`)]))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => /^(oobega|cc-vault)-/.test(k) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(e.request);
      if (fresh.ok) await cache.put(e.request, fresh.clone());
      return fresh;
    } catch (error) {
      const cached = await cache.match(e.request, { ignoreSearch: true });
      if (cached) return cached;
      throw error;
    }
  })());
});
