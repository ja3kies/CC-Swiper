// Mesure d’audience côté site : noms de page grossiers, aucun envoi si « Ne pas me pister ».
import test from 'node:test';
import assert from 'node:assert/strict';
import { track, routeName, language } from '../assets/js/core/analytics.js';

test('audience : le nom de page reste grossier (une fiche devient item)', () => {
  assert.equal(routeName('boutique', { q: 'robe', item: 'abc123' }), 'item');
  assert.equal(routeName('boutique', { q: 'robe' }), 'boutique');
  assert.equal(routeName('createurs', { name: 'Ada' }), 'createurs');
  assert.equal(routeName('inconnue'), 'autre');
  assert.equal(routeName('', {}), 'autre');
});

test('audience : seuls les événements et pages autorisés partent, jamais si Do Not Track', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const sent = [];
  const setNavigator = (value) => Object.defineProperty(globalThis, 'navigator', { value, configurable: true, writable: true });
  try {
    setNavigator({ sendBeacon: (url, body) => { sent.push([url, body]); return true; } });
    track('page_view', 'boutique');
    assert.equal(sent.length, 1);
    assert.match(sent[0][0], /\/api\/event$/);
    assert.deepEqual(JSON.parse(sent[0][1]), { e: 'page_view', r: 'boutique', l: 'autre' });
    track('page_view', 'item/abc');
    track('achat', 'boutique');
    track('search', 'autre');
    assert.equal(sent.length, 2);
    setNavigator({ sendBeacon: () => { throw new Error('interdit'); } });
    assert.doesNotThrow(() => track('page_view', 'vault'));
    setNavigator({ sendBeacon: (url, body) => { sent.push([url, body]); return true; }, doNotTrack: '1' });
    track('page_view', 'vault');
    assert.equal(sent.length, 2);
    setNavigator({ sendBeacon: (url, body) => { sent.push([url, body]); return true; }, globalPrivacyControl: true });
    track('page_view', 'vault');
    assert.equal(sent.length, 2);
  } finally {
    if (original) Object.defineProperty(globalThis, 'navigator', original);
  }
});

test('audience : la langue affichée par la page part dans le compteur, code à deux lettres seulement', () => {
  assert.equal(language({ documentElement: { lang: 'fr' } }), 'fr');
  assert.equal(language({ documentElement: { lang: 'PT-br' } }), 'autre');
  assert.equal(language({ documentElement: { lang: 'ko' } }), 'ko');
  assert.equal(language({}), 'autre');
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const sent = [];
  try {
    Object.defineProperty(globalThis, 'navigator', { value: { sendBeacon: (url, body) => { sent.push(body); return true; } }, configurable: true, writable: true });
    globalThis.document = { documentElement: { lang: 'zh' } };
    track('page_view', 'boutique');
    assert.deepEqual(JSON.parse(sent[0]), { e: 'page_view', r: 'boutique', l: 'zh' });
  } finally {
    delete globalThis.document;
    if (original) Object.defineProperty(globalThis, 'navigator', original);
  }
});
