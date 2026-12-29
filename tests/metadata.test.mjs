import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseLink, safeUrl, creatorProfileUrl, entryFromBookmark, mergeEntry, enrichEntryFromCatalog, findCatalogMatch, resolveCreatorIdentity, applyCreatorIdentity, applyMeta, needsMeta, metadataRetryDelay, findDuplicateCandidates, normalizeCreatorName, creatorNameAliases, detectCreatorVariants, buildCreatorDirectory, detectCreationVariants, createIdentityReview, propagateCreatorMetadata, sanitizeBatchItems,
  cleanTitle, splitCreator, avatarForProfile, MAX_BATCH,
} from '../assets/js/core/links.js';
import { parsePageMetadata, readResponseTextLimited } from '../assets/js/core/page-meta.js';

test('Reconnaît SimsFinds, Sims 4 Finds et les pages de créateur', () => {
  const finds = parseLink('https://simsfinds.com/downloads/412486/vibamp-alya-corset-top-sims4');
  assert.equal(finds.platform, 'simsfinds');
  assert.ok(finds.isItemPage);
  assert.equal(finds.externalId, '412486');
  assert.equal(finds.title, 'Vibamp alya corset top');
  const s4f = parseLink('https://sims4finds.com/cozy-embrace-set-by-backtrack/');
  assert.ok(s4f.isItemPage);
  assert.equal(s4f.title, 'Cozy embrace set');
  assert.equal(s4f.creator, 'backtrack');
  assert.equal(parseLink('https://sims4finds.com/new-sims-cc/').isItemPage, false);
  const tsr = parseLink('https://www.thesimsresource.com/members/NICKNAME_sims4/');
  assert.ok(tsr.isCreatorPage);
  assert.equal(tsr.creator, 'NICKNAME_sims4');
  const blog = parseLink('https://gegesimmer.tumblr.com/');
  assert.ok(blog.isCreatorPage);
  assert.equal(blog.creator, 'gegesimmer');
  assert.equal(avatarForProfile(blog.url), 'https://api.tumblr.com/v2/blog/gegesimmer.tumblr.com/avatar/128');
  assert.equal(parseLink('https://www.curseforge.com/members/polysphere/projects').isCreatorPage, true);
});

test('Nettoie les titres et lit « by créateur »', () => {
  assert.equal(cleanTitle('VIBAMP - Alya Corset Top - Sims 4 CC - SimsFinds'), 'VIBAMP - Alya Corset Top - Sims 4 CC');
  assert.deepEqual(splitCreator('Cozy Embrace Set by BackTrack'), { title: 'Cozy Embrace Set', creator: 'BackTrack' });
  assert.deepEqual(splitCreator('Robe simple'), { title: 'Robe simple', creator: '' });
});

test('Métadonnées de l’extension conservées (créateur, avatar, page, description)', () => {
  const entry = entryFromBookmark({
    link: 'https://pinterest.com/pin/42',
    title: 'Robe d’été',
    sourceUrl: 'https://simsfinds.com/downloads/1/robe-dete-sims4',
    creator: 'Ada', creatorPage: 'https://ada.tumblr.com/', creatorAvatar: 'https://ada.tumblr.com/avatar.jpg',
    description: 'Une robe', category: 'CAS', cover: 'https://img.example/robe.jpg', note: '',
  });
  assert.equal(entry.kind, 'cc');
  assert.equal(entry.creator, 'Ada');
  assert.equal(entry.creatorPage, 'https://ada.tumblr.com/');
  assert.equal(entry.creatorAvatar, 'https://ada.tumblr.com/avatar.jpg');
  assert.equal(entry.description, 'Une robe');
  assert.equal(entry.sourceUrl, 'https://simsfinds.com/downloads/1/robe-dete-sims4');
  assert.equal(entry.coverUrl, 'https://img.example/robe.jpg');
  assert.equal(entry.pinUrl, 'https://pinterest.com/pin/42');
});

