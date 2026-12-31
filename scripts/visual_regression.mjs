#!/usr/bin/env node
// Captures and compares key CC-Swiper pages locally. Playwright is read from PLAYWRIGHT_DIR when set.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { once } from 'node:events';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LOCAL_ROOT = join(ROOT, '.visual-regression');
const REFERENCE_ROOT = join(LOCAL_ROOT, 'reference');
const CURRENT_ROOT = join(LOCAL_ROOT, 'current');
const DIFF_ROOT = join(LOCAL_ROOT, 'diffs');
const VARIANTS = [
  { name: 'mobile-390-light', width: 390, height: 844, theme: 'light' },
  { name: 'mobile-390-dark', width: 390, height: 844, theme: 'dark' },
  { name: 'desktop-1440-light', width: 1440, height: 900, theme: 'light' },
  { name: 'desktop-1440-dark', width: 1440, height: 900, theme: 'dark' },
];
function usage() {
  console.log(`Usage: node scripts/visual_regression.mjs <capture|compare> [--threshold 8]

capture  Write/update local reference images in .visual-regression/reference/.
compare  Render again, compare with references, and write local diffs/report.

Each mode captures the home, Discover, Shop, one CC detail, one creator page,
and the legal privacy page when present, at mobile 390px and desktop 1440px,
in light and dark themes. Requires Playwright and Chromium. Set PLAYWRIGHT_DIR
to the directory containing node_modules/playwright if it is not installed locally.`);
}

function loadPlaywright() {
  try { return require('playwright'); } catch { /* check the workspace-local install below */ }
  const dir = process.env.PLAYWRIGHT_DIR;
  if (dir) {
    try { return createRequire(join(resolve(dir), 'package.json'))('playwright'); } catch { /* report a clear error below */ }
  }
  throw new Error('Playwright est absent. Installez Playwright et Chromium, ou définissez PLAYWRIGHT_DIR.');
}

const require = createRequire(import.meta.url);

function readFixture() {
  const files = [];
  for (const name of ['catalogue-01.ndjson', 'catalogue-02.ndjson', 'catalogue-03.ndjson', 'catalogue-04.ndjson', 'catalogue-05.ndjson', 'catalogue-06.ndjson']) {
    const file = join(ROOT, 'assets', name);
    if (existsSync(file)) files.push(file);
  }
  for (const file of files) {
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      if (!line) continue;
      const item = JSON.parse(line);
      if (item.id && item.creator) return item;
    }
  }
  throw new Error('Le catalogue ne contient pas de fiche avec un créateur pour la capture.');
}

function pagesToCapture() {
  const item = readFixture();
  const pages = [
    { id: 'home', label: 'Accueil', route: '/', waitFor: '.discover .loge-item' },
    { id: 'discover', label: 'Découvrir', route: '/#/decouvrir', waitFor: '.discover .loge-item' },
    { id: 'shop', label: 'Boutique', route: '/#/boutique', waitFor: '#results .card' },
    { id: 'cc-detail', label: 'Fiche CC', route: `/#/boutique?item=${encodeURIComponent(item.id)}`, waitFor: '#detailDialog[open]' },
    { id: 'creator', label: 'Page créateur', route: `/#/createurs?name=${encodeURIComponent(item.creator)}`, waitFor: '.maker-head h1' },
  ];
  if (existsSync(join(ROOT, 'confidentialite.html'))) {
    pages.push({ id: 'legal', label: 'Page légale (confidentialité)', route: '/confidentialite.html', waitFor: 'h1' });
  }
  return pages;
}

async function freePort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((resolveClose, reject) => server.close((error) => error ? reject(error) : resolveClose()));
  return port;
}

