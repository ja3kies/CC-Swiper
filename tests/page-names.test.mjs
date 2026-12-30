import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLibrary, query, creators } from '../assets/js/core/library.js';

test('un nom de page plus complet remplace le nom du catalogue ; le titre de la page s’affiche', () => {
  const catalog = [
    { id: '1', title: 'AdelaHair', creator: 'simsmaker', filename: 'AdelaHair.package', category: 'CAS', subcategory: '', description: '', links: [] },
    { id: '2', title: 'BeaHair', creator: 'simsmaker', filename: 'BeaHair.package', category: 'CAS', subcategory: '', description: '', links: [] },
    { id: '3', title: 'CoraHair', creator: 'SimsMaker', filename: 'CoraHair.package', category: 'CAS', subcategory: '', description: '', links: [] },
  ];
  const items = [...buildLibrary({ catalog, pageNames: { creators: { simsmaker: 'SimsMaker' }, titles: { 1: 'Adela Hair' } } }).values()];
  assert.deepEqual([items[0].title, items[0].creator, catalog[0].title], ['Adela Hair', 'SimsMaker', 'AdelaHair']);
  // « SimsMaker » est plus complet que « simsmaker » (majuscules en plus) : il s’applique à toutes les fiches.
  assert.equal(items[1].creator, 'SimsMaker');
  assert.equal(items[2].creator, 'SimsMaker');
  assert.equal(creators(items)[0].name, 'SimsMaker');
  assert.equal(query(items, { q: 'adelahair' }).length, 1);
});

test('un nom de page moins complet ou avec un caractère spécial ne remplace pas le catalogue', () => {
  const catalog = [
    { id: 'a', title: 'Hair A', creator: 'Northern Siberia Winds', filename: 'a.package', category: 'CAS', subcategory: '', description: '', links: [] },
    { id: 'b', title: 'Hair B', creator: 'khlia', filename: 'b.package', category: 'CAS', subcategory: '', description: '', links: [] },
    { id: 'c', title: 'Hair C', creator: 'simsxen', filename: 'c.package', category: 'CAS', subcategory: '', description: '', links: [] },
    { id: 'd', title: 'Hair D', creator: 'melanie', filename: 'd.package', category: 'CAS', subcategory: '', description: '', links: [] },
  ];
  const pageNames = { creators: {
    'Northern Siberia Winds': 'northern siberia winds',
    khlia: '⋆｡‧˚ʚ🧸𝓀𝒽𝓁𝒾𝒶 ɞ˚‧｡⋆',
    simsxen: 'Simsxen 🧸',
    melanie: 'Mélanie',
  } };
  const items = [...buildLibrary({ catalog, pageNames }).values()];
  // La page est en minuscules : moins complète que le catalogue.
  assert.equal(items[0].creator, 'Northern Siberia Winds');
  // Emoji et symboles décoratifs : refusés.
  assert.equal(items[1].creator, 'khlia');
  assert.equal(items[2].creator, 'simsxen');
  // Accent et majuscule en plus : la page est plus complète, elle gagne.
  assert.equal(items[3].creator, 'Mélanie');
  const names = creators(items).map((c) => c.name);
  assert.ok(names.includes('Northern Siberia Winds') && names.includes('Mélanie'));
  assert.equal(names.some((name) => /🧸|[\u{1D400}-\u{1D7FF}]/u.test(name)), false);
});

test('tirets, points et apostrophes restent admis dans un nom de page', () => {
  const catalog = [
    { id: 'x', title: 'X', creator: 'ann.sims', filename: 'x.package', category: 'CAS', subcategory: '', description: '', links: [] },
    { id: 'y', title: 'Y', creator: "lea'sims", filename: 'y.package', category: 'CAS', subcategory: '', description: '', links: [] },
    { id: 'z', title: 'Z', creator: 'sim-studio', filename: 'z.package', category: 'CAS', subcategory: '', description: '', links: [] },
  ];
  const pageNames = { creators: { 'ann.sims': 'Ann.Sims', "lea'sims": "Léa'Sims", 'sim-studio': 'Sim-Studio' } };
  const items = [...buildLibrary({ catalog, pageNames }).values()];
  assert.deepEqual(items.map((it) => it.creator), ['Ann.Sims', "Léa'Sims", 'Sim-Studio']);
});
