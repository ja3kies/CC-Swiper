// Réseau d’abord, cache en secours hors ligne. Seuls les fichiers du site sont mis en cache :
// jamais les réponses des plateformes (CurseForge l’interdit, et elles sont personnelles).
// Exception : une adresse d’asset avec ?v=empreinte (morceaux du catalogue) ou une image d’aperçu
// au nom empreinté ne change jamais de contenu → cache d’abord (à la demande, sans préchargement en bloc).
const CACHE = 'oobega-v167534415922027';
const ASSETS_DIR = new URL('./assets/', self.registration.scope).pathname;
const ASSETS = ['./', './index.html', './confidentialite.html', './signaler.html', './manifest.webmanifest', './assets/styles.css', './assets/theme.js', './assets/app.js', './assets/icon.svg', './assets/signaler.js', './assets/catalogue-manifest.json',
   ...['bricolage-grotesque-latin', 'bricolage-grotesque-latin-ext', 'dm-sans-latin', 'dm-sans-latin-ext', 'jetbrains-mono-latin', 'jetbrains-mono-latin-ext'].map((n) => `./assets/fonts/${n}.woff2`),
   './assets/brand/oobega-icon-192.png', './assets/brand/oobega-mark.svg', './assets/preview-cache.json', './assets/creator-pages.json',
  ...['bookmark', 'error', 'filter', 'refresh', 'searching', 'settings', 'success', 'upload'].map((n) => `./assets/brand/emotes/emote-${n}.svg`),
  './assets/brand/emotes/emote-error-spin.svg', './assets/brand/emotes/emote-refresh-spin.svg',
  './assets/search-index.json', './assets/js/lib/minisearch.js',
  ...['analytics', 'i18n', 'i18n-ko', 'i18n-ru', 'i18n-zh', 'i18n-es', 'coffre', 'discover', 'kind', 'sites', 'secrets', 'outfit', 'dbpf', 'db', 'files', 'library', 'links', 'ndjson', 'page-meta', 'zip', 'creator-canon', 'creator-kits', 'catalog-index', 'entry-enrich', 'mod-inventory', 'share'].map((n) => `./assets/js/core/${n}.js`),
  ...['curseforge', 'http', 'nexus', 'raindrop'].map((n) => `./assets/js/connectors/${n}.js`),
  ...['cabine', 'cart', 'suggest', 'header', 'coffre', 'card', 'connections', 'detail', 'creator', 'dom', 'hero-controller', 'migrations', 'mods', 'remote', 'share', 'state', 'store', 'views', 'visual-review'].map((n) => `./assets/js/ui/${n}.js`)];

// Adresse versionnée : un fichier sous ./assets/ avec ?v=…, ou une image d’aperçu (nom = empreinte).
const versioned = (url) => url.pathname.startsWith(ASSETS_DIR) && url.searchParams.has('v');
const previewAsset = (url) => url.pathname.startsWith(`${ASSETS_DIR}previews/`);

// Chaque fichier est mis en cache séparément : un fichier absent ou un accroc réseau
// ne bloque plus l’installation du nouveau service worker (l’ancien restait alors en place).
const precache = async () => {
  const manifestUrl = new URL('./assets/catalogue-manifest.json', self.registration.scope).href;
  const manifest = await fetch(manifestUrl, { cache: 'no-store' }).then((res) => {
    if (!res.ok) throw new Error(`manifeste du catalogue : ${res.status}`);
    return res.json();
  });
  const urls = [...ASSETS, ...manifest.files.map((file) => `${file}?v=${manifest.sha256}`)];
  const cache = await caches.open(CACHE);
  const results = await Promise.allSettled(urls.map(async (url) => {
    const target = new URL(url, self.registration.scope);
    const res = await fetch(target.href, { cache: versioned(target) ? 'no-store' : 'no-cache' });
    if (!res.ok) throw new Error(`${url} : ${res.status}`);
    await cache.put(target.href, res);
  }));
  const failed = results.filter((result) => result.status === 'rejected');
  if (failed.length) console.warn('Précache incomplet :', failed.map((result) => result.reason?.message || String(result.reason)));
};
self.addEventListener('install', (e) => e.waitUntil(precache().then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => /^(oobega|cc-vault)-/.test(k) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const url = new URL(e.request.url);
  // Réponses d’API (relais et compteur sur la copie workers.dev) : jamais mises en cache.
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return;
  const cacheFirst = versioned(url) || previewAsset(url);
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (cacheFirst) {
      const cached = await cache.match(e.request);
      if (cached) return cached;
    }
    try {
      // cache: 'no-cache' : GitHub Pages répond max-age=600 ; sans cela, le navigateur
      // peut servir une ancienne page ou un ancien script pendant dix minutes.
      const fresh = cacheFirst
        ? await fetch(e.request)
        : e.request.mode === 'navigate'
          ? await fetch(new Request(e.request.url, { cache: 'no-cache' }))
          : await fetch(e.request, { cache: 'no-cache' });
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
