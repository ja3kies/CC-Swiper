// Parcours nouvel utilisateur : le coffre est vierge, aucun jeton en clair dans IndexedDB,
// le mot de passe est demandé avant l’enregistrement, la clé est stockée chiffrée,
// puis la page rechargée reste verrouillée.
// Lancement : node tests/nouvel-utilisateur.mjs (Playwright + Chromium requis, comme tests/smoke.mjs ; PLAYWRIGHT_DIR possible).
import { createServer } from 'node:http';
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
const TIMEOUT = 90_000;
const TOKEN = 'fake-curseforge-browser-key-9f3c';
const PASSWORD = 'mot-de-passe-de-test-42';
const steps = [];
const step = async (name, fn) => { await fn(); steps.push(name); console.log(`ok - ${name}`); };

async function loadPlaywright() {
  try { return await import('playwright'); } catch { /* essaie le dossier fourni */ }
  const dir = process.env.PLAYWRIGHT_DIR;
  if (!dir) throw new Error('Playwright absent : installe-le (npm install playwright) ou définis PLAYWRIGHT_DIR.');
  return createRequire(join(dir, 'package.json'))('playwright');
}

const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    let file = normalize(join(ROOT, path));
    if (file !== ROOT.replace(new RegExp(`${sep}$`), '') && !file.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) {
      res.writeHead(403).end(); return;
    }
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
  }
});

const { chromium } = await loadPlaywright();
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
// Contexte vierge : aucun stockage, aucun cookie, aucun service worker partagé.
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'fr-FR', serviceWorkers: 'block' });
await context.route('**/*', (route) => (route.request().url().startsWith(origin) ? route.continue() : route.abort()));
/* Lecture brute d’IndexedDB, sans passer par le module de l’application. */
await context.addInitScript(() => {
  window.__oobegaTestReadIDB = () => new Promise((resolve, reject) => {
    const request = indexedDB.open('cc-vault-local');
    request.onerror = () => reject(request.error || new Error('IndexedDB illisible'));
    request.onsuccess = () => {
      const db = request.result;
      const names = [...db.objectStoreNames];
      if (!names.length) { db.close(); resolve({}); return; }
      const tx = db.transaction(names, 'readonly');
      const out = {};
      for (const name of names) {
        const req = tx.objectStore(name).getAll();
        req.onsuccess = () => { out[name] = req.result; };
      }
      tx.oncomplete = () => { db.close(); resolve(out); };
      tx.onerror = () => reject(tx.error || new Error('Lecture IndexedDB échouée'));
    };
  });
});
const page = await context.newPage();
const problems = [];
page.on('pageerror', (error) => problems.push(`erreur de page : ${error.message}`));
page.on('console', (msg) => {
  if (msg.type() !== 'error') return;
  const url = msg.location().url || '';
  if (url && !url.startsWith(origin)) return;
  problems.push(`console : ${msg.text()} (${url || 'page'})`);
});
page.on('requestfailed', (req) => { if (req.url().startsWith(origin)) problems.push(`requête locale échouée : ${req.url()}`); });

const rawDump = () => page.evaluate(async () => JSON.stringify(await window.__oobegaTestReadIDB()));

const readPref = (key) => page.evaluate(async (k) => {
  const dump = await window.__oobegaTestReadIDB();
  return (dump.prefs || []).find((row) => row.key === k)?.value ?? null;
}, key);

const waitForStoredPref = async (key) => {
  const deadline = Date.now() + TIMEOUT;
  while (Date.now() < deadline) {
    const value = await readPref(key);
    if (value) return value;
    await page.waitForTimeout(150);
  }
  throw new Error(`préférence « ${key} » absente d’IndexedDB après ${TIMEOUT} ms`);
};

