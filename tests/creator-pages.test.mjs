import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pagesOf } from '../assets/js/core/library.js';

test('les pages ajoutées survivent à un changement de graphie', () => {
  const map = new Map([['gegesims', ['https://a.tumblr.com/']], ['GegeSims', ['https://b.tumblr.com/']]]);
  assert.deepEqual(pagesOf(map, 'GegeSims'), ['https://b.tumblr.com/', 'https://a.tumblr.com/']);
  assert.deepEqual(pagesOf(map, 'Autre'), []);
});
