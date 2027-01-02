// Jetons toujours chiffrés : aucun jeton en clair écrit dans IndexedDB, migration et verrouillage.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as db from '../assets/js/core/db.js';
import * as secrets from '../assets/js/core/secrets.js';

/* Fausse base IndexedDB en mémoire : assez pour db.js et pour lire les valeurs brutes. */
function makeFakeIDB() {
  const stores = new Map();
  const fakeDb = {
    objectStoreNames: { contains: (name) => stores.has(name) },
    createObjectStore: (name, options = {}) => { stores.set(name, { rows: new Map(), keyPath: options.keyPath }); return {}; },
    transaction(name) {
      const store = stores.get(name);
      const tx = {};
      const done = () => queueMicrotask(() => tx.oncomplete?.());
      tx.objectStore = () => ({
        put(value) {
          const req = {};
          store.rows.set(value[store.keyPath], structuredClone(value));
          req.result = value[store.keyPath];
          done();
          return req;
        },
        get(key) {
          const req = {};
          const value = store.rows.get(key);
          req.result = value == null ? undefined : structuredClone(value);
          done();
          return req;
        },
        getAll() {
          const req = {};
          req.result = [...store.rows.values()].map((value) => structuredClone(value));
          done();
          return req;
        },
        delete(key) { const req = {}; store.rows.delete(key); done(); return req; },
        clear() { const req = {}; store.rows.clear(); done(); return req; },
      });
      return tx;
    },
    close() {},
  };
  let upgraded = false;
  const fake = {
    open() {
      const req = { result: fakeDb };
      queueMicrotask(() => {
        if (!upgraded) { upgraded = true; req.onupgradeneeded?.(); }
        req.onsuccess?.();
      });
      return req;
    },
  };
  return { fake, stores };
}

const { fake, stores } = makeFakeIDB();
globalThis.indexedDB = fake;
await db.openDB();
const rawByKey = () => new Map([...stores.get('prefs').rows.values()].map((row) => [row.key, row.value]));
const rawDump = () => JSON.stringify([...stores.get('prefs').rows.values()]);

test('set refuse d’écrire si rien n’est déverrouillé', async () => {
  await db.wipe();
  secrets.lock();
  secrets.setPasswordPrompt(null);
  await assert.rejects(secrets.set('raindropToken', 'fake-token-value'), /mot de passe/i);
  assert.equal(rawByKey().size, 0);
});

test('un mot de passe de moins de 8 caractères est refusé', async () => {
  await db.wipe();
  secrets.lock();
  await assert.rejects(secrets.protect('court'), /8 caractères/);
  assert.equal((await secrets.status()).unlocked, false);
});

test('un jeton enregistré est chiffré dans IndexedDB, jamais en clair', async () => {
  await db.wipe();
  secrets.lock();
  secrets.setPasswordPrompt(null);
  await secrets.protect('bon-mot-de-passe');
  await secrets.set('raindropToken', 'fake-token-value');
  await secrets.set('curseforgeKey', 'fake-curseforge-key');
  const prefs = rawByKey();
  for (const [key, clear] of [['raindropToken', 'fake-token-value'], ['curseforgeKey', 'fake-curseforge-key']]) {
    const box = prefs.get(key);
    assert.equal(typeof box, 'object');
    assert.ok(box.salt && box.iv && box.data, `${key} doit être une boîte chiffrée`);
    assert.ok(!JSON.stringify(box).includes(clear));
  }
  const dump = rawDump();
  assert.ok(!dump.includes('fake-token-value'));
  assert.ok(!dump.includes('fake-curseforge-key'));
  assert.equal(await secrets.get('raindropToken'), 'fake-token-value');
  assert.equal(await secrets.get('curseforgeKey'), 'fake-curseforge-key');
  secrets.lock();
  assert.equal((await secrets.status()).locked, true);
  await assert.rejects(secrets.get('raindropToken'), /Déverrouille/);
});

test('migration : un jeton en clair n’est pas lu en silence, il est chiffré puis effacé', async () => {
  await db.wipe();
  secrets.lock();
  secrets.setPasswordPrompt(null);
  await db.setPref('raindropToken', 'fake-legacy-token');
  const st = await secrets.status();
  assert.deepEqual(st.plain, ['raindropToken']);
  assert.equal(st.locked, true);
  await assert.rejects(secrets.get('raindropToken'));
  assert.equal(rawByKey().get('raindropToken'), 'fake-legacy-token');
  const modes = [];
  secrets.setPasswordPrompt(async (mode) => { modes.push(mode); return 'bon-mot-de-passe'; });
  assert.equal(await secrets.get('raindropToken'), 'fake-legacy-token');
  assert.deepEqual(modes, ['migrate']);
  const stored = rawByKey().get('raindropToken');
  assert.equal(typeof stored, 'object');
  assert.ok(stored.salt && stored.iv && stored.data);
  assert.ok(!rawDump().includes('fake-legacy-token'));
  assert.deepEqual((await secrets.status()).plain, []);
});

test('verrouillé après rechargement : get demande le mot de passe', async () => {
  await db.wipe();
  secrets.lock();
  secrets.setPasswordPrompt(null);
  await secrets.protect('bon-mot-de-passe');
  await secrets.set('curseforgeKey', 'fake-cf-key');
  secrets.lock();
  const modes = [];
  secrets.setPasswordPrompt(async (mode) => { modes.push(mode); return 'bon-mot-de-passe'; });
  assert.equal(await secrets.get('curseforgeKey'), 'fake-cf-key');
  assert.deepEqual(modes, ['unlock']);
  secrets.lock();
  secrets.setPasswordPrompt(async () => 'mauvais-mot-de-passe');
  await assert.rejects(secrets.get('curseforgeKey'), /Mot de passe incorrect/);
  assert.equal(typeof rawByKey().get('curseforgeKey'), 'object');
  assert.equal((await secrets.status()).locked, true);
});
