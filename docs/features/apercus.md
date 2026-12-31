# Aperçus

## Problème
Montrer à quoi ressemble un CC sans quitter le catalogue, malgré des créateurs lents ou qui bloquent les serveurs.

## Comportement attendu
- Images d'aperçu réduites à 640 px en WebP dans `assets/previews/`, créditées, avec lien vers la source.
- `assets/preview-cache.json` donne l'adresse source → fichier local ; si le fichier manque, l'adresse distante sert de secours.
- `assets/preview-index.ndjson` garde les aperçus vérifiés ; non chargé au démarrage.
- `cache_previews.py` télécharge, réduit, vérifie l'en-tête WebP, sort en erreur au-delà du budget d'échecs (`--allow-failures` pour passer outre).
- Aperçus distants : seulement pour les hôtes qui répondent 403 aux centres de données (`REMOTE_ONLY_HOSTS`, `UNCACHED_HOSTS`).

## Limites
- 488 aperçus (9,6 %), 230 images locales (4,5 Mo). Wix et Patreon restent distants ou sans aperçu.
- `robots.txt` et `Retry-After` respectés par le ramassage.

## Critères de test
- `validate_catalogue.py` : aperçu présent dans l'index, même image, règle du nom respectée.
- `cache_previews.py --check`.
- `tests/test_cache_previews.py`, `test_extract_previews.py`, `test_harvest_previews.py`.

## État
En place, partiel.