async function startServer() {
  const port = await freePort();
  const child = spawn(process.env.PYTHON || 'python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
  const origin = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let attempt = 0; attempt < 50; attempt++) {
    if (child.exitCode !== null) throw new Error(`Le serveur local s’est arrêté (${child.exitCode}).`);
    try {
      const response = await fetch(origin);
      if (response.ok) { ready = true; break; }
    } catch { /* le serveur démarre */ }
    await new Promise((resolveWait) => setTimeout(resolveWait, 100));
  }
  if (!ready) {
    child.kill();
    throw new Error('Le serveur HTTP local ne répond pas.');
  }
  return { origin, child };
}

function localFile(root, pageId, variant) {
  return join(root, pageId, `${variant}.png`);
}

async function captureAll(browser, origin, destination) {
  const pages = pagesToCapture();
  const paths = [];
  for (const variant of VARIANTS) {
    const context = await browser.newContext({
      viewport: { width: variant.width, height: variant.height },
      colorScheme: variant.theme,
      reducedMotion: 'reduce',
      deviceScaleFactor: 1,
      serviceWorkers: 'block',
      locale: 'fr-FR',
    });
    for (const spec of pages) {
      const page = await context.newPage();
      await page.addInitScript(() => {
        let seed = 0x51f15e;
        Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; };
      });
      await page.route('**/*', (route) => route.request().url().startsWith(origin) ? route.continue() : route.abort());
      await page.goto(`${origin}${spec.route}`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
      await page.locator(spec.waitFor).first().waitFor({ state: 'visible', timeout: 60_000 });
      await page.waitForFunction((theme) => document.documentElement.dataset.theme === theme, variant.theme, { timeout: 5000 });
      await page.evaluate(async () => {
        // Les images `loading="lazy"` hors écran ne se chargent pas seules et `img.decode()`
        // peut alors attendre sans fin (le job CI a expire avant la premiere capture).
        // Force le chargement et borne l’attente par une minuterie.
        const images = [...document.images];
        for (const img of images) img.loading = 'eager';
        const settled = (img) => img.complete ? Promise.resolve() : new Promise((resolve) => {
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
        });
        const limit = new Promise((resolve) => setTimeout(resolve, 8000));
        await Promise.race([Promise.all([...images.map(settled), document.fonts?.ready]), limit]);
        window.scrollTo(0, 0);
      });
      await page.mouse.move(0, 0);
      await page.waitForTimeout(120);
      const target = localFile(destination, spec.id, variant.name);
      mkdirSync(dirname(target), { recursive: true });
      await page.screenshot({ path: target, fullPage: true, animations: 'disabled' });
      paths.push({ page: spec.id, label: spec.label, variant: variant.name, path: target });
      console.log(`capture ${spec.id}/${variant.name} -> ${target.slice(ROOT.length + 1)}`);
      await page.close();
    }
    await context.close();
  }
  return paths;
}

async function comparePng(browser, beforePath, afterPath, diffPath, threshold) {
  const page = await browser.newPage({ viewport: { width: 1, height: 1 } });
  const before = readFileSync(beforePath).toString('base64');
  const after = readFileSync(afterPath).toString('base64');
  const result = await page.evaluate(async ({ before, after, threshold }) => {
    const decode = (data) => new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = `data:image/png;base64,${data}`;
    });
    const [a, b] = await Promise.all([decode(before), decode(after)]);
    const width = Math.max(a.width, b.width);
    const height = Math.max(a.height, b.height);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#ddd';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(a, 0, 0);
    const left = ctx.getImageData(0, 0, width, height);
    ctx.fillStyle = '#ddd';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(b, 0, 0);
    const right = ctx.getImageData(0, 0, width, height);
    const diff = ctx.createImageData(width, height);
    let changed = 0;
    for (let i = 0; i < left.data.length; i += 4) {
      const differs = Math.abs(left.data[i] - right.data[i]) > threshold
        || Math.abs(left.data[i + 1] - right.data[i + 1]) > threshold
        || Math.abs(left.data[i + 2] - right.data[i + 2]) > threshold
        || Math.abs(left.data[i + 3] - right.data[i + 3]) > threshold;
      if (differs) {
        changed++;
        diff.data[i] = 255; diff.data[i + 1] = 0; diff.data[i + 2] = 170; diff.data[i + 3] = 230;
      } else {
        const gray = Math.round((left.data[i] + left.data[i + 1] + left.data[i + 2]) / 9);
        diff.data[i] = gray; diff.data[i + 1] = gray; diff.data[i + 2] = gray; diff.data[i + 3] = 255;
      }
    }
    ctx.putImageData(diff, 0, 0);
    return { width, height, changedPixels: changed, totalPixels: width * height, percent: changed * 100 / (width * height), png: canvas.toDataURL('image/png').split(',')[1] };
  }, { before, after, threshold });
  await page.close();
  mkdirSync(dirname(diffPath), { recursive: true });
  writeFileSync(diffPath, Buffer.from(result.png, 'base64'));
  delete result.png;
  return result;
}

