# Pages catalogue et SEO

## Problème
Être trouvable par les moteurs de recherche et offrir une page lisible sans JavaScript.

## Comportement attendu
- `scripts/build_seo.py` génère `catalogue/` (pages créateur et index, en français et en anglais), `sitemap.xml`, `llms.txt`.
- Chaque page : canonique, `hreflang`, thème (même `theme.js` et même choix), CSP `script-src 'self'`, bouton « Voir dans l'application ».
- Libellés courts recasés à la génération (`title_case`) ; libellés internes masqués.
- Le workflow `Synchronisation automatique` régénère ces fichiers sur `main`.

## Limites
- Pages seulement en français et en anglais (pas en es, ko, ru, zh).
- Les pages sont générées : ne pas les modifier à la main.

## Critères de test
- `build_seo.py --check` : 280 fichiers générés à jour.
- `scripts/test_build_seo.py`.
- `tests/site_audit.test.mjs`.

## État
En place.
