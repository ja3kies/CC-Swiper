import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pagesOf } from '../assets/js/core/library.js';
import { creatorPageUpdate } from '../assets/js/core/links.js';
import { parsePageMetadata } from '../assets/js/core/page-meta.js';

const page = (head, body = '') => `<html><head>${head}</head><body>${body}</body></html>`;

test('les pages ajoutées survivent à un changement de graphie', () => {
  const map = new Map([['gegesims', ['https://a.tumblr.com/']], ['GegeSims', ['https://b.tumblr.com/']]]);
  assert.deepEqual(pagesOf(map, 'GegeSims'), ['https://b.tumblr.com/', 'https://a.tumblr.com/']);
  assert.deepEqual(pagesOf(map, 'Autre'), []);
});

test('page créateur qui donne tout : photo et graphie du même nom', () => {
  const meta = parsePageMetadata(page(
    '<meta property="og:title" content="Ada | Patreon"><meta property="og:image" content="https://img.example/cover.jpg">',
    '<img class="avatar" src="https://cdn.example/ada.jpg">',
  ), 'https://www.patreon.com/ada');
  assert.equal(meta.displayName, 'Ada');
  const plan = creatorPageUpdate({ currentName: 'ada', meta, profileUrl: meta.url });
  assert.equal(plan.avatar, 'https://cdn.example/ada.jpg');
  assert.equal(plan.avatarChanged, true);
  assert.equal(plan.renameTo, 'Ada');
  assert.equal(plan.review, null);
  assert.equal(plan.changed, true);
});

test('page créateur sans photo de profil : l’image d’aperçu est reprise', () => {
  const meta = parsePageMetadata(page('<meta property="og:title" content="Ada | Patreon"><meta property="og:image" content="https://img.example/ada.jpg">'), 'https://www.patreon.com/ada');
  const plan = creatorPageUpdate({ currentName: 'Ada', meta, profileUrl: meta.url });
  assert.equal(plan.avatar, 'https://img.example/ada.jpg');
  assert.equal(plan.avatarChanged, true);
  assert.equal(plan.renameTo, '');
});

test('page créateur qui ne donne rien : rien ne change, la page reste ajoutée', () => {
  const meta = parsePageMetadata(page(''), 'https://www.patreon.com/ada');
  const plan = creatorPageUpdate({ currentName: 'Ada', meta, localAvatar: 'https://img.example/mine.jpg', catalogAvatar: 'https://img.example/site.jpg', profileUrl: meta.url });
  assert.equal(plan.proposedName, '');
  assert.equal(plan.avatarChanged, false);
  assert.equal(plan.avatar, 'https://img.example/mine.jpg');
  assert.equal(plan.renameTo, '');
  assert.equal(plan.review, null);
  assert.equal(plan.changed, false);
  const noReply = creatorPageUpdate({ currentName: 'Ada', meta: null, profileUrl: 'https://www.patreon.com/ada' });
  assert.equal(noReply.changed, false);
  assert.equal(noReply.renameTo, '');
});

test('page créateur avec un nom différent : pas de renommage, proposition dans la file de vérification', () => {
  const meta = parsePageMetadata(page('<meta property="og:title" content="Bea | Patreon">'), 'https://www.patreon.com/bea');
  const plan = creatorPageUpdate({ currentName: 'Ada', meta, profileUrl: meta.url, now: 1234 });
  assert.equal(plan.renameTo, '');
  assert.equal(plan.changed, false);
  assert.ok(plan.review);
  assert.equal(plan.review.type, 'creator-name');
  assert.equal(plan.review.status, 'pending');
  assert.equal(plan.review.creator, 'Ada');
  assert.equal(plan.review.suggestions[0].creator, 'Bea');
  assert.equal(plan.review.suggestions[0].creatorPage, 'https://www.patreon.com/bea');
});

test('photo : une photo de site est remplacée par celle du créateur, une photo mise à la main reste', () => {
  const meta = parsePageMetadata(page('<meta property="og:title" content="Ada | Patreon">', '<img class="avatar" src="https://cdn.example/ada.jpg">'), 'https://www.patreon.com/ada');
  const site = creatorPageUpdate({ currentName: 'Ada', meta, catalogAvatar: 'https://img.example/site.jpg', profileUrl: meta.url });
  assert.equal(site.avatar, 'https://cdn.example/ada.jpg');
  assert.equal(site.avatarChanged, true);
  const localSite = creatorPageUpdate({ currentName: 'Ada', meta, localAvatar: 'https://img.example/site.jpg', siteAvatars: ['https://img.example/site.jpg'], profileUrl: meta.url });
  assert.equal(localSite.avatar, 'https://cdn.example/ada.jpg');
  assert.equal(localSite.avatarChanged, true);
  const manual = creatorPageUpdate({ currentName: 'Ada', meta, localAvatar: 'https://img.example/mine.jpg', catalogAvatar: 'https://img.example/site.jpg', siteAvatars: ['https://img.example/site.jpg'], profileUrl: meta.url });
  assert.equal(manual.avatar, 'https://img.example/mine.jpg');
  assert.equal(manual.avatarChanged, false);
});
