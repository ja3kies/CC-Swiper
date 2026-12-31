import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deflateRawSync, deflateSync } from 'node:zlib';
import { analyzePackage, alfaMask, readIndex, readResource, TYPE } from '../assets/js/core/dbpf.js';
import { parseLink, entryFromBookmark, mergeEntry, extractUrls } from '../assets/js/core/links.js';
import { buildLibrary, query, VIEWS, creators, scopeOf, POSES_SUBCATEGORY } from '../assets/js/core/library.js';
import * as fs from '../assets/js/core/files.js';
import { unzipMods, crc32 } from '../assets/js/core/zip.js';
import { Dir, dbpf } from './helpers.mjs';

const bytes = (s) => new TextEncoder().encode(s);

test('DBPF : index, identifiants CASP/COBJ et ressource zlib', async () => {
  const file = new Blob([dbpf([{ type: TYPE.CASP, lo: 7 }, { type: TYPE.COBJ, lo: 9 },
    { type: TYPE.CAS_THUMB, lo: 7, data: deflateSync(bytes('image')), compression: 0x5A42 }])]);
  assert.deepEqual(await analyzePackage(file), { casInstances: ['0000000000000007'], buyInstances: ['0000000000000009'] });
  const entries = await readIndex(file);
  assert.equal(new TextDecoder().decode(await readResource(file, entries[2])), 'image');
  await assert.rejects(readIndex(new Blob([bytes('pas un package'.repeat(10))])), /DBPF/);
});

test('Vignette ALFA : le masque PNG est extrait', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]);
  const b = new Uint8Array(48); b.set([0xff, 0xd8, 0xff, 0xe0]); b.set(bytes('ALFA'), 24);
  new DataView(b.buffer).setUint32(28, png.length); b.set(png, 32);
  assert.deepEqual([...alfaMask(b)], [...png]);
  assert.equal(alfaMask(new Uint8Array(48)), null);
});

test('Liens : TSR, CurseForge, Nexus, Pinterest', () => {
  const tsr = parseLink('https://www.thesimsresource.com/downloads/details/category/sims4-hair-hairstyles-female/title/soft-waves/id/123456/?utm_source=x');
  assert.equal(tsr.title, 'Soft waves'); assert.equal(tsr.externalId, '123456'); assert.equal(tsr.category, 'Cheveux'); assert.ok(tsr.isItemPage);
  assert.equal(parseLink('http://www.curseforge.com/sims4/create-a-sim/nice-hair/?ref=a').url, 'https://curseforge.com/sims4/create-a-sim/nice-hair');
  assert.equal(parseLink('https://www.nexusmods.com/thesims4/mods/42?tab=files').externalId, '42');
  assert.equal(parseLink('https://fr.pinterest.com/pin/998877/').url, 'https://pinterest.com/pin/998877');
  assert.equal(parseLink('https://pinterest.evil.example.com/pin/1').platform, 'web');
  assert.equal(parseLink('javascript:alert(1)'), null);
  assert.deepEqual(extractUrls('voir https://a.example/x.'), ['https://a.example/x']);
});

test('Une épingle reste une inspiration tant qu’aucune page de CC n’est liée', () => {
  const pin = entryFromBookmark({ link: 'https://pinterest.com/pin/1', title: 'Robe' });
  assert.equal(pin.kind, 'inspiration'); assert.equal(pin.sourceUrl, '');
  const withSource = entryFromBookmark({ link: 'https://pinterest.com/pin/1', note: 'CC ici https://curseforge.com/sims4/create-a-sim/robe' });
  assert.equal(withSource.kind, 'cc'); assert.equal(withSource.pinUrl, 'https://pinterest.com/pin/1');
  const merged = mergeEntry({ ...pin, sourceUrl: 'https://patreon.com/posts/a-1', platform: 'patreon', kind: 'cc', userSource: true }, pin);
  assert.equal(merged.sourceUrl, 'https://patreon.com/posts/a-1'); assert.equal(merged.kind, 'cc');
});

test('Bibliothèque : fusion par page source et par nom de fichier', () => {
  const catalog = [{ id: 'c1', filename: 'Robe.package', title: 'Robe', creator: 'Ada', category: 'CAS', subcategory: '', description: '', status: 'confirmed',
    links: [{ kind: 'cc-page', url: 'https://www.curseforge.com/sims4/create-a-sim/robe' }] }];
  const entries = [entryFromBookmark({ link: 'https://pinterest.com/pin/5', note: 'https://curseforge.com/sims4/create-a-sim/robe' })];
  const files = [{ root: 'mods', name: 'robe.package', path: 'robe.package', disabled: false },
    { root: 'mods', name: 'inconnu.package', path: 'x/inconnu.package', disabled: true },
    { root: 'downloads', name: 'attente.package', path: 'attente.package' }];
  const items = [...buildLibrary({ catalog, entries, files }).values()];
  assert.equal(items.length, 3);
  const [robe, unknown, waiting] = items;
  assert.ok(robe.saved && robe.source && robe.downloaded && robe.installed);
  assert.ok(unknown.downloaded && unknown.disabled && !unknown.installed && !unknown.source);
  assert.ok(waiting.downloaded && !waiting.installed && VIEWS.downloaded(waiting));
  assert.equal(query(items, { q: 'rob ada' }).length, 1);
  assert.equal(query(items, { subcategory: 'Cheveux' }).length, 0);
  assert.equal(query(items, { state: 'none' }).length, 0);
  assert.equal(creators(items)[0].installed, 1);
});