test('Un lien de page créateur garde sa photo de profil', () => {
  const entry = entryFromBookmark({ link: 'https://gegesimmer.tumblr.com/', title: 'GegeSims', cover: 'https://img.example/avatar.jpg' });
  assert.ok(entry);
  assert.equal(entry.kind, 'inspiration');
  assert.equal(entry.creator, 'gegesimmer');
  assert.equal(entry.creatorPage, 'https://gegesimmer.tumblr.com/');
  assert.equal(entry.coverUrl, 'https://img.example/avatar.jpg');
});

test('La fusion complète les champs manquants sans écraser les choix', () => {
  const existing = { id: 'link:x', url: 'https://a.example/x', title: 'Mon titre', userTitle: true,
    creator: 'Ada', creatorAvatar: 'https://img.example/a.jpg', coverUrl: 'https://img.example/c.jpg', addedAt: '2026-01-01' };
  const incoming = entryFromBookmark({ link: 'https://a.example/x', title: 'Titre du site' });
  const merged = mergeEntry(existing, incoming);
  assert.equal(merged.title, 'Mon titre');
  assert.equal(merged.creator, 'Ada');
  assert.equal(merged.creatorAvatar, 'https://img.example/a.jpg');
  assert.equal(merged.coverUrl, 'https://img.example/c.jpg');
  assert.equal(merged.addedAt, '2026-01-01');
});

test('Le catalogue local complète une entrée (page connue, créateur, image)', () => {
  const catalog = [{
    id: 'c1', filename: 'Robe.package', title: 'Robe', creator: 'Ada', category: 'CAS', description: 'Description catalogue',
    status: 'confirmed', previewUrl: 'https://img.example/robe.jpg',
    links: [{ kind: 'cc-page', url: 'https://www.curseforge.com/sims4/create-a-sim/robe' },
      { kind: 'creator-profile', url: 'https://www.curseforge.com/members/ada/projects' }],
  }];
  const fromPage = entryFromBookmark({ link: 'https://www.curseforge.com/sims4/create-a-sim/robe' });
  enrichEntryFromCatalog(fromPage, catalog);
  assert.equal(fromPage.creator, 'Ada');
  assert.equal(fromPage.category, 'CAS');
  assert.equal(fromPage.description, 'Description catalogue');
  assert.equal(fromPage.coverUrl, 'https://img.example/robe.jpg');
  const byName = enrichEntryFromCatalog(entryFromBookmark({ link: 'https://pin.example/1', title: 'Nouvelle robe par Ada' }), catalog);
  assert.equal(byName.creator, 'Ada');
  const byProfile = enrichEntryFromCatalog(entryFromBookmark({ link: 'https://www.curseforge.com/members/ada/projects' }), catalog);
  assert.equal(byProfile.creator, 'Ada');
});

test('Le lot de l’extension est borné, dédupliqué et validé', () => {
  const items = sanitizeBatchItems([
    { url: 'https://sims4finds.com/robe-by-ada/', title: 'Robe', creator: 'Ada' },
    { url: 'https://sims4finds.com/robe-by-ada/', title: 'Doublon' },
    { url: 'javascript:alert(1)' },
    { url: 'https://evil.example/x', title: 'x', cover: 'javascript:alert(1)', creatorPage: 'http://insecure.example/' },
    null,
  ]);
  assert.equal(items.length, 2);
  assert.equal(items[1].cover, '');
  assert.equal(items[1].creatorPage, '');
  const many = Array.from({ length: 80 }, (_, i) => ({ url: `https://sims4finds.com/cc-${i}/` }));
  assert.equal(sanitizeBatchItems(many).length, MAX_BATCH);
  assert.deepEqual(sanitizeBatchItems('pas un tableau'), []);
});

