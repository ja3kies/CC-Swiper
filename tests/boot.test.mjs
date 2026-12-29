// Gardes du démarrage : chaque module est gardé hors ligne par le service worker.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

test('sw.js liste tous les modules', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const dir of ['core', 'connectors', 'ui']) {
    for (const file of readdirSync(new URL(`../assets/js/${dir}`, import.meta.url))) {
      assert.ok(sw.includes(`'${file.replace('.js', '')}'`), `${dir}/${file} absent de sw.js`);
    }
  }
});
