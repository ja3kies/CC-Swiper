# AGENTS.md — contrat de travail

Oobega : site statique, catalogue de CC Sims 4, coffre local, sans compte ni serveur. Une personne le tient. Documents faisant foi, dans cet ordre :

1. `AGENTS.md` (ce fichier) : contrat.
2. `RULES.md` : règles de conception, de casse et de preuve.
3. `LIMITES.md` : accepté, refusé, budgets.
4. `DESIGN-SYSTEM.md` : jetons, polices, composants, accessibilité.
5. `docs/PRD.md` : produit. `docs/DEPLOIEMENT.md` : déploiement. `docs/SECURITE.md` : sécurité.

Théorie : `docs/DESIGN-THEORIE.md` (référence, pas liste de contrôle).

## Ce qu'un agent fait dans le dépôt

- Lit d'abord `AGENTS.md`, `RULES.md`, `LIMITES.md` avant d'agir.
- Ne touche pas au code du site quand la demande est documentaire.
- Ne pousse pas sur `main`, ne fusionne pas et n'ouvre pas de PR sans accord explicite de Jan.
- Ne modifie pas les fichiers générés à la main (`catalogue/`, `sitemap.xml`, `llms.txt`, `assets/catalogue-*.ndjson`, `assets/catalogue-manifest.json`, `assets/previews/`, `assets/preview-cache.json`, `sw.js` version de cache). Passer par `scripts/sync.py` et les scripts de build.
- Ne modifie pas les dictionnaires `i18n-es`, `i18n-ko`, `i18n-ru`, `i18n-zh` (gelés).
- N'ajoute pas de dépendance sans justification écrite. Le dépôt n'a pas de `package.json` ni de build.
- Répond en français simple et court. Dit ce qui a été vérifié et ce qui ne l'a pas été.

## Branches et PR

- Une branche par chantier, une PR, pas de fusion par l'agent.
- Branche basée sur `main` uniquement, avec ancêtre commun. Vérifier avec `scripts/check_avant_push.py`.
- Trois PR ouvertes au maximum. Au-delà, fermer, fusionner ou reporter avant d'en ouvrir une nouvelle.
- Ne pas commit sur la branche d'un autre chantier.
- Corps de PR mis à jour après chaque nouveau push.

## Contrôles avant de pousser

```bash
node --test tests/*.test.mjs
python3 -m unittest discover -s scripts -p 'test_*.py'
python3 scripts/validate_catalogue.py
python3 scripts/build_catalogue_manifest.py --check
python3 scripts/build_seo.py --check
python3 scripts/cache_previews.py --check
python3 scripts/check_avant_push.py --check
```

Changement visible : aussi `node tests/smoke.mjs` et `node tests/contrast.mjs` (Playwright et Chromium). La CI `Validate CC Vault` lance tout cela.

## Format de rapport

Deux sections : « Vérifié » et « Non vérifié ». Une ligne vérifiée donne la commande exacte et son résultat. Le reste est marqué « supposé », « rapporté » ou « inconnu ». Chaque affirmation factuelle porte une source (URL + citation) ou le statut « sans piste ». Voir `RULES.md` §7.

## Budgets de documents

`AGENTS.md` 80 lignes, `RULES.md` 100, `LIMITES.md` 120, `DESIGN-SYSTEM.md` 150, `docs/PRD.md` 150. Plans datés dans `docs/archive/`. Historique dans `CHANGELOG.md`.