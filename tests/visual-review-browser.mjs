import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.ndjson': 'application/x-ndjson', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.webp': 'image/webp' };
async function loadPlaywright() {
  try { return await import('playwright'); } catch { /* uses the workspace supplied browser */ }
  const dir = process.env.PLAYWRIGHT_DIR;
  if (!dir) throw new Error('Playwright absent : définis PLAYWRIGHT_DIR.');
  return createRequire(join(dir, 'package.json'))('playwright');
}
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    let file = normalize(join(ROOT, path));
    if (file !== ROOT.replace(new RegExp(`${sep}$`), '') && !file.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) { res.writeHead(403).end(); return; }
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(await readFile(file));
  } catch { res.writeHead(404).end('not found'); }
});

const { chromium } = await loadPlaywright();
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'fr-FR', reducedMotion: 'reduce', serviceWorkers: 'block' });
  await context.addInitScript(() => localStorage.setItem('oobega.theme', 'dark'));
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await context.route('**/*', (route) => route.request().url().startsWith(origin) ? route.continue() : route.abort());
  const page = await context.newPage();
  await page.goto(`${origin}/?review=1#/createurs`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.page-head h1');
  await page.waitForSelector('#visualReviewRoot .visual-review-panel');
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  const contrast = await page.locator('.visual-review-panel').evaluate((panel) => {
    const rgb = (value) => { const match = String(value).match(/rgba?\(([^)]+)\)/); return match ? match[1].split(/[ ,/]+/).filter(Boolean).slice(0, 3).map(Number) : null; };
    const luminance = (values) => { const channels = values.map((channel) => { const c = channel / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }); return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2]; };
    return [...panel.querySelectorAll('h2, h3, p, label, button, code, strong, span, textarea')].filter((el) => el.getClientRects().length).map((el) => {
      const foreground = rgb(getComputedStyle(el).color);
      let background = rgb(getComputedStyle(el).backgroundColor);
      if (!background || background.every((channel) => channel === 0)) background = rgb(getComputedStyle(panel).backgroundColor);
      const a = luminance(foreground), b = luminance(background);
      return { text: el.textContent.trim().slice(0, 50), ratio: (Math.max(a, b) + .05) / (Math.min(a, b) + .05) };
    });
  });
  assert.ok(contrast.every((item) => item.ratio >= 4.5), `contraste insuffisant : ${JSON.stringify(contrast.filter((item) => item.ratio < 4.5))}`);
  await page.locator('.page-head h1').click();
  await page.waitForFunction(() => document.querySelector('.visual-review-selection code')?.textContent.includes('h1'));
  assert.match(await page.locator('.visual-review-element').textContent(), /Créateurs/);
  console.log('ok - le paramètre URL active la revue et sélectionne un élément');
  console.log('ok - le panneau sombre garde 4,5:1 sur ses textes');

  await page.locator('#visualReviewNote').fill('Augmenter le contraste du titre.');
  await page.getByRole('button', { name: 'Pointer' }).click();
  await page.keyboard.press('Enter'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Shift+ArrowDown'); await page.keyboard.press('Enter');
  assert.match(await page.locator('.visual-review-mark').textContent(), /Pointe/);
  console.log('ok - le pointeur se dessine aussi au clavier');
  await page.getByRole('button', { name: 'Entourer' }).click();
  await page.mouse.move(400, 300); await page.mouse.down(); await page.mouse.move(460, 355, { steps: 3 }); await page.mouse.up();
  await page.evaluate(() => {
    const source = document.createElement('canvas'); source.width = 1440; source.height = 900;
    const context = source.getContext('2d'); context.fillStyle = '#f8f9fc'; context.fillRect(0, 0, source.width, source.height); context.fillStyle = '#170b42'; context.fillRect(360, 270, 180, 140);
    const stream = source.captureStream(1);
    Object.defineProperty(navigator.mediaDevices, 'getDisplayMedia', { configurable: true, value: async () => stream });
  });
  await page.getByRole('button', { name: 'Capturer la zone' }).click();
  await page.waitForSelector('.visual-review-capture-download');
  await page.getByRole('button', { name: 'Enregistrer la note' }).click();
  const records = await page.evaluate(() => JSON.parse(localStorage.getItem('oobega.visual-review.v1') || '{}'));
  const [pageKey] = Object.keys(records);
  assert.ok(pageKey.startsWith('/#/createurs'));
  assert.equal(records[pageKey].length, 1);
  assert.match(records[pageKey][0].selector, /h1/);
  assert.match(records[pageKey][0].text, /Créateurs/);
  assert.equal(records[pageKey][0].note, 'Augmenter le contraste du titre.');
  assert.equal(records[pageKey][0].annotation.kind, 'circle');
  assert.ok(records[pageKey][0].annotation.x2 > records[pageKey][0].annotation.x1);
  assert.match(records[pageKey][0].capture, /^data:image\/jpeg;base64,/);
  assert.equal(await page.locator('.visual-review-notes li').count(), 1);
  await page.getByRole('button', { name: 'Copier pour l’agent' }).click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  assert.match(copied, /Revue visuelle/);
  assert.match(copied, /Augmenter le contraste du titre/);
  assert.match(copied, /Notes de la page/);
  assert.match(copied, /Capture : image locale disponible/);
  assert.match(copied, /Sélecteur CSS/);
  console.log('ok - la note et le repère relatif sont enregistrés, puis copiés en Markdown');
  await page.evaluate(() => { location.hash = '#/boutique'; });
  await page.waitForFunction(() => location.hash.startsWith('#/boutique'));
  assert.equal(await page.locator('.visual-review-notes li').count(), 0);
  await page.evaluate(() => { location.hash = '#/createurs'; });
  await page.waitForFunction(() => location.hash === '#/createurs');
  await page.waitForFunction(() => document.querySelectorAll('.visual-review-notes li').length === 1);
  console.log('ok - les notes restent isolées par page et reviennent au retour');
  await context.close();

  const cleanContext = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'fr-FR', reducedMotion: 'reduce', serviceWorkers: 'block' });
  await cleanContext.route('**/*', (route) => route.request().url().startsWith(origin) ? route.continue() : route.abort());
  const cleanPage = await cleanContext.newPage();
  await cleanPage.goto(`${origin}/#/createurs?cq=__review_no_results__`, { waitUntil: 'domcontentloaded' });
  await cleanPage.waitForSelector('.page-head h1');
  await cleanPage.waitForSelector('#creatorList .empty');
  const before = await cleanPage.locator('#view').innerHTML();
  assert.equal(await cleanPage.locator('#visualReviewRoot').count(), 0);
  await cleanPage.keyboard.press('Alt+Shift+r');
  await cleanPage.waitForSelector('#visualReviewRoot');
  await cleanPage.keyboard.press('Escape');
  await cleanPage.waitForFunction(() => !document.querySelector('#visualReviewRoot'));
  assert.equal(await cleanPage.locator('#view').innerHTML(), before);
  assert.equal(await cleanPage.evaluate(() => localStorage.getItem('oobega.visual-review.v1')), null);
  console.log('ok - le raccourci active et ferme l’outil; la page retrouve son DOM initial sans note');
  await cleanContext.close();

  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR', isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await mobileContext.route('**/*', (route) => route.request().url().startsWith(origin) ? route.continue() : route.abort());
  const mobile = await mobileContext.newPage();
  await mobile.goto(`${origin}/?review=1#/createurs`, { waitUntil: 'domcontentloaded' });
  await mobile.waitForSelector('.visual-review-panel');
  const dimensions = await mobile.locator('.visual-review-panel').evaluate((el) => ({ width: el.getBoundingClientRect().width, viewport: innerWidth, scroll: document.documentElement.scrollWidth }));
  assert.ok(dimensions.width <= dimensions.viewport);
  assert.ok(dimensions.scroll <= dimensions.viewport);
  console.log('ok - le panneau tient sur un écran mobile de 390 px');
  await mobileContext.close();
} finally {
  await browser.close(); server.close();
}
