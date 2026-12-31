import test from 'node:test';
import assert from 'node:assert/strict';
import { compareInventory, groupInventoryKits, normalizeInventoryName, parseInventoryNames } from '../assets/js/core/mod-inventory.js';

test('l’import ne conserve que les noms .package et accepte les chemins collés', () => {
  assert.deepEqual(parseInventoryNames('Mods\\hair.package\n2. dress.package\nreadme.txt\n• skin.package.disabled'), [
    'hair.package', 'dress.package', 'skin.package.disabled',
  ]);
  assert.equal(normalizeInventoryName('C:\\Mods\\hair.package'), 'hair');
  assert.deepEqual(parseInventoryNames([{ name: 'one.package' }, { name: 'not-a-mod.zip' }]), ['one.package']);
});

test('correspond d’abord au nom de fichier puis au titre normalisé', () => {
  const catalog = [
    { id: 'a', filename: 'hair.package', title: 'Natural Hair' },
    { id: 'b', filename: 'other-file.package', title: 'Modern Chair' },
    { id: 'c', filename: 'missing.package', title: 'Evening Dress' },
  ];
  const result = compareInventory(catalog, ['HAIR.package', 'Modern-Chair.package', 'strange.package']);
  assert.deepEqual(result.recognized.map((row) => row.item.id), ['a', 'b']);
  assert.deepEqual(result.unknown.map((row) => row.name), ['strange.package']);
  assert.deepEqual(result.missing.map((row) => row.id), ['c']);
});

test('compte les doublons sans inventer de fiche pour les fichiers inconnus', () => {
  const result = compareInventory([{ id: 'a', filename: 'hair.package', title: 'Natural Hair' }], [
    'Hair.package', 'folder/HAIR.package', 'unknown.package', 'UNKNOWN.package',
  ]);
  assert.equal(result.files.length, 4);
  assert.equal(result.recognized.length, 2);
  assert.equal(result.unknown.length, 2);
  assert.equal(result.duplicates.length, 2);
  assert.equal(result.owned.length, 1);
});

test('calcule le total du kit depuis les pages officielles partagées ou les titres', () => {
  const catalog = [
    { id: 'a', filename: 'a.package', title: 'Ilyana Hair V1', links: [{ kind: 'cc-page', url: 'https://creator.test/post/1' }] },
    { id: 'b', filename: 'b.package', title: 'Ilyana Hair V2', links: [{ kind: 'cc-page', url: 'https://creator.test/post/1' }] },
    { id: 'c', filename: 'c.package', title: 'Mira Set A' },
    { id: 'd', filename: 'd.package', title: 'Mira Set B' },
    { id: 'e', filename: 'e.package', title: 'Unrelated item' },
  ];
  const result = compareInventory(catalog, ['a.package', 'Mira Set A.package']);
  assert.deepEqual(result.kits.map((kit) => [kit.owned, kit.items.length]), [[1, 2], [1, 2]]);
  assert.equal(result.kits[0].officialUrl, 'https://creator.test/post/1');
  assert.equal(groupInventoryKits(catalog).length, 2);
});