test('Portée : seulement le sous-rayon exact ouvre « Poses », pas un préfixe', () => {
  assert.equal(POSES_SUBCATEGORY, 'Poses & animations');
  assert.equal(scopeOf({ category: 'CAS', subcategory: POSES_SUBCATEGORY }), 'poses');
  // Un nom qui commence par « Poses » mais n’est pas le bon ne doit pas ouvrir la portée poses.
  assert.equal(scopeOf({ category: 'Gameplay', subcategory: 'Poses XYZ' }), 'all');
  assert.equal(scopeOf({ category: 'Interface', subcategory: 'Poses & animations bis' }), 'all');
  assert.equal(scopeOf({ category: 'Build & Buy', subcategory: POSES_SUBCATEGORY }), 'buildbuy');
  assert.equal(scopeOf({ category: 'CAS', subcategory: 'Ongles' }), 'cascat');
  assert.equal(scopeOf({ category: 'CAS' }), 'cascat');
  assert.equal(scopeOf({ category: 'Gameplay' }), 'all');
  assert.equal(scopeOf({}), 'all');
});

test('Filtre « Poses » : le sous-rayon CAS reste valide sans liste de catégorie', () => {
  const items = [
    { id: 'p1', title: 'Pose danseuse', filename: 'p1.package', creator: 'Ada', category: 'CAS', subcategory: 'Poses & animations',
      description: '', previewUrl: null, thumbIds: [], images: [], links: [], search: 'pose danseuse ada', kind: 'animation' },
    { id: 'p2', title: 'Cheveux', filename: 'p2.package', creator: 'Ada', category: 'CAS', subcategory: 'Cheveux, pilosité & cils',
      description: '', previewUrl: null, thumbIds: [], images: [], links: [], search: 'cheveux ada', kind: 'hair' },
    { id: 'b1', title: 'Pose intérieure', filename: 'b1.package', creator: 'Bob', category: 'Build & Buy', subcategory: 'Poses & animations',
      description: '', previewUrl: null, thumbIds: [], images: [], links: [], search: 'pose interieur bob', kind: 'animation' },
  ];
  assert.equal(query(items, { category: 'CAS', subcategory: 'Poses & animations' }).length, 1);
  // Le portail « Poses » passe par la catégorie CAS + le sous-rayon, pas par le rayon CAS seul.
  assert.equal(query(items, { category: 'CAS', subcategory: 'Poses & animations', q: 'pose' }).length, 1);
  assert.equal(query(items, { category: 'CAS' }).length, 2);
  // Le portail « Poses » n’est jamais vidé par la validation de la vue.
  const keep = (params, catalog) => {
    let sub = params.subcategory;
    if (sub && params.category && !sub.startsWith('Poses')) {
      const allowed = [...new Set(catalog.filter((i) => i.category === params.category).map((i) => i.subcategory))];
      if (!allowed.includes(sub)) sub = '';
    }
    return sub;
  };
  assert.equal(keep({ category: 'CAS', subcategory: 'Poses & animations' }, items), 'Poses & animations');
  assert.equal(keep({ category: 'CAS', subcategory: 'Cheveux, pilosité & cils' }, items), 'Cheveux, pilosité & cils');
  assert.equal(keep({ category: 'CAS', subcategory: 'Ongles' }, items), '');
});

test('Bibliothèque : l’ancien scan reste valable tant qu’aucun nouveau scan n’existe', () => {
  const catalog = [{ id: 'c1', filename: 'a.package', title: 'A', creator: 'Non identifié', category: 'CAS', links: [] }];
  const it = buildLibrary({ catalog, matches: [{ itemId: 'c1', thumbIds: ['t'] }] }).get('c1');
  assert.ok(it.installed); assert.deepEqual(it.thumbIds, ['t']); assert.equal(it.creator, '');
});

