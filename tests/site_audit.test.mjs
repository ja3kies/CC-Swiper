import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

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
  '.hero',
  '.aisle-bar',
  '.search',
  '.lookbook',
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

test('mascotte : les huit émoticônes existent et sont des SVG sans script', () => {
  for (const name of ['bookmark', 'error', 'filter', 'refresh', 'searching', 'settings', 'success', 'upload']) {
    const file = `assets/brand/emotes/emote-${name}.svg`;
    assert.equal(existsSync(file), true, file);
    const svg = read(file);
    assert.ok(svg.includes('<svg xmlns="http://www.w3.org/2000/svg"'), file);
    assert.equal(/<script/i.test(svg), false, file);
  }
});
