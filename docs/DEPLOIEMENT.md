# Déploiement

Le site est statique. GitHub Pages et la copie Cloudflare publient depuis `main`. Le relais Cloudflare est déployé par `.github/workflows/deploy-worker.yml`. Les workflows et leurs déclencheurs font foi ; vérifier leurs fichiers avant de modifier cette page.

## Contrôles avant intégration

La validation CI est décrite dans `.github/workflows/validate.yml` : tests Python et Node, contrôles de catalogue, sorties SEO et cache d’aperçus. Le job navigateur installe Playwright et Chromium puis lance `tests/smoke.mjs` et `tests/contrast.mjs`.

Après déploiement, `.github/workflows/live-check.yml` attend la mise à jour des hébergeurs puis lance `tests/live.mjs`. En local, `python3 scripts/check_live.py` compare les fichiers publiés ; `node tests/live.mjs` demande Playwright et Chromium et peut être configuré avec `LIVE_URL`.

## Aperçus automatiques

- `harvest-previews.yml` collecte les aperçus et propose une PR de branche `previews/auto`.
- `cache-previews.yml` met à jour les fichiers WebP et propose une PR de branche `previews/cache`.
- Relire les changements d’images et de données avant leur intégration. Ne pas recopier un aperçu sans lien vers sa source et son crédit.

## Domaine

`site.config.json` est la source de l’adresse publique. `python3 scripts/set_domain.py https://ton-domaine.fr/` met à jour les références et régénère les pages SEO. Après tout changement d’adresse, exécuter les tests Node, `python3 scripts/build_seo.py --check`, puis vérifier le site déployé.

**Pourquoi :** les sources statiques, relais et tâches automatiques ont des chemins de déploiement distincts ; leurs vérifications évitent de confondre une publication avec une validation réussie.
