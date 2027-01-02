<p align="center">
  <img src="assets/brand/oobega-og.png" alt="Oobega — le petit monde des CC Sims 4" width="900">
</p>

<h1 align="center">Oobega</h1>

<p align="center">
  Mon coin pour retrouver, ranger et télécharger mes CC Sims 4, sans compte ni serveur.
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/badges/statique-dark.svg">
    <img alt="Site statique" src="assets/brand/badges/statique-light.svg" height="34">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/badges/sans-compte-dark.svg">
    <img alt="Sans compte" src="assets/brand/badges/sans-compte-light.svg" height="34">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/badges/sims4-dark.svg">
    <img alt="Pour Les Sims 4" src="assets/brand/badges/sims4-light.svg" height="34">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/badges/mit-dark.svg">
    <img alt="Licence MIT" src="assets/brand/badges/mit-light.svg" height="34">
  </picture>
</p>

<p align="center">
  <a href="https://ja3kies.github.io/Oobega/">Voir le site</a> · <a href="https://github.com/ja3kies/Oobega/issues">Signaler un souci</a>
</p>

## Aperçu

<p align="center">
  <img src="assets/brand/oobega-og.png" alt="Aperçu d’Oobega" width="900">
</p>

> La galerie complète se voit directement sur [le site Oobega](https://ja3kies.github.io/Oobega/).

## Ce que fait Oobega

- **Découvrir des CC** : un catalogue de créations Sims 4, avec recherche et filtres.
- **Ranger son coffre** : favoris, états (enregistré, téléchargé, installé) et tout reste dans le navigateur.
- **Garder le lien vers le créateur** : chaque fiche pointe vers la page d’origine.

## Créateurs

L’onglet Créateurs permet d’associer une page Patreon, Tumblr ou autre à un créateur. Ses CC sans page héritent de ce lien (recherche du titre sur Tumblr, profil ailleurs). Ce n’est pas présenté comme la page du CC.

## Comment ça marche

Oobega est un site statique. Il n’y a pas de compte, pas de serveur d’application et pas de base de données distante. Les données du coffre restent dans le navigateur.

### Lecture des pages (relais)

`worker.js` est un Worker Cloudflare : `GET /api/meta?url=`. Il ne lit que des plateformes connues (et WordPress/Blogspot), limite à 100 demandes par minute et par adresse, et ne renvoie que des métadonnées. Il se déploie à chaque changement sur `main` (`.github/workflows/deploy-worker.yml`). Son adresse est dans `RELAY` (`assets/js/core/page-meta.js`) : `https://oobega.ja3kies.workers.dev`.

### Images d’aperçu (cache local)

`scripts/cache_previews.py` télécharge les images d’aperçu, les réduit à 640 px et les écrit en WebP dans `assets/previews/`. `assets/preview-cache.json` donne la correspondance source → fichier local. Le site lit le fichier local ; si une image manque, il garde l’adresse distante. Le workflow `Cache des aperçus` (`.github/workflows/cache-previews.yml`) complète le cache.

Les images Wix restent distantes (Wix refuse les centres de données) : le navigateur du visiteur les charge depuis le site du créateur.

## Développement

```bash
python3 -m http.server 8000
node --test tests/*.test.mjs
python3 -m unittest discover -s scripts -p 'test_*.py'
python3 scripts/validate_catalogue.py
python3 scripts/build_catalogue_manifest.py --check
python3 scripts/build_seo.py --check
```

Test de fumée navigateur (Playwright + Chromium) :

```bash
npm install --no-save playwright && npx playwright install chromium
node tests/smoke.mjs
node tests/contrast.mjs
```

Sans dépendance ni build. Documents utiles : [contrat de travail](./AGENTS.md), [règles](./RULES.md), [limites et budgets](./LIMITES.md), [PRD](./docs/PRD.md), [déploiement](./docs/DEPLOIEMENT.md), [sécurité](./docs/SECURITE.md), [système visuel](./DESIGN-SYSTEM.md).

## Droits

Code sous licence MIT ([LICENSE](./LICENSE)). Elle ne couvre ni les créations, ni les images, ni les marques des créateurs tiers. Les images d’aperçu copiées dans `assets/previews/` restent à leurs créateurs : elles servent seulement d’aperçu, avec le crédit et le lien vers la page d’origine. Les aperçus d'Oobega ne sont pas générés par IA. Ils proviennent des pages de créateurs fiables et vérifiés. Oobega's previews are not AI-generated. They come from the pages of trusted, verified creators.

Polices Bricolage Grotesque, DM Sans et JetBrains Mono sous licence OFL (`assets/fonts`).

Oobega est un projet libre, sans lien avec Electronic Arts, Maxis ni les plateformes citées.
