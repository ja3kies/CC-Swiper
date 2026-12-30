// Test du site en ligne, après chaque poussée sur main : versions, préchargements, console, parcours de base.
// Lancement : node tests/live.mjs (Playwright + Chromium requis, voir .github/workflows/live-check.yml).
// PLAYWRIGHT_DIR peut pointer vers un dossier qui contient node_modules/playwright.
// LIVE_URL peut viser une autre adresse (par défaut : GitHub Pages).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const BASE = (process.env.LIVE_URL || 'https://ja3kies.github.io/CC-Swiper/').replace(/\/?$/, '/');
const ORIGIN = new URL(BASE).origin;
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

const localManifest = JSON.parse(readFileSync(new URL('../assets/catalogue-manifest.json', import.meta.url), 'utf8'));
const localSw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const localCache = localSw.match(/const CACHE = '([^']+)'/)?.[1];
if (!localCache) throw new Error('CACHE introuvable dans sw.js');

const live = (path) => `${BASE}${path}?verif=${Date.now()}`;
const text = async (url) => {
  const res = await fetch(url, { cache: 'no-store', headers: { 'Cache-Control': 'no-cache' } });
  if (!res.ok) throw new Error(`${res.status} pour ${url}`);
  return res.text();
};

const { chromium } = await loadPlaywright();
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'fr-FR' });
// Aucune requête externe : le test ne dépend ni des sites des créateurs ni de leurs images.
await context.route('**/*', (route) => (route.request().url().startsWith(ORIGIN) ? route.continue() : route.abort()));
const page = await context.newPage();
const problems = [];
const requested = [];
page.on('pageerror', (error) => problems.push(`erreur de page : ${error.message}`));
page.on('console', (msg) => {
  const url = msg.location().url || '';
  const fromSite = !url || url.startsWith(ORIGIN);
  if (msg.type() === 'error' && fromSite) problems.push(`console : ${msg.text()} (${url || 'page'})`);
  // Un préchargement inutile (fichier téléchargé puis jamais lu) est signalé ici par Chromium.
  if (msg.type() === 'warning' && /preload/i.test(msg.text())) problems.push(`préchargement : ${msg.text()}`);
});
page.on('request', (req) => { if (req.url().startsWith(ORIGIN)) requested.push(new URL(req.url()).pathname); });
page.on('response', (res) => {
  if (res.url().startsWith(ORIGIN) && res.status() >= 400) problems.push(`réponse ${res.status()} : ${res.url()}`);
});
page.on('requestfailed', (req) => { if (req.url().startsWith(ORIGIN)) problems.push(`requête locale échouée : ${req.url()}`); });

let failed = false;
try {
  await step('versions : le site en ligne sert le manifeste et le cache du dépôt', async () => {
    const manifest = JSON.parse(await text(live('assets/catalogue-manifest.json')));
    assert.equal(manifest.sha256, localManifest.sha256, 'manifeste du catalogue différent du dépôt');
    assert.equal(manifest.count, localManifest.count, 'nombre de fiches différent du dépôt');
    const sw = await text(live('sw.js'));
    assert.ok(sw.includes(`const CACHE = '${localCache}';`), `sw.js en ligne ne porte pas ${localCache}`);
  });

  await step('accueil : le catalogue s’affiche', async () => {
    await page.goto(live(''), { waitUntil: 'domcontentloaded', timeout: TIMEOUT });
    await page.waitForSelector('#discover .card', { timeout: TIMEOUT });
    assert.ok((await page.locator('#discover .card').count()) > 0, 'aucune carte');
    assert.equal(await page.locator('.boot-sk').count(), 0, 'le squelette de démarrage reste affiché');
  });

  await step('accueil : rien d’inutile n’est téléchargé', async () => {
    // L’index des aperçus n’est plus lu par le site : le précharger ou le demander gaspille 62 Ko compressés.
    assert.equal(requested.some((path) => path.endsWith('/assets/preview-index.ndjson')), false, 'preview-index.ndjson demandé');
    const preloads = await page.evaluate(() => [...document.querySelectorAll('link[rel="preload"], link[rel="modulepreload"]')]
      .map((link) => ({ rel: link.getAttribute('rel'), as: link.getAttribute('as'), file: new URL(link.href).pathname.split('/').pop() })));
    const resources = await page.evaluate(() => performance.getEntriesByType('resource')
      .map((entry) => new URL(entry.name).pathname.split('/').pop()));
    for (const link of preloads) {
      assert.ok(resources.includes(link.file), `préchargé puis jamais lu : ${link.file}`);
    }
  });

  await step('service worker : le cache en ligne est installé', async () => {
    const state = await page.evaluate(async () => {
      const ready = await Promise.race([
        navigator.serviceWorker?.ready.then((reg) => Boolean(reg.active)),
        new Promise((resolve) => setTimeout(() => resolve('délai'), 30_000)),
      ]);
      return { ready, keys: await caches.keys() };
    });
    assert.notEqual(state.ready, 'délai', 'service worker non prêt après 30 s');
    assert.ok(state.keys.includes(localCache), `cache ${localCache} absent : ${state.keys.join(', ') || 'aucun'}`);
  });

  await step('boutique : tout le catalogue est là', async () => {
    await page.click('a[data-nav="boutique"]');
    await page.waitForSelector('#results .card', { timeout: TIMEOUT });
    const shown = await page.locator('#shopCount').textContent();
    assert.equal((shown || '').replace(/\D/g, ''), String(localManifest.count), `compteur affiché : ${shown}`);
  });

  await step('fiche : ouverture et fermeture', async () => {
    await page.click('#results .card-link');
    await page.waitForSelector('#detailDialog[open]', { timeout: TIMEOUT });
    const title = (await page.locator('#detailTitle').textContent())?.trim();
    assert.ok(title && title.length > 0, 'titre de fiche vide');
    await page.click('#detailDialog [data-close]');
    await page.waitForFunction(() => !document.querySelector('#detailDialog')?.open, null, { timeout: TIMEOUT });
  });

  await step('créateurs : l’annuaire s’affiche', async () => {
    await page.click('a[data-nav="createurs"]');
    await page.waitForSelector('.creator-cell', { timeout: TIMEOUT });
    assert.ok((await page.locator('.creator-cell').count()) > 0, 'aucun créateur');
  });

  await step('aucune erreur de page, de console ni de préchargement', async () => {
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
}
console.log(failed ? `ÉCHEC (${steps.length} étapes OK)` : `OK : ${steps.length} étapes`);
process.exit(failed ? 1 : 0);
