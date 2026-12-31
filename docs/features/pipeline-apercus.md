# Pipelines d'aperçus

## Problème
Ajouter des aperçus aux fiches sans télécharger à la main et sans publier d'images fausses.

## Comportement attendu
- `harvest_creator_previews.py` lit Tumblr (jusqu'à 4 000 billets par blog) et les sites des créateurs, respecte `robots.txt`.
- Règle du nom partagée (`preview_match.py`) : le nom du CC ouvre le titre ou le slug (après court préfixe), ou remplit un tag ; les nombres comptent (« FHair 18 » n'est pas « FHair 026 ») ; un billet de collection est écarté.
- Limites de débit : `Retry-After`, attente 8, 16, 32 puis 60 s après 429/503, une page toutes les secondes.
- Le workflow `Aperçus depuis Tumblr` tourne le lundi et ouvre au plus une PR `previews/auto` avec les images WebP déjà rangées ; le cache des images dans `cache_previews.py` est inclus.
- `refresh_from_pages.py` complète les métadonnées depuis les pages connues.

## Limites
- Wix et Patreon répondent 403 aux serveurs : restent distants ou sans aperçu.
- GitHub Actions ne peut pas ouvrir seule la PR sans le réglage « Allow GitHub Actions to create and approve pull requests ».

## Critères de test
- `tests/test_harvest_previews.py`, `test_cache_previews.py`, `test_extract_previews.py`.
- `validate_catalogue.py` refuse une correspondance qui casse la règle.

## État
En place.
