import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sharedLinkFromSearch, guessShareKind } from '../assets/js/core/share.js';

test('partage : url, texte ou titre du menu Partager donnent le même lien normalisé', () => {
  const direct = sharedLinkFromSearch('?url=https%3A%2F%2Fwww.tumblr.com%2Fada%2F123456789&title=Robe');
  assert.equal(direct.url, 'https://tumblr.com/ada/123456789');
  assert.equal(direct.title, 'Robe');
  const text = sharedLinkFromSearch('?text=Regarde%20https%3A%2F%2Fada.tumblr.com%2Fpost%2F123456789%20trop%20bien');
  assert.equal(text.url, 'https://ada.tumblr.com/post/123456789');
  const title = sharedLinkFromSearch('?title=https%3A%2F%2Fwww.patreon.com%2Fada');
  assert.equal(title.url, 'https://www.patreon.com/ada');
  assert.equal(sharedLinkFromSearch('?text=bonjour').url, '');
});

test('partage : sans paramètre de partage, aucun lien', () => {
  assert.equal(sharedLinkFromSearch(''), null);
  assert.equal(sharedLinkFromSearch('?lang=en'), null);
  assert.equal(sharedLinkFromSearch('?share=1'), null);
});

test('partage : le type de lien est deviné depuis l’adresse', () => {
  assert.equal(guessShareKind('https://www.patreon.com/ada'), 'creator');
  assert.equal(guessShareKind('https://www.patreon.com/posts/robe-123'), 'cc');
  assert.equal(guessShareKind('https://ada.tumblr.com/'), 'creator');
  assert.equal(guessShareKind('https://ada.tumblr.com/post/123456789'), 'cc');
  assert.equal(guessShareKind('https://example.test/une-page'), 'cc');
  assert.equal(guessShareKind('pas une adresse'), 'cc');
});
