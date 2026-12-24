#!/usr/bin/env node
'use strict';

/**
 * Browser smoke tests for Oobega.
 * Run after installing the pinned Playwright dev dependency and Chromium:
 *   node scripts/browser_smoke.js
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ndjson': 'application/x-ndjson; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

function createServer() {
  return http.createServer((request, response) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
    } catch {
      response.writeHead(400).end('Bad request');
      return;
    }

    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const filePath = path.resolve(ROOT, relative);
    if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
      response.writeHead(403).end('Forbidden');
      return;
    }

    fs.stat(filePath, (statError, stat) => {
      const resolved = !statError && stat.isDirectory() ? path.join(filePath, 'index.html') : filePath;
      fs.readFile(resolved, (readError, content) => {
        if (readError) {
          response.writeHead(readError.code === 'ENOENT' ? 404 : 500).end('Not found');
          return;
        }
        response.writeHead(200, {
          'Content-Type': MIME[path.extname(resolved)] || 'application/octet-stream',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        });
        response.end(content);
      });
    });
  });
}

async function waitForCatalogue(page) {
  await page.locator('#cardGrid .cc-card').first().waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForFunction(() => {
    const count = document.querySelector('#resultCount')?.textContent || '';
    return /résultat/i.test(count);
  }, null, { timeout: 20000 });
}

async function run() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  const origin = 'http://127.0.0.1:' + address.port;

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      permissions: ['clipboard-read', 'clipboard-write'],
      reducedMotion: 'no-preference',
    });
    const page = await context.newPage();
    const pageErrors = [];
    const localHttpErrors = [];

    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith(origin) && response.status() >= 400) {
        localHttpErrors.push(response.status() + ' ' + response.url());
      }
    });

    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await waitForCatalogue(page);

    const total = (await page.locator('#totalStat').innerText()).replace(/\D/g, '');
    assert.equal(total, '5084', 'the complete public catalogue must load');
    const remotePreviewCount = (await page.locator('#previewStat').innerText()).replace(/\D/g, '');
    assert.equal(remotePreviewCount, '90', 'the static preview index must be consumed');
    assert.equal(await page.locator('#cardGrid .cc-card').count(), 48, 'the first catalogue page contains 48 cards');

    // Search should match title and remain responsive.
    const firstCard = page.locator('#cardGrid .cc-card').first();
    const firstTitle = (await firstCard.locator('h3').innerText()).trim();
    const itemId = await firstCard.locator('[data-open]').getAttribute('data-open');
    assert.ok(firstTitle && itemId, 'a visible card exposes its title and stable item id');

    await page.locator('#searchInput').fill(firstTitle);
    await page.waitForTimeout(150);
    assert.ok(await page.locator('#cardGrid .cc-card').count() > 0, 'search returns the matching item');
    assert.ok((await page.locator('#resultCount').innerText()).includes('résultat'), 'search updates the result count');

    await page.locator('#searchInput').fill('');
    await page.waitForTimeout(150);

    // Category and quick filters operate on the loaded catalogue.
    const category = (await page.locator('#cardGrid [data-open="' + itemId + '"]').locator('.card-category').innerText()).trim();
    await page.locator('#categoryFilter').selectOption({ label: category });
    assert.ok(await page.locator('#cardGrid .cc-card').count() > 0, 'category filter retains matching cards');
    await page.locator('#categoryFilter').selectOption('');
    await page.locator('button[data-quick="withPreview"]').click();
    assert.ok(await page.locator('#cardGrid .cc-card').count() > 0, 'preview quick filter returns existing previews');
    await page.locator('button[data-quick="all"]').click();

    // Favorites persist in IndexedDB across a reload.
    const favorite = page.locator('#cardGrid [data-fav="' + itemId + '"]');
    await favorite.click();
    assert.equal(await favorite.getAttribute('aria-pressed'), 'true', 'favorite state is reflected accessibly');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForCatalogue(page);
    const persistedFavorite = page.locator('#cardGrid [data-fav="' + itemId + '"]');
    await persistedFavorite.waitFor({ state: 'visible' });
    assert.equal(await persistedFavorite.getAttribute('aria-pressed'), 'true', 'favorite survives reload');

    // Copy feedback and clipboard output are both observable.
    await page.locator('#cardGrid [data-copy]').first().click();
    await page.waitForFunction(() =>
      document.querySelector('#cardGrid [data-copy]')?.getAttribute('aria-label') === 'Nom de fichier copié'
    );
    const copiedName = await page.evaluate(() => navigator.clipboard.readText());
    assert.ok(copiedName.endsWith('.package') || copiedName.endsWith('.ts4script'), 'copy action places a filename on the clipboard');

    // Details, Escape-close, notes, and note persistence.
    await page.locator('#cardGrid [data-open="' + itemId + '"]').click();
    await page.waitForFunction(() => document.querySelector('#detailDialog')?.open === true);
    const noteText = 'QA local ' + Date.now();
    await page.locator('#detailNotes').fill(noteText);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('#detailDialog')?.open === false);
    await page.waitForFunction(() => (document.querySelector('#toast')?.textContent || '').includes('Note enregistrée localement'));
    await page.waitForTimeout(250);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForCatalogue(page);
    await page.locator('#cardGrid [data-open="' + itemId + '"]').click();
    await page.waitForFunction(() => document.querySelector('#detailDialog')?.open === true);
    assert.equal(await page.locator('#detailNotes').inputValue(), noteText, 'notes persist in IndexedDB across reload');

    // Keyboard shortcut and responsive geometry.
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+k');
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'searchInput', 'Ctrl+K focuses search');

    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const dimensions = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        grid: document.querySelector('#cardGrid')?.getBoundingClientRect().width || 0,
        columns: getComputedStyle(document.querySelector('#cardGrid')).gridTemplateColumns.split(' ').length,
      }));
      assert.ok(dimensions.grid > 0, 'catalogue grid is visible at ' + width + 'px');
      assert.ok(dimensions.columns >= 1, 'catalogue keeps at least one column at ' + width + 'px');
      assert.ok(dimensions.document <= dimensions.viewport + 2, 'no horizontal page overflow at ' + width + 'px: ' + JSON.stringify(dimensions));
    }

    // Reduced-motion preference removes card movement/transition.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const transitionDuration = await page.locator('#cardGrid .cc-card').first().evaluate(element => getComputedStyle(element).transitionDuration);
    assert.ok(transitionDuration.split(',').every(value => Number.parseFloat(value) === 0), 'reduced-motion disables card transitions');

    // The service worker pre-caches the preview index and the site remains usable offline.
    await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) throw new Error('Service workers are unavailable');
      await navigator.serviceWorker.ready;
    });
    const cacheState = await page.evaluate(async () => {
      const keys = await caches.keys();
      const cache = await caches.open('oobega-static-v4');
      const preview = await cache.match(new URL('./assets/preview-index.ndjson', location.href).href);
      return { keys, previewCached: Boolean(preview) };
    });
    assert.ok(cacheState.keys.includes('oobega-static-v4'), 'service worker v4 is active');
    assert.ok(cacheState.previewCached, 'preview index is included in the offline cache');

    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForCatalogue(page);
    assert.equal((await page.locator('#totalStat').innerText()).replace(/\D/g, ''), '5084', 'catalogue still loads offline');
    await context.setOffline(false);

    assert.deepEqual(pageErrors, [], 'browser runtime errors: ' + pageErrors.join('; '));
    assert.deepEqual(localHttpErrors, [], 'local assets returned HTTP errors: ' + localHttpErrors.join('; '));

    console.log('OK: desktop/mobile browser smoke tests, search, filters, favorites, copy, details, notes, keyboard, reduced motion and offline cache.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
