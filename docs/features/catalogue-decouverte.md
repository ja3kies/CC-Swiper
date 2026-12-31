# Catalogue et découverte

## Problème
Les CC Sims 4 sont éparpillés sur des dizaines de sites. Il faut pouvoir parcourir un catalogue lisible et retrouver une pièce vite.

## Comportement attendu
- 5 084 fiches en 6 morceaux `assets/catalogue-01..06.ndjson`, lus avec `assets/catalogue-manifest.json` (SHA-256).
- Accueil : loge « Trouve tes CC. Range-les. Installe-les. », vitrine de 5 CC toutes les 15 s, pause au survol, au focus ou par bouton.
- Onglets : Découvrir, Boutique, Créateurs, La cabine, plus Mon coffre, Mes Mods, Connexions.
- Cartes : aperçu ou image de secours, badge « Aperçu » ou « Vignette jeu », losange d'état.
- Libellés internes (« À examiner », etc.) jamais affichés.

## Limites
- 4 596 fiches sans aperçu ; 3 147 fiches sans créateur.
- Les titres et noms de CC ne sont jamais traduits.

## Critères de test
- `validate_catalogue.py` : types, longueurs, identifiants, liens, doublons.
- `build_catalogue_manifest.py --check` : empreinte du catalogue.
- `tests/integrity.test.mjs`, `tests/core.test.mjs`, `tests/discover.test.mjs`.
- `tests/smoke.mjs` : accueil, recherche, fiche, service worker.

## État
En place. Données au 31/12/2026.
