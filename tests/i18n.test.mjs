import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectLanguage, translate, isSupported } from '../assets/js/core/i18n.js';

test('langue : suit la première langue connue du navigateur, sinon anglais', () => {
  assert.equal(detectLanguage(['fr-FR', 'en-US']), 'fr');
  assert.equal(detectLanguage(['en-GB', 'fr-FR']), 'en');
  assert.equal(detectLanguage(['de-DE', 'en-US']), 'en');
  assert.equal(detectLanguage(['de-DE']), 'en');
  assert.equal(detectLanguage([]), 'en');
  assert.equal(isSupported('EN'), true);
  assert.equal(isSupported('de'), false);
});

test('langue : le français reste la langue source', () => {
  assert.equal(translate('Découvrir', 'fr'), null);
  assert.equal(translate('Découvrir', 'en'), 'Discover');
  assert.equal(translate('Boutique', 'en'), 'Shop');
});

test('langue : nombres, pluriels et attributs traduits par règle', () => {
  assert.equal(translate('1 pièce', 'en'), '1 item');
  assert.equal(translate('5 084 pièces', 'en'), '5 084 items');
  assert.equal(translate('5,084 pièces', 'en'), '5,084 items');
  assert.equal(translate('3 pièces dans ton coffre', 'en'), '3 items in your vault');
  assert.equal(translate('Voir 48 de plus', 'en'), 'Show 48 more');
  assert.equal(translate('Filtrer et trier (2)', 'en'), 'Filter and sort (2)');
  assert.equal(translate('Ajouter au panier : Robe rouge', 'en'), 'Add to cart: Robe rouge');
  assert.equal(translate('Haut précédent', 'en'), 'Previous Top');
  assert.equal(translate('Profil du créateur : Patreon', 'en'), 'Creator profile: Patreon');
  assert.equal(translate('Boutique · Oobega', 'en'), 'Shop · Oobega');
  assert.equal(translate('SEOULSOUL — aperçu officiel', 'en'), 'SEOULSOUL — official preview');
});

test('libellé de la portée : français puis anglais', () => {
  assert.equal(translate('Tous les CC', 'en'), 'All CC');
  assert.equal(translate('Construire et acheter', 'en'), 'Build & Buy');
  assert.equal(translate('CAS et poses', 'en'), 'CAS & Poses');
  assert.equal(translate('Poses', 'en'), null); // pas de traduction : le mot est le même
  assert.equal(translate('Poses', 'fr'), null);
});

test('espagnol : zéro prend le pluriel aussi pour résultats et téléchargements', () => {
  assert.equal(translate('0 pièces', 'es'), '0 piezas');
  assert.equal(translate('1 pièce', 'es'), '1 pieza');
  assert.equal(translate('0 résultats', 'es'), '0 resultados');
  assert.equal(translate('1 résultat', 'es'), '1 resultado');
  assert.equal(translate('0 téléchargements', 'es'), '0 descargas');
  assert.equal(translate('1 téléchargement', 'es'), '1 descarga');
});

test('libellé d’accessibilité : traduit en anglais et en espagnol, reste en français', () => {
  assert.equal(translate('Portée de la recherche', 'en'), 'Search scope');
  assert.equal(translate('Portée de la recherche', 'es'), 'Ámbito de búsqueda');
  assert.equal(translate('Portée de la recherche', 'fr'), null);
});

test('langue : une variante régionale est acceptée et ramenée à la langue principale', () => {
  assert.equal(isSupported('fr-FR'), true);
  assert.equal(isSupported('en-US'), true);
  assert.equal(isSupported('es-ES'), true);
  assert.equal(isSupported('de-DE'), false);
  assert.equal(translate('Boutique', 'es'), 'Tienda');
  assert.equal(translate('0 pièces', 'en'), '0 items');
  assert.equal(translate('0 pièces', 'es'), '0 piezas');
  assert.equal(translate('1 pièce', 'es'), '1 pieza');
});

test('langue : un texte inconnu ou déjà traduit n’est pas retouché', () => {
  assert.equal(translate('Un titre de CC quelconque', 'en'), null);
  assert.equal(translate('Add to cart: Robe rouge', 'en'), null);
  assert.equal(translate(translate('Ajouter au panier : Robe rouge', 'en'), 'en'), null);
});

test('langue : l’outil de revue traduit ses contrôles et ses comptes', () => {
  assert.equal(translate('Capturer la zone', 'en'), 'Capture this area');
  assert.equal(translate('Copier pour l’agent', 'es'), 'Copiar para el agente');
  assert.equal(translate('0 notes sur cette page', 'ko'), '이 페이지의 메모 0개');
  assert.equal(translate('2 notes sur cette page', 'ru'), 'Заметок на странице: 2');
  assert.equal(translate('Notes de cette page', 'zh'), '此页面的备注');
});



test('langue : la phrase de la page créateur est traduite dans les cinq langues', () => {
  for (const lang of ['en', 'es', 'ko', 'ru', 'zh']) {
    const out = translate('147 pièces, dont 141 avec une page de téléchargement', lang);
    assert.ok(out && !/pièces/.test(out) && out.includes('141'), `${lang}: ${out}`);
  }
});

test('langue : « Annuler » veut dire annuler, et « rayons » s’accorde en russe', () => {
  assert.equal(translate('Annuler', 'en'), 'Cancel');
  assert.equal(translate('4 rayons', 'ru'), '4 раздела');
  assert.equal(translate('5 rayons', 'ru'), '5 разделов');
});
