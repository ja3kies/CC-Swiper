import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLibrary } from '../assets/js/core/library.js';
import { discoverModel, heroPicks, trendList } from '../assets/js/core/discover.js';

const catalog = [
  { id: 'a1', filename: 'a1.package', title: 'A1', creator: 'Ada', category: 'CAS', subcategory: 'Cheveux, pilosité & cils', previewUrl: 'https://example.test/a1.jpg' },
  { id: 'a2', filename: 'a2.package', title: 'A2', creator: 'Ada', category: 'CAS', subcategory: 'Vêtements', previewUrl: 'https://example.test/a2.jpg' },
  { id: 'b1', filename: 'b1.package', title: 'B1', creator: 'Bea', category: 'CAS', subcategory: 'Cheveux, pilosité & cils', previewUrl: 'https://example.test/b1.jpg' },
  { id: 'c1', filename: 'c1.package', title: 'C1', creator: 'Cleo', category: 'CAS', subcategory: 'Chaussures', previewUrl: 'https://example.test/c1.jpg' },
  { id: 'd1', filename: 'd1.package', title: 'D1', creator: 'Dora', category: 'Build & Buy', subcategory: '', previewUrl: 'https://example.test/d1.jpg' },
];
const items = () => [...buildLibrary({ catalog }).values()];

test('Découvrir : la loge change de pièces par tour', () => {
  const visual = items().filter((it) => it.category === 'CAS');
  assert.deepEqual(heroPicks(visual, 0).map((it) => it.id), ['a1', 'b1', 'c1']);
  assert.deepEqual(heroPicks(visual, 1).map((it) => it.id), ['a2', 'a1', 'b1']);
  assert.deepEqual(heroPicks(visual, -1).map((it) => it.id), ['b1', 'c1', 'a2']);
});

test('Découvrir : Tendance prend une pièce par créateur, les plus présents d’abord', () => {
  assert.deepEqual(trendList(items()).map((it) => it.id), ['a1', 'b1', 'c1', 'a2']);
  assert.deepEqual(trendList(items(), { exclude: new Set(['a1']) }).map((it) => it.id), ['a2', 'b1', 'c1']);
});

test('Découvrir : le modèle donne les CTA et les rayons sans DOM', () => {
  const empty = discoverModel({ items: items(), turn: 0, connected: false });
  assert.deepEqual(empty.secondary, ['Essayer une tenue', '#/cabine']);
  assert.deepEqual(empty.picked.map((it) => it.id), ['a1', 'b1', 'c1']);
  assert.deepEqual(empty.trend.map((it) => it.id), ['a2']);
  assert.deepEqual(empty.quick.map(([label]) => label), ['Cheveux', 'Vêtements', 'Chaussures']);
  assert.deepEqual(empty.rays.map(([c]) => c), ['CAS', 'Build & Buy']);
  assert.equal(discoverModel({ items: items(), turn: 0, connected: true }).secondary[1], '#/mods');
  const saved = items().map((it) => (it.id === 'a1' ? { ...it, saved: true } : it));
  assert.deepEqual(discoverModel({ items: saved, turn: 0 }).secondary, ['Ouvrir mon coffre', '#/vault']);
});