test('Le site lit les métadonnées d’une page HTML', () => {
  const page = `<!doctype html><html><head>
    <meta property="og:title" content="Robe d’été by Ada - Sims 4 Finds">
    <meta name="description" content="Une robe légère pour l’été.">
    <meta property="og:image" content="/img/robe.png">
    <script type="application/ld+json">{"@type":"Article","author":{"@type":"Person","name":"Ada","url":"https://ada.tumblr.com/"}}</script>
    </head><body><a href="https://ada.tumblr.com/" class="author">Ada</a><img class="avatar" src="https://cdn.example/avatar.jpg"></body></html>`;
  const meta = parsePageMetadata(page, 'https://sims4finds.com/robe-dete-by-ada/');
  assert.equal(meta.title, 'Robe d’été');
  assert.equal(meta.creator, 'Ada');
  assert.equal(meta.creatorPage, 'https://ada.tumblr.com/');
  assert.equal(meta.creatorAvatar, 'https://api.tumblr.com/v2/blog/ada.tumblr.com/avatar/128');
  assert.equal(meta.cover, 'https://sims4finds.com/img/robe.png');
  assert.equal(meta.description, 'Une robe légère pour l’été.');
});

test('Une épingle Pinterest donne la page source sans prendre l’auteur du site', () => {
  const page = `<meta property="og:title" content="Cozy set">
    <meta property="og:see_also" content="https://sims4finds.com/cozy-embrace-set-by-backtrack/">
    <meta property="og:image" content="https://i.pinimg.com/a.jpg">
    <meta name="author" content="HoneySim">`;
  const meta = parsePageMetadata(page, 'https://www.pinterest.com/pin/123456/');
  assert.equal(meta.sourceUrl, 'https://sims4finds.com/cozy-embrace-set-by-backtrack/');
  assert.equal(meta.cover, 'https://i.pinimg.com/a.jpg');
  assert.equal(meta.creator, '');
});

test('Le catalogue complète la page du créateur et son avatar', () => {
  const catalog = [{ id: 'c2', title: 'Robe', creator: 'Ada', links: [{ kind: 'creator-profile', url: 'https://ada.tumblr.com/' }] }];
  const entry = entryFromBookmark({ link: 'https://sims4finds.com/robe-by-ada/', title: 'Robe by Ada' });
  enrichEntryFromCatalog(entry, catalog);
  assert.equal(entry.creator, 'Ada');
  assert.equal(entry.creatorPage, 'https://ada.tumblr.com/');
  assert.equal(entry.creatorAvatar, 'https://api.tumblr.com/v2/blog/ada.tumblr.com/avatar/128');
  const byProfile = entryFromBookmark({ link: 'https://sims4finds.com/autre/', creatorPage: 'https://ada.tumblr.com/' });
  enrichEntryFromCatalog(byProfile, catalog);
  assert.equal(byProfile.creator, 'Ada');
});

test('Les liens de créateur doivent être des profils et sont normalisés', () => {
  assert.equal(creatorProfileUrl('https://www.patreon.com/cw/greenllamas'), 'https://www.patreon.com/greenllamas');
  assert.equal(creatorProfileUrl('https://gegesimmer.tumblr.com/'), 'https://gegesimmer.tumblr.com/');
  assert.equal(creatorProfileUrl('https://www.patreon.com/posts/new-hair-123'), '');
  assert.equal(creatorProfileUrl('https://www.curseforge.com/sims4/create-a-sim/hair'), '');
  assert.equal(creatorProfileUrl('javascript:alert(1)'), '');
});

