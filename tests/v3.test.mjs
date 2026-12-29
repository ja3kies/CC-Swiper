import test from 'node:test';
import assert from 'node:assert/strict';
import { kindOf } from '../assets/js/core/kind.js';
import { draw, step } from '../assets/js/core/outfit.js';
import { buildLibrary, creators } from '../assets/js/core/library.js';
import { siteOf, tumblrAvatar } from '../assets/js/core/sites.js';
import { seal, open } from '../assets/js/core/secrets.js';

test('le type vient du titre', () => {
  const k = (title, subcategory) => kindOf({ title, category: 'CAS', subcategory });
  assert.equal(k('Pantalon large', 'Vêtements'), 'bottom');
  assert.equal(k('Basic T-Shirt', 'Vêtements'), 'top');
  assert.equal(k('Summer dress', 'Vêtements'), 'full');
  assert.equal(k('Beard 04', 'Cheveux, pilosité & cils'), '');
  assert.equal(k('Elia Hair', 'Cheveux, pilosité & cils'), 'hair');
  assert.equal(k('Butterfly tattoo', 'Accessoires'), '');
  assert.equal(k('Y2K Earrings', 'Peau, visage & morphologie'), 'jewelry');
});

test('cabine : mode robe sans haut ni bas, pièce suivante', () => {
  const items = [{ id: 'a', kind: 'full', images: [], thumbIds: [] }, { id: 'b', kind: 'full', images: [], thumbIds: [] }, { id: 'c', kind: 'top' }];
  const out = draw(items, {}, new Set(), () => 0, 'full');
  assert.equal(out.full.id, 'a');
  assert.ok(!('top' in out));
  assert.equal(step(items, 'full', out.full, 1).id, 'b');
  assert.equal(step(items, 'full', out.full, -1).id, 'b');
});

test('lier une page garde la fiche du fichier et sa vignette ; 3 pages au plus', () => {
  const files = [{ key: 'mods/x', name: 'x.package', root: 'mods', path: 'x.package' }];
  const urls = ['https://www.patreon.com/posts/x-1', 'https://a.tumblr.com/post/1234567', 'https://b.example/1', 'https://c.example/1'];
  const items = buildLibrary({ files, pages: new Map([['file:x.package', urls]]) });
  assert.equal(items.size, 1);
  const it = items.get('file:x.package');
  assert.equal(it.pages.length, 3);
  assert.equal(it.source, true);
  assert.equal(it.installed, true);
});

test('un favori sur une page liée complète la fiche avec sa couverture', () => {
  const files = [{ key: 'mods/x', name: 'x.package', root: 'mods', path: 'x.package' }];
  const url = 'https://patreon.com/posts/x-1';
  const entries = [{ id: `link:${url}`, url, sourceUrl: url, title: 'X', coverUrl: 'https://img.example/x.jpg', tags: [] }];
  const items = buildLibrary({ files, entries, pages: new Map([['file:x.package', [url]]]) });
  assert.equal(items.size, 1);
  assert.equal(items.get('file:x.package').images[0].url, 'https://img.example/x.jpg');
});

test('nom du site, avatar, chiffrement', async () => {
  assert.equal(siteOf('https://www.patreon.com/x').name, 'Patreon');
  assert.equal(siteOf('https://monsite.fr/cc').name, 'monsite.fr');
  assert.equal(tumblrAvatar('https://gege.tumblr.com/'), 'https://api.tumblr.com/v2/blog/gege.tumblr.com/avatar/128');
  assert.equal(tumblrAvatar('https://patreon.com/x'), '');
  const box = await seal('jeton', 'motdepasse');
  assert.equal(await open(box, 'motdepasse'), 'jeton');
  await assert.rejects(open(box, 'autrechose'));
});

test('un profil personnel s’applique à toutes les créations même avec une variante du nom', () => {
  const catalog = [
    { id: 'a', title: 'Hair A', filename: 'a.package', creator: 'GreenLlamas', links: [] },
    { id: 'b', title: 'Hair B', filename: 'b.package', creator: 'green_llamas', links: [] },
  ];
  const profile = 'https://www.patreon.com/greenllamas';
  const items = buildLibrary({ catalog, creatorPages: new Map([['Green Llamas CC', [profile]]]) });
  assert.equal(items.get('a').links.some((item) => item.url === profile), true);
  assert.equal(items.get('b').links.some((item) => item.url === profile), true);
  assert.equal(items.get('a').creatorSource.url.includes('patreon.com'), true);
  assert.equal(creators([...items.values()]).length, 1);
  assert.equal(creators([...items.values()])[0].count, 2);
  assert.deepEqual(creators([...items.values()])[0].aliases, ['green_llamas', 'GreenLlamas']);
});

test('une correction de graphie créateur reste visible après reconstruction du catalogue', () => {
  const catalog = [{ id: 'a', title: 'Hair A', filename: 'a.package', creator: 'GreenLlamas', links: [] }];
  const items = buildLibrary({ catalog, creatorNameOverrides: new Map([['greenllamas', 'Green Llamas']]) });
  assert.equal(items.get('a').creator, 'Green Llamas');
  assert.equal(creators([...items.values()])[0].name, 'Green Llamas');
  assert.equal(catalog[0].creator, 'GreenLlamas');
});
