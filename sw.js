// Réseau d’abord, cache en secours hors ligne. Seuls les fichiers du site sont mis en cache :
// jamais les réponses des plateformes (CurseForge l’interdit, et elles sont personnelles).
// Exception : une adresse d’asset avec ?v=empreinte (morceaux du catalogue) ou une image d’aperçu
// au nom empreinté ne change jamais de contenu → cache d’abord.
const CACHE = 'oobega-v230123553784188';
const ASSETS_DIR = new URL('./assets/', self.registration.scope).pathname;
const ASSETS = ['./', './index.html', './confidentialite.html', './signaler.html', './manifest.webmanifest', './assets/styles.css', './assets/app.js', './assets/icon.svg', './assets/signaler.js', './assets/catalogue-manifest.json',
   './assets/fonts/dmsans.woff', './assets/fonts/poppins.woff', './assets/brand/oobega-icon-192.png', './assets/brand/oobega-mark.svg', './assets/preview-index.ndjson', './assets/preview-cache.json', './assets/creator-pages.json',
  ...['bookmark', 'error', 'filter', 'refresh', 'searching', 'settings', 'success', 'upload'].map((n) => `./assets/brand/emotes/emote-${n}.svg`),
  ...['coffre', 'kind', 'sites', 'secrets', 'outfit', 'dbpf', 'db', 'files', 'library', 'links', 'ndjson', 'page-meta', 'zip'].map((n) => `./assets/js/core/${n}.js`),
  ...['curseforge', 'http', 'nexus', 'raindrop'].map((n) => `./assets/js/connectors/${n}.js`),
  ...['cabine', 'cart', 'suggest', 'coffre', 'card', 'connections', 'detail', 'creator', 'dom', 'mods', 'remote', 'state', 'views'].map((n) => `./assets/js/ui/${n}.js`)];

// Adresse versionnée : un fichier sous ./assets/ avec ?v=…, ou une image d’aperçu (nom = empreinte).
const versioned = (url) => url.pathname.startsWith(ASSETS_DIR) && url.searchParams.has('v');
const previewAsset = (url) => url.pathname.startsWith(`${ASSETS_DIR}previews/`);

self.addEventListener('install', (e) => e.waitUntil(// Les listes viennent du manifeste et du cache des aperçus.
  Promise.all([
    fetch('./assets/catalogue-manifest.json', { cache: 'no-store' }).then((r) => r.json()),
    fetch('./assets/preview-cache.json', { cache: 'no-store' }).then((r) => r.json()).catch(() => ({})),
  ]).then(([m, previews]) => caches.open(CACHE).then((c) => c.addAll([...ASSETS,
    ...Object.values(previews || {}).filter((rel) => typeof rel === 'string').map((rel) => `./${rel}`),
    ...m.files.map((file) => `${file}?v=${m.sha256}`)]))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => /^(oobega|cc-vault)-/.test(k) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const url = new URL(e.request.url);
  const cacheFirst = versioned(url) || previewAsset(url);
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (cacheFirst) {
      const cached = await cache.match(e.request);
      if (cached) return cached;
    }
    try {
      const fresh = await fetch(e.request);
      if (fresh.ok) await cache.put(e.request, fresh.clone());
      return fresh;
    } catch (error) {
      // Jamais de repli sans ?v= pour une adresse versionnée : un ancien morceau ne va pas avec le nouveau manifeste.
      const cached = await cache.match(e.request, { ignoreSearch: !cacheFirst });
      if (cached) return cached;
      throw error;
    }
  })());
});