test('Les corrections manuelles de métadonnées survivent aux enrichissements', () => {
  const existing = {
    id: 'link:https://example.com/cc', url: 'https://example.com/cc',
    title: 'Titre', creator: 'Mon créateur', category: 'Ma catégorie', description: 'Ma description',
    creatorPage: 'https://monprofil.tumblr.com/', creatorAvatar: 'https://img.example/mon-avatar.jpg',
    coverUrl: 'https://img.example/ma-cover.jpg', userCreator: true, userCategory: true,
    userDescription: true, userCreatorPage: true, userCreatorAvatar: true, userCover: true,
  };
  const incoming = entryFromBookmark({ link: existing.url, title: 'Titre du site', creator: 'Autre', category: 'CAS',
    description: 'Description distante', creatorPage: 'https://autre.tumblr.com/', creatorAvatar: 'https://img.example/autre.jpg',
    cover: 'https://img.example/autre-cover.jpg' });
  const merged = mergeEntry(existing, incoming);
  assert.equal(merged.creator, 'Mon créateur');
  assert.equal(merged.category, 'Ma catégorie');
  assert.equal(merged.description, 'Ma description');
  assert.equal(merged.creatorPage, 'https://monprofil.tumblr.com/');
  assert.equal(merged.creatorAvatar, 'https://img.example/mon-avatar.jpg');
  assert.equal(merged.coverUrl, 'https://img.example/ma-cover.jpg');
  const catalog = [{ id: 'c1', title: 'Titre', creator: 'Créateur catalogue', category: 'CAS',
    description: 'Texte catalogue', previewUrl: 'https://img.example/catalogue.jpg',
    creatorAvatar: 'https://img.example/catalogue-avatar.jpg',
    links: [{ kind: 'creator-profile', url: 'https://catalogue.tumblr.com/' }] }];
  enrichEntryFromCatalog(merged, catalog);
  assert.equal(merged.creator, 'Mon créateur');
  assert.equal(merged.category, 'Ma catégorie');
  assert.equal(merged.description, 'Ma description');
  assert.equal(merged.creatorPage, 'https://monprofil.tumblr.com/');
  assert.equal(merged.creatorAvatar, 'https://img.example/mon-avatar.jpg');
  assert.equal(merged.coverUrl, 'https://img.example/ma-cover.jpg');
});

test('Le rapprochement de titres approximatifs exige une correspondance forte et non ambiguë', () => {
  const catalog = [
    { id: 'a', title: 'Moonlight Bedroom Set', creator: 'Ada', links: [] },
    { id: 'b', title: 'Moonlight Bedroom Set Recolor', creator: 'Bea', links: [] },
  ];
  const exact = findCatalogMatch(entryFromBookmark({ link: 'https://example.test/cc', title: 'Moonlight Bedroom Set' }), catalog);
  assert.equal(exact.creator, 'Ada');
  const unrelated = findCatalogMatch(entryFromBookmark({ link: 'https://example.test/other', title: 'Moonlight Bedroom' }), catalog);
  assert.equal(unrelated, null);
  const weak = findCatalogMatch(entryFromBookmark({ link: 'https://example.test/third', title: 'Bedroom Set' }), catalog);
  assert.equal(weak, null);
});

test('Les doublons de liens normalisés ne créent pas de candidats distincts', () => {
  const items = sanitizeBatchItems([
    { url: 'https://www.patreon.com/cw/greenllamas?utm_source=share' },
    { url: 'https://patreon.com/greenllamas/' },
    { url: 'https://patreon.com/posts/greenllamas-hair-123' },
  ]);
  assert.equal(items.length, 2);
  assert.equal(items[0].url, 'https://www.patreon.com/greenllamas');
});

test('La résolution du créateur explique ses indices et refuse les cas ambigus', () => {
  const catalog = [
    { id: 'a', title: 'Moonlight Bedroom Set', creator: 'Ada', creatorAvatar: 'https://img.example/ada.jpg',
      links: [{ kind: 'creator-profile', url: 'https://ada.tumblr.com/' }, { kind: 'cc-page', url: 'https://example.test/ada-set' }] },
    { id: 'b', title: 'Other Set', creator: 'Bea', links: [{ kind: 'creator-profile', url: 'https://bea.tumblr.com/' }] },
  ];
  const byPage = resolveCreatorIdentity({ url: 'https://example.test/pin', sourceUrl: 'https://example.test/ada-set' }, catalog);
  assert.equal(byPage.status, 'matched');
  assert.equal(byPage.candidate.creator, 'Ada');
  assert.ok(byPage.reasons.includes('page-cc-identique'));
  const byProfile = resolveCreatorIdentity({ url: 'https://example.test/item', creatorPage: 'https://ada.tumblr.com/' }, catalog);
  assert.equal(byProfile.candidate.creator, 'Ada');
  const ambiguous = resolveCreatorIdentity({ url: 'https://example.test/item', title: 'Other Set' }, [
    { id: 'x', title: 'Other Set', creator: 'Bea', links: [] },
    { id: 'y', title: 'Other Set', creator: 'Bea Two', links: [] },
  ]);
  assert.equal(ambiguous.status, 'ambiguous');
  assert.equal(ambiguous.candidate, null);
});

