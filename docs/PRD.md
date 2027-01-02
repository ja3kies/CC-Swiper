# PRD — Oobega

État au 31 décembre 2026. Ce document donne le problème, le périmètre et les décisions produit. Le détail par fonction est dans [docs/features/](features/README.md). L'historique des versions est dans [CHANGELOG.md](../CHANGELOG.md). Les anciens plans et l'ancien PRD sont dans [docs/archive/](archive/). Les points marqués **(hypothèse)** ne viennent pas du code ni des documents.

## Problème

Les Custom Content (CC) Sims 4 sont éparpillés sur Patreon, Tumblr, CurseForge, des sites Wix et des blogs. Retrouver une pièce repérée, savoir si elle est déjà téléchargée ou installée, et retrouver sa page d'origine prend du temps. Oobega rassemble un catalogue public de 5 108 fiches et un coffre local (favoris, fichiers, notes) dans le navigateur, sans compte ni serveur.

## Pour qui

- Joueurs de Sims 4 sur ordinateur et sur téléphone, qui collectionnent les CC.
- **(hypothèse)** Deux usages : parcourir le catalogue pour découvrir, et ranger ses liens et ses fichiers pour retrouver ce que l'on a déjà.
- Les créateurs : leurs pages sont liées et leurs images portent un crédit et un lien vers la source.

## Objectifs

- Trouver une pièce vite : recherche, filtres, aperçus.
- Montrer clairement où en est une pièce : enregistrée, téléchargée, installée.
- Rester rapide et lisible sur mobile, et utilisable hors ligne (PWA, service worker).
- Héberger localement les aperçus (images réduites, créditées, avec lien vers la source).
- Ne pas réhéberger les archives CC des créateurs : le bouton de téléchargement mène à leur page.

## Fonctionnalités

Chaque fonction a sa fiche : problème, comportement attendu, limites, critères de test, état. Voir l'[index des fiches](features/README.md).

| Fonction | Fiche | État au 31/12/2026 |
| --- | --- | --- |
| Catalogue et découverte | [catalogue-decouverte](features/catalogue-decouverte.md) | En place |
| Recherche et filtres | [recherche-filtres](features/recherche-filtres.md) | En place |
| Fiche CC | [fiche-cc](features/fiche-cc.md) | En place |
| Aperçus | [apercus](features/apercus.md) | Partiel : 488 aperçus (9,6 %), 230 images locales |
| Créateurs | [createurs](features/createurs.md) | En place ; 100 profils vérifiés sur 139 |
| Boutique et connecteurs | [boutique-connecteurs](features/boutique-connecteurs.md) | En place ; appels réels non testés |
| Cabine | [cabine](features/cabine.md) | En place |
| Panier et liens | [panier-liens](features/panier-liens.md) | En place |
| Mon coffre | [coffre](features/coffre.md) | En place |
| Mes Mods | [mods](features/mods.md) | En place ; mesure au catalogue en attente (PR #42) |
| Connexions et sauvegarde | [connexions-sauvegarde](features/connexions-sauvegarde.md) | En place ; Raindrop non testé |
| Import de liens | [import-liens](features/import-liens.md) | En place |
| Extension | [extension](features/extension.md) | En place, peu vérifiée |
| Pipelines d'aperçus | [pipeline-apercus](features/pipeline-apercus.md) | En place |
| Thème et apparence | [theme-apparence](features/theme-apparence.md) | En place ; contraste à dater |
| Langues | [langues](features/langues.md) | fr et en ; 4 dictionnaires gelés |
| Hors ligne (PWA) | [hors-ligne-pwa](features/hors-ligne-pwa.md) | En place |
| Pages catalogue et SEO | [pages-catalogue-seo](features/pages-catalogue-seo.md) | En place (280 fichiers) |
| Mesure d'audience | [mesure-audience](features/mesure-audience.md) | En place |
| Relais de pages | [relais-pages](features/relais-pages.md) | En place |

## Décisions produit

- **Langues (31/12/2026)** : français et anglais sont affichés. Les dictionnaires `es`, `ko`, `ru`, `zh` restent dans le dépôt, gelés. La règle fr/en reste à appliquer dans le sélecteur et la détection automatique.
- **Aperçus (30/12/2026)** : hébergement local accepté. Archives CC des créateurs : refusé (taille, accords avec les créateurs, liens protégés).
- **Domaine personnalisé** : en pause. Le site reste sur GitHub Pages avec la copie Cloudflare en `workers.dev`.
- **Version mobile (29/12/2026)** : la version ordinateur passe d'abord. Les points mobiles connus sont listés dans l'ancien PRD archivé.

## Hors périmètre (pour maintenant)

- Compte, serveur, base de données, synchronisation entre appareils.
- Hébergement des archives CC téléchargeables.
- Nouveaux connecteurs, et appels réels aux API encore non testées (Raindrop, CurseForge, Nexus).
- Refonte du design et de la cabine.

## Indicateurs de réussite

La mesure d'audience sans cookie est en place depuis décembre 2026. Les cibles restent des hypothèses.

- Catalogue affiché en moins de 3 s sur une connexion mobile correcte **(hypothèse)**.
- Résultats de recherche mis à jour en moins de 500 ms après la frappe **(hypothèse)**.
- Fiches avec aperçu : 9,6 % (488 / 5 108) ; cible 20 % **(hypothèse)**.
- Fiches avec page de CC : 9,8 % (499 / 5 108) ; cible 20 % **(hypothèse)**.
- Fiches sans créateur : 61,6 % (3 146 / 5 108) ; cible 50 % **(hypothèse)**.
- Contrôles verts à chaque poussée : tests Node et Python, test de fumée, contrôle du site en ligne.

## Adresses et reprise

- GitHub Pages : https://ja3kies.github.io/Oobega/
- Copie Cloudflare (Workers Builds, projet `oobega`) : https://oobega.ja3kies.workers.dev
- Relais des pages : https://oobega.ja3kies.workers.dev/api/meta
- Dépôt : https://github.com/ja3kies/Oobega (branche `main`)
- `https://oobega.pages.dev` n'existe pas : l'adresse Cloudflare est celle en `workers.dev`.

Pour reprendre : lire ce document, `AGENTS.md` et `README.md`.

## Points ouverts

1. **Ajouter une page de créateur au doigt** : le seul chemin sur téléphone est fiche → « Modifier la fiche » → « Ajouter sa page ». Idée : un bouton visible.
2. **Langue par défaut et détection** : retirer es/ko/ru/zh du sélecteur et de la détection, sans toucher aux dictionnaires.
3. **Contraste** : rejouer `tests/contrast.mjs` sur `main` et dater le résultat.
4. **PR en attente** : #36 (découverte mobile) et #41 (recherche MiniSearch) demandent un arbitrage ; voir les fiches concernées.