let failed = false;
try {
  await step('site vierge : la page Connexions s’ouvre sans jeton en clair dans IndexedDB', async () => {
    await page.goto(`${origin}/#/connexions`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT });
    await page.waitForSelector('#connectionsBody form[data-token="curseforgeKey"]', { timeout: TIMEOUT });
    const dump = await rawDump();
    assert.ok(!dump.includes(TOKEN), 'un jeton est déjà présent dans IndexedDB');
    assert.equal(await readPref('curseforgeKey'), null, 'une clé CurseForge existe déjà sur un site vierge');
    assert.equal(await readPref('raindropToken'), null, 'un jeton Raindrop existe déjà sur un site vierge');
    const protection = page.locator('section.conn').filter({ hasText: 'Protection des jetons' });
    assert.equal((await protection.locator('.pill').textContent()).trim(), 'Mot de passe requis', 'état initial de protection inattendu');
  });

  await step('ajout d’une clé : le mot de passe est demandé avant tout enregistrement', async () => {
    await page.fill('#cfKey', TOKEN);
    await page.getByRole('button', { name: 'Enregistrer la clé' }).click();
    await page.waitForSelector('#secretDialog[open]', { timeout: TIMEOUT });
    assert.equal((await page.locator('#secretTitle').textContent()).trim(), 'Choisir un mot de passe', 'titre de la demande de mot de passe inattendu');
    const dumpWhileOpen = await rawDump();
    assert.ok(!dumpWhileOpen.includes(TOKEN), 'le jeton est écrit avant la saisie du mot de passe');
    assert.equal(await readPref('curseforgeKey'), null, 'la clé est enregistrée alors que le mot de passe n’est pas saisi');
  });

  await step('la valeur stockée est un objet chiffré, jamais une chaîne lisible', async () => {
    await page.fill('#secretPassword', PASSWORD);
    await page.click('#secretSubmit');
    await page.waitForFunction(() => !document.querySelector('#secretDialog')?.open, null, { timeout: TIMEOUT });
    const stored = await waitForStoredPref('curseforgeKey');
    assert.equal(typeof stored, 'object', `la valeur stockée doit être un objet, reçu ${typeof stored}`);
    assert.ok(!Array.isArray(stored), 'la valeur stockée ne doit pas être un tableau');
    assert.ok(stored.salt && stored.iv && stored.data, 'la boîte chiffrée doit contenir salt, iv et data');
    assert.notEqual(typeof stored, 'string', 'la valeur stockée est une chaîne lisible');
    assert.ok(!JSON.stringify(stored).includes(TOKEN), 'le jeton en clair apparaît dans la boîte chiffrée');
    const dump = await rawDump();
    assert.ok(!dump.includes(TOKEN), 'le jeton en clair apparaît dans IndexedDB');
    assert.ok(!dump.includes(PASSWORD), 'le mot de passe apparaît dans IndexedDB');
    await page.waitForFunction(() => {
      const section = [...document.querySelectorAll('section.conn')].find((el) => el.textContent.includes('Protection des jetons'));
      return section?.querySelector('.pill')?.textContent.trim() === 'Chiffrés';
    }, null, { timeout: TIMEOUT });
  });

  await step('rechargement : le coffre reste verrouillé et le mot de passe est redemandé', async () => {
    await page.reload({ waitUntil: 'domcontentloaded', timeout: TIMEOUT });
    await page.waitForSelector('#connectionsBody form[data-password="unlock"]', { timeout: TIMEOUT });
    const protection = page.locator('section.conn').filter({ hasText: 'Protection des jetons' });
    assert.equal((await protection.locator('.pill').textContent()).trim(), 'Verrouillés', 'l’état verrouillé n’est pas affiché après rechargement');
    assert.equal((await protection.locator('form[data-password="unlock"] button').textContent()).trim(), 'Déverrouiller', 'bouton de déverrouillage absent après rechargement');
    const state = await page.evaluate(async () => {
      const secrets = await import('/assets/js/core/secrets.js');
      return { unlocked: secrets.isUnlocked(), status: await secrets.status() };
    });
    assert.equal(state.unlocked, false, 'les jetons sont déverrouillés sans mot de passe après rechargement');
    assert.equal(state.status.locked, true, 'secrets.status() ne signale pas le coffre verrouillé');
    assert.equal(state.status.sealed, true, 'secrets.status() ne voit pas la boîte chiffrée');
    assert.deepEqual(state.status.plain, [], 'des jetons en clair sont encore présents');
    const stored = await readPref('curseforgeKey');
    assert.equal(typeof stored, 'object', 'la boîte chiffrée a disparu au rechargement');
    assert.ok(!(await rawDump()).includes(TOKEN), 'le jeton en clair est revenu dans IndexedDB');
  });

  await step('aucune erreur de page ni de console', async () => {
    assert.deepEqual(problems, []);
  });
} catch (error) {
  failed = true;
  const lines = [`échec (${steps.length} étapes OK) : ${error.message}`, ...problems];
  for (const line of lines) console.error(line);
  if (process.env.GITHUB_ACTIONS) {
    const flat = lines.join(' | ').replace(/%/g, '%25').replace(/\r?\n/g, '%0A');
    console.error(`::error::${flat}`);
  }
} finally {
  await context.close();
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
console.log(failed ? `ÉCHEC (${steps.length} étapes OK)` : `OK : ${steps.length} étapes`);
process.exit(failed ? 1 : 0);
