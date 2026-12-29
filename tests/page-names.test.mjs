import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLibrary, query } from '../assets/js/core/library.js';

test('le nom lu sur la page s’affiche, sans toucher au catalogue', () => {
  const catalog = [{ id: '1', title: 'AdelaHair', creator: 'simsmaker', filename: 'AdelaHair.package', category: 'CAS', subcategory: '', description: '', links: [] }];
  const items = [...buildLibrary({ catalog, pageNames: { creators: { simsmaker: 'SimsMaker' }, titles: { 1: 'Adela Hair' } } }).values()];
  assert.deepEqual([items[0].title, items[0].creator, catalog[0].title], ['Adela Hair', 'SimsMaker', 'AdelaHair']);
  assert.equal(query(items, { q: 'adelahair' }).length, 1);
});
