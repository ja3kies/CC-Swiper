# Oobega — le petit monde de tes CC

[![Validation du catalogue](https://github.com/ja3kies/CC-Swiper/actions/workflows/validate.yml/badge.svg)](https://github.com/ja3kies/CC-Swiper/actions/workflows/validate.yml)
[![Licence MIT](https://img.shields.io/badge/licence-MIT-7ac943)](LICENSE)

**Oobega** est une bibliothèque web statique, libre et consultable publiquement pour explorer un inventaire de **5 084 CC et mods des Sims 4**. Le catalogue est ouvert à toutes et tous ; **ton cache, ton dossier Mods, tes favoris et tes notes restent dans ton navigateur.**

**▶ Site public : https://ja3kies.github.io/CC-Swiper/**

> Le dépôt conserve pour le moment son identifiant historique `ja3kies/CC-Swiper` afin de ne pas interrompre l'URL GitHub Pages.

![Aperçu du catalogue Oobega](docs/oobega-catalogue.png)

**Design system :** [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md) — palette, tokens, contrast et règles d'usage.

## Ce que fait le site

- **Explorer le catalogue** — recherche plein texte (Ctrl/⌘ K), filtres par catégorie, créateur et statut, tris (nom, créateur, catégorie, nom de fichier) et puces d'accès rapide (favoris, avec aperçu, présents dans Mods, à vérifier).
- **Garder ta collection** — favoris et notes enregistrés localement dans IndexedDB, export et import d'une sauvegarde JSON de tes données personnelles.
- **Rien ne part en ligne** — l'import de `localthumbcache.package` et le scan du dossier `Mods` (lecture des index DBPF) s'exécutent entièrement dans le navigateur. Aucun fichier `.package`, `.ts4script`, miniature importée, favori, note ou sauvegarde n'est téléversé. Pas de compte, pas de serveur applicatif, pas d'outil d'analyse, pas de publicité, pas de framework distant.
- **Aperçus publics** — 90 fiches référencent actuellement 24 images distinctes hébergées par leurs sources et créditées (CC Sims, SEOULSOUL) ; chaque fiche renvoie à la page d'origine. Sans aperçu, une pastille de remplacement indique le statut à la place.
- **Hors ligne** — un service worker actualise le site au fil du réseau et le ressert depuis son cache sans connexion.

Les aperçus distants dépendent de la disponibilité des sites sources et de leur politique de diffusion d'images : si une image ne se charge plus, Oobega affiche l'emplacement de remplacement et conserve le lien vers la source. Les 2 475 miniatures du cache de jeu (2 472 ressources CAS et 3 miniatures de corps) ne sont associées à des noms de fichiers qu'après le scan local de ton dossier `Mods` — Oobega ne promet donc pas une image pour chacune des 5 084 entrées.

## Démarrage local

Le site doit être servi en HTTP(S), jamais ouvert avec `file://`. Avec Python 3, depuis la racine du dépôt :

```bash
python -m http.server 8000
```

Puis ouvrir `http://localhost:8000` dans Chrome ou Edge sur ordinateur, et :

1. Importer `Documents/Electronic Arts/Les Sims 4/localthumbcache.package`.
2. Choisir ensuite le dossier `Mods` complet dans le sélecteur de dossier (API Chromium, lecture seule).
3. Les correspondances sont calculées dans le navigateur ; les fichiers d'origine ne sont ni modifiés ni téléversés.

## Développement

- `index.html` — structure et dialogues ; `assets/styles.css` — thème Oobega ; `assets/app.js` — logique, sans dépendance externe.
- `assets/catalogue-01.ndjson` … `catalogue-06.ndjson` — le catalogue public (5 084 fiches, noms de fichiers originaux conservés tels quels).
- `scripts/validate_catalogue.py` — contrôle du nombre de fiches, de l'unicité des identifiants et noms, des URL HTTPS, des crédits d'images et des ressources du site.
- `.github/workflows/validate.yml` — le même contrôle plus la vérification de syntaxe JavaScript (`node --check`) à chaque push et pull request.

```bash
python scripts/validate_catalogue.py   # OK: 5084 records…
node --check assets/app.js
```

Le catalogue mélange des informations confirmées et des pistes à vérifier ; un profil créateur n'est ajouté que lorsqu'une destination publique a pu être identifiée, jamais deviné.

## Statut

Le catalogue et les fonctionnalités sont stables sur `main`. Une refonte visuelle inspirée des Sims 4 — interface claire et lumineuse, formes douces, vert Plumbob — est en cours sur la branche `redesign/oobega-sims-ui` (pull request brouillon) : elle ne change ni les données, ni les fonctionnalités, ni la confidentialité du projet.

## Licence et droits

Le code d'Oobega est distribué sous licence MIT (voir `LICENSE`). La licence MIT ne s'applique pas aux créations, noms, marques, textes ou images des créateurs tiers, qui restent soumis aux droits de leurs ayants droit. Oobega référence les sources et ne distribue aucun fichier `.package` de créateur.
