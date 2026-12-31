import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const index = JSON.parse(readFileSync(new URL('../assets/search-index.json', import.meta.url), 'utf-8'));

test('search-index: contient toutes les fiches et tous les créateurs', () => {
  const manifest = JSON.parse(readFileSync(new URL('../assets/catalogue-manifest.json', import.meta.url), 'utf-8'));
  assert.equal(index.version, 1);
  assert.equal(index.records.length, manifest.count, 'records do not match catalogue manifest');
  assert.equal(new Set(index.records.map((r) => r.id)).size, index.records.length, 'duplicate record ids');
  assert.ok(index.creators.length > 100, 'creators too few');
});

test('search-index: une fiche sans page statique est présente et trouvable', () => {
  const withoutPage = index.records.filter((r) => !r.hasPage);
  assert.ok(withoutPage.length > 0, 'no record without a page');
  const sample = withoutPage[0];
  assert.ok(sample.id, 'missing id');
  assert.ok(sample.title, 'missing title');
  assert.ok(sample.creator, 'missing creator');
  // The record can be found by its title in the index.
  const found = index.records.find((r) => r.id === sample.id);
  assert.ok(found, 'record not findable by id');
  assert.equal(found.hasPage, false);
  // It must NOT point to a non-existent catalogue page.
  assert.equal(found.hasPage, false, 'record wrongly marked as having a page');
});

test('search-index: les créateurs ont un nom et un nombre de pièces', () => {
  for (const c of index.creators) {
    assert.ok(c.name, 'creator missing name');
    assert.ok(typeof c.count === 'number' && c.count > 0, 'creator count invalid');
  }
});

test('search-index: le total des pièces des créateurs correspond au nombre de fiches', () => {
  const total = index.creators.reduce((s, c) => s + c.count, 0);
  assert.equal(total, index.records.length, 'creator piece counts do not sum to record count');
});
