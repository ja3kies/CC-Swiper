import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupCreatorKits } from '../assets/js/core/creator-kits.js';

const item = (id, title, pageUrl = '') => ({ id, title, pageUrl, pages: pageUrl ? [pageUrl] : [] });

test('regroupe les packages qui partagent une page officielle', () => {
  const kits = groupCreatorKits([
    item('a', 'Ilyana V2 A', 'https://patreon.com/posts/ilyana-123'),
    item('b', 'Ilyana V2 B', 'https://patreon.com/posts/ilyana-123'),
    item('c', 'Autre look'),
  ]);
  assert.equal(kits.find((kit) => kit.items.length === 2)?.officialUrl, 'https://patreon.com/posts/ilyana-123');
  assert.equal(kits.length, 2);
});

test('regroupe les variantes sans page sur un préfixe de titre commun', () => {
  const kits = groupCreatorKits([item('a', 'Inaya Hair V1'), item('b', 'Inaya Hair V2'), item('c', 'Mayra Hair')]);
  assert.deepEqual(kits.find((kit) => kit.items.length === 2)?.items.map((row) => row.id), ['a', 'b']);
});

test('laisse seuls les titres sans préfixe distinctif commun', () => {
  const kits = groupCreatorKits([item('a', 'Cheveux courts — A'), item('b', 'Cheveux courts — B'), item('c', 'Hair style')]);
  assert.equal(kits.filter((kit) => kit.items.length > 1).length, 0);
});