async function main() {
  const [mode, ...args] = process.argv.slice(2);
  if (!mode || mode === '--help' || mode === '-h') { usage(); return 0; }
  if (!['capture', 'compare'].includes(mode)) { usage(); throw new Error(`Mode inconnu : ${mode}`); }
  let threshold = 8;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--threshold' && args[i + 1]) threshold = Number(args[++i]);
    else throw new Error(`Option inconnue : ${args[i]}`);
  }
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 255) throw new Error('--threshold doit être entre 0 et 255.');
  const playwright = loadPlaywright();
  const { origin, child } = await startServer();
  let browser;
  try {
    browser = await playwright.chromium.launch();
    if (mode === 'capture') {
      rmSync(REFERENCE_ROOT, { recursive: true, force: true });
      const paths = await captureAll(browser, origin, REFERENCE_ROOT);
      console.log(`Références écrites : ${paths.length} captures (${pagesToCapture().length} pages × ${VARIANTS.length} variantes) dans ${REFERENCE_ROOT}`);
      return 0;
    }
    if (!existsSync(REFERENCE_ROOT)) throw new Error(`Références absentes : lancez d’abord « node scripts/visual_regression.mjs capture » (${REFERENCE_ROOT}).`);
    rmSync(CURRENT_ROOT, { recursive: true, force: true });
    rmSync(DIFF_ROOT, { recursive: true, force: true });
    const paths = await captureAll(browser, origin, CURRENT_ROOT);
    const results = [];
    for (const capture of paths) {
      const reference = localFile(REFERENCE_ROOT, capture.page, capture.variant);
      if (!existsSync(reference)) {
        results.push({ ...capture, changed: true, missingReference: true, differencePercent: null });
        console.log(`RÉFÉRENCE ABSENTE ${capture.page}/${capture.variant}`);
        continue;
      }
      const diffPath = localFile(DIFF_ROOT, capture.page, capture.variant);
      const diff = await comparePng(browser, reference, capture.path, diffPath, threshold);
      const changed = diff.percent > 0;
      results.push({ ...capture, changed, differencePercent: Number(diff.percent.toFixed(4)), diffPath, dimensions: `${diff.width}x${diff.height}` });
      console.log(`${changed ? 'MODIFIÉ' : 'identique'} ${capture.page}/${capture.variant}: ${diff.percent.toFixed(4)} %${changed ? ` — ${diffPath}` : ''}`);
    }
    const report = { comparedAt: new Date().toISOString(), threshold, results };
    mkdirSync(LOCAL_ROOT, { recursive: true });
    writeFileSync(join(LOCAL_ROOT, 'comparison.json'), `${JSON.stringify(report, null, 2)}\n`);
    const changed = results.filter((result) => result.changed).length;
    console.log(`\nComparaison : ${changed}/${results.length} captures modifiées. Rapport : ${join(LOCAL_ROOT, 'comparison.json')}`);
    // A visual change is informational: callers can report it without failing unrelated checks.
    return 0;
  } finally {
    if (browser) await browser.close().catch(() => {});
    child.kill();
  }
}

main().then((status) => { process.exitCode = status; }).catch((error) => {
  console.error(`Erreur : ${error.message}`);
  process.exitCode = 1;
});
