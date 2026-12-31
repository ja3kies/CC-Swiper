# CC-Swiper

CC-Swiper (Oobega) est un site statique pour découvrir et organiser des contenus personnalisés de The Sims 4. Le catalogue public est dans `assets/`; les favoris, liens et fichiers personnels restent dans le navigateur. Le dépôt ne requiert ni build ni installation pour lancer le site.

## Démarrer en local

Prérequis : Python 3 pour le serveur local. Depuis la racine du dépôt :

```bash
python3 -m http.server 8000
```

Ouvrir <http://localhost:8000>. Les modules JavaScript et le service worker nécessitent un serveur HTTP local ; ouvrir directement `index.html` ne remplace pas ce démarrage.

## Vérifier les changements

Les tests Node et Python utilisent les runtimes correspondants. Python 3 est requis ; Node.js 22 est la version utilisée par la CI.

```bash
node --test tests/*.test.mjs
python3 -m unittest discover -s scripts -p 'test_*.py'
python3 scripts/validate_catalogue.py
python3 scripts/build_seo.py --check
python3 scripts/build_catalogue_manifest.py --check
python3 scripts/cache_previews.py --check
```

Ces contrôles correspondent au workflow `.github/workflows/validate.yml`. Pour le test de fumée et le contrôle de contraste, la CI installe Playwright 1.66.1 et Chromium, puis lance :

```bash
node tests/smoke.mjs
node tests/contrast.mjs
```

Pour les exécuter localement, installer Playwright et Chromium comme indiqué dans le workflow. Le test en ligne `node tests/live.mjs` demande aussi Playwright/Chromium et utilise `LIVE_URL` si une autre adresse est ciblée.

## Structure et documentation

- `index.html`, `assets/` : site statique, styles, scripts et données du catalogue.
- `scripts/` : validation et génération des pages, manifeste et cache d’aperçus.
- `tests/` : tests Node, contrôles de contraste et tests navigateur.
- `.github/workflows/` : commandes CI, automatisations et déploiements.
- [AGENTS.md](AGENTS.md) : checklist de début de session et règles brèves.
- [PRD](docs/PRD.md) : contexte, périmètre et historique produit.
- [Design et accessibilité](docs/design.md), [catalogue](docs/catalogue.md), [workflow de contribution](docs/workflow.md), [déploiement](docs/DEPLOIEMENT.md) et [sécurité](docs/SECURITE.md) : règles détaillées par sujet.
- [Aperçus Tumblr](docs/APERCUS-TUMBLR.md), [références de recherche](docs/OOBEGA-RESEARCH-REFERENCES.md), plans datés et spécifications : notes et historique spécialisés.

## Licence

Le code est sous licence MIT (`LICENSE`). Les créations, images et marques tierces ne sont pas couvertes par cette licence. Les aperçus conservent leur crédit et leur lien d’origine.
