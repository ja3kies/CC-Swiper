import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';

const read = (p) => readFileSync(p, 'utf-8');

for (const file of ['index.html', 'confidentialite.html', 'signaler.html']) {
  test(`HTML pr?sent: ${file}`, () => assert.equal(existsSync(file), true));
}
for (const file of ['confidentialite.html', 'signaler.html']) {
  test(`HTML structure: ${file}`, () => {
    const h = read(file).toLowerCase();
    assert.ok(h.includes('<!doctype html>'));
    assert.ok(h.includes('lang="fr"'));
    assert.ok(h.includes('charset="utf-8"'));
  });
}

test('manifest.webmanifest JSON valide', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(typeof m.name, 'string');
  assert.equal(typeof m.short_name, 'string');
  assert.equal(typeof m.start_url, 'string');
  assert.equal(typeof m.display, 'string');
  assert.ok(Array.isArray(m.icons) && m.icons.length > 0);
});

for (const field of ['name', 'short_name', 'start_url', 'display', 'background_color', 'theme_color']) {
  test(`manifest.webmanifest champ: ${field}`, () => {
    const m = JSON.parse(read('manifest.webmanifest'));
    assert.equal(typeof m[field], 'string');
    assert.ok(m[field].length > 0);
  });
}

test('manifest.webmanifest : partage natif (share target) déclaré dans le champ de l’application', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  const st = m.share_target;
  assert.ok(st, 'share_target absent');
  assert.equal(st.method, 'GET');
  assert.equal(st.enctype, 'application/x-www-form-urlencoded');
  assert.equal(st.params.url, 'url');
  assert.equal(st.params.text, 'text');
  assert.equal(st.params.title, 'title');
  const base = 'https://ja3kies.github.io/CC-Swiper/';
  const action = new URL(st.action, base);
  assert.ok(action.href.startsWith(base), `action hors du site : ${action.href}`);
});

test('partage : les modules du partage sont mis en cache par le service worker', () => {
  const sw = read('sw.js');
  assert.ok(/'mod-inventory', 'share'/.test(sw), 'core/share.js absent du cache');
  assert.ok(/'remote', 'share', 'state'/.test(sw), 'ui/share.js absent du cache');
});

test('preview-index.ndjson lignes JSON valides', () => {
  const lines = read('assets/preview-index.ndjson').split('\n').filter((l) => l.trim());
  assert.ok(lines.length > 0);
  for (const line of lines) {
    const obj = JSON.parse(line);
    assert.equal(typeof obj, 'object');
  }
});

for (const [file, needle] of [
  ['robots.txt', 'User-agent:'],
  ['sitemap.xml', '<urlset'],
  ['.nojekyll', ''],
  ['_headers', 'Content-Security-Policy'],
]) {
  test(`fichier d?ploiement: ${file}`, () => {
    assert.equal(existsSync(file), true);
    if (needle) assert.ok(read(file).includes(needle));
  });
}

const css = read('assets/styles.css');
for (const selector of [
  '.masthead',
  '.main-nav',
  '.card',
  '.creator-cell',
  'dialog',
  '.small-dialog',
  '.btn',
  '.sheet',
  '.toast',
  '.discover-hero',
  '.nav-menu',
  '.search',
  '.loge-item',
  '.cart-open',
]) {
  test(`CSS s?lecteur pr?sent: ${selector}`, () => {
    assert.ok(css.includes(selector));
  });
}

test('styles.css: focus-visible d?fini', () => {
  assert.ok(css.includes(':focus-visible'));
});

test('styles.css: prefers-reduced-motion d?fini', () => {
  assert.match(css, /prefers-reduced-motion/);
});

test('index.html: aucun onclick inline', () => {
  const html = read('index.html');
  assert.equal(/\son\w+\s*=/.test(html), false);
});

