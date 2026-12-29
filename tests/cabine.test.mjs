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
