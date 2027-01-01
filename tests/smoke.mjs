// Test de fumée navigateur : le site s’ouvre, montre le catalogue, cherche, ouvre une fiche.
// Lancement : node tests/smoke.mjs (Playwright + Chromium requis, voir .github/workflows/validate.yml).
// PLAYWRIGHT_DIR peut pointer vers un dossier qui contient node_modules/playwright.
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { stat, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.ndjson': 'application/x-ndjson',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
};
const TIMEOUT = 60_000;
const steps = [];
const step = async (name, fn) => { await fn(); steps.push(name); console.log(`ok - ${name}`); };

async function loadPlaywright() {
  try { return await import('playwright'); } catch { /* essaie le dossier fourni */ }
  const dir = process.env.PLAYWRIGHT_DIR;
  if (!dir) throw new Error('Playwright absent : installe-le (npm install playwright) ou définis PLAYWRIGHT_DIR.');
  const require = createRequire(join(dir, 'package.json'));
  return require('playwright');
}

// Serveur statique minimal, comme GitHub Pages : fichiers du dossier, sans écriture.
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    let file = normalize(join(ROOT, path));
    if (file !== ROOT.replace(new RegExp(`${sep}$`), '') && !file.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) {
      res.writeHead(403).end(); return;
    }
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
  }
});

const { chromium } = await loadPlaywright();
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'fr-FR' });
// Aucune requête externe : le test ne dépend ni du réseau ni des sites des créateurs.
await context.route('**/*', (route) => (route.request().url().startsWith(origin) ? route.continue() : route.abort()));
const page = await context.newPage();
const problems = [];
page.on('pageerror', (error) => problems.push(`erreur de page : ${error.message}`));
page.on('console', (msg) => {
  if (msg.type() !== 'error') return;
  const url = msg.location().url || '';
  // Les images distantes coupées par le test ne comptent pas ; ce qui vient du site, oui.
  if (url && !url.startsWith(origin)) return;
  problems.push(`console : ${msg.text()} (${url || 'page'})`);
});
page.on('requestfailed', (req) => { if (req.url().startsWith(origin)) problems.push(`requête locale échouée : ${req.url()}`); });

