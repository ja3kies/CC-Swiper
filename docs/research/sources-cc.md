# Sources CC — brainstorm et plan

## Méthode de mesure

- Échantillon : 200 fiches sans lien `cc-page` (dans l’ordre des fichiers du catalogue).
- Règles de correspondance (mêmes pour toutes les sources) :
  - **exact** : créateur identique après normalisation (`norm()` de `scripts/preview_match.py`) **et** titre strictement identique après normalisation.
  - **probable** : créateur identique après normalisation avec au moins 2 tokens communs, **ou** titre identique après normalisation avec créateur différent.
  - **false** : aucune des deux.
- Seuil d’application : seule une correspondance **exacte** est appliquée. Les probables restent en attente.

## État des lieux (chiffres mesurés sur les données du projet)

- Fiches : 5084.
- Sans lien `cc-page` : 4563 (après l’application des 21 correspondances exactes).
- Sans lien profil de créateur : 3368.
- Sans aperçu (`previewUrl`) : 4596.
- Aperçus existants : 488.

## Sources

| Source | URL | Ce qu’elle donne | robots.txt / licence | Coût | Recouvrement (échantillon 200) |
|---|---|---|---|---|---|
| sims4mods.cc | https://sims4mods.cc | `llms-full.txt` : 7727 items (nom, page item, créateur, catégorie/sous-rayon, démographie, URL de la publication Patreon) | robots : `Allow: /` ; groupes IA/social : `Allow: /llms.txt`, `Allow: /llms-full.txt` ; `Content-Signal: search=yes, ai-train=no, use=reference` ; auth/admin/api interdit | gratuit | exact 2, probable 3, false 195 |
| wcif.cc | https://wcif.cc | interface de recherche multi-sources (Patreon, Tumblr, CurseForge, TSR, SimFileShare), filtres style (Maxis Match / Alpha) | `Allow: /` ; interdit `/admin/`, `/api/`, `/auth/`, `/dashboard/`, `/profile/`, `/test-images/`, `/_next/`, `/static/` ; bloque GPTBot, ChatGPT-User, CCBot | gratuit | non mesurable (pas d’index accessible) |
| SimSweep | https://simsweep.com | gestionnaire de `.package` (body type, age/gender, catégories de tenue) | `Allow: /` ; repo public mais « All rights reserved » | gratuit | 0 (le CC Hub n’est pas actif) |
| mmoutfitters.tumblr.com | https://mmoutfitters.tumblr.com | archive Maxis Match, posts avec tags (packs, âge) | crawl-delay 1s ; désallow certaines pages | gratuit | non mesurable (pas d’index de titres) |
| Firecrawl | https://firecrawl.com | outil d’extraction (scrape d’une URL en markdown/JSON) | autorise la plupart des chemins, interdit `/api/` | 1 crédit/scrape (keyless : gratuit, limité) | n/a (outil, pas source) |

### sims4mods.cc — détails

- Données : `https://sims4mods.cc/llms-full.txt` (autorisation explicite par robots pour les crawlers IA/social).
- Format des lignes d’items : `- [nom](url_item) — créateur | catégorie/sous-rayon | démographie — source: url_post`.
- La démographie est codée (m/f/t/c/a…).
- Le champ `source` est l’URL de la publication Patreon d’origine.
- Recouvrement sur l’ensemble (fiches sans `cc-page`, échantillon de 200) : **2 correspondances exactes**, 3 probables, 195 sans correspondance. Sur l’ensemble des fiches sans `cc-page` : **21 correspondances exactes**, 49 probables (règle souple).

### wcif.cc — détails

- `robots.txt` : `Allow: /` avec les `Disallow:` listés ci-dessus.
- Pas de `llms.txt` ni `llms-full.txt` (404). `sitemap.xml` = pages du site seulement.
- La recherche (`/search?q=…`) est rendue côté client (Next.js) : pas d’index récupérable sans navigateur.

### SimSweep — détails

- Repo : https://github.com/basezero-projects/SimSweep (README : « All rights reserved »).
- FAQ : pas de CC Hub actif. Aucune donnée de catalogue public indexée.

### mmoutfitters.tumblr.com — détails

- robots : crawl-delay 1s ; désallow `/random`, `/day`, `/sticky-ad-iframe.html`, `/privacy/consent`, `/assets/scripts/tumblr/dashboard/showads.js`.
- Les sitemaps existent (pages/posts) mais aucun index de titres n’est exploitable sans rendu JS / login.

### Firecrawl — détails

- Endpoint : `POST /v2/scrape` (formats `markdown` ou `json`). Coût : 1 crédit/scrape, 4 crédits/page en JSON mode.
- Ne fait pas partie des sources ; c’est un outil d’extraction, pas une source d’index.

## Plan classé par rendement

1. **sims4mods.cc** (exécuté) — rendement le plus élevé : seule source avec un flux machine-readable autorisé (`llms-full.txt`). Pages CC récupérables : 21 correspondances exactes sur les fiches sans lien cc-page. Champs complémentaires : catégorie/sous-rayon, démographie (partiel pour âge/genre). Effort : faible (1 fetch + parsing + ~11 pages item pour image/date).
2. **wcif.cc** — non mesurable (pas d’index). Champs visibles côté UI seulement (style Maxis Match/Alpha, âge).
3. **SimSweep** — 0. Aucune donnée.
4. **mmoutfitters.tumblr.com** — non mesurable (pas d’index). Champs : tags par pack/âge.
5. **Firecrawl** — outil, pas source.

Seuil d’application : correspondance **exacte** uniquement (créateur + titre strictement identiques après normalisation).

## Exécution (sims4mods.cc)

- Ramassage : `scripts/harvest_sim4mods.py` → ajoute les correspondances strictes (21) à `scripts/cc-pages.json` (preuve : URL de la page item) et écrit `scripts/inbox/patreon-previews.json`.
- Application des pages CC : `python scripts/apply_cc_pages.py` → 21 fiches complétées (lien « Page du CC »).
- Préviews (inbox) : 0 entrée. Les 11 correspondances strictes sans aperçu ont une image sur `img.sims4mods.cc`, hôte non approuvé selon `scripts/validate_catalogue.py` (hosts approuvés : seoul-soul.com, tumblr.com, patreonusercontent.com, patreon.com, forgecdn.net, curseforge.com, wixstatic.com, kijiko-catfood.com). Les images des posts Patreon (hôte patreon*) n’ont pas pu être récupérées (pages Patreon derrière un challenge Cloudflare pour un accès non navigateur).
- Les correspondances probables (49) ne sont pas appliquées.
