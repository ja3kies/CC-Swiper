import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creatorProfileUrl as page, parseLink } from '../assets/js/core/links.js';

test('Boosty et blogs hébergés sont des pages créateur, pas leurs billets', () => {
  assert.equal(page('https://boosty.to/ada'), 'https://boosty.to/ada');
  assert.equal(page('https://ada.blogspot.fr/?utm_source=x'), 'https://ada.blogspot.fr/');
  assert.equal(page('https://ada.wordpress.com'), 'https://ada.wordpress.com/');
  for (const post of ['https://boosty.to/ada/posts/abc', 'https://ada.blogspot.com/2026/01/hair.html']) {
    assert.equal(page(post, true), '');
    assert.equal(parseLink(post).isItemPage, true);
  }
});

test('blog sur domaine personnel : seulement s’il est saisi à la main', () => {
  for (const url of ['https://ada-hair.com/', 'https://ada-hair.com/blog']) {
    assert.equal(page(url), '');
    assert.ok(page(url, true));
  }
  assert.equal(page('https://ada-hair.com/shop/item?id=2', true), '');
  assert.equal(page('https://www.patreon.com/posts/new-hair-123', true), '');
});
