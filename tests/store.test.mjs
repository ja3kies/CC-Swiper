import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../assets/js/ui/store.js';

function harness({ failKeys = [] } = {}) {
  const fail = new Set(failKeys);
  const saved = {};
  const calls = { rebuild: 0, redraw: 0, writes: [] };
  const db = {
    async setPref(key, value) {
      calls.writes.push(key);
      if (fail.has(key)) throw new Error(`échec ${key}`);
      saved[key] = value;
    },
  };
  const state = { favorites: new Set(), cart: new Set(), notes: new Map(), pages: new Map(), rerender: () => { calls.redraw++; } };
  const store = createStore({ db, state, rebuild: () => { calls.rebuild++; } });
  return { saved, calls, state, store, fail };
}

test('favori : ajout, retrait, écriture et reconstruction', async () => {
  const { saved, calls, state, store } = harness();
  assert.equal(await store.toggleFavorite('a'), true);
  assert.deepEqual([...state.favorites], ['a']);
  assert.deepEqual(saved.favorites, ['a']);
  assert.equal(calls.rebuild, 1);
  assert.equal(await store.toggleFavorite('a'), false);
  assert.deepEqual(saved.favorites, []);
  assert.equal(calls.rebuild, 2);
});

test('favori : retour arrière si l’écriture échoue', async () => {
  const { calls, state, store } = harness({ failKeys: ['favorites'] });
  await assert.rejects(store.toggleFavorite('a'), /favorites/);
  assert.equal(state.favorites.has('a'), false);
  assert.equal(calls.redraw, 0);
});

test('panier : ajout groupé sans doublon, retrait, vidage', async () => {
  const { saved, state, store } = harness();
  assert.equal(await store.addToCart(['a', 'b', 'a']), 2);
  assert.equal(await store.addToCart(['b']), 0);
  assert.deepEqual([...state.cart], ['a', 'b']);
  assert.deepEqual(saved.cart, ['a', 'b']);
  await store.toggleCart('a');
  assert.deepEqual(saved.cart, ['b']);
  await store.emptyCart();
  assert.equal(state.cart.size, 0);
  assert.deepEqual(saved.cart, []);
});

test('panier : retour arrière si l’écriture échoue', async () => {
  const { state, store } = harness({ failKeys: ['cart'] });
  await assert.rejects(store.addToCart(['a']), /cart/);
  assert.equal(state.cart.size, 0);
  state.cart.add('a');
  await assert.rejects(store.emptyCart(), /cart/);
  assert.deepEqual([...state.cart], ['a']);
});

test('notes : en attente puis écrites, conservées en cas d’échec', async () => {
  const { saved, calls, state, store, fail } = harness({ failKeys: ['notes'] });
  store.setNote('a', 'bonjour');
  assert.equal(store.pendingNotes().get('a'), 'bonjour');
  await assert.rejects(store.flushNotes(), /notes/);
  assert.equal(store.pendingNotes().get('a'), 'bonjour');
  assert.equal(saved.notes, undefined);
  fail.clear();
  store.setNote('a', '');
  await store.flushNotes();
  assert.equal(store.pendingNotes(), null);
  assert.deepEqual(saved.notes, []);
  assert.equal(calls.writes.at(-1), 'notes');
});

test('pages : lien normalisé, limite de 3, retrait', async () => {
  const { saved, calls, state, store } = harness();
  assert.equal(await store.linkPage('a', 'https://www.curseforge.com/sims4/cc/x'), true);
  assert.equal(await store.linkPage('a', 'https://www.curseforge.com/sims4/cc/x'), false);
  assert.equal(state.pages.get('a').length, 1);
  await store.linkPage('a', 'https://example.com/2');
  await store.linkPage('a', 'https://example.com/3');
  assert.equal(await store.linkPage('a', 'https://example.com/4'), false);
  assert.equal(saved.pages[0][1].length, 3);
  assert.equal(await store.unlinkPage('a', 'https://www.curseforge.com/sims4/cc/x'), true);
  assert.equal(state.pages.get('a').length, 2);
  assert.equal(calls.rebuild, 4);
});

test('pages : retour arrière si l’écriture échoue', async () => {
  const { state, store } = harness({ failKeys: ['pages'] });
  await assert.rejects(store.linkPage('a', 'https://example.com/1'), /pages/);
  assert.equal(state.pages.has('a'), false);
});

test('restauration : ajoute sans effacer et normalise', async () => {
  const { saved, state, store } = harness();
  state.favorites.add('old');
  state.notes.set('old', 'note');
  state.pages.set('old', ['https://example.com/old']);
  state.cart.add('old');
  await store.restore({
    favorites: ['new', 42], notes: [['old', 'écrasée'], ['new', 'x'.repeat(5000)], ['bad']],
    pages: [['old', ['https://example.com/new']], ['new', ['https://example.com/a']], ['bad', []]],
    cart: ['new'],
  });
  assert.deepEqual([...state.favorites].sort(), ['new', 'old']);
  assert.equal(state.notes.get('old'), 'note');
  assert.equal(state.notes.get('new').length, 4000);
  assert.equal(state.notes.has('bad'), false);
  assert.equal(state.pages.get('old').length, 2);
  assert.equal(state.pages.has('bad'), false);
  assert.deepEqual([...state.cart].sort(), ['new', 'old']);
  assert.deepEqual(saved.favorites, ['old', 'new']);
});

test('restauration : état remis si une écriture échoue', async () => {
  const { state, store } = harness({ failKeys: ['cart'] });
  state.favorites.add('old');
  await assert.rejects(store.restore({ favorites: ['new'], cart: ['new'] }), /cart/);
  assert.deepEqual([...state.favorites], ['old']);
  assert.equal(state.cart.size, 0);
});

test('file d’écriture : deux favoris rapides arrivent dans l’ordre', async () => {
  const saved = [];
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const db = { async setPref(key, value) { if (key === 'favorites' && !saved.length) await gate; saved.push(value); } };
  const state = { favorites: new Set(), cart: new Set(), notes: new Map(), pages: new Map(), rerender: () => {} };
  const store = createStore({ db, state });
  const first = store.toggleFavorite('a');
  const second = store.toggleFavorite('b');
  release();
  await Promise.all([first, second]);
  assert.deepEqual(saved, [['a'], ['a', 'b']]);
  assert.deepEqual([...state.favorites], ['a', 'b']);
});

test('restauration : setPrefs atomique quand la base le propose', async () => {
  let bulk = null;
  const db = { async setPref() { throw new Error('écriture séparée interdite'); }, async setPrefs(entries) { bulk = entries; } };
  const state = { favorites: new Set(), cart: new Set(), notes: new Map(), pages: new Map(), rerender: () => {} };
  const store = createStore({ db, state });
  await store.restore({ favorites: ['a'], cart: ['b'] });
  assert.deepEqual(bulk.map(([key]) => key), ['favorites', 'notes', 'pages', 'cart']);
});

test('save : les préférences secondaires suivent la file et flush attend la fin', async () => {
  const saved = [];
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const db = { async setPref(key, value) { if (key === 'cabine') await gate; saved.push([key, value]); } };
  const state = { favorites: new Set(), cart: new Set(), notes: new Map(), pages: new Map(), rerender: () => {} };
  const store = createStore({ db, state });
  store.save('cabine', { mode: 'duo' });
  let done = false;
  const wait = store.flush().then(() => { done = true; });
  await Promise.resolve();
  assert.equal(done, false);
  release();
  await wait;
  assert.equal(done, true);
  assert.deepEqual(saved, [['cabine', { mode: 'duo' }]]);
});