test('Les doublons ne sont proposés qu’avec des indices suffisamment forts', () => {
  const entry = { id: 'new', url: 'https://example.test/pin', sourceUrl: 'https://simsfinds.com/downloads/42/robe',
    title: 'Robe', creator: 'Ada' };
  const rows = [
    { id: 'same-source', url: 'https://other.example/x', sourceUrl: 'https://simsfinds.com/downloads/42/robe', title: 'Robe', creator: 'Ada' },
    { id: 'same-title', url: 'https://other.example/y', title: 'Robe', creator: 'Autre' },
    { id: 'same-title-creator', url: 'https://other.example/z', title: 'Robe', creator: 'Ada' },
  ];
  const found = findDuplicateCandidates(entry, rows);
  assert.deepEqual(found.map((item) => item.id), ['same-source', 'same-title-creator']);
  assert.equal(found[0].score, 100);
  assert.equal(found[1].score, 95);
});

test('Les variantes typographiques d’un créateur se regroupent sans fusionner les homonymes courts', () => {
  assert.equal(normalizeCreatorName('GreenLlamas'), normalizeCreatorName('green_llamas'));
  assert.equal(normalizeCreatorName('AH00B Sims 4'), normalizeCreatorName('ah00b'));
  assert.ok(creatorNameAliases('Green Llamas CC').includes('greenllamas'));
  const groups = detectCreatorVariants([
    { id: '1', creator: 'GreenLlamas', creatorAvatar: 'https://img.example/a.jpg' },
    { id: '2', creator: 'green_llamas', creatorAvatar: 'https://img.example/a.jpg' },
    { id: '3', creator: 'Bee' },
  ]);
  assert.equal(groups.length, 2);
  assert.deepEqual(groups.find((g) => g.canonical === 'GreenLlamas').variants, ['GreenLlamas', 'green_llamas']);
});

test('L’annuaire créateur central agrège pièces, profils et avatars sans mutation du catalogue', () => {
  const catalog = [
    { id: '1', creator: 'Ada', creatorPage: 'https://ada.tumblr.com/', creatorAvatar: 'https://img.example/ada.jpg', category: 'CAS' },
    { id: '2', creator: 'ada', links: [{ kind: 'creator-profile', url: 'https://adaofficial.tumblr.com/' }], category: 'BuildBuy' },
  ];
  const before = JSON.stringify(catalog);
  const directory = buildCreatorDirectory(catalog, [['Ada', ['https://ada.tumblr.com/', 'https://adaofficial.tumblr.com/']]]);
  assert.equal(directory.length, 1);
  assert.equal(directory[0].itemIds.length, 2);
  assert.equal(directory[0].profiles.length, 2);
  assert.deepEqual(directory[0].categories, ['BuildBuy', 'CAS']);
  assert.equal(directory[0].needsReview, true);
  assert.equal(JSON.stringify(catalog), before);
});

test('Les recolors et conversions sont regroupés comme variantes, pas comme doublons', () => {
  const entry = { id: 'a', title: 'Moonlight Bedroom Set Recolor', creator: 'Ada' };
  const rows = [
    { id: 'b', title: 'Moonlight Bedroom Set', creator: 'Ada' },
    { id: 'c', title: 'Moonlight Bedroom Set Conversion', creator: 'Ada' },
    { id: 'd', title: 'Moonlight Bedroom Set', creator: 'Bea' },
  ];
  const variants = detectCreationVariants(entry, rows);
  assert.deepEqual(variants.map((v) => v.id), ['b', 'c']);
  assert.ok(variants.every((v) => v.relation === 'recolor-or-retexture'));
});

