# PRD — Oobega (CC Swiper)

État au 30 décembre 2026. Ce document s’appuie sur le code du dépôt, `README.md`, `What has been done.md` et les plans V2 à V15. Les points marqués **(hypothèse)** ne viennent pas du code ni des documents.

## Problème

Les Custom Content (CC) Sims 4 sont éparpillés sur Patreon, Tumblr, CurseForge, des sites Wix et des blogs. Retrouver une pièce repérée, savoir si elle est déjà téléchargée ou installée, et retrouver sa page d’origine prend du temps. Oobega rassemble un catalogue public de 5 084 fiches et un coffre local (favoris, fichiers, notes) dans le navigateur, sans compte ni serveur.

## Pour qui

- Joueurs de Sims 4 sur ordinateur et sur téléphone, qui collectionnent les CC. L’interface suit la langue du navigateur : français ou anglais (choix manuel dans l’en-tête, ou `?lang=en`). Décision du 30/12/2026 : le public n’est plus limité aux francophones.
- **(hypothèse)** Deux usages : parcourir le catalogue pour découvrir, et ranger ses liens et ses fichiers pour retrouver ce que l’on a déjà.
- Les créateurs : leurs pages sont liées et leurs images portent un crédit et un lien vers la source.

## Objectifs

- Trouver une pièce vite : recherche, filtres, aperçus.
- Montrer clairement où en est une pièce : enregistrée, téléchargée, installée.
- Rester rapide et lisible sur mobile, et utilisable hors ligne (PWA, service worker).
- Héberger localement les aperçus (images réduites, créditées, avec un lien vers la source) pour que la découverte reste sur le site.
- Ne pas réhéberger les archives CC des créateurs : le bouton de téléchargement mène à leur page. Décision du 30/12/2026 : l’hébergement des aperçus est accepté ; celui des archives CC est refusé (taille, accords avec les créateurs, liens souvent protégés par Patreon ou une page de redirection).

## MVP (cœur)

1. **Parcours du catalogue** : 5 084 fiches en 6 morceaux NDJSON, lus avec un manifeste et une empreinte SHA-256.
2. **Recherche et filtres** : mots, synonymes FR/EN, pluriels, faute de frappe ; filtres rayon, sous-rayon, type de pièce, créateur, public, état, « avec une image », « Tendance » ; tri.
3. **Aperçus** : images 640 px en WebP dans `assets/previews/` (230), sinon adresse distante ; crédit et source.
4. **Pages créateur** : annuaire (recherche, filtre par site, tri, « Dans ton jeu ») et page par créateur (ses CC, ses pages, liens ajoutés à la main).
5. **Vue détail** : fiche modale avec image, galerie, états, liens de téléchargement, « Du même créateur », notes, collections, signalement.
6. **Boutique** : catalogue filtré, plus les onglets CurseForge, Nexus Mods et The Sims Resource.

## Hors périmètre (pour maintenant)

- **Déplacement vers un domaine personnalisé : en pause.** Le site reste sur GitHub Pages (`site.config.json`) avec la copie Cloudflare en `workers.dev`. Aucun travail sur le domaine.
- Compte, serveur, base de données, synchronisation entre appareils.
- Hébergement des archives CC téléchargeables (voir la décision du 30/12/2026 ci-dessus).
- Nouveaux connecteurs, et appels réels aux API encore non testées (Raindrop, CurseForge, Nexus).
- Refonte du design et de la cabine.

## Indicateurs de réussite

Aucune mesure d’audience n’est en place dans le code. Les cibles ci-dessous sont donc des **(hypothèse)** :

- Catalogue affiché en moins de 3 s sur une connexion mobile correcte **(hypothèse)**.
- Résultats de recherche mis à jour en moins de 500 ms après la frappe **(hypothèse)**.
- Fiches avec aperçu : 9,6 % aujourd’hui (488 / 5 084) ; cible 20 % **(hypothèse)**.
- Fiches avec page de CC : 9,8 % aujourd’hui (499 / 5 084) ; cible 20 % **(hypothèse)**.
- Fiches sans créateur : 61,9 % aujourd’hui (3 147 / 5 084) ; cible 50 % **(hypothèse)**.
- Contrôles verts à chaque poussée : 278 tests Node, 94 tests Python, test de fumée, contrôle du site en ligne.

## État actuel par fonction (30 décembre 2026)

| Fonction | État | Preuve et limite |
| --- | --- | --- |
| Parcours du catalogue | En place | 5 084 fiches, manifeste + SHA-256, service worker hors ligne. Limite : 3 147 fiches sans créateur, 138 fiches « À examiner » (tri interne). |
| Recherche et filtres | En place | Synonymes FR/EN, pluriels, faute de frappe, filtres et public. Limite : sur mobile les filtres sont dans un panneau replié ; les libellés internes sont masqués depuis le 30/12. |
| Aperçus | En place, partiel | 488 aperçus (9,6 %), 527 entrées d’index, 230 images locales (4,5 Mo). Limite : 4 596 fiches sans image ; les images Wix restent distantes. |
| Pages créateur | En place | 138 créateurs, annuaire et page par créateur. Limite : 54 profils vérifiés sur 139 (chiffre de `What has been done.md`) ; les aperçus au survol ne servent pas sur écran tactile. |
| Vue détail | En place | Image, galerie, états, liens, même créateur, notes, collections, signalement. Limite : la galerie n’apparaît que si la fiche a plusieurs images (souvent des vignettes du jeu). |
| Boutique | En place | Catalogue + CurseForge (clé personnelle), Nexus (recherche seule), TSR (liens). Limite : appels réels CurseForge, Nexus et Raindrop non testés. |
| Thème | En place | Thème clair et sombre : bouton dans l’en-tête, choix gardé dans le navigateur, réglage du système par défaut, thème posé avant le premier rendu (pas de flash). |
| Langues | En place | Français et anglais ; la langue suit celle du navigateur, choix manuel dans l’en-tête, `?lang=en`. Limite : les pages `confidentialite.html` et `signaler.html` restent en français ; les textes traduits viennent d’un dictionnaire français → anglais (`assets/js/core/i18n.js`). |
| Domaine personnalisé | En pause | `site.config.json` pointe sur GitHub Pages ; `scripts/set_domain.py` existe mais n’est pas utilisé. |

Chiffres recalculés sur le dépôt le 30 décembre 2026.