let failed = false;
try {
  await step('accueil : le catalogue s’affiche', async () => {
    await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT });
    await page.waitForSelector('.card', { timeout: TIMEOUT });
    const cards = await page.locator('.card').count();
    assert.ok(cards > 0, 'aucune carte');
    assert.equal(await page.locator('.boot-sk').count(), 0, 'le squelette de démarrage reste affiché');
  });

  await step('aperçu local chargé dans la vitrine', async () => {
    await page.waitForFunction(() => [...document.querySelectorAll('.loge-item img')]
      .some((img) => img.src.includes('/assets/previews/') && img.complete && img.naturalWidth > 0), null, { timeout: TIMEOUT });
  });

  await step('tendance : le CTA ouvre la boutique avec le filtre actif', async () => {
    const trend = page.locator('.discover .shelf a[href="#/boutique?trend=1"]');
    await trend.waitFor({ timeout: TIMEOUT });
    await trend.click();
    await page.waitForSelector('.shop-filters input[data-param="trend"]:checked', { timeout: TIMEOUT });
    const hash = await page.evaluate(() => location.hash);
    assert.ok(hash.startsWith('#/boutique?trend=1'), `adresse inattendue : ${hash}`);
  });

  await step('boutique : navigation et recherche', async () => {
    await page.click('a[data-nav="boutique"]');
    await page.waitForSelector('#results .card', { timeout: TIMEOUT });
    await page.fill('#globalSearch', 'Malika');
    await page.press('#globalSearch', 'Enter');
    // Attendre la fin du rendu de la recherche : la liste d’avant (tout le rayon) peut encore être à l’écran.
    await page.waitForFunction(() => {
      const titles = [...document.querySelectorAll('#results .card-title')].map((el) => el.textContent || '');
      return location.hash.startsWith('#/boutique?q=Malika') && titles.length > 0 && titles.some((title) => /malika/i.test(title));
    }, null, { timeout: TIMEOUT });
    const titles = await page.locator('#results .card-title').allTextContents();
    assert.ok(titles.length > 0 && titles.every((title) => /malika/i.test(title)), `résultats inattendus : ${titles.slice(0, 3).join(', ')}`);
  });

  await step('fiche : ouverture et fermeture', async () => {
    await page.click('#results .card-link');
    await page.waitForSelector('#detailDialog[open]', { timeout: TIMEOUT });
    const title = (await page.locator('#detailTitle').textContent())?.trim();
    assert.ok(title && title.length > 0, 'titre de fiche vide');
    await page.click('#detailDialog [data-close]');
    await page.waitForFunction(() => !document.querySelector('#detailDialog')?.open, null, { timeout: TIMEOUT });
  });

  await step('boutique : recherche et filtres suivent l’adresse', async () => {
    await page.goto(`${origin}/#/boutique?q=robe`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT });
    await page.waitForSelector('#results .card', { timeout: TIMEOUT });
    assert.equal(await page.inputValue('#globalSearch'), 'robe', 'la recherche du haut ne suit pas l’adresse');
    const chips = await page.locator('#shopActive .chip').allTextContents();
    assert.ok(chips.some((chip) => chip.includes('robe')), `pastille de recherche absente : ${chips.join(', ')}`);
    assert.ok((await page.locator('.shop-filters label.is-set').count()) >= 1, 'repère de filtre réglé absent');
    const context = (await page.locator('#shopContext').textContent()) || '';
    assert.ok(context.includes('dans tout le catalogue'), `contexte de résultat absent : ${context}`);
  });

  await step('créateurs : l’annuaire s’affiche', async () => {
    await page.click('a[data-nav="createurs"]');
    await page.waitForSelector('.creator-cell', { timeout: TIMEOUT });
    assert.ok((await page.locator('.creator-cell').count()) > 0, 'aucun créateur');
  });

  await step('recherche du haut : MiniSearch charge et affiche des suggestions', async () => {
    // Contexte séparé : vérifie Trusted Types et le chargement réel de l’index MiniSearch.
    const sctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'fr-FR' });
    const sp = await sctx.newPage();
    await sp.goto(`${origin}/#/decouvrir`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT });
    await sp.waitForSelector('.card', { timeout: TIMEOUT });
    await sp.fill('#globalSearch', 'hair');
    await sp.waitForFunction(() => globalThis.MiniSearch && document.querySelectorAll('#suggest a').length > 0, null, { timeout: TIMEOUT });
    const links = await sp.locator('#suggest a').count();
    assert.ok(links > 0, 'aucune suggestion affichée pour « hair »');
    await sctx.close();
  });

  await step('service worker : installation terminée', async () => {
    const active = await page.evaluate(() => Promise.race([
      navigator.serviceWorker?.ready.then((reg) => Boolean(reg.active)),
      new Promise((resolve) => setTimeout(() => resolve('délai'), 30_000)),
    ]));
    assert.notEqual(active, 'délai', 'service worker non prêt après 30 s (un fichier cité dans sw.js manque ?)');
  });

  await step('boutique : sur mobile, la barre de recherche ouverte reste dans le header', async () => {
    // Contexte séparé : ce test ne doit pas perturber la page d’accueil ni ses erreurs.
    const mobContext = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR' });
    const mob = await mobContext.newPage();
    await mob.goto(`${origin}/#/boutique?category=CAS`, { waitUntil: 'networkidle', timeout: TIMEOUT });
    await mob.waitForSelector('#results .card', { timeout: TIMEOUT });
    await mob.locator('#globalSearch').focus();
    await mob.waitForTimeout(400);
    const out = await mob.evaluate(() => {
      const f = document.querySelector('.search').getBoundingClientRect();
      const m = document.querySelector('.masthead').getBoundingClientRect();
      return f.left < m.left - 1 || f.right > m.right + 1;
    });
    assert.equal(out, false, 'la barre ouverte sort du header');
    const refine = mob.locator('.shop-filters details');
    assert.equal(await refine.isVisible(), true, 'le contrôle Affiner doit être visible sur mobile');
    await refine.locator('summary').click();
    assert.equal(await refine.evaluate((el) => el.open), true, 'Affiner ne déplie pas les filtres');
    await mobContext.close();
  });

  await step('header : la recherche ouverte ne recouvre ni le panier ni les Réglages', async () => {
    for (const width of [900, 1200, 1366, 1600]) {
      const ctx = await browser.newContext({ viewport: { width, height: 700 }, locale: 'fr-FR', serviceWorkers: 'block' });
      const p = await ctx.newPage();
      await p.goto(`${origin}/#/boutique`, { waitUntil: 'networkidle', timeout: TIMEOUT });
      const cartLeft = () => p.evaluate(() => Math.round(document.querySelector('.cart-open').getBoundingClientRect().left));
      const before = await cartLeft();
      await p.locator('#globalSearch').focus();
      await p.waitForTimeout(600);
      assert.equal(await cartLeft(), before, `${width}px : le panier bouge quand la recherche s’ouvre`);
      const bad = await p.evaluate(() => {
        const s = document.querySelector('.search').getBoundingClientRect();
        const nav = document.querySelector('.main-nav');
        const covers = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && s.left < r.right - 1 && s.right > r.left + 1; };
        return covers(document.querySelector('.cart-open')) || covers(document.querySelector('.nav-item.settings'))
          || (covers(nav) && getComputedStyle(nav).opacity !== '0');
      });
      assert.equal(bad, false, `${width}px : la recherche chevauche un élément visible du header`);
      await ctx.close();
    }
  });

  await step('boutique : un sous-rayon absent du rayon est retiré, sans casser l’affichage', async () => {
    await page.goto(`${origin}/#/boutique?category=Gameplay&subcategory=Ongles`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT });
    await page.waitForSelector('#results .card', { timeout: TIMEOUT });
    const hash = await page.evaluate(() => location.hash);
    assert.ok(!hash.includes('subcategory'), `sous-rayon oublié dans l’adresse : ${hash}`);
    assert.equal((await page.locator('.shop-filters [data-param="subcategory"]').inputValue()), '', 'le sous-rayon reste affiché alors qu’il est absent');
    const chips = (await page.locator('#shopActive .chip').allTextContents()).join(' ');
    assert.ok(!chips.includes('Ongles'), `pastille d’un filtre absent : ${chips}`);
    const context = (await page.locator('#shopContext').textContent()) || '';
    assert.ok(context.includes('dans Gameplay'), `contexte de rayon absent : ${context}`);
  });

  await step('boutique : la portée « Poses » garde son sous-rayon dans l’adresse', async () => {
    await page.goto(`${origin}/#/boutique?category=CAS&subcategory=Poses+%26+animations`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT });
    await page.waitForSelector('#results .card', { timeout: TIMEOUT });
    assert.match((await page.locator('#shopCount').textContent()).replace(/\s+/g, ' ').trim(), /^12 pièces$/, 'nombre de pièces inattendu');
    assert.equal((await page.locator('.shop-filters [data-param="subcategory"]').inputValue()), 'Poses & animations');
    assert.ok((await page.locator('#shopActive .chip').allTextContents()).join(' ').includes('Poses & animations'));
  });

  await step('boutique : un sous-rayon qui commence par Poses mais n’est pas le bon reste dans son rayon', async () => {
    await page.goto(`${origin}/#/boutique?category=Gameplay&subcategory=Poses+XYZ`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT });
    await page.waitForSelector('#results .card', { timeout: TIMEOUT });
    assert.equal(await page.locator('#searchScope').count(), 0, 'l’ancien sélecteur de portée est encore présent');
    const context = (await page.locator('#shopContext').textContent()) || '';
    assert.ok(context.includes('dans Gameplay'), `contexte de rayon absent : ${context}`);
  });

  await step('boutique : zéro prend le bon singulier ou pluriel selon la langue', async () => {
    // Contexte séparé : changer de langue ici ne doit pas relancer la page d’accueil.
    const langContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'fr-FR' });
    const langPage = await langContext.newPage();
    await langPage.goto(`${origin}/#/boutique?category=CAS`, { waitUntil: 'networkidle', timeout: TIMEOUT });
    const inFr = await langPage.evaluate(async () => {
      const { plural } = await import('/assets/js/ui/dom.js');
      return [plural(0, 'pièce'), plural(1, 'pièce'), plural(2, 'pièce')];
    });
    assert.deepEqual(inFr, ['0 pièce', '1 pièce', '2 pièces'], `plural français inattendu : ${inFr.join(' | ')}`);
    await langContext.close();
    const enContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
    const enPage = await enContext.newPage();
    await enPage.goto(`${origin}/#/boutique?category=CAS`, { waitUntil: 'networkidle', timeout: TIMEOUT });
    const inEn = await enPage.evaluate(async () => {
      const { plural } = await import('/assets/js/ui/dom.js');
      return [plural(0, 'item'), plural(1, 'item'), plural(2, 'item')];
    });
    assert.deepEqual(inEn, ['0 items', '1 item', '2 items'], `plural anglais inattendu : ${inEn.join(' | ')}`);
    await enContext.close();
  });


  await step('boutique : la page se traduit en espagnol, pas seulement en anglais', async () => {
    // Le guetteur ne doit pas se limiter à l’anglais : espagnol, russe, coréen et chinois aussi.
    const esContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'es-ES', serviceWorkers: 'block' });
    const es = await esContext.newPage();
    await es.goto(`${origin}/?lang=es-ES`, { waitUntil: 'networkidle', timeout: TIMEOUT });
    await es.waitForTimeout(500);
    assert.equal((await es.locator('.main-nav').innerText()).split('\n')[0], 'Descubrir', 'navigation espagnole absente');
    assert.equal((await es.locator('#globalSearch').getAttribute('aria-label')), 'Buscar en el catálogo', 'libellé de recherche non traduit');
    await esContext.close();
    const ruContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU', serviceWorkers: 'block' });
    const ru = await ruContext.newPage();
    await ru.goto(`${origin}/?lang=ru-RU`, { waitUntil: 'networkidle', timeout: TIMEOUT });
    await ru.waitForTimeout(500);
    assert.equal((await ru.locator('.main-nav').innerText()).split('\n')[0], 'Обзор', 'navigation russe absente');
    await ruContext.close();
  });


  await step('mon mods : import collé, fichiers et dépôt, compteur et retrait sur bureau et mobile, clair et sombre', async () => {
    for (const [label, viewport, theme] of [
      ['bureau clair', { width: 1440, height: 900 }, 'light'],
      ['bureau sombre', { width: 1440, height: 900 }, 'dark'],
      ['mobile clair', { width: 390, height: 844 }, 'light'],
      ['mobile sombre', { width: 390, height: 844 }, 'dark'],
    ]) {
      const mobile = viewport.width < 600;
      const ctx = await browser.newContext({ viewport, locale: 'fr-FR', isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' });
      await ctx.addInitScript((t) => { try { localStorage.setItem('oobega.theme', t); } catch { /* navigation privée */ } }, theme);
      await ctx.route('**/*', (route) => (route.request().url().startsWith(origin) ? route.continue() : route.abort()));
      const pg = await ctx.newPage();
      const pageErrors = [];
      pg.on('pageerror', (err) => pageErrors.push(err.message));
      await pg.goto(`${origin}/#/mods`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT });
      await pg.waitForSelector('.mods-inventory', { timeout: TIMEOUT });
      assert.equal(await pg.locator('#modsInventoryNames').isVisible(), true, `${label} : formulaire absent`);
      assert.match(await pg.locator('.mods-inventory-empty').textContent(), /Aucun import/, `${label} : état vide absent`);
      // 1. Noms collés : un doublon et un fichier non .package ignoré.
      await pg.fill('#modsInventoryNames', 'fichier_inconnu.package\nDossier\\FICHIER_INCONNU.package\nlire_moi.txt');
      await pg.getByRole('button', { name: 'Comparer la liste' }).click();
      await pg.waitForSelector('.mods-inventory-status', { timeout: TIMEOUT });
      assert.equal((await pg.locator('.mods-inventory-status p').textContent()).trim(), '2 fichiers, 0 reconnu, 2 inconnus', `${label} : compteur après collage`);
      assert.match((await pg.locator('.mods-inventory-group summary').nth(2).textContent()), /^Doublons entre fichiers · 1 groupe$/, `${label} : doublon non signalé`);
      // 2. Retrait de l’import.
      await pg.click('[data-action="inventory-clear"]');
      await pg.waitForSelector('.mods-inventory-status', { state: 'detached', timeout: TIMEOUT });
      assert.match(await pg.locator('.mods-inventory-empty').textContent(), /Aucun import/, `${label} : retrait incomplet`);
      // 3. Choix de fichiers : seuls les noms comptent.
      await pg.setInputFiles('input[data-files="inventory"]', [
        { name: 'alpha.package', mimeType: 'application/octet-stream', buffer: Buffer.from('x') },
        { name: 'beta.package', mimeType: 'application/octet-stream', buffer: Buffer.from('x') },
        { name: 'gamma.package', mimeType: 'application/octet-stream', buffer: Buffer.from('x') },
      ]);
      await pg.waitForSelector('.mods-inventory-status', { timeout: TIMEOUT });
      assert.equal((await pg.locator('.mods-inventory-status p').textContent()).trim(), '3 fichiers, 0 reconnu, 3 inconnus', `${label} : compteur après choix de fichiers`);
      await pg.click('[data-action="inventory-clear"]');
      await pg.waitForSelector('.mods-inventory-status', { state: 'detached', timeout: TIMEOUT });
      // 4. Dépôt de fichiers sur la zone prévue.
      await pg.evaluate(() => {
        const dt = new DataTransfer();
        dt.items.add(new File(['x'], 'depose_un.package', { type: 'application/octet-stream' }));
        dt.items.add(new File(['x'], 'depose_deux.package', { type: 'application/octet-stream' }));
        document.querySelector('[data-inventory-drop]').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
      });
      await pg.waitForSelector('.mods-inventory-status', { timeout: TIMEOUT });
      assert.equal((await pg.locator('.mods-inventory-status p').textContent()).trim(), '2 fichiers, 0 reconnu, 2 inconnus', `${label} : compteur après dépôt`);
      // 5. Le retrait est gardé après rechargement.
      await pg.click('[data-action="inventory-clear"]');
      await pg.waitForSelector('.mods-inventory-status', { state: 'detached', timeout: TIMEOUT });
      await pg.reload({ waitUntil: 'domcontentloaded', timeout: TIMEOUT });
      await pg.waitForSelector('.mods-inventory-empty', { timeout: TIMEOUT });
      assert.equal(await pg.locator('.mods-inventory-status').count(), 0, `${label} : import revenu après rechargement`);
      if (mobile) {
        const overflow = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.ok(overflow <= 1, `${label} : débordement horizontal de ${overflow} px`);
      }
      assert.deepEqual(pageErrors, [], `${label} : erreur de page`);
      await ctx.close();
    }
    // La section suit aussi la langue choisie.
    const enContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', serviceWorkers: 'block' });
    const en = await enContext.newPage();
    await en.goto(`${origin}/?lang=en-US#/mods`, { waitUntil: 'networkidle', timeout: TIMEOUT });
    await en.waitForSelector('.mods-inventory', { timeout: TIMEOUT });
    await en.waitForTimeout(400);
    assert.equal((await en.locator('#modsInventoryTitle').textContent()).trim(), 'Compare my Mods folder', 'titre anglais absent');
    await en.fill('#modsInventoryNames', 'inconnu_en.package');
    await en.getByRole('button', { name: 'Compare the list' }).click();
    await en.waitForSelector('.mods-inventory-status', { timeout: TIMEOUT });
    assert.equal((await en.locator('.mods-inventory-status p').textContent()).trim(), '1 file, 0 recognised, 1 unknown', 'compteur anglais inattendu');
    await enContext.close();
  });

  await step('partage Android : page d’arrivée, créateur ou CC, ajout d’un bouton sur mobile et bureau', async () => {
    const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nWQAAAAASUVORK5CYII=', 'base64');
    const metaFor = (target) => {
      if (target.includes('patreon.com/ada')) {
        return { url: target, title: 'Ada, créatrice de CC', cover: 'https://oobega.ja3kies.workers.dev/avatar.png', creator: 'Ada', creatorPage: 'https://www.patreon.com/ada', creatorAvatar: 'https://oobega.ja3kies.workers.dev/avatar.png', description: '', category: '', sourceUrl: '' };
      }
      return { url: target, title: 'Robe fleurie', cover: 'https://oobega.ja3kies.workers.dev/avatar.png', creator: 'Ada', creatorPage: 'https://ada.tumblr.com/', creatorAvatar: '', description: 'Une robe de test.', category: '', sourceUrl: '' };
    };
    const openShare = async (viewport, theme, query) => {
      const mobile = viewport.width < 600;
      const ctx = await browser.newContext({ viewport, locale: 'fr-FR', isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' });
      await ctx.addInitScript((t) => { try { localStorage.setItem('oobega.theme', t); } catch { /* navigation privée */ } }, theme);
      await ctx.route('**/*', (route) => {
        const reqUrl = route.request().url();
        if (reqUrl.startsWith(origin)) return route.continue();
        if (reqUrl.startsWith('https://oobega.ja3kies.workers.dev/api/meta')) {
          const target = new URL(reqUrl).searchParams.get('url') || '';
          return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(metaFor(target)) });
        }
        if (reqUrl.startsWith('https://oobega.ja3kies.workers.dev/')) {
          return route.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PNG });
        }
        return route.abort();
      });
      const pg = await ctx.newPage();
      const pageErrors = [];
      pg.on('pageerror', (err) => pageErrors.push(err.message));
      await pg.goto(`${origin}/${query}`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT });
      return { ctx, pg, pageErrors };
    };

    // 1. Lien de créatrice partagé, sur mobile en clair : le relais remplit titre, créateur et photo.
    {
      const { ctx, pg, pageErrors } = await openShare({ width: 390, height: 844 }, 'light', `?text=${encodeURIComponent('Regarde https://www.patreon.com/ada')}&title=Ada`);
      await pg.waitForSelector('.share-form .share-meta', { timeout: TIMEOUT });
      assert.ok(await pg.evaluate(() => location.hash.startsWith('#/partager?url=')), 'adresse de partage inattendue');
      assert.equal(await pg.evaluate(() => location.search), '', 'paramètres de partage laissés dans l’adresse');
      assert.match(await pg.locator('.share-meta strong').textContent(), /Ada, créatrice de CC/, 'titre lu par le relais absent');
      assert.match(await pg.locator('.share-meta small').textContent(), /Ada/, 'créateur lu par le relais absent');
      assert.ok(await pg.locator('.share-photo img').getAttribute('src'), 'photo absente');
      assert.equal(await pg.locator('[data-share-form] [name="kind"][value="creator"]').isChecked(), true, 'type créateur non présélectionné');
      assert.equal(await pg.locator('.share-name').isVisible(), true, 'champ du nom masqué');
      // Le choix CC masque le nom et change le bouton ; on revient sur Créateur.
      await pg.locator('[data-share-form] [name="kind"][value="cc"]').check();
      await pg.waitForFunction(() => document.querySelector('.share-name')?.hidden === true, null, { timeout: TIMEOUT });
      assert.equal((await pg.locator('[data-share-form] button[type="submit"]').textContent()).trim(), 'Ajouter ce CC à mon coffre');
      await pg.locator('[data-share-form] [name="kind"][value="creator"]').check();
      await pg.waitForFunction(() => document.querySelector('.share-name')?.hidden === false, null, { timeout: TIMEOUT });
      await pg.getByRole('button', { name: 'Ajouter cette page' }).click();
      await pg.waitForFunction(() => location.hash.startsWith('#/createurs'), null, { timeout: TIMEOUT });
      const saved = await pg.evaluate(async () => {
        const db = await import('/assets/js/core/db.js');
        return db.pref('creatorPages', []);
      });
      assert.ok(saved.some(([name, urls]) => name === 'Ada' && urls.includes('https://www.patreon.com/ada')), `page créateur non enregistrée : ${JSON.stringify(saved)}`);
      assert.deepEqual(pageErrors, [], 'erreur de page (partage créateur)');
      await ctx.close();
    }

    // 2. Lien de CC partagé, sur bureau en sombre : ajout au coffre d’un bouton.
    {
      const { ctx, pg, pageErrors } = await openShare({ width: 1440, height: 900 }, 'dark', `?url=${encodeURIComponent('https://ada.tumblr.com/post/123456789')}&text=${encodeURIComponent('Robe fleurie')}`);
      await pg.waitForSelector('.share-form .share-meta', { timeout: TIMEOUT });
      assert.match(await pg.locator('.share-meta strong').textContent(), /Robe fleurie/, 'titre du CC absent');
      assert.equal(await pg.locator('[data-share-form] [name="kind"][value="cc"]').isChecked(), true, 'type CC non présélectionné');
      assert.equal(await pg.locator('.share-name').isVisible(), false, 'champ du nom visible pour un CC');
      await pg.getByRole('button', { name: 'Ajouter ce CC à mon coffre' }).click();
      await pg.waitForFunction(() => location.hash.startsWith('#/vault'), null, { timeout: TIMEOUT });
      const entries = await pg.evaluate(async () => {
        const db = await import('/assets/js/core/db.js');
        return db.getAll('entries');
      });
      const found = entries.find((e) => e.url === 'https://ada.tumblr.com/post/123456789');
      assert.ok(found, 'CC partagé absent du coffre');
      assert.equal(found.title, 'Robe fleurie');
      assert.equal(found.creator, 'Ada');
      assert.deepEqual(pageErrors, [], 'erreur de page (partage CC)');
      await ctx.close();
    }

    // 3. Partage sans lien : message clair et bouton d’ajout manuel.
    {
      const { ctx, pg } = await openShare({ width: 390, height: 844 }, 'light', `?text=${encodeURIComponent('bonjour sans lien')}`);
      await pg.waitForSelector('.share-card', { timeout: TIMEOUT });
      assert.match(await pg.locator('.share-card').textContent(), /Aucun lien trouvé dans ce partage/);
      assert.equal(await pg.getByRole('button', { name: 'Ajouter un lien' }).isVisible(), true);
      await ctx.close();
    }
  });

  await step('créateur : bouton « Ajouter sa page » visible sur mobile, sans passer par Modifier', async () => {
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR', isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await mobile.route('**/*', (route) => (route.request().url().startsWith(origin) ? route.continue() : route.abort()));
    const pg = await mobile.newPage();
    const pageErrors = [];
    pg.on('pageerror', (err) => pageErrors.push(err.message));
    await pg.goto(`${origin}/#/createurs`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT });
    await pg.waitForSelector('.creator-cell .maker', { timeout: TIMEOUT });
    await pg.locator('.creator-cell .maker').first().click();
    await pg.waitForSelector('.maker-head', { timeout: TIMEOUT });
    const button = pg.getByRole('button', { name: 'Ajouter sa page' });
    assert.equal(await button.isVisible(), true, 'bouton « Ajouter sa page » absent');
    const box = await button.boundingBox();
    assert.ok(box && box.height >= 44 && box.width >= 44, `cible tactile trop petite : ${JSON.stringify(box)}`);
    await button.click();
    await pg.waitForSelector('#creatorDialog[open]', { timeout: TIMEOUT });
    assert.equal(await pg.evaluate(() => document.activeElement?.id), 'creatorUrl', 'curseur absent du champ du lien');
    const name = await pg.locator('#creatorDialog').getAttribute('data-name');
    await pg.fill('#creatorUrl', 'https://www.tumblr.com/ada-mobile');
    await pg.getByRole('button', { name: 'Ajouter la page' }).click();
    await pg.waitForFunction(() => !document.querySelector('#creatorDialog')?.open, null, { timeout: TIMEOUT });
    const saved = await pg.evaluate(async () => {
      const db = await import('/assets/js/core/db.js');
      return db.pref('creatorPages', []);
    });
    assert.ok(saved.some(([key, urls]) => key === name && urls.includes('https://ada-mobile.tumblr.com/')), `page absente : ${JSON.stringify(saved)}`);
    assert.equal(await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 1), true, 'débordement horizontal sur mobile');
    assert.deepEqual(pageErrors, [], 'erreur de page (page créateur)');
    await mobile.close();
  });

  await step('serenity : pages créateur, fiche liée, recherche, clair/sombre, grand écran et mobile', async () => {
    for (const [label, viewport, theme] of [
      ['bureau clair', { width: 1440, height: 900 }, 'light'],
      ['bureau sombre', { width: 1440, height: 900 }, 'dark'],
      ['mobile clair', { width: 390, height: 844 }, 'light'],
      ['mobile sombre', { width: 390, height: 844 }, 'dark'],
    ]) {
      const mobile = viewport.width < 600;
      const ctx = await browser.newContext({ viewport, locale: 'fr-FR', isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' });
      await ctx.addInitScript((t) => { try { localStorage.setItem('oobega.theme', t); } catch { /* navigation privée */ } }, theme);
      await ctx.route('**/*', (route) => (route.request().url().startsWith(origin) ? route.continue() : route.abort()));
      const pg = await ctx.newPage();
      const pageErrors = [];
      pg.on('pageerror', (err) => pageErrors.push(err.message));
      // 1. Pages catégorie statiques FR et EN : 334 fiches, aucun aperçu, liens Patreon.
      for (const [lang, path, countText] of [
        ['fr', 'catalogue/serenity-cc-20e66e.html', '334 CC Sims 4'],
        ['en', 'catalogue/en/serenity-cc-20e66e.html', '334 Sims 4 CC'],
      ]) {
        await pg.goto(`${origin}/${path}`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT });
        assert.equal(await pg.evaluate(() => document.documentElement.dataset.theme), theme, `${label} ${lang} : thème`);
        assert.equal((await pg.locator('.catalog-name').textContent()).trim(), 'Serenity-cc');
        assert.equal((await pg.locator('.catalog-count').textContent()).trim(), countText, `${label} ${lang} : compteur`);
        assert.equal(await pg.locator('.catalog-list li').count(), 334, `${label} ${lang} : nombre de fiches`);
        const hrefs = await pg.locator('.catalog-list .catalog-title').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        assert.equal(hrefs.length, 334, `${label} ${lang} : liens des fiches`);
        assert.ok(hrefs.every((href) => href === 'https://www.patreon.com/serenitycc'), `${label} ${lang} : lien de fiche inattendu`);
        assert.equal(await pg.locator('.catalog-list img').count(), 0, `${label} ${lang} : image inattendue dans la liste`);
        assert.equal(await pg.locator('img').count(), 1, `${label} ${lang} : seule l’image de marque est chargée`);
        if (mobile) {
          const overflow = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          assert.ok(overflow <= 1, `${label} ${lang} : débordement horizontal de ${overflow} px`);
        }
      }
      // 2. Page créateur dans l’application : 334 pièces et les 3 liens de profil.
      await pg.goto(`${origin}/#/createurs?name=Serenity-cc`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT });
      await pg.waitForSelector('.maker-head', { timeout: TIMEOUT });
      assert.equal(await pg.evaluate(() => document.documentElement.dataset.theme), theme, `${label} : thème de la page créateur`);
      assert.equal((await pg.locator('.maker-head h1').textContent()).trim(), 'Serenity-cc');
      assert.match((await pg.locator('.maker-head p').first().textContent()) || '', /334 pièces/, `${label} : compteur de la page créateur`);
      const buttons = await pg.locator('.maker-head a.btn').evaluateAll((as) => as.map((a) => [a.textContent.trim(), a.getAttribute('href')]));
      assert.deepEqual(buttons, [
        ['Patreon', 'https://www.patreon.com/serenitycc'],
        ['serenity-cc.net', 'https://serenity-cc.net/'],
        ['Tumblr', 'https://www.tumblr.com/serenity-cc'],
      ], `${label} : liens de profil inattendus`);
      if (mobile) {
        const overflow = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.ok(overflow <= 1, `${label} : débordement horizontal de la page créateur (${overflow} px)`);
      }
      // 3. Recherche d’une fiche serenity_ et ouverture : créateur et 3 liens visibles.
      await pg.goto(`${origin}/#/boutique?q=serenity_AdalineJacket`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT });
      await pg.waitForSelector('#results .card', { timeout: TIMEOUT });
      const titles = await pg.locator('#results .card-title').allTextContents();
      const index = titles.findIndex((title) => /Serenity AdalineJacket v2/i.test(title));
      assert.ok(index >= 0, `${label} : fiche serenity_ absente de la recherche (${titles.join(', ')})`);
      await pg.locator('#results .card-link').nth(index).click();
      await pg.waitForSelector('#detailDialog[open]', { timeout: TIMEOUT });
      assert.equal((await pg.locator('#detailTitle').textContent()).trim(), 'Serenity AdalineJacket v2');
      assert.match(await pg.locator('#detailDialog .byline').innerText(), /Serenity-cc/, `${label} : nom du créateur absent`);
      assert.match(await pg.locator('#imageCredit').textContent(), /Pas d’image disponible/, `${label} : mention d’image absente`);
      const detailLinks = await pg.locator('#detailDialog a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      for (const url of ['https://www.patreon.com/serenitycc', 'https://serenity-cc.net/', 'https://www.tumblr.com/serenity-cc']) {
        assert.ok(detailLinks.includes(url), `${label} : lien ${url} absent de la fiche`);
      }
      assert.deepEqual(pageErrors, [], `${label} : erreur de page`);
      await ctx.close();
    }
  });

  await step('aucune erreur de page ni de console', async () => {
    assert.deepEqual(problems, []);
  });
} catch (error) {
  failed = true;
  const lines = [`échec (${steps.length} étapes OK) : ${error.message}`, ...problems];
  for (const line of lines) console.error(line);
  // Dans GitHub Actions, une annotation porte le détail dans le résumé du contrôle, même sans ouvrir le journal.
  if (process.env.GITHUB_ACTIONS) {
    const flat = lines.join(' | ').replace(/%/g, '%25').replace(/\r?\n/g, '%0A');
    console.error(`::error::${flat}`);
  }
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
console.log(failed ? `ÉCHEC (${steps.length} étapes OK)` : `OK : ${steps.length} étapes`);
process.exit(failed ? 1 : 0);