test('index.html: images avec width/height ou alt', () => {
  const imgs = [...read('index.html').matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  assert.ok(imgs.length > 0);
  for (const img of imgs) {
    assert.ok(/alt=/.test(img), img);
  }
});

test('worker.js parseable', () => {
  // syntax test already covers js files; worker is at root
  const w = read('worker.js');
  assert.ok(w.includes('export default'));
});

// Avant un lancement sur un vrai domaine : une seule adresse, partout la même.
test('domaine : site.config.json donne l’adresse de tous les fichiers', () => {
  const { url } = JSON.parse(read('site.config.json'));
  assert.match(url, /^https:\/\/[^/]+\/.+\/$/);
  const origin = new URL(url).origin;
  assert.ok(read('index.html').includes(`<link rel="canonical" href="${url}">`), 'canonical');
  assert.ok(read('index.html').includes(`<meta property="og:url" content="${url}">`), 'og:url');
  assert.ok(read('index.html').includes(`<meta property="og:image" content="${url}assets/brand/oobega-og.png">`), 'og:image');
  assert.ok(read('robots.txt').includes(`Sitemap: ${url}sitemap.xml`), 'robots.txt');
  assert.ok(read('sitemap.xml').includes(`<loc>${url}</loc>`), 'sitemap.xml');
  assert.ok(read('worker.js').includes(`const SITE = '${origin}';`), 'worker.js');
  assert.ok(read('extension/content.js').includes(`const APP = '${url}';`), 'extension');
});

test('relais : RELAY est vide ou une adresse workers.dev permise par la CSP', () => {
  const meta = read('assets/js/core/page-meta.js');
  const match = meta.match(/export const RELAY = '([^']*)';/);
  assert.ok(match, 'RELAY présent');
  const relay = match[1];
  if (!relay) return;
  assert.match(relay, /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.workers\.dev$/, 'adresse https sans barre finale');
  const csp = read('index.html').match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  const connect = csp.split(';').map((s) => s.trim()).find((s) => s.startsWith('connect-src'));
  assert.ok(connect, 'connect-src présent');
  assert.ok(connect.split(/\s+/).includes(new URL(relay).origin), 'CSP connect-src');
  assert.equal(connect.includes('*.workers.dev'), false, 'pas de joker workers.dev dans connect-src');
});

test('pages statiques : CSP meta stricte, sans API réseau', () => {
  for (const file of ['confidentialite.html', 'signaler.html']) {
    const csp = read(file).match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1] || '';
    assert.ok(csp.includes("default-src 'none'"), `${file}: default-src`);
    assert.ok(csp.includes("connect-src 'none'"), `${file}: connect-src`);
    assert.equal(csp.includes('workers.dev'), false, `${file}: relais inutile`);
  }
});

test('relais : le workflow déploie worker.js avec les secrets Cloudflare', () => {
  const wf = read('.github/workflows/deploy-worker.yml');
  assert.ok(wf.includes('wrangler@4.177.0 deploy'), 'wrangler deploy');
  assert.ok(wf.includes('secrets.CLOUDFLARE_API_TOKEN'), 'secret API');
  assert.ok(wf.includes('secrets.CLOUDFLARE_ACCOUNT_ID'), 'secret compte');
});

