import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withScheme, findDuplicateCandidates } from '../assets/js/core/links.js';

test('https ajouté aux seuls domaines nus', () => {
  assert.equal(withScheme(' patreon.com/posts/x-1 '), 'https://patreon.com/posts/x-1');
  assert.equal(withScheme('ada.tumblr.com'), 'https://ada.tumblr.com');
  for (const v of ['https://a.com', 'javascript:alert(1)', 'bonjour', 'deux mots.fr ici', '']) assert.equal(withScheme(v), v);
});

test('deux « Sans titre » ne sont pas des doublons', () => {
  const a = { id: 'a', url: 'https://ada.tumblr.com/', title: 'Sans titre', creator: 'ada' };
  assert.deepEqual(findDuplicateCandidates(a, [{ ...a, id: 'b', url: 'https://boosty.to/ada' }]), []);
});
