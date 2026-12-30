# Déploiement et mise à jour

Le site est fait de fichiers statiques. Il n’y a ni build ni serveur à lancer : une poussée sur `main` suffit.

## Qui déploie quoi

| Élément | Qui déploie | Quand |
| --- | --- | --- |
| Site (fichiers statiques) | GitHub Pages, réglé sur la branche `main`, dossier racine | À chaque poussée sur `main` (environ 1 minute) |
| Site (copie Cloudflare) | Cloudflare Workers Builds, projet `oobega` relié au dépôt GitHub | À chaque poussée sur `main` |
| Relais `/api/meta` | Workflow `Relais Cloudflare` (`.github/workflows/deploy-worker.yml`) | À chaque poussée sur `main` qui change `worker.js`, `wrangler.jsonc`, `page-meta.js`, `links.js` |
| Aperçus et images | Workflows `Aperçus depuis Tumblr` et `Cache des aperçus` | Chaque lundi, à la main, ou après une poussée qui change le catalogue (Cache des aperçus) ; PR `previews/auto` (Tumblr) ou `previews/cache` (images) |
| Contrôle du site en ligne | Workflow `Site en ligne` (`.github/workflows/live-check.yml`) | À chaque poussée sur `main` : attend le déploiement, compare les versions, puis ouvre le site public dans Chromium |
| Compteurs d’audience (`/api/event`) | Même Worker `oobega`, dataset `oobega_events` (Analytics Engine) | Écrits à chaque vue, sans cookie ; lus par le workflow `Audience agrégée` (à la main) |

Les workflows `Validate CC Vault` (tests et catalogue), `Synchronisation automatique` (régénère `catalogue/`, `sitemap.xml`, `llms.txt` sur `main`) et `Site en ligne` (vérifie le site public) ne déploient rien.

## Ce qu’il faut faire une fois

1. **GitHub Pages** : Settings → Pages → Source = `Deploy from a branch`, branche `main`, dossier `/ (root)`. Rien d’autre à faire : Pages republie à chaque poussée.
2. **Cloudflare Workers Builds** : dans le tableau de bord Cloudflare, le projet `oobega` est déjà relié au dépôt `ja3kies/CC-Swiper`, branche `main`, commande de déploiement vide. Il republie seul à chaque poussée. Le projet `cc-swiper` (relais) suit le même dépôt.
3. **Relais Cloudflare** : les secrets `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID` sont déjà dans GitHub → Settings → Secrets and variables → Actions. Vérifié le 30/12/2026 : un passage manuel du workflow `Relais Cloudflare` a réussi (version `3ab2c3da`). Sans ces secrets, le workflow saute le déploiement sans échouer ; le relais déjà en ligne continue de marcher. `wrangler.jsonc` déclare aussi la liaison `ANALYTICS` (dataset `oobega_events`) pour les compteurs d’audience ; si le compte Cloudflare refuse cette liaison au déploiement, la retirer : le relais continue de marcher, et `/api/event` répond 204 sans rien enregistrer. Pour lire les compteurs (workflow `Audience agrégée` ou `python3 scripts/analytics_report.py`), le jeton doit avoir la permission « Account Analytics: Read » ; sinon l’API répond 401.
4. **Domaine** (plus tard) : `python3 scripts/set_domain.py https://ton-domaine.fr/`, puis commit et poussée sur `main` (voir `docs/LAUNCH.md`).

## Vérifier ce qui est en ligne

```bash
python3 scripts/check_live.py
```

Le script compare le manifeste du catalogue et la version du service worker (`CACHE` dans `sw.js`) sur GitHub Pages et sur Cloudflare avec les fichiers locaux. Il sort en erreur si un hébergeur sert une version plus ancienne ou s’il ne répond pas (un seul hébergeur joignable ne suffit plus). Après une poussée, GitHub Pages peut mettre une minute à publier : relancer le script un peu plus tard, ou ajouter `--wait 300` pour qu’il réessaie toutes les 10 s pendant 300 s.

Le workflow `Site en ligne` fait ce contrôle tout seul après chaque poussée sur `main` : il suit le dernier `main` (la synchronisation automatique peut pousser juste après), attend que les deux hébergeurs servent la nouvelle version (trois essais de 180 s), puis lance `node tests/live.mjs` dans Chromium sur GitHub Pages. Ce test vérifie : manifeste et cache en ligne égaux au dépôt, catalogue complet, service worker installé, aucun téléchargement inutile (`preview-index.ndjson`), aucun avertissement de préchargement, aucune erreur de page ou de console, ouverture d’une fiche et annuaire des créateurs. Un échec s’affiche en annotation dans le résumé du travail. À la main : Actions → `Site en ligne` → `Run workflow`. En local : `node tests/live.mjs` (Playwright et Chromium requis, voir README).

## Pourquoi le navigateur montre la bonne version

- `sw.js` va chercher les pages et les scripts avec `cache: 'no-cache'`. GitHub Pages envoie `max-age=600` : sans cela, le navigateur peut garder une ancienne page pendant dix minutes.
- Le service worker s’installe fichier par fichier. Un fichier absent ne bloque plus la nouvelle version.
- Chaque changement de contenu change `CACHE = 'oobega-v…'` dans `sw.js`. Le nouveau service worker prend la main (`skipWaiting`), la page se recharge une fois (`controllerchange`), et les nouveaux scripts s’appliquent sans vider le cache à la main.
- Au retour sur l’onglet, le site cherche une nouvelle version (`registration.update()`).
- `tests/sw.test.mjs` et `tests/site_audit.test.mjs` gardent ces règles : un test échoue si elles disparaissent.

Si un test échoue après avoir modifié `sw.js`, mettre à jour `CACHE` : un nouveau contenu doit toujours avoir un nouveau nom de cache.

## Lancer les aperçus à la main

GitHub → Actions → `Aperçus depuis Tumblr` → `Run workflow`. L’option `only_sites` lit seulement les sites des créateurs (sans Tumblr), ce qui est plus rapide pour débloquer une image Wix ou WordPress. Le workflow pousse la branche `previews/auto` et essaie d’ouvrir une PR ; il reste à la relire puis à la fusionner dans `main`. Au 30/12/2026, aucune PR n’a encore été ouverte par GitHub Actions : le réglage n’est pas confirmé. Pour que la PR s’ouvre seule : GitHub → Settings → Actions → General → Workflow permissions → `Allow GitHub Actions to create and approve pull requests`. Sans ce réglage, le workflow reste vert, la branche `previews/auto` (ou `previews/cache`) est poussée, et un message rappelle d’ouvrir la PR à la main.

Les images Wix (`static.wixstatic.com`) répondent 403 aux centres de données (VM et runner GitHub) : elles restent distantes et ne passent pas par `cache_previews.py`. Si Wix change d’avis, retirer `static.wixstatic.com` de `REMOTE_ONLY_HOSTS` (`harvest_creator_previews.py`) et de `UNCACHED_HOSTS` (`cache_previews.py`).

En local : `python3 scripts/harvest_creator_previews.py --only-sites`, puis `python3 scripts/cache_previews.py`, `python3 scripts/sync.py`, `python3 scripts/build_catalogue_manifest.py --check`, `python3 scripts/validate_catalogue.py`.
