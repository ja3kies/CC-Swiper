# Plan Oobega V19 — Boutique : filtres actifs et panneau stable

Date : 30 décembre 2026. Suite des finitions V17 et V18 (autre session).

## Constat

- Les filtres choisis ne se voient que dans le panneau « Filtrer et trier ». Replié, le panneau dit seulement combien de réglages sont actifs.
- Sous 860 px, changer de rayon reconstruit l’entête et referme le panneau de filtres.

## Changements

1. **Pastilles des filtres actifs** : une rangée au-dessus des pastilles de public montre chaque filtre actif (recherche, rayon, sous-rayon, type, créateur, état, image, tendance). Un clic sur une pastille retire ce filtre. Avec deux filtres ou plus, « Tout effacer » ramène à la Boutique nue. Le public garde ses propres pastilles.
2. **Panneau stable** : l’état ouvert ou fermé du panneau est retenu quand l’entête est reconstruit (changement de rayon). Le résumé « Filtrer et trier (n) » continue de compter les réglages actifs.
3. **Liste des états** partagée entre le menu « Où elle en est » et les pastilles.
4. **Garde** : un test vérifie la rangée `#shopActive`, les pastilles, l’état du panneau et leur style.
5. **Relais** : `describe` remplace `AbortSignal.timeout` par un minuteur explicite, effacé dans `finally`. La CI (Node 22) échouait sur six tests de relais (« Promise resolution is still pending ») ; ils passent sous Node 22 et Node 24.

## Fichiers

- `assets/js/ui/views.js`, `assets/styles.css`, `tests/site_audit.test.mjs`, `worker.js`.

## Contrôles

- `node --test tests/*.test.mjs` (265 tests), `python3 -m unittest` dans `scripts/`, `build_seo.py --check` selon la CI.
- En ligne : Boutique à 1440 px et à 832 px, filtre actif retiré par pastille, panneau ouvert après changement de rayon sous 860 px.

## Hors périmètre

- Design général de la Boutique, onglets distants (CurseForge, Nexus, TSR), et tout le groupe D (desktop, Tauri, Android).
