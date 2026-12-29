// Gardes du démarrage : chaque module est gardé hors ligne par le service worker.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

test('sw.js liste tous les modules', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const dir of ['core', 'connectors', 'ui']) {
    for (const file of readdirSync(new URL(`../assets/js/${dir}`, import.meta.url))) {
      assert.ok(sw.includes(`'${file.replace('.js', '')}'`), `${dir}/${file} absent de sw.js`);
    }
  }
});

test('sw.js précache seulement des fichiers qui existent', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const block = sw.match(/const ASSETS = \[([\s\S]*?)\];/);
  assert.ok(block, 'liste ASSETS introuvable dans sw.js');
  const assets = vm.runInNewContext(`[${block[1]}]`);
  assert.ok(assets.length > 40, `trop peu de fichiers précachés (${assets.length})`);
  for (const entry of assets) {
    const rel = entry.replace(/^\.\//, '');
    if (!rel) continue; // './' = la page d’accueil
    assert.equal(existsSync(new URL(`../${rel}`, import.meta.url)), true, `${entry} absent du dépôt`);
  }
});

test('public visé : seulement les marques explicites', async () => {
  const { audienceOf } = await import('../assets/js/core/kind.js');
  const cases = [['Morgan_Hair_F_V1', ['f']], ['serenity_am_RamonTop', ['m']], ['Brand_fTop_Mini_Dress', ['f']], ['CozyFittedBeanie_M', ['m']],
    ['EnriqueS4_yfHair_Romina', ['f']], ['Child Sneakers F', ['k']], ['Sneakers_au', ['f', 'm']], ['3D EYELASHES N3 M-SIZE', []], ['MMSIMS Eyelash v17 B M', []], ['It Girl Top', []]];
  for (const [filename, expected] of cases) assert.deepEqual(audienceOf({ filename: `${filename}.package`, category: 'CAS' }), expected, filename);
  assert.deepEqual(audienceOf({ filename: 'Male chair.package', category: 'Build & Buy' }), []);
});
