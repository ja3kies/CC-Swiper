import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectLanguage, translate, isSupported, titleCase } from '../assets/js/core/i18n.js';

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

test('langue : un texte inconnu ou déjà traduit n’est pas retouché', () => {
  assert.equal(translate('Un titre de CC quelconque', 'en'), null);
  assert.equal(translate('Add to cart: Robe rouge', 'en'), null);
  assert.equal(translate(translate('Ajouter au panier : Robe rouge', 'en'), 'en'), null);
});

test('typographie : majuscule à chaque mot, sauf prépositions et conjonctions de coordination', () => {
  assert.equal(titleCase('Télécharger sur seoul-soul.com'), 'Télécharger sur Seoul-Soul.Com');
  assert.equal(titleCase('Filtres et tri'), 'Filtres et Tri');
  assert.equal(titleCase('Ajouter au panier'), 'Ajouter au Panier');
  assert.equal(titleCase('Voir 48 de plus'), 'Voir 48 de Plus');
  assert.equal(titleCase('Passer au thème sombre'), 'Passer au Thème Sombre');
  assert.equal(titleCase('Voir dans l’application'), 'Voir dans L’application');
  assert.equal(titleCase('peut-être prêt'), 'Peut-Être Prêt');
  assert.equal(titleCase('Sur la page'), 'Sur La Page');
  assert.equal(titleCase('View in the app'), 'View in The App');
  assert.equal(titleCase('Show 48 more'), 'Show 48 More');
  assert.equal(titleCase('Download on Seoul-Soul.com'), 'Download on Seoul-Soul.Com');
  assert.equal(titleCase('CC Sims 4 · La loge Oobega'), 'CC Sims 4 · La Loge Oobega');
  assert.equal(titleCase(titleCase('Télécharger sur seoul-soul.com')), 'Télécharger sur Seoul-Soul.Com');
});

test('langue : les nouvelles langues traduisent les textes statiques', () => {
  for (const [lang, expected] of [['ko', '둘러보기'], ['ru', 'Обзор'], ['zh', '发现'], ['es', 'Descubrir']]) {
    assert.equal(translate('Découvrir', lang), expected);
  }
  assert.equal(translate('Boutique', 'ko'), '상점');
  assert.equal(translate('Boutique', 'ru'), 'Магазин');
  assert.equal(translate('Boutique', 'zh'), '商店');
  assert.equal(translate('Boutique', 'es'), 'Tienda');
});

test('langue : les nouvelles langues traduisent les phrases à compteur', () => {
  assert.equal(translate('1 pièce', 'ko'), '1 아이템');
  assert.equal(translate('5 084 pièces', 'ru'), '5 084 предмета');
  assert.equal(translate('3 pièces dans ton coffre', 'zh'), '3 个物品在宝库中');
  assert.equal(translate('Voir 48 de plus', 'es'), 'Ver 48 más');
  assert.equal(translate('Filtrer et trier (2)', 'ko'), '필터 및 정렬 (2)');
  assert.equal(translate('Haut précédent', 'ru'), 'Предыдущий Верх');
  assert.equal(translate('Profil du créateur : Patreon', 'zh'), '创作者资料: Patreon');
  assert.equal(translate('Boutique · Oobega', 'es'), 'Tienda · Oobega');
});
