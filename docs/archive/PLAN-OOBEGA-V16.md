# Plan V16 — Petits défauts (30/12/2026)

## Trouvé

| # | Défaut | Preuve |
| --- | --- | --- |
| 1 | 60 liens de profil Patreon d’AH00B portaient `?l=en-GB` (paramètre de langue de Patreon) | `assets/catalogue-01.ndjson` |
| 2 | La page Retrait et signalement disait « ne stocke aucune image sur son serveur » alors que 230 aperçus sont rangés dans `assets/previews` | `signaler.html` |
| 3 | La page Confidentialité ne parlait que de GitHub Pages : ni la copie Cloudflare, ni les aperçus rangés sur le site | `confidentialite.html` |
| 4 | La note de l’onglet Connexions présentait encore les lecteurs publics comme la voie normale pour lire une page, sans le relais Cloudflare | `assets/js/ui/connections.js` |
| 5 | Les pages générées écrivaient « 5084 pièces », « 5084 CC » et le nombre de pièces par créateur (« 3147 ») sans espace entre les milliers ; `llms.txt` gardait une apostrophe droite | `scripts/build_seo.py`, `catalogue/index.html`, `catalogue/non-identifie-364cad.html` |
| 6 | Le workflow `Aperçus depuis Tumblr` rangeait `assets/creator-pages.json` (écrit par `refresh_from_pages.py`) mais pas `docs/NOMS-A-VERIFIER.md`, écrit par le même script | `.github/workflows/harvest-previews.yml` |

## Vérifié sans défaut

- Données : aucune entité HTML, aucun titre vide, aucun doublon titre + créateur, aucun lien sans `https://`, aucun aperçu sans crédit, cache local complet (230 images, 4,5 Mo).
- Aperçus : 488 aperçus, tous présents dans `preview-index.ndjson` avec la même image.
- Liens locaux : 694 références des pages `catalogue/`, aucune morte.
- Textes : apostrophes courbes, pas de double espace, pluriels corrects (`plural`) dans les vues.
- Workflows : six fichiers YAML sur `main`, actions épinglées, secrets du relais en place.
- Non modifié : les doubles espaces dans 16 noms de fichiers (« … V1  .package ») viennent des fichiers d’origine et servent au rapprochement avec le dossier Mods.

## Changé

- `assets/catalogue-01.ndjson` : `?l=` retiré de 60 liens ; 255 tests Node (+3), 86 tests Python (+1).
- `signaler.html`, `confidentialite.html`, `assets/js/ui/connections.js` : textes alignés sur le site réel.
- `scripts/build_seo.py` : `num()` pour les milliers (total, description et compteur par créateur) ; `catalogue/`, `sitemap.xml` et `llms.txt` régénérés.
- `.github/workflows/harvest-previews.yml` : `docs/NOMS-A-VERIFIER.md` ajouté au commit de la PR.
- Gardes : paramètre `?l=` interdit dans les liens, workflow de ramassage complet, textes de retrait et de confidentialité, format des milliers.

## Contrôles

- `python3 scripts/sync.py` : catalogue, manifeste, pages, `CACHE` du service worker (`oobega-v34735839402327`).
- `python3 scripts/validate_catalogue.py`, `build_catalogue_manifest.py --check`, `cache_previews.py --check` : OK.
- 255 tests Node et 86 tests Python : OK. La CI `Validate CC Vault` a attrapé un oubli (compteur par créateur sans espace) ; corrigé au commit suivant.
- `scripts/check_live.py` et workflow `Site en ligne` après la poussée.