test('Les cas incertains produisent une tâche de vérification explicable', () => {
  const row = { id: 'link:123', title: 'Hair', creator: '' };
  const task = createIdentityReview(row, { status: 'ambiguous', suggestions: [{ creator: 'Ada', score: 75, reasons: ['titre-identique'] }] }, []);
  assert.equal(task.status, 'pending');
  assert.equal(task.identityStatus, 'ambiguous');
  assert.equal(task.suggestions[0].creator, 'Ada');
  assert.equal(createIdentityReview(row, { status: 'matched' }, []), null);
});

test('Les liens et avatars créateur se propagent aux fiches liées sans écraser les champs manuels', () => {
  const source = { id: 'source', creator: 'Ada', creatorPage: 'https://ada.tumblr.com/', creatorAvatar: 'https://img.example/ada.jpg' };
  const rows = [
    { id: 'target', creator: 'ada', title: 'Hair' },
    { id: 'manual', creator: 'Ada', userCreatorPage: true, creatorPage: 'https://custom.example/profile' },
    { id: 'other', creator: 'Bea' },
  ];
  const updated = propagateCreatorMetadata(source, rows);
  assert.deepEqual(updated.map((row) => row.id), ['target', 'manual']);
  assert.equal(updated[0].creatorPage, 'https://ada.tumblr.com/');
  assert.equal(updated[0].creatorAvatar, 'https://img.example/ada.jpg');
  assert.equal(updated[1].creatorPage, 'https://custom.example/profile');
  assert.equal(updated[1].creatorAvatar, 'https://img.example/ada.jpg');
  assert.equal(rows[0].creatorPage, undefined);
});

test('une identité à forte confiance complète uniquement les champs automatiques manquants', () => {
  const resolution = { status: 'matched', candidate: {
    creator: 'Ada', creatorPage: 'https://ada.tumblr.com/', creatorAvatar: 'https://img.example/ada.jpg',
  } };
  const entry = { id: 'x', title: 'Hair' };
  const completed = applyCreatorIdentity(entry, resolution);
  assert.equal(completed.creator, 'Ada');
  assert.equal(completed.creatorPage, 'https://ada.tumblr.com/');
  assert.equal(completed.creatorAvatar, 'https://img.example/ada.jpg');
  assert.equal(entry.creator, undefined);
  const manual = applyCreatorIdentity({
    id: 'y', creator: 'Mon choix', creatorPage: 'https://custom.example/', userCreator: true,
    creatorAvatar: 'https://img.example/custom.jpg', userCreatorAvatar: true,
  }, resolution);
  assert.equal(manual.creator, 'Mon choix');
  assert.equal(manual.creatorPage, 'https://custom.example/');
  assert.equal(manual.creatorAvatar, 'https://img.example/custom.jpg');
  assert.equal(applyCreatorIdentity(entry, { status: 'ambiguous', candidate: resolution.candidate }).creator, undefined);
});

test('un échec de lecture des métadonnées programme une nouvelle tentative progressive', () => {
  const now = 1_800_000_000_000;
  const entry = { id: 'retry', url: 'https://example.test/cc', title: 'Sans titre' };
  const failed = applyMeta(entry, null, now);
  assert.equal(failed.metaAttemptCount, 1);
  assert.equal(failed.metaNextRetryAt, now + 5 * 60 * 1000);
  assert.equal(needsMeta(failed, now), false);
  assert.equal(needsMeta(failed, failed.metaNextRetryAt), true);
  const failedAgain = applyMeta(failed, null, failed.metaNextRetryAt);
  assert.equal(failedAgain.metaAttemptCount, 2);
  assert.equal(failedAgain.metaNextRetryAt - failedAgain.metaTried, 10 * 60 * 1000);
  assert.equal(metadataRetryDelay(100), 6 * 60 * 60 * 1000);
});
test('un enrichissement réussi remet le compteur de retry à zéro', () => {
  const now = 1_800_000_000_000;
  const entry = { id: 'retry', url: 'https://example.test/cc', title: 'Sans titre', metaAttemptCount: 4, metaNextRetryAt: now };
  const result = applyMeta(entry, { title: 'Hair by Ada', creator: 'Ada', cover: 'https://img.example/hair.jpg' }, now);
  assert.equal(result.creator, 'Ada');
  assert.equal(result.metaAttemptCount, 0);
  assert.equal(result.metaNextRetryAt, now + 24 * 60 * 60 * 1000);
  assert.equal(needsMeta(result, now), false);
  assert.equal(needsMeta(result, result.metaNextRetryAt), false);
});

