import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLibrary, query, creators } from '../assets/js/core/library.js';

const record = (id, title, creator, subcategory = '') => ({
  id, title, creator, subcategory, filename: `${id}.package`, category: 'CAS',
  description: '', links: [],
});

test('recherche : synonymes FR/EN en mots entiers et pluriels simples', () => {
  const items = [...buildLibrary({ catalog: [
    record('1', 'Summer Dress', 'Aa Bb'),
    record('2', 'Robe de bal', 'Aa Bb'),
    record('3', 'Stop sign', 'AaBb', 'Ongles'),
  ] }).values()];
  assert.equal(query(items, { q: 'robe' }).length, 2);
  assert.equal(query(items, { q: 'dress' }).length, 2);
  assert.equal(query(items, { q: 'robes' }).length, 2);
  assert.equal(query(items, { q: 'haut' }).length, 0);
  assert.equal(query(items, { q: 'roeb' }).length, 1);
  assert.equal(query(items, { q: 'zzzz' }).length, 0);
});

test('créateurs : variantes fusionnées dans la bibliothèque et les compteurs', () => {
  const items = [...buildLibrary({ catalog: [
    record('1', 'A', 'SIMSIBOY'),
    record('2', 'B', 'simsiboy'),
    record('3', 'C', 'simsiboy'),
  ] }).values()];
  assert.deepEqual([...new Set(items.map((i) => i.creator))], ['simsiboy']);
  assert.equal(creators(items).length, 1);
  assert.equal(creators(items)[0].count, 3);
});

test('boutique : filtre sous-rayon', () => {
  const items = [...buildLibrary({ catalog: [
    record('1', 'A', 'Aa', 'Ongles'),
    record('2', 'B', 'Aa', 'Cheveux'),
  ] }).values()];
  assert.equal(query(items, { subcategory: 'Ongles' }).length, 1);
  assert.equal(query(items, { q: 'zzz' }).length, 0);
});
