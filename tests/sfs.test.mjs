import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sfsOf, sfsDownloadUrl, sfsLabel, sfsSourceNote } from '../assets/js/core/sfs.js';
import { buildLibrary, query, creators } from '../assets/js/core/library.js';
import { detail } from '../assets/js/ui/detail.js';

test('SFS : adresse directe construite depuis l’id, vide si l’id manque', () => {
  assert.equal(sfsDownloadUrl('2361336'), 'https://simfileshare.net/download/2361336/?dl');
  for (const bad of ['', null, undefined, 'abc', '0', '../2361336', '12/3']) assert.equal(sfsDownloadUrl(bad), '');
});

test('SFS : champ du catalogue validé, absent ou incomplet → pas de bouton', () => {
  assert.deepEqual(
    sfsOf({ sfs: { id: '4514545', source: 'creator', url: 'https://simfileshare.net/download/4514545/?dl', archive: false } }),
    { id: '4514545', source: 'creator', url: 'https://simfileshare.net/download/4514545/?dl', archive: false, format: '' },
  );
  assert.equal(sfsOf({}), null);
  assert.equal(sfsOf({ sfs: { source: 'creator' } }), null);
  assert.equal(sfsOf({ sfs: { id: '4514545', source: 'creator', url: 'https://example.com/download/4514545/?dl' } }), null);
  assert.equal(sfsOf({ sfs: { id: '4514545', source: 'inconnu', archive: false } }), null);
  assert.equal(sfsOf({ sfs: { id: '4514545', source: 'creator', archive: true } }), null);
  assert.equal(sfsOf({ sfs: { id: '4514545', source: 'creator', archive: true, format: 'rar' } }).format, 'rar');
});

test('SFS : libellés directs et archives', () => {
  const direct = sfsOf({ sfs: { id: '1', source: 'creator', archive: false } });
  const zip = sfsOf({ sfs: { id: '2', source: 'third-party', archive: true, format: 'zip' } });
  const rar = sfsOf({ sfs: { id: '3', source: 'creator', archive: true, format: 'rar' } });
  assert.equal(sfsLabel(direct), 'Télécharger');
  assert.equal(sfsLabel(zip), 'Télécharger le ZIP');
  assert.equal(sfsLabel(rar), 'Télécharger le RAR');
  assert.equal(sfsSourceNote(direct), 'Fichier du créateur sur SimFileShare');
  assert.equal(sfsSourceNote(zip), 'Fichier partagé par un tiers sur SimFileShare');
});

const catalog = [
  {
    id: 'a1b2c3d4', title: 'Scarf', creator: 'Magic Bot', creatorAliases: ['MB', 'MADMAN'], filename: 'Scarf.package',
    category: 'CAS', subcategory: 'Cheveux, pilosité & cils', description: '', status: 'lead', links: [],
    sfs: { id: '4514545', source: 'creator', url: 'https://simfileshare.net/download/4514545/?dl', archive: false },
  },
  {
    id: 'b1c2d3e4', title: 'Elia Hair', creator: 'GegeSims', filename: 'Elia Hair.package',
    category: 'CAS', subcategory: 'Cheveux, pilosité & cils', description: '', status: 'lead', links: [],
    sfs: { id: '4649859', source: 'creator', url: 'https://simfileshare.net/download/4649859/?dl', archive: true, format: 'zip' },
  },
  {
    id: 'c1d2e3f4', title: 'Sans SFS', creator: 'Ada', filename: 'Sans SFS.package',
    category: 'CAS', subcategory: 'Vêtements', description: '', status: 'lead', links: [],
  },
];

test('bibliothèque : le champ SFS suit la fiche ; une fiche sans id reste entière', () => {
  const items = buildLibrary({ catalog });
  assert.equal(items.get('a1b2c3d4').sfs.url, 'https://simfileshare.net/download/4514545/?dl');
  assert.equal(items.get('b1c2d3e4').sfs.archive, true);
  assert.equal(items.get('c1d2e3f4').sfs, null);
  assert.equal(query([...items.values()], { q: 'madman' }).length, 1);
  assert.ok(creators([...items.values()]).find((c) => c.name === 'Magic Bot').aliases.includes('MADMAN'));
});

test('fiche : bouton Télécharger avec l’id, libellé ZIP pour une archive, rien sans id', () => {
  const items = buildLibrary({ catalog });
  const direct = String(detail(items.get('a1b2c3d4')));
  assert.ok(direct.includes('href="https://simfileshare.net/download/4514545/?dl"'));
  assert.ok(direct.includes('Télécharger</a>'));
  assert.ok(direct.includes('Fichier du créateur sur SimFileShare'));
  const archive = String(detail(items.get('b1c2d3e4')));
  assert.ok(archive.includes('Télécharger le ZIP</a>'));
  const plain = String(detail(items.get('c1d2e3f4')));
  assert.equal(plain.includes('sfs-download'), false);
  assert.ok(plain.includes('Sans SFS'));
});