test('Fichiers : installer sans écraser, désactiver, retirer, annuler', async () => {
  const mods = new Dir();
  const a = new File([bytes('A')], 'x.package'), b = new File([bytes('B')], 'x.package');
  assert.equal((await fs.install(mods, a)).to, 'Oobega/x.package');
  assert.equal(await fs.install(mods, a), null);
  assert.equal((await fs.install(mods, b)).to, 'Oobega/x (2).package');
  const off = await fs.disable(mods, 'Oobega/x.package');
  assert.equal(off.to, 'Oobega/x.package.disabled');
  await fs.undo(mods, off);
  const gone = await fs.remove(mods, 'Oobega/x.package');
  assert.equal(gone.to, '_Oobega retirés/Oobega/x.package.disabled');
  await fs.undo(mods, gone);
  assert.deepEqual(mods.paths(), ['Oobega/x (2).package', 'Oobega/x.package']);
  await assert.rejects(fs.install(mods, new File(['z'], 'virus.exe')), /non pris en charge/);
  await assert.rejects(fs.move(mods, '../x', 'y'), /refusé/);
});

test('Fichiers : un déplacement qui échoue ne perd ni ne duplique rien', async () => {
  const mods = new Dir(); mods.put('x.package', bytes('A')); mods.lockRemove.add('x.package');
  await assert.rejects(fs.disable(mods, 'x.package'), /Ferme le jeu/);
  assert.deepEqual(mods.paths(), ['x.package']);
  mods.put('y.package', bytes('Y')); mods.put('y.package.off', bytes('old'));
  await assert.rejects(fs.enable(mods, 'y.package.off'), /version active existe/);
});

test('Scan : illisibles signalés, doublons exacts et profondeur', async () => {
  const mods = new Dir(); const pkg = dbpf([{ type: TYPE.CASP, lo: 1 }]);
  mods.put('a.package', pkg); mods.put('b/copie.package', pkg); mods.put('casse.package', bytes('non'));
  mods.put('u/v/s.ts4script', bytes('s')); mods.put('lisez-moi.txt', bytes('x'));
  const records = await fs.scan(mods, { root: 'mods' });
  assert.equal(records.length, 4);
  assert.ok(records.find((r) => r.path === 'casse.package').error);
  assert.equal((await fs.findDuplicates(mods, records)).exact.length, 1);
  assert.deepEqual(records.filter(fs.tooDeep).map((r) => r.name), ['s.ts4script']);
});

function zip(entries) {
  const locals = [], central = []; let offset = 0;
  for (const [name, text, method = 8] of entries) {
    const raw = bytes(text), data = method === 8 ? deflateRawSync(raw) : raw, n = bytes(name);
    const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(method, 8); local.writeUInt16LE(n.length, 26);
    const head = Buffer.alloc(46); head.writeUInt32LE(0x02014b50, 0); head.writeUInt16LE(method, 10); head.writeUInt32LE(crc32(raw), 16);
    head.writeUInt32LE(data.length, 20); head.writeUInt32LE(raw.length, 24); head.writeUInt16LE(n.length, 28); head.writeUInt32LE(offset, 42);
    locals.push(local, n, data); central.push(head, n); offset += 30 + n.length + data.length;
  }
  const dir = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(offset, 16);
  return new Blob([Buffer.concat([...locals, dir, end])]);
}
test('ZIP : seuls les mods sortent, sans chemin, et le CRC est vérifié', async () => {
  const { files, skipped } = await unzipMods(zip([['../../evil.package', 'contenu'], ['docs/readme.txt', 'x'], ['s.ts4script', 'py', 0]]));
  assert.deepEqual(files.map((f) => f.name), ['evil.package', 's.ts4script']);
  assert.deepEqual(skipped, ['readme.txt']);
  assert.equal(await files[0].text(), 'contenu');
  const broken = new Uint8Array(await zip([['a.package', 'abc', 0]]).arrayBuffer()); broken[30 + 9] ^= 1;
  await assert.rejects(unzipMods(new Blob([broken])), /endommagé/);
});

test('cabine : une pièce par emplacement, les verrouillées restent', async () => {
  const { draw } = await import('../assets/js/core/outfit.js');
  const items = [['a', 'hair'], ['b', 'hair'], ['c', 'top']].map(([id, kind]) => ({ id, kind }));
  const first = draw(items, {}, new Set(), () => 0);
  assert.equal(first.hair.id, 'a');
  assert.equal(first.top.id, 'c');
  assert.equal(first.shoes, undefined);
  assert.equal(draw(items, first, new Set(['hair']), () => 0).hair.id, 'a');
  assert.equal(draw(items, first, new Set(), () => 0).hair.id, 'b');
});

test('coffre : types et taille refusés', async () => {
  const { refusal, MAX_FILE } = await import('../assets/js/core/coffre.js');
  assert.equal(refusal({ name: 'x.package', size: 1 }), '');
  assert.ok(refusal({ name: 'x.exe', size: 1 }));
  assert.ok(refusal({ name: 'x.zip', size: MAX_FILE + 1 }));
});

