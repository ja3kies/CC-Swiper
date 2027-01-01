# AGENTS.md — contrat de travail

Oobega (dépôt Oobega) est un site statique : catalogue de CC Sims 4, coffre local, sans compte ni serveur. Une personne le tient. Les documents sont courts et font foi dans cet ordre :

1. `AGENTS.md` (ce fichier) : contrat de travail.
2. `RULES.md` : règles de conception et de casse.
3. `LIMITES.md` : ce qu'on accepte, ce qu'on refuse, les budgets.
4. `DESIGN-SYSTEM.md` : jetons, polices, composants, accessibilité.
5. `docs/PRD.md` : produit et périmètre. `docs/DEPLOIEMENT.md` : déploiement. `docs/SECURITE.md` : sécurité.

Théorie de conception : `docs/DESIGN-THEORIE.md` (référence, pas une liste de contrôle).

## Règles de travail

- **Une branche par chantier, une PR, pas de fusion par l'agent.** Ne pas pousser sur `main`, ne pas fusionner et ne pas ouvrir de PR sans accord explicite de Jan.
- **Trois PR ouvertes au maximum.** Au-delà, on ferme, on fusionne ou on reporte avant d'en ouvrir une nouvelle. Les PR qui traînent sur les mêmes fichiers coûtent plus qu'elles rapportent.
- **Ne pas toucher au code du site** quand la demande est documentaire.
- **Pas de dépendance ajoutée** sans justification écrite. Le dépôt n'a pas de `package.json` ni de build.
- **Les fichiers générés ne se modifient pas à la main** : `catalogue/`, `sitemap.xml`, `llms.txt`, `assets/catalogue-*.ndjson`, `assets/catalogue-manifest.json`, `assets/previews/`, `assets/preview-cache.json`, `sw.js` (version de cache). Passer par `scripts/sync.py` et les scripts de build.
- **Les dictionnaires `i18n-es`, `i18n-ko`, `i18n-ru`, `i18n-zh` sont gelés** en attente d'une décision de Jan sur les langues. Ne pas les modifier.
- **Répondre en français simple, court.** Dire ce qui a été vérifié et ce qui ne l'a pas été.
- **Bilan ou passation** : suivre `RULES.md` §6 (sections « Vérifié » et « Non vérifié », commande exacte et résultat).
- **Changement visible** : suivre la règle prototype et préversion de `RULES.md`.
- **Casse** : majuscule au début de chaque mot pour les libellés courts ; casse phrase pour les phrases. Règle complète dans `RULES.md`.
- **Avis et décisions : sources d'abord.** Fonder chaque avis et chaque décision sur les communautés (Reddit, Tumblr, forums Sims 4, YouTube, GitHub, Discord publics, blogs de créateurs) et sur l'expérience de professionnels (design, accessibilité, sécurité, référencement, produit, marketing). Nommer chaque source et ce qu'elle dit, avec le lien quand il existe. Distinguer ce qui est vérifié de ce qui est supposé. Si la recherche web ne marche pas, le dire : ne pas faire passer une opinion pour un fait.

## Commandes de contrôle

```bash
python3 -m http.server 8000                      # site local
node --test tests/*.test.mjs                     # tests Node
python3 -m unittest discover -s scripts -p 'test_*.py'   # tests Python
python3 scripts/validate_catalogue.py
python3 scripts/build_catalogue_manifest.py --check
python3 scripts/build_seo.py --check
python3 scripts/cache_previews.py --check
```

Changement visible : aussi `node tests/smoke.mjs` et `node tests/contrast.mjs` (Playwright et Chromium requis). La CI `Validate CC Vault` lance tout cela.

## Budgets de documents

- `AGENTS.md` : 80 lignes maximum.
- `RULES.md` : 100 lignes maximum.
- `LIMITES.md` : 120 lignes maximum.
- `DESIGN-SYSTEM.md` : 150 lignes maximum.
- `docs/PRD.md` : 150 lignes maximum. L'historique des versions va dans `CHANGELOG.md`, pas dans le PRD.
- Les plans datés vont dans `docs/archive/`, pas à la racine de `docs/`.