test('fumée : la CI lance le test navigateur Playwright', () => {
  const wf = read('.github/workflows/validate.yml');
  assert.ok(wf.includes('node tests/smoke.mjs'), 'test de fumée absent de validate.yml');
  assert.ok(wf.includes('install --with-deps --only-shell chromium'), 'Chromium sans tête non installé');
  // Le cache de Chromium est une action épinglée et sa clé suit la version de Playwright.
  assert.match(wf, /uses: actions\/cache@[0-9a-f]{40} # v\d/, 'cache Chromium absent ou non épinglé');
  const version = wf.match(/playwright@(\d+\.\d+\.\d+)/);
  assert.ok(version, 'version de Playwright absente');
  assert.ok(wf.includes(`path: ~/.cache/ms-playwright`), 'dossier de Chromium non mis en cache');
  assert.match(wf, new RegExp(`key: playwright-\\$\\{\\{ runner\\.os \\}\\}-chromium-shell-${version[1].replace(/\./g, '\\.')}-v\\d`), 'clé de cache non liée à la version de Playwright');
  const smoke = read('tests/smoke.mjs');
  assert.ok(smoke.includes('chromium.launch'), 'smoke.mjs ne lance pas Chromium');
});

test('mise à jour : une nouvelle version prend la main et recharge la page', () => {
  const app = read('assets/app.js');
  assert.ok(app.includes("addEventListener('controllerchange'"), 'rechargement sur controllerchange absent');
  assert.ok(app.includes('registration.update()'), 'recherche de mise à jour au retour sur l’onglet absente');
  assert.ok(app.includes("fetch('./assets/preview-cache.json', { cache: 'no-store' })"), 'preview-cache.json sans no-store');
  assert.ok(app.includes("fetch('./assets/creator-pages.json', { cache: 'no-store' })"), 'creator-pages.json sans no-store');
  const sw = read('sw.js');
  assert.ok(sw.includes("cache: 'no-cache'"), 'sw.js : réseau sans cache HTTP absent');
  assert.ok(sw.includes('Promise.allSettled'), 'sw.js : précache non résilient');
  assert.equal(sw.includes('c.addAll('), false, 'sw.js : précache tout ou rien encore présent');
});

test('actions : chaque data-action du site a un gestionnaire', () => {
  const app = read('assets/app.js');
  const start = app.indexOf('const actions = {');
  assert.ok(start > 0, 'table des actions introuvable');
  const block = app.slice(start, app.indexOf('\nasync function runRescan', start));
  const keys = new Set();
  for (const m of block.matchAll(/(?:^|[\s{,])(?:async\s+)?['"]?([a-z][a-z0-9-]*)['"]?\s*(?:\(|:)/gm)) keys.add(m[1]);
  const files = ['index.html', ...readdirSync('assets/js/ui').map((f) => `assets/js/ui/${f}`)];
  const missing = new Set();
  for (const file of files) {
    for (const m of read(file).matchAll(/data-action="([a-z][a-z0-9-]*)"/g)) if (!keys.has(m[1])) missing.add(m[1]);
  }
  assert.deepEqual([...missing], [], `data-action sans gestionnaire : ${[...missing].join(', ')}`);
});

test('aperçus : le site ne charge plus l’index des aperçus au démarrage', () => {
  assert.equal(read('assets/app.js').includes('preview-index.ndjson'), false, 'app.js charge encore preview-index.ndjson');
  assert.equal(read('sw.js').includes('preview-index.ndjson'), false, 'sw.js précache encore preview-index.ndjson');
  assert.equal(read('index.html').includes('preview-index.ndjson'), false, 'index.html précharge encore preview-index.ndjson');
});

test('index.html : chaque préchargement de données est vraiment lu par le site', () => {
  const html = read('index.html');
  const scripts = ['assets/app.js', ...readdirSync('assets/js', { recursive: true }).filter((f) => String(f).endsWith('.js')).map((f) => `assets/js/${String(f).replaceAll('\\', '/')}`)].map(read).join('\n');
  const links = [...html.matchAll(/<link\b[^>]*rel="preload"[^>]*>/g)].map((m) => m[0]);
  assert.ok(links.length > 0, 'aucun préchargement trouvé');
  for (const link of links) {
    const href = link.match(/href="\.\/([^"]+)"/)?.[1];
    assert.ok(href, `préchargement sans fichier local : ${link}`);
    const name = href.split('/').pop();
    assert.ok(scripts.includes(name), `préchargé puis jamais lu : ${href}`);
  }
});

test('site en ligne : un workflow attend le déploiement puis teste le site public', () => {
  const wf = read('.github/workflows/live-check.yml');
  assert.match(wf, /push:\s*\n\s*branches: \[main\]/, 'déclenchement sur main absent');
  assert.ok(wf.includes('scripts/check_live.py --wait'), 'attente du déploiement absente');
  assert.ok(wf.includes('git restore --source=FETCH_HEAD'), 'le dernier main n’est pas suivi');
  assert.ok(wf.includes('node tests/live.mjs'), 'test navigateur en ligne absent');
  assert.ok(wf.includes('install --with-deps --only-shell chromium'), 'Chromium sans tête non installé');
  assert.match(wf, /PLAYWRIGHT_DIR:\s*\$\{\{\s*runner\.temp\s*\}\}\/pw/, 'dossier Playwright non transmis');
  const live = read('tests/live.mjs');
  assert.ok(live.includes('chromium.launch'), 'live.mjs ne lance pas Chromium');
  assert.ok(live.includes('preview-index.ndjson'), 'live.mjs ne surveille pas l’index des aperçus');
  assert.ok(live.includes('/preload/i'), 'live.mjs ne surveille pas les avertissements de préchargement');
  assert.ok(live.includes('caches.keys()'), 'live.mjs ne vérifie pas le cache installé');
  assert.ok(live.includes('catalogue-manifest.json'), 'live.mjs ne compare pas le manifeste en ligne');
});

test('aperçus : le workflow du cache ouvre sa PR sans faire échouer le travail', () => {
  const wf = read('.github/workflows/cache-previews.yml');
  assert.ok(wf.includes('gh pr create --fill --head previews/cache || echo "::notice::'), 'échec de création de PR non toléré');
});

test('catalogue : aucun titre ni nom de fichier ne garde une entité HTML échappée', () => {
  for (const file of ['01', '02', '03', '04', '05', '06']) {
    for (const line of read(`assets/catalogue-${file}.ndjson`).split('\n')) {
      if (!line.trim()) continue;
      const record = JSON.parse(line);
      for (const field of ['title', 'filename', 'creator', 'description']) {
        const value = String(record[field] || '');
        assert.equal(/&(amp|lt|gt|quot|#\d+|#x[0-9a-f]+);/i.test(value), false, `catalogue-${file} ${record.id} ${field} : ${value}`);
      }
    }
  }
});

test('ramassage : la PR hebdomadaire range aussi les images locales', () => {
  const wf = read('.github/workflows/harvest-previews.yml');
  assert.ok(wf.includes('pillow'), 'Pillow manquant');
  assert.ok(wf.includes('python3 scripts/cache_previews.py'), 'cache_previews absent');
  assert.ok(wf.includes('cache_previews.py --check'), 'contrôle du cache absent');
  assert.ok(wf.includes('git add -A -- assets'), 'images non ajoutées au commit');
});

test('aperçus : le cache local est valide, borné et complet', () => {
  const map = JSON.parse(read('assets/preview-cache.json'));
  const entries = Object.entries(map);
  assert.ok(entries.length > 0, 'cache vide');
  let total = 0;
  for (const [url, rel] of entries) {
    assert.match(url, /^https:\/\//, url);
    assert.match(rel, /^assets\/previews\/[0-9a-f]{16}\.webp$/, rel);
    assert.equal(existsSync(rel), true, rel);
    const size = statSync(rel).size;
    assert.ok(size > 0 && size <= 400_000, `${rel} : ${size} octets`);
    total += size;
  }
  assert.ok(total <= 16_000_000, `cache trop lourd : ${total} octets`);
  const files = readdirSync('assets/previews').filter((f) => f.endsWith('.webp'));
  assert.equal(files.length, entries.length, 'fichier sans entrée ou entrée sans fichier');
});

test('aperçus : les fiches à aperçu pointent vers le cache local', () => {
  const map = JSON.parse(read('assets/preview-cache.json'));
  let checked = 0;
  for (const file of ['01', '02', '03', '04', '05', '06']) {
    for (const line of read(`assets/catalogue-${file}.ndjson`).split('\n')) {
      if (!line.trim()) continue;
      const record = JSON.parse(line);
      if (!record.previewUrl) continue;
      // Wix refuse les téléchargements des centres de données : ces images restent distantes (liste UNCACHED_HOSTS).
      if (/^https:\/\/([a-z0-9-]+\.)*static\.wixstatic\.com\//.test(record.previewUrl)) continue;
      assert.ok(map[record.previewUrl] || map[new URL(record.previewUrl).href], `aperçu sans cache : ${record.previewUrl}`);
      checked++;
    }
  }
  assert.ok(checked > 244, `aperçus attendus : ${checked}`);
});

test('mascotte : les huit émoticônes existent et sont des SVG sans script', () => {
  for (const name of ['bookmark', 'error', 'filter', 'refresh', 'searching', 'settings', 'success', 'upload']) {
    const file = `assets/brand/emotes/emote-${name}.svg`;
    assert.equal(existsSync(file), true, file);
    const svg = read(file);
    assert.ok(svg.includes('<svg xmlns="http://www.w3.org/2000/svg"'), file);
    assert.equal(/<script/i.test(svg), false, file);
  }
});

test('mascotte : plumbob et boucle tournent dans les variantes animées, sans changer le dessin', () => {
  const drawings = (svg) => [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
  for (const [name, count] of [['error', 13], ['refresh', 12]]) {
    const still = read(`assets/brand/emotes/emote-${name}.svg`);
    const file = `assets/brand/emotes/emote-${name}-spin.svg`;
    const anim = read(file);
    assert.equal(/<script/i.test(anim), false, file);
    assert.deepEqual(drawings(anim), drawings(still), `${file} : les tracés doivent rester ceux de l’original`);
    assert.ok(anim.includes('.emote-spin{animation:emote-spin'), `${file} : animation absente`);
    assert.ok(anim.includes('@keyframes emote-spin{to{transform:rotate(360deg)}}'), `${file} : rotation absente`);
    assert.equal((anim.match(/class="emote-spin"/g) || []).length, count, `${file} : nombre de groupes qui tournent`);
    assert.ok(read('sw.js').includes(file.slice(1)), `${file} absent du cache du service worker`);
  }
  // Le site montre la variante animée par <picture> et garde l’image fixe si « réduire les animations » est actif.
  const card = read('assets/js/ui/card.js');
  assert.ok(card.includes('emotePicture(name, cls, 128)'), 'card.js : emote error non animé');
  assert.ok(card.includes("emotePicture('refresh', 'refresh', 96)"), 'card.js : chargement non animé');
  for (const file of ['assets/js/ui/card.js', 'index.html', 'assets/app.js']) {
    assert.ok(read(file).includes('media="(prefers-reduced-motion: no-preference)"'), `${file} : media reduced-motion absent`);
  }
  assert.ok(read('index.html').includes('emote-refresh-spin.svg'), 'index.html : boucle animée absente');
  assert.ok(read('assets/app.js').includes('emote-error-spin.svg'), 'app.js : plumbob animé absent');
});

test('catalogue : aucun lien ne garde un paramètre de langue (?l=)', () => {
  for (const file of ['01', '02', '03', '04', '05', '06']) {
    for (const line of read(`assets/catalogue-${file}.ndjson`).split('\n')) {
      if (!line.trim()) continue;
      const record = JSON.parse(line);
      for (const l of record.links || []) {
        assert.equal(/[?&]l=/.test(l.url), false, `catalogue-${file} ${record.id} : ${l.url}`);
      }
    }
  }
});

test('ramassage : la PR range aussi la liste des noms à vérifier', () => {
  const wf = read('.github/workflows/harvest-previews.yml');
  assert.ok(wf.includes('docs/NOMS-A-VERIFIER.md'), 'docs/NOMS-A-VERIFIER.md absent du commit');
});

test('boutique : variante Rayons, repères de filtres et de cartes', () => {
  const v = read('assets/js/ui/views.js');
  const c = read('assets/js/ui/card.js');
  const css = read('assets/styles.css');
  assert.ok(v.includes('shopActive'), 'views.js : rangée des filtres actifs absente');
  assert.ok(v.includes('activeChips'), 'views.js : pastilles des filtres actifs absentes');
  assert.ok(v.includes('shop-filters'), 'views.js : colonne de filtres absente');
  assert.ok(v.includes('shopContext'), 'views.js : bandeau de résultats absent');
  assert.ok(v.includes('state-legend'), 'views.js : légende des losanges absente');
  assert.ok(c.includes('cue-dot'), 'card.js : repère cue-dot absent');
  assert.ok(c.includes('stateKey'), 'card.js : repère stateKey absent');
  for (const cls of ['.active-filters', '.shop-filters', '.state-legend', '.cue-dot']) {
    assert.ok(css.includes(cls), `styles.css : style ${cls} absent`);
  }
  for (const file of ['assets/js/ui/views.js', 'assets/js/ui/card.js', 'assets/styles.css', 'index.html']) {
    assert.equal(read(file).includes('PROTOTYPE'), false, `${file} : référence PROTOTYPE restante`);
  }
});

test('fiche CC : une action principale, des groupes et le créateur en pleine largeur', () => {
  const d = read('assets/js/ui/detail.js');
  const css = read('assets/styles.css');
  assert.ok(d.includes('class="detail-get"'), 'detail.js : bloc d’action principal absent');
  assert.ok(d.includes('pageButton(url, !main && i === 0)'), 'detail.js : première page non mise en avant');
  assert.ok(d.includes('class="detail-group"'), 'detail.js : groupes secondaires absents');
  assert.ok(d.includes('class="detail-more"'), 'detail.js : section Du même créateur absente');
  assert.ok(d.includes('class="detail-foot"'), 'detail.js : pied de fiche absent');
  assert.ok(d.includes('class="gem"'), 'detail.js : losanges d’état absents');
  for (const cls of ['.detail-get', '.detail-group', '.detail-more', '.detail-foot']) {
    assert.ok(css.includes(cls), `styles.css : style ${cls} absent`);
  }
});

test('textes : pages de retrait et de confidentialité alignées sur le site réel', () => {
  const report = read('signaler.html');
  assert.equal(report.includes('ne stocke aucune image'), false, 'signaler.html nie encore les images rangées sur le site');
  assert.ok(report.includes('assets/previews'), 'signaler.html ne cite pas les images rangées sur le site');
  const privacy = read('confidentialite.html');
  assert.ok(privacy.includes('assets/previews'), 'confidentialite.html ne cite pas les images en cache');
  assert.ok(privacy.includes('workers.dev'), 'confidentialite.html ne cite pas la copie Cloudflare');
  assert.ok(read('assets/js/ui/connections.js').includes('relais Cloudflare'), 'connections.js ne cite pas le relais');
});