test('un fichier du coffre compte comme téléchargé', async () => {
  const { buildLibrary } = await import('../assets/js/core/library.js');
  const items = buildLibrary({ catalog: [{ id: 'a', title: 'A', links: [] }], entries: [], files: [], matches: [], collections: [],
    favorites: new Set(), notes: new Map(), thumbsByInstance: new Map(), blobs: [{ itemId: 'a' }] });
  assert.equal(items.get('a').downloaded, true);
});

test('aperçu : l’image locale du cache remplace l’adresse distante, sinon l’adresse reste', async () => {
  const { buildLibrary } = await import('../assets/js/core/library.js');
  const remote = 'https://img.example/robe.jpg';
  const local = 'assets/previews/0123456789abcdef.webp';
  const base = { catalog: [{ id: 'a', title: 'Robe', previewUrl: remote, previewCredit: 'Créateur', links: [] }], entries: [], files: [], matches: [], collections: [], favorites: new Set(), notes: new Map(), thumbsByInstance: new Map(), blobs: [] };
  const withCache = buildLibrary({ ...base, previewCache: new Map([[remote, local]]) });
  assert.equal(withCache.get('a').images[0].url, local);
  assert.equal(withCache.get('a').images[0].credit, 'Créateur');
  const without = buildLibrary(base);
  assert.equal(without.get('a').images[0].url, remote);
});

test('données : libellés internes masqués et image distante gardée en secours', async () => {
  const lib = await import('../assets/js/core/library.js');
  const remote = 'https://img.example/robe.jpg';
  const local = 'assets/previews/0123456789abcdef.webp';
  const items = lib.buildLibrary({ catalog: [
    { id: 'a', title: 'Robe', creator: 'Ada', category: 'À examiner', subcategory: 'Catégorie à confirmer', previewUrl: remote, links: [] },
  ], entries: [], files: [], matches: [], collections: [], favorites: new Set(), notes: new Map(), thumbsByInstance: new Map(), blobs: [], previewCache: new Map([[remote, local]]) });
  const it = items.get('a');
  assert.equal(it.images[0].url, local);
  assert.equal(it.images[0].remoteUrl, remote);
  assert.equal(lib.displayCategory(it.category), '');
  assert.equal(lib.displaySubcategory(it.subcategory), '');
  assert.equal(lib.isUserCategory('À examiner'), false);
  assert.equal(lib.isUserCategory('CAS'), true);
  assert.equal(lib.isUserSubcategory('Catégorie à confirmer'), false);
  assert.equal(lib.isUserSubcategory('Collection — type à préciser'), false);
  assert.equal(lib.isUserSubcategory('Ongles'), true);
  const real = lib.buildLibrary({ catalog: [{ id: 'b', title: 'Top', previewUrl: remote, links: [] }], entries: [], files: [], matches: [], collections: [], favorites: new Set(), notes: new Map(), thumbsByInstance: new Map(), blobs: [] }).get('b');
  assert.equal(real.images[0].url, remote);
  assert.equal(real.images[0].remoteUrl, undefined);
});

test('créateurs : un aperçu du cache local s’affiche au survol', async () => {
  const { buildLibrary, creators } = await import('../assets/js/core/library.js');
  const remote = 'https://img.example/robe.jpg';
  const local = 'assets/previews/0123456789abcdef.webp';
  const items = buildLibrary({ catalog: [{ id: 'a', title: 'Robe', creator: 'Ada', previewUrl: remote, links: [] }], entries: [], files: [], matches: [], collections: [],
    favorites: new Set(), notes: new Map(), thumbsByInstance: new Map(), blobs: [], previewCache: new Map([[remote, local]]) });
  const [creator] = creators([...items.values()]);
  assert.equal(creator.name, 'Ada');
  assert.deepEqual(creator.previews, [{ url: local, thumb: '' }]);
  const remoteOnly = creators([...buildLibrary({ catalog: [{ id: 'b', title: 'Top', creator: 'Bo', previewUrl: remote, links: [] }], entries: [], files: [], matches: [], collections: [], favorites: new Set(), notes: new Map(), thumbsByInstance: new Map(), blobs: [] }).values()]);
  assert.deepEqual(remoteOnly[0].previews, [{ url: remote, thumb: '' }]);
});

test('sécurité : décompression bornée et noms maquillés refusés', async () => {
  const { inflate } = await import('../assets/js/core/dbpf.js');
  const { deflateRawSync } = await import('node:zlib');
  const bomb = new Blob([deflateRawSync(Buffer.alloc(1e6))]);
  await assert.rejects(inflate(bomb, 'deflate-raw', 10));
  assert.equal((await inflate(bomb, 'deflate-raw', 1e6)).length, 1e6);
  const { spoofed } = await import('../assets/js/core/files.js');
  assert.ok(spoofed('robe\u202egpj.package'));
  assert.ok(!spoofed('Été — robe [v2].package'));
});
