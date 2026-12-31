# Catalogue

## Sources et sorties

- Les fiches sont dans `assets/catalogue-*.ndjson`; leur inventaire et empreinte sont dans `assets/catalogue-manifest.json`.
- `scripts/build_catalogue_manifest.py` régénère le manifeste. `python3 scripts/build_catalogue_manifest.py --check` vérifie qu’il est à jour sans l’écrire.
- `scripts/build_seo.py` construit les pages statiques `catalogue/`, `sitemap.xml` et `llms.txt`. `python3 scripts/build_seo.py --check` les compare aux sorties attendues.
- `scripts/validate_catalogue.py` vérifie les données du catalogue, l’index d’aperçus et les liens publics.

## Modifications

- Garder les identifiants stables et respecter le format existant de chaque fiche ; ne pas inventer de champs sans adapter les validateurs et consommateurs.
- Une image doit rester créditée et reliée à sa source. Le cache WebP est géré par `scripts/cache_previews.py`; `--check` vérifie les fichiers présents sans requête réseau.
- Les correspondances d’aperçus issues de Tumblr doivent respecter la règle de nom dans `scripts/preview_match.py`. Une image de collection ne prouve pas qu’elle représente une fiche donnée.
- Après toute modification des sources ou sorties, exécuter `python3 scripts/validate_catalogue.py`, `python3 scripts/build_catalogue_manifest.py --check`, `python3 scripts/build_seo.py --check` et `python3 scripts/cache_previews.py --check` selon les fichiers concernés.

**Pourquoi :** les fiches et leurs fichiers générés sont consommés à la fois par le site, les pages statiques et les workflows ; une divergence peut casser ces trois usages.
