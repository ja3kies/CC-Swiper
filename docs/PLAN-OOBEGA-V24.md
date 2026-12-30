# Plan Oobega V24 — Boutique : variante Rayons et repères visuels

Date : 30 décembre 2026. Suite de V19 (filtres actifs) et du prototype revu par l’utilisateur.

## Constat

- Trois variantes de la Boutique (A Comptoir, B Rayons, C Segments) ont été prototypées et publiées en préversion, selon la règle « prototype et préversion publique » de `RULES.md`.
- L’utilisateur retient la variante **B — Rayons** pour son harmonie visuelle. Il garde aussi les repères ajoutés sur les cartes (badge Aperçu / Vignette jeu, point de couleur devant l’état) et la légende des losanges.
- Les noms de créateurs suivent l’écriture du catalogue, pas celle des pages.

## Changements

1. **Colonne de filtres à gauche** : recherche, puis groupes « Rayon » (rayon, sous-rayon), « Pièce et créateur » (type, créateur) et « État et tri » (état, tri, « Avec une image », « Tendance »), un bouton « Tout effacer » et la légende. La colonne reste visible au défilement sur grand écran ; sous 860 px, elle passe au-dessus des résultats.
2. **Bandeau de résultats** au-dessus de la grille : nombre de pièces (`#shopCount`, zone de statut), puis le contexte (« dans CAS · tri : nom »).
3. **Repères de filtres** : un champ réglé se voit (libellé et bordure en accent, `label.is-set`), les pastilles des filtres actifs restent au-dessus du public, et l’onglet « Catalogue » affiche le nombre de pièces.
4. **Légende des losanges d’état** : Enregistré, Source connue, Téléchargé, Installé.
5. **Repères sur toutes les cartes** : badge « Aperçu » (image de la page du créateur) ou « Vignette jeu » en haut à gauche de l’image ; point de couleur devant l’état de la carte.
6. **Écriture du créateur** : `canonical()` dans `assets/js/core/library.js` part de la variante la plus fréquente du catalogue. Un nom lu sur une page publique remplace ce nom seulement s’il est plus complet (majuscules, accents en plus : « SimsMaker » bat « simsmaker », « Northern Siberia Winds » bat « northern siberia winds ») et sans caractère spécial (emoji et lettres décoratives refusés ; tirets, points, apostrophes, « & » admis). Les titres de page restent utilisés.
7. **Anglais** : traductions des nouveaux libellés et règle pour « dans … ».
8. **Retrait du prototype** : préversion dépubliée, dossiers `prototype/` et `prototype-preview/` et captures temporaires supprimés ; aucune référence `PROTOTYPE` dans le code de production.
9. **Garde** : le test `boutique` de `tests/site_audit.test.mjs` vérifie la colonne, le bandeau, la légende, les repères de carte, leurs styles et l’absence de `PROTOTYPE`. Le test de fumée suit les nouveaux sélecteurs.
10. **Cache** : version du service worker incrémentée (`python3 scripts/sync.py`).

## Fichiers

- `assets/js/ui/views.js`, `assets/js/ui/card.js`, `assets/styles.css`, `assets/js/core/library.js`, `assets/js/core/i18n.js` (côté production).
- `tests/site_audit.test.mjs`, `tests/smoke.mjs`, `tests/page-names.test.mjs`.
- `docs/PRD.md`, ce plan, `sw.js` (cache).

## Contrôles

- `node --test tests/*.test.mjs`, tests Python de `scripts/`, `validate_catalogue.py`, `build_catalogue_manifest.py --check`, `build_seo.py --check`.
- Test de fumée navigateur (`node tests/smoke.mjs`) : filtres, pastilles, contexte, fiche, service worker.
- En ligne après poussée : `python3 scripts/check_live.py`.

## Hors périmètre

- Variantes A et C (rejetées), onglets distants (CurseForge, Nexus, TSR), groupe D (desktop, Tauri, Android).
