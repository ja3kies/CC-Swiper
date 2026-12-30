import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLibrary, query, creators } from '../assets/js/core/library.js';

test('l’écriture du catalogue reste pour le créateur ; le titre de la page s’affiche', () => {
  const catalog = [
    { id: '1', title: 'AdelaHair', creator: 'simsmaker', filename: 'AdelaHair.package', category: 'CAS', subcategory: '', description: '', links: [] },
    { id: '2', title: 'BeaHair', creator: 'simsmaker', filename: 'BeaHair.package', category: 'CAS', subcategory: '', description: '', links: [] },
    { id: '3', title: 'CoraHair', creator: 'SimsMaker', filename: 'CoraHair.package', category: 'CAS', subcategory: '', description: '', links: [] },
  ];
  const items = [...buildLibrary({ catalog, pageNames: { creators: { simsmaker: 'SimsMaker' }, titles: { 1: 'Adela Hair' } } }).values()];
  assert.deepEqual([items[0].title, items[0].creator, catalog[0].title], ['Adela Hair', 'simsmaker', 'AdelaHair']);
  // Variante la plus fréquente du catalogue, pas l’écriture de la page.
  assert.equal(items[1].creator, 'simsmaker');
  assert.equal(items[2].creator, 'simsmaker');
  assert.equal(query(items, { q: 'adelahair' }).length, 1);
});

test('un nom du catalogue en majuscules garde son écriture malgré la page', () => {
  const catalog = [{ id: 'a', title: 'Hair A', creator: 'Northern Siberia Winds', filename: 'a.package', category: 'CAS', subcategory: '', description: '', links: [] }];
  const items = [...buildLibrary({ catalog, pageNames: { creators: { 'Northern Siberia Winds': 'northern siberia winds' } } }).values()];
  assert.equal(items[0].creator, 'Northern Siberia Winds');
  assert.equal(creators(items)[0].name, 'Northern Siberia Winds');
});
