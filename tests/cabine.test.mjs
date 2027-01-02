import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forWho } from '../assets/js/core/outfit.js';
import { kindOf } from '../assets/js/core/kind.js';

test('cabine : le public écarte les autres marques ; Enfant exige la sienne', () => {
  const items = [{ id: 'f', audience: ['f'] }, { id: 'm', audience: ['m'] }, { id: 'k', audience: ['k'] }, { id: 'x', audience: [] }];
  const ids = (who) => forWho(items, who).map((i) => i.id);
  assert.deepEqual(ids(''), ['f', 'm', 'k', 'x']);
  assert.deepEqual(ids('f'), ['f', 'x']);
  assert.deepEqual(ids('k'), ['k']);
});

test('classement : poches sous les yeux et manches courtes', () => {
  assert.equal(kindOf({ title: 'Cute eye bags V1', category: 'CAS' }), 'face');
  assert.equal(kindOf({ title: 'Short Sleeve Polo Sweater', category: 'CAS' }), 'top');
  assert.equal(kindOf({ title: 'Denim Shorts', category: 'CAS' }), 'bottom');
});

import { lookPool, wear, takeOff, sfsLinks, LOOK_CATEGORIES } from '../assets/js/core/outfit.js';

const piece = (id, kind, title = id, extra = {}) => ({ id, kind, title, creator: 'Crea', filename: `${id}.package`, ...extra });

test('cabine : le composeur classe les pièces par catégorie et cherche par titre ou créateur', () => {
  const items = [piece('a', 'hair', 'Long Hair'), piece('b', 'top', 'Robe Top'), piece('c', 'bottom', 'Jeans'),
    piece('d', 'shoes', 'Boots'), piece('e', 'jewelry', 'Collier'), piece('f', 'glasses', 'Lunettes'), piece('g', 'full', 'Summer Dress')];
  const ids = (cat, q = '', who = '') => lookPool(items, cat, q, who).map((i) => i.id).sort();
  assert.deepEqual(ids('hair'), ['a']);
  assert.deepEqual(ids('top'), ['b']);
  assert.deepEqual(ids('bottom'), ['c']);
  assert.deepEqual(ids('shoes'), ['d']);
  assert.deepEqual(ids('full'), ['g']);
  assert.deepEqual(ids('accessories'), ['e', 'f']);
  assert.deepEqual(lookPool(items, 'top', 'robe').map((i) => i.id), ['b']);
  assert.deepEqual(lookPool(items, 'accessories', 'crea').length, 2);
  assert.equal(LOOK_CATEGORIES.length, 6);
});

test('cabine : essayer une pièce remplit son emplacement ; robe et haut/bas se remplacent', () => {
  const top = piece('t', 'top'), bottom = piece('b', 'bottom'), dress = piece('d', 'full'), hair = piece('h', 'hair');
  let state = wear({}, top, 'duo');
  assert.equal(state.mode, 'duo');
  state = wear({ ...state.outfit, [bottom.kind]: bottom }, hair, 'duo');
  assert.equal(state.outfit.hair.id, 'h');
  assert.equal(state.outfit.bottom.id, 'b');
  const withDress = wear(state.outfit, dress, 'duo');
  assert.equal(withDress.mode, 'full');
  assert.equal(withDress.outfit.full.id, 'd');
  assert.equal(withDress.outfit.top, undefined);
  assert.equal(withDress.outfit.bottom, undefined);
  assert.equal(withDress.outfit.hair.id, 'h');
  const backToTop = wear(withDress.outfit, top, 'full');
  assert.equal(backToTop.mode, 'duo');
  assert.equal(backToTop.outfit.top.id, 't');
  assert.equal(backToTop.outfit.full, undefined);
  assert.equal(takeOff(backToTop.outfit, 'top').top, undefined);
  assert.equal(wear({}, piece('x', 'inconnu'), 'duo').outfit.x, undefined);
});

test('cabine : seuls les liens de téléchargement directs SimFileShare sont reconnus', () => {
  const it = { links: [{ url: 'https://www.simfileshare.net/folder/248024/' }, { url: 'https://simfileshare.net/download/5814044/' },
    { url: 'https://www.simfileshare.net/download/42/' }, { url: 'https://example.com/download/1/' }] };
  assert.deepEqual(sfsLinks(it), ['https://simfileshare.net/download/5814044/', 'https://www.simfileshare.net/download/42/']);
  assert.deepEqual(sfsLinks({}), []);
});
