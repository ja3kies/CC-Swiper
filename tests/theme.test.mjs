import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync('assets/theme.js', 'utf-8');

function run({ system = 'light', stored = null, button = true } = {}) {
  const attrs = new Map();
  const listeners = new Map();
  const mediaListeners = [];
  const store = new Map();
  if (stored != null) store.set('oobega.theme', stored);
  const meta = { content: '', setAttribute(name, value) { if (name === 'content') this.content = value; } };
  const toggle = button ? {
    setAttribute(name, value) { attrs.set(name, value); },
    addEventListener(type, fn) { listeners.set(type, fn); },
  } : null;
  const documentElement = { dataset: {} };
  const document = {
    documentElement,
    readyState: 'complete',
    addEventListener() {},
    getElementById(id) { return id === 'themeToggle' ? toggle : null; },
    querySelector(selector) { return selector.includes('theme-color') ? meta : null; },
  };
  const window = {
    document,
    matchMedia(query) {
      assert.equal(query, '(prefers-color-scheme: dark)');
      return {
        get matches() { return system === 'dark'; },
        addEventListener(type, fn) { if (type === 'change') mediaListeners.push(fn); },
      };
    },
    localStorage: {
      getItem(key) { return store.has(key) ? store.get(key) : null; },
      setItem(key, value) { store.set(key, value); },
    },
  };
  vm.runInNewContext(code, { window, document, console });
  return {
    documentElement, attrs, store, meta,
    click() { listeners.get('click')?.(); },
    systemChange(next) {
      system = next;
      for (const fn of mediaListeners) fn();
    },
  };
}

test('thème : suit le réglage du système par défaut', () => {
  assert.equal(run({ system: 'dark' }).documentElement.dataset.theme, 'dark');
  assert.equal(run({ system: 'light' }).documentElement.dataset.theme, 'light');
});

test('thème : un choix enregistré remplace le réglage du système', () => {
  assert.equal(run({ system: 'dark', stored: 'light' }).documentElement.dataset.theme, 'light');
  assert.equal(run({ system: 'light', stored: 'dark' }).documentElement.dataset.theme, 'dark');
});

test('thème : le bouton bascule, garde le choix et met à jour ses libellés', () => {
  const env = run({ system: 'light' });
  assert.equal(env.attrs.get('aria-pressed'), 'false');
  assert.equal(env.attrs.get('aria-label'), 'Passer au thème sombre');
  env.click();
  assert.equal(env.documentElement.dataset.theme, 'dark');
  assert.equal(env.store.get('oobega.theme'), 'dark');
  assert.equal(env.attrs.get('aria-pressed'), 'true');
  assert.equal(env.attrs.get('aria-label'), 'Passer au thème clair');
  assert.equal(env.meta.content, '#0D0924');
  env.click();
  assert.equal(env.documentElement.dataset.theme, 'light');
  assert.equal(env.store.get('oobega.theme'), 'light');
});

test('thème : sans choix manuel, un changement du système s’applique', () => {
  const env = run({ system: 'light' });
  env.systemChange('dark');
  assert.equal(env.documentElement.dataset.theme, 'dark');
  env.systemChange('light');
  assert.equal(env.documentElement.dataset.theme, 'light');
});

test('thème : après un choix manuel, le système ne l’écrase plus', () => {
  const env = run({ system: 'light' });
  env.click(); // dark
  env.systemChange('light');
  assert.equal(env.documentElement.dataset.theme, 'dark');
  env.systemChange('dark');
  assert.equal(env.documentElement.dataset.theme, 'dark');
});

test('thème : le script est chargé avant la feuille de style (pas de flash)', () => {
  for (const file of ['index.html', 'confidentialite.html', 'signaler.html']) {
    const html = readFileSync(file, 'utf-8');
    const script = html.indexOf('<script src="./assets/theme.js"></script>');
    const css = html.indexOf('<link rel="stylesheet" href="./assets/styles.css">');
    assert.ok(script > 0, `${file} : script du thème absent`);
    assert.ok(css > script, `${file} : le script doit venir avant styles.css`);
  }
  const html = readFileSync('index.html', 'utf-8');
  assert.ok(html.includes('id="themeToggle"'), 'bouton de thème absent de l’en-tête');
  assert.ok(html.includes('name="color-scheme"'), 'meta color-scheme absent');
});

test('thème : la palette sombre existe dans la feuille de style', () => {
  const css = readFileSync('assets/styles.css', 'utf-8');
  assert.match(css, /:root\[data-theme='dark'\]\s*\{/);
  assert.match(css, /color-scheme:\s*dark/);
  assert.match(css, /\.theme-toggle\s*\{/);
});