test('le lecteur de métadonnées borne le flux avant de charger un corps illimité', async () => {
  const response = new Response(new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode('1234'));
      controller.enqueue(new TextEncoder().encode('5678'));
      controller.close();
    },
  }));
  await assert.rejects(readResponseTextLimited(response, 6), /trop volumineuse/);
  const small = new Response('{"ok":true}');
  assert.equal(await readResponseTextLimited(small, 64), '{"ok":true}');
});

test('un lien de profil sans rôle auteur n’est pas attribué arbitrairement au créateur', () => {
  const page = `<meta property="og:title" content="Hair collection">
    <a href="https://unrelated.tumblr.com/">Recommended blog</a>`;
  const meta = parsePageMetadata(page, 'https://example.test/hair');
  assert.equal(meta.creatorPage, '');
  assert.equal(meta.creator, '');
});

test('les tags et identifiants de favoris importés sont bornés et dédupliqués', () => {
  const entry = entryFromBookmark({
    link: 'https://example.test/cc',
    tags: ['CAS', 'CAS', { name: 'Hair' }, { name: 'x'.repeat(100) }, null],
    raindropId: { unsafe: true },
    created: { unsafe: true },
  });
  assert.deepEqual(entry.tags, ['CAS', 'Hair', 'x'.repeat(60)]);
  assert.equal(entry.raindropId, null);
  assert.equal(entry.origin, 'manual');
  assert.equal(typeof entry.addedAt, 'string');
  assert.ok(entry.addedAt.length <= 40);
});

test('les URL avec identifiants intégrés sont rejetées avant toute requête de métadonnées', () => {
  assert.equal(parseLink('https://user:secret@example.test/cc'), null);
  assert.equal(safeUrl('https://user:secret@cdn.example/avatar.jpg'), '');
  assert.equal(parseLink('https://example.test/cc').url, 'https://example.test/cc');
});

test('le parseur HTML conserve le premier attribut dupliqué et ignore les clés prototype', () => {
  const page = `<meta __proto__="polluted" property="og:title" content="First" content="Second">
    <meta property="og:description" content="Safe">`;
  const meta = parsePageMetadata(page, 'https://example.test/page');
  assert.equal(meta.title, 'First');
  assert.equal(meta.description, 'Safe');
  assert.equal({}.polluted, undefined);
});

test('une page lisible mais incomplète attend avant une nouvelle lecture', () => {
  const now = 1_800_000_000_000;
  const entry = { id: 'partial', url: 'https://example.test/cc', title: 'Sans titre' };
  const result = applyMeta(entry, { title: 'Hair', description: 'Description' }, now);
  assert.equal(result.title, 'Hair');
  assert.equal(needsMeta(result, now), false);
  assert.equal(needsMeta(result, result.metaNextRetryAt), true);
});

test('un lien auteur HTML suffit à découvrir la page du créateur', () => {
  const page = `<html><head><meta property="og:title" content="Summer Hair"></head>
    <body><a class="author-profile" href="https://ada.tumblr.com/">Ada</a></body></html>`;
  const meta = parsePageMetadata(page, 'https://cc.example.test/summer-hair');
  assert.equal(meta.creatorPage, 'https://ada.tumblr.com/');
  assert.equal(meta.creator, 'ada');
  assert.equal(meta.creatorAvatar, 'https://api.tumblr.com/v2/blog/ada.tumblr.com/avatar/128');
});
