# PRD — Oobega (CC Swiper)

État au 30 décembre 2026. Ce document est la référence produit : problème, périmètre, indicateurs, état actuel, points ouverts et historique des versions. Il remplace `What has been done.md`, `docs/AUDIT-2-SUIVI.md` et `docs/MOBILE-ISSUES.md`. Il s’appuie sur le code du dépôt, `README.md`, `docs/DEPLOIEMENT.md`, `docs/SECURITE.md` et les plans V2 à V19. Les points marqués **(hypothèse)** ne viennent pas du code ni des documents.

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
| Pages créateur | En place | 138 créateurs, annuaire et page par créateur. Limite : 54 profils vérifiés sur 139 (chiffre de l’historique ci-dessous) ; les aperçus au survol ne servent pas sur écran tactile. |
| Vue détail | En place | Image, galerie, états, liens, même créateur, notes, collections, signalement. Limite : la galerie n’apparaît que si la fiche a plusieurs images (souvent des vignettes du jeu). |
| Boutique | En place | Catalogue + CurseForge (clé personnelle), Nexus (recherche seule), TSR (liens). Limite : appels réels CurseForge, Nexus et Raindrop non testés. |
| Thème | En place | Thème clair et sombre : bouton dans l’en-tête, choix gardé dans le navigateur, réglage du système par défaut, thème posé avant le premier rendu (pas de flash). |
| Langues | En place | Français et anglais ; la langue suit celle du navigateur, choix manuel dans l’en-tête, `?lang=en`. Limite : les pages `confidentialite.html` et `signaler.html` restent en français ; les textes traduits viennent d’un dictionnaire français → anglais (`assets/js/core/i18n.js`). |
| Domaine personnalisé | En pause | `site.config.json` pointe sur GitHub Pages ; `scripts/set_domain.py` existe mais n’est pas utilisé. |

Chiffres recalculés sur le dépôt le 30 décembre 2026.

## Adresses et reprise

- GitHub Pages : https://ja3kies.github.io/CC-Swiper/
- Copie Cloudflare (Workers Builds, projet `oobega`) : https://oobega.ja3kies.workers.dev
- Relais des pages : https://oobega.ja3kies.workers.dev/api/meta (worker `oobega`)
- Dépôt : https://github.com/ja3kies/CC-Swiper (branche `main`)
- `https://oobega.pages.dev` n’existe pas : l’adresse Cloudflare est celle en `workers.dev`.

Pour reprendre : lire ce document et `README.md`.

## Suivi de l’audit n°2 (29/12/2026)

| Point | État |
|---|---|
| N1 fins de ligne | Fait (`.gitattributes`) |
| N2 mélange ancien/nouveau au déploiement | Fait (relecture sans cache avant échec) |
| N3 liste des morceaux en dur | Fait (manifeste) |
| N4 mots collés | Fait |
| N5 faute de frappe annoncée | Fait |
| N6 retrait | Délai de 7 jours annoncé ; adresse e-mail privée à fournir |
| N7 tests Python en CI | Fait |
| 1 aperçus 40 % | En progrès : 488 aperçus sur 5 084 fiches, soit 9,6 % (244 au départ ; 169 ajoutés après contrôle des correspondances Tumblr, 54 faux retirés, puis 66, 7 et 2). 230 images en cache local (4,5 Mo). Reste 4 596 fiches sans image, surtout Patreon et CurseForge (robots bloqués). |
| 2 créateurs inconnus | À faire (3147) |
| 7 relais | Déploiement automatique par `.github/workflows/deploy-worker.yml` ; `RELAY` = `https://oobega.ja3kies.workers.dev` (vérifié le 2026-12-29 : Tumblr 200, CORS OK, Patreon bloqué par son antibot). Déploiement manuel réussi le 30/12/2026 (version `3ab2c3da`). |
| 8 robots.txt | Lignes retirées ; domaine propre à faire |
| 12 accueil | Fait |
| 13 cartes sans image | Fait |
| 11 « Du même créateur » | Fait |
| 14 page Créateurs | Fait (48 par page) |
| 16 cibles tactiles | Partiel (44 px sur boutons, puces, recherche, icônes ; liens de navigation à 44 px depuis V12) |
| 3-6, 9, 10, 15, 17-21 | À faire |

## Version mobile

Décision du 29/12/2026 : la version ordinateur passe d’abord. Ce fichier garde les points mobiles rencontrés pendant ce travail, pour ne pas les perdre.

## Découvrir — refonte desktop (29/12/2026)

Points mobiles vus pendant la refonte de l'onglet Découvrir, à reprendre après la version desktop :

- Pied de page sur mobile : corrigé le 30/12 (une colonne, plus de texte coupé).
- Le titre de la loge « Trouve tes CC. Range-les. Installe-les. » doit être relu sur petits écrans après les changements desktop.
- La section « Tendance » remplace « En images » : vérifier le défilement horizontal et la lisibilité des cartes.
- Les raccourcis par envie défilent horizontalement ; vérifier qu'on voit bien qu'il y a d'autres puces.
- La barre de navigation fixe en bas peut masquer le bas de la section « Créateurs à découvrir ».

## Points ouverts

1. **Ajouter une page de créateur au doigt.**
   Le clic droit n’existe pas sur téléphone. Le seul chemin est : ouvrir la fiche → « Modifier la fiche » → fenêtre → « Ajouter sa page ».
   Beaucoup de vignettes affichent « Aucune page connue ».
   Idée : un bouton « Ajouter une page » visible sur la fiche (ou sur la vignette), sans clic droit.
   La note de l’annuaire dit maintenant « Sur ordinateur, le clic droit ouvre l’ajout rapide d’un lien. » À simplifier quand un ajout tactile existera.

2. **Aperçus des CC invisibles sur téléphone.**
   Les aperçus s’affichent au survol ou au focus clavier. Sur un écran tactile, il n’y a pas de survol : la règle `@media (hover: none)` masque l’aperçu.
   Idée : montrer l’aperçu dans la fiche, ou accepter qu’il reste réservé à l’ordinateur.

3. **Aperçus chargés pour rien sur mobile.**
   Depuis le 29/12/2026, les images d’aperçu ne se chargent plus qu’au premier survol ou focus. Sur téléphone, aucun chargement ne devrait donc avoir lieu. À confirmer sur un vrai appareil : la règle `@media (hover: none)` n’a pas pu être testée (le navigateur de test avait une souris).

## Corrigé le 30/12/2026 (V12, 360 px et 1366 px)
- Champ de recherche trop étroit sur téléphone : le texte indicatif ne dépasse plus sur la loupe.
- Liens de navigation de 39 px portés à 44 px.
- Erreur « Transition was aborted » quand la fenêtre change de taille pendant un changement d’onglet.
- Liens de créateur sans `https://` acceptés.

## Vérifié sans défaut (29/12/2026, 390 px)

- Annuaire : deux colonnes alignées, pas de débordement horizontal.
- Fiche créateur : « Ses CC » avant « Ses pages », formulaire ajouté replié, boutons de la fiche sur plusieurs lignes sans casser la mise en page.
- « Modifier la fiche » et « Corriger la graphie du nom » sont accessibles au doigt (pas de clic droit nécessaire).

## Non vérifié sur mobile

- Les corrections V12 et le pied de page du 30/12 : vérifiés dans Chromium à 360 px et 1366 px, pas sur un vrai téléphone.

- La nouvelle recherche et le tri dans « Ses CC » d’une fiche.
- Le filtre « Dans ton jeu » de l’annuaire.
- Le formulaire « Corriger la graphie du nom » dans la fenêtre créateur, sur petit écran.
- Clavier seul, lecteur d’écran, Safari, Firefox, vraies images.

## Historique des versions

### État actuel

Oobega v2 est dans `main`, fusionnée avec le travail du 27 décembre.

- Gardé : les 244 aperçus de créateurs, le retrait de `ccsims.com`, les scripts, le catalogue corrigé.
- Gardé autrement : les nouveautés CurseForge sont dans Boutique > CurseForge (tri « Nouveautés » par défaut). La clé déjà saisie est reprise. Les résultats ne sont plus mis en cache (interdit par CurseForge).
- Remplacé par la v2 : l'interface du 27 décembre (`index.html`, `assets/app.js`, `assets/styles.css`, `sw.js`). Elle reste dans l'historique Git (commit `8361fd8`).

### v3 (28/12, branche `cc-vault`)

Voir `docs/PLAN-OOBEGA-V3.md`. Fait : panier, pages multiples par CC, cabine par type, images entières, avatars Tumblr, chiffrement des jetons, extension dans `extension/`, `_headers`.
Inspiration visuelle : VinUI (idées seulement, aucun code copié). Icônes de sites : Simple Icons (CC0).

### Métadonnées et lots (28/12)

- Extension : capture le titre, la description, l’image, le créateur, sa page et sa photo de profil ; envoie aussi un lot de liens depuis une page de liste (Pinterest, SimsFinds, blog…). Oobega demande confirmation avant d’ajouter.
- Oobega : les liens Raindrop et manuels gardent toutes les métadonnées ; le catalogue local complète créateur, catégorie, description et image quand la page est connue. SimsFinds, Sims 4 Finds et pages de créateur sont reconnus.
- Images : le cadre suit le ratio de l’image (entière, sans recadrage ni bandes).
- Profils créateurs : `scripts/enrich_creator_profiles.py` lit `scripts/creator-profiles.json` (profils vérifiés par recherche web) et les ajoute au catalogue ; les avatars Tumblr s’affichent dans les tuiles et les fiches. 54 créateurs sur 139 ont maintenant un profil (avant : 30).
- Limites : 85 créateurs (souvent des noms courts ou ambigus) n’ont pas encore de page vérifiée. Le panneau de l’extension n’a pas été essayé sur les vrais sites.

### Fichiers importants

- `index.html`, `assets/styles.css` : page et design.
- `assets/app.js` et `assets/js/` : application (modules ES).
- `assets/catalogue-01..06.ndjson` : 5084 fiches.
- `assets/preview-index.ndjson` : aperçus vérifiés.
- `scripts/` : extraction, récolte et validation.

### Commandes utiles

```bash
node --test tests/*.test.mjs
python3 -m unittest discover -s scripts -p 'test_*.py'
python3 scripts/validate_catalogue.py
python3 scripts/build_catalogue_manifest.py --check
python3 scripts/test_extract_previews.py
python3 scripts/check_live.py
python3 -m http.server 8000
```

Au 30/12/2026 : 270 tests Node, 94 tests Python.

### Site seul : lecture des pages et lots (28/12)

- Le site lit lui-même la page d’un lien collé dans « Ajouter un lien » : titre, créateur, page du créateur, photo, image, description. Lecteurs publics essayés dans l’ordre : AllOrigins (HTML), CodeTabs (HTML), Microlink (métadonnées JSON). Seule l’adresse de la page est transmise.
- Les champs du formulaire sont visibles et modifiables ; ce que l’utilisateur a écrit n’est jamais écrasé. Les valeurs remplies automatiquement sont effacées si l’adresse change.
- « Ajouter plusieurs liens à la fois » : coller jusqu’à 24 adresses, le site lit chaque page (3 en parallèle), puis une liste à cases permet de confirmer le lot.
- Le catalogue local complète la page du créateur et son avatar (profil ou avatar Tumblr déduit de l’adresse) pour les créateurs connus, y compris à l’import Raindrop.
- L’extension préfère aussi le « by X » du titre au nom de l’auteur du site pour les agrégateurs.
- Fichiers : `assets/js/core/page-meta.js`, `assets/js/core/links.js`, `assets/js/ui/connections.js`, `assets/app.js`, `index.html` (CSP connect-src), `sw.js` (cache v13). 3 tests ajoutés (29 au total).

### Données (lot 2 de l’audit, 28/12)

- `scripts/normalize_catalogue.py` (idempotent) : variantes de créateur fusionnées (23 fiches), créateur deviné depuis le nom de fichier quand il correspond à un créateur déjà connu (35 fiches, 19 créateurs, statut `lead`), sous-rayons regroupés (260 fiches, 35 → 24 libellés). Aucun nom de créateur inventé.
- `scripts/enrich_creator_profiles.py` : 10 fiches de plus avec un profil vérifié (1 608 fiches sur 1 937 avec créateur).
- Recherche : synonymes FR/EN en mots entiers, pluriels simples, et rattrapage d’une faute de frappe quand rien ne sort.
- Boutique : le sous-rayon suit le rayon choisi. Manifeste : PNG 192/512 dans le manifeste PWA, contrôle en CI (`build_catalogue_manifest.py --check`).
- Aperçus : 244 le 28/12 (488 au 30/12/2026, 230 images en cache local). Les 26 pages CurseForge sans aperçu restent sans image (CurseForge répond 403 aux robots, Microlink est en quota).

### Relais, import Raindrop, images (28/12)

- **Bug corrigé** : sur les cartes, l’affiche de secours passait devant l’image. Aucun aperçu n’était visible.
- Import Raindrop et anciens liens : les pages sont lues automatiquement (3 à la fois, 60 par passage, nouvel essai après un jour). Titre, créateur, image, photo de profil, page du CC derrière une épingle.
- Photos des créateurs qui ont une page mais pas d’image : lues à l’ouverture de la page Créateurs.
- `worker.js` : relais Oobega à la place des lecteurs tiers (audit 0.3), testé hors ligne seulement. Construction Cloudflare rouge sur cette branche, même avec la configuration de main : journal à lire dans le tableau de bord.

### Créateurs, vitrine, audit n°2 (29/12)

- Liens de créateur ajoutés à la main (sauvegardés et restaurés), hérités par leurs CC sans page.
- Vitrine tournante (120 s, pause). Accueil : deux boutons, texte masqué sur mobile. Cartes sans image plus basses.
- Recherche : mots collés coupés (« ElviraDress »), « résultats proches » annoncé.
- `.gitattributes`, liste du catalogue lue depuis le manifeste, tests Python en CI, `robots.txt`, délai de retrait.
- Suivi point par point : section « Suivi de l’audit n°2 » ci-dessus.

### Pages de CC, fiches, créateurs (29/12)

- 72 liens « Page du CC » ajoutés (GegeSims, posts Patreon lus sur son plan de site). 4 835 fiches restaient sans page ce jour-là ; au 30/12/2026 : 499 fiches avec page, 4 585 sans.
- Source : `scripts/cc-pages.json`. Ajouter une entrée puis `python3 scripts/apply_cc_pages.py` et `python3 scripts/build_catalogue_manifest.py`.
- Piste : `patreon.com/<créateur>/sitemap` donne l'adresse exacte de chaque post. À faire pour Northern Siberia Winds et sims3melancholic.
- Fiche : « Du même créateur ». Créateurs : 48 par page. Cibles tactiles 44 px. Catalogue relu sans cache si l'empreinte diffère.

### Panne, logo, audit (29/12)

- Panne : `await` sans `async` dans `views.js` et manifeste faux. Avant de pousser : `node --test tests/*.test.mjs` et `python3 scripts/build_catalogue_manifest.py --check`.
- Kit logo dans `assets/brand/`. Détail de l'audit : `docs/PLAN-OOBEGA-V5.md`.

### Audit visuel (29/12)

Constats et corrections : `docs/PLAN-OOBEGA-V6.md`. Pour tester l'interface, remplacer les images externes par une image témoin : les bloquer cache des défauts.

### Limites connues

- 4 596 CC sans aperçu (488 aperçus au 30/12/2026, 527 entrées d’index ; 230 images en cache local, 4,5 Mo ; avant : 244).
- `static.wixstatic.com` (images de Wix, donc de POYOPOYO) répond 403 aux serveurs comme aux relais d’image publics testés (`wsrv.nl`, `images.weserv.nl`) : ses images restent distantes (`REMOTE_ONLY_HOSTS`), 2 aperçus POYOPOYO sans cache local.
- CurseForge, Raindrop et Nexus : appels réels non testés.
- Images distantes (non rangées en cache) non vérifiées à l'écran : sites bloqués dans l'environnement de test. Les 230 images en cache local sont servies par le site.
- Safari et Firefox non testés.
- Branches distantes : `main` et `previews/auto` seulement (30/12/2026 : 7 vieilles branches supprimées ; les 5 PR ouvertes qu'elles portaient, #1, #7, #8, #9 et #10, sont fermées avec elles).

### Pour reprendre

Répondre en français simple. Lire ce document et `README.md`.

### V7 — Créateurs et public (29/12/2026)
- Onglet Créateurs refait : annuaire avec recherche, filtre par site et tri ; une page par créateur avec ses liens et ses CC.
- Filtres Femme, Homme, Enfant en boutique et sur les pages créateur.

### V8 — Référencement (29/12/2026)
- Pages statiques `catalogue/`, `sitemap.xml`, `llms.txt`, régénérés à chaque push.

### Technique (29/12/2026)
- Relais : `RELAY` = `https://oobega.ja3kies.workers.dev` ; `.github/workflows/deploy-worker.yml` déploie `worker.js` sur `main` (secrets `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID` dans GitHub : ajoutés et vérifiés le 30/12/2026, passage manuel réussi, version `3ab2c3da`).
- Cache des aperçus : `scripts/cache_previews.py` range 74 images d’aperçu en WebP 640 px dans `assets/previews/` (1,7 Mo) et écrit `assets/preview-cache.json` (au 30/12/2026 : 230 images, 4,5 Mo, pour 488 fiches avec aperçu). Le site lit l’image locale, sinon l’adresse distante. Workflow `Cache des aperçus` (lundi + PR).
- Service worker : cache d’abord pour les adresses d’asset avec `?v=` (morceaux du catalogue, empreinte SHA-256) ; réseau d’abord pour le reste. Hors ligne, pas de repli sans `?v=` pour une adresse versionnée.
- Données (29/12/2026) : le ramassage Tumblr lit maintenant jusqu’à 4 000 billets par blog (avant 500) → 223 aperçus ajoutés, puis contrôle : 54 écartés (nombres confondus, billets de collection), 169 gardés → 413 aperçus et 202 images en cache local (4 Mo). Le tri exige le nom du CC au début du titre ou du slug du billet (ou dans un tag) et garde les nombres. `_get` de `harvest_creator_previews.py` utilise le contexte TLS par défaut de urllib. Patreon répond 403 aux robots (Cloudflare) : ses pages restent ajoutées à la main dans `scripts/cc-pages.json`.
- Pipeline d’aperçus (29/12/2026) : règle du nom partagée dans `scripts/preview_match.py` (ramassage + validation) ; les entrées d’index Tumblr gardent le slug et les tags du billet pour refaire le contrôle sans réseau ; `validate_catalogue.py` refuse un aperçu absent de l’index, une entrée confirmée sans fiche, ou une correspondance qui casse la règle ; le ramassage range le cache WebP dans la même PR `previews/auto` (une seule PR par semaine) et attend plus longtemps après un 429 ou un 503 ; le site ne charge plus `preview-index.ndjson` au démarrage (51 Ko gzip en moins, le repli de `library.js` n’était pas utilisé).
- Pipeline d’aperçus, deuxième passage (29/12/2026) : le ramassage Tumblr perdait des blogs à cause des limites de débit (429, page HTML « Rate limit exceeded » avec code 200) : 14 blogs sur 79 étaient marqués « refusé » à tort. Corrigé : `_get` respecte `Retry-After` et attend 8, 16, 32 puis 60 s ; une page coupée est retentée 3 fois ; un `robots.txt` illisible n’est plus un refus (blog réessayé plus tard) ; une page toutes les secondes par blog (`Crawl-delay: 1`). Résultat : 66 aperçus ajoutés (52 pour AH00B, 3 NICKNAME, 2 helgatisha, 2 dogsill, 2 butterflytrait, 2 oakiyo, 1 WAEKEY, 1 bloodmoon, 1 greenllamas) → 479 aperçus, 518 entrées d’index, 223 images WebP en cache (5 Mo). Reste à réessayer : `sims3melancholic` (2 406 billets), `pacosims`, `platinumluxesims`, `iamsimmerxo`, `khliaart` (robots.txt illisible pendant ce passage) ; blogs supprimés (API 404) : `cafe-alerii` ; `alisasour`, `moonstruck-3d`, `thepeachyfaerie` sans billet lisible ; `officialsnootysims` refusé par son robots.txt. Les 3 368 fiches sans lien (dont 3 147 « Non identifié ») n’ont aucune source.
- Test de fumée navigateur (29/12/2026) : `tests/smoke.mjs` lance Chromium (Playwright) sur un serveur local, sans requêtes externes. Il vérifie l’accueil, un aperçu local chargé, la recherche, la fiche, les créateurs, le service worker et l’absence d’erreur de page ou de console. Job `smoke` dans `.github/workflows/validate.yml`. Coût (29/12/2026) : Chromium sans tête seulement (`--only-shell`, 303 Mo au lieu de 739 Mo) et gardé en cache (`actions/cache` v4.3.0 épinglé, clé `playwright-<os>-chromium-shell-1.66.1-v1`) ; sur un cache trouvé, `playwright install --with-deps` ne retélécharge rien et réinstalle seulement les bibliothèques système. Mesure : job `smoke` 48 s avant (dont 33 s d’installation), 31 s au premier passage avec cache (installation 20 s + rangement du cache 3 s) ; le passage suivant lit le cache. Dépôt public : les minutes Actions sont gratuites. Le job reste sur chaque poussée et chaque PR : les 9 passages `Validate CC Vault` du 29/12 venaient tous d’une poussée sur `main`, aucune PR ; le limiter aux PR aurait donc retiré le contrôle qui a attrapé la course de la recherche.
- Sites des créateurs et profils Tumblr (29/12/2026) : `tumblr_blogs` lit aussi les profils liés en `https://www.tumblr.com/<nom>` (et `/blog/view/<nom>/<id>`) : 3 blogs en plus (`poyopoyosim`, `sims4lvan`, `sushi--77`), 7 aperçus ajoutés pour POYOPOYO → 486 aperçus, 525 entrées d’index, 230 images WebP en cache (4,5 Mo). `scripts/harvest_creator_previews.py` lit aussi les sites des créateurs déjà liés dans les fiches (`CREATOR_SITES` : andirz.com, cecesimsxo.com, ppoyyopoyo.wixsite.com par sitemap ; dhreamcc.tumblr.com par page liée ; `--only-sites` pour eux seuls). Le nom du CC est cherché dans le slug de l’adresse avant de télécharger la page, puis la règle du nom (`scripts/preview_match.py`) est appliquée au vrai titre ; l’entrée d’index garde le slug et les tags pour le contrôle sans réseau. 3 fiches POYOPOYO passent la règle sur le blog Wix, mais `static.wixstatic.com` répond 403 aux serveurs : l’image n’est pas vérifiée, donc rien n’est ajouté (`Eyelids N5` et `Female Body Presets N1 2` restent sans aperçu). Les 3 autres sites : 0 correspondance (andirz : 28 fiches sur une page « Better Pie Menu » ; cecesimsxo : 12 noms différents des 248 pages produit ; dhream : 3 fiches « n1/n2/n3 » sous un titre sans numéro).
- Micro-animations des émoticônes (29/12/2026) : le plumbob de l’émoticône d’erreur (`emote-error`) tourne sur lui-même (2,8 s par tour) et la boucle tenue dans les mains de l’émoticône de chargement (`emote-refresh`) tourne (1,4 s par tour). Les SVG de référence ne changent pas : `scripts/build_emotes_anim.py` écrit `emote-error-spin.svg` et `emote-refresh-spin.svg` (mêmes tracés, animation CSS dans le SVG autour du centre du plumbob ou de la boucle ; `--check` vérifie). Le site affiche la variante animée par `<picture>` quand « réduire les animations » n’est pas actif ; sinon il garde l’image fixe (testé : l’animation tourne dans une image SVG, et le média `prefers-reduced-motion` dans une image SVG n’est pas respecté par Chromium). Les deux fichiers sont dans le cache du service worker. Vérifié dans Chromium : seul le plumbob bouge dans `error`, seule la boucle bouge dans `refresh` ; avec `prefers-reduced-motion: reduce`, l’image fixe est choisie.

### V10 — La cabine (29/12/2026)
- Filtre Tous / Femme / Homme / Enfant, tenue mémorisée, pièces gardées conservées, maquillage et classement corrigés.

### Correctif (29/12/2026)
- Créateurs : les pages ajoutées à la main sont retrouvées quelle que soit la graphie du nom (`pagesOf`).

### V11 — Liens du coffre (30/12/2026)
- Adresses sans https:// acceptées, titres de secours lisibles, faux doublons « Sans titre » supprimés.

### V12 — Session réparation (30/12/2026)
- Liens de créateur sans https://, pied de page mobile, transition annulée, champ de recherche et cibles de navigation.

### V13 — Session réparation (30/12/2026)
- Préchargement inutile de `preview-index.ndjson` retiré de `index.html` : 489 Ko (62 Ko gzip) et un avertissement de console en moins à chaque ouverture.
- Catalogue : titre et nom de fichier RIMINGS décodés (`&amp;amp;` → `&`).
- Page Confidentialité : le bouton s’appelle « Effacer mes données » (comme dans Connexions).
- Aide du filtre « Tendance » alignée sur son effet réel.
- Workflow `Cache des aperçus` : une PR impossible à ouvrir ne fait plus échouer le travail (même repli que `Aperçus depuis Tumblr`).
- Trois tests gardent ces règles. Détail : `docs/PLAN-OOBEGA-V13.md`.

### V14 — Contrôle du site en ligne (30/12/2026)
- Workflow `Site en ligne` (`.github/workflows/live-check.yml`) après chaque poussée sur `main` : suit le dernier `main`, attend que GitHub Pages et Cloudflare servent la nouvelle version (`scripts/check_live.py --wait 180`, trois essais), puis lance `tests/live.mjs` dans Chromium sur le site public.
- `tests/live.mjs` : manifeste et cache en ligne égaux au dépôt, catalogue complet, service worker installé, aucun téléchargement de `preview-index.ndjson`, aucun avertissement de préchargement, aucune erreur de page ou de console, fiche et annuaire des créateurs.
- `scripts/check_live.py` accepte `--wait SECONDES` (réessaie toutes les 10 s) ; tests dans `scripts/test_check_live.py`.
- Gardes ajoutés dans `tests/site_audit.test.mjs` : chaque préchargement de `index.html` est lu par le site, le workflow en ligne existe et surveille les préchargements. Détail : `docs/PLAN-OOBEGA-V14.md`.

### V15 — Documentation à jour (30/12/2026)
- Chiffres alignés sur l’état réel : 5 084 fiches, 488 aperçus, 527 entrées d’index, 230 images en cache (4,5 Mo), 139 pages `catalogue/`, 142 adresses du plan de site, 499 fiches avec page de CC, 252 tests Node, 85 tests Python, 6 workflows sur `main`.
- Adresse Cloudflare corrigée : `https://oobega.ja3kies.workers.dev` (Workers Builds, projet `oobega`) ; `oobega.pages.dev` disparaît des documents.
- Consignes corrigées : secrets du relais en place, en-têtes de sécurité vérifiés sur Cloudflare, HTTPS forcé sur GitHub Pages, PR `previews/auto` (Tumblr) et `previews/cache` (images), réglage des PR automatiques encore à confirmer, commandes en `python3`.
- Détail : `docs/PLAN-OOBEGA-V15.md`.

### V16 — Petits défauts (30/12/2026)
- Données : 60 liens de profil Patreon d’AH00B nettoyés du paramètre de langue (`?l=en-GB`) ; le catalogue, le manifeste et la version du cache suivent.
- Textes : la page Retrait et signalement ne dit plus qu’aucune image n’est stockée (230 aperçus sont rangés dans `assets/previews`) ; Confidentialité cite ces images et la copie Cloudflare ; la note de Connexions cite le relais Cloudflare avant les lecteurs publics.
- Pages générées : les milliers prennent une espace (« 5 084 pièces »), apostrophe courbe dans `llms.txt`.
- Workflow `Aperçus depuis Tumblr` : la PR range aussi `docs/NOMS-A-VERIFIER.md`.
- Quatre gardes ajoutés (`tests/site_audit.test.mjs`, `scripts/test_build_seo.py`). Détail : `docs/PLAN-OOBEGA-V16.md`.

### V17 — PRD et finitions du cœur (30/12/2026)
- `docs/PRD.md` : problème, public, objectifs, MVP (parcours, recherche et filtres, aperçus, créateurs, fiche, Boutique), hors périmètre (domaine personnalisé en pause), indicateurs (hypothèses marquées) et état actuel chiffré.
- Fiche : la galerie remplace maintenant l’aperçu principal (et non la vignette du jeu) et met à jour le crédit de l’image.
- Aperçus : si une image locale du cache manque, l’adresse distante sert de secours avant de retirer l’image (cartes et fiche).
- Données : les libellés internes « À examiner », « Catégorie à confirmer » et « Collection — type à préciser » ne s’affichent plus comme filtres, sur les affiches ni sur la fiche.
- Boutique : la recherche du haut suit la recherche active de la page ; sur mobile, le résumé du panneau de filtres compte les réglages actifs.
- Boutique : le sélecteur « Portée de la recherche » (en-tête, `#searchScope`) propose « All CC », « Build & Buy », « CAS & Poses » et « Poses ». « Poses » envoie le rayon CAS avec le sous-rayon « Poses & animations », pas le rayon CAS seul. Adresse : `#/boutique?category=CAS&subcategory=Poses+%26+animations` (paramètre exact `subcategory=Poses & animations`). Un retour arrière, un lien partagé ou un choix de filtre qui reprend ce sous-rayon réinitialise la portée sur « Poses » ; depuis une fiche détaillée ou une source externe, la portée reste inchangée. La vue boutique garde ce sous-rayon même si le filtre « Sous-rayon » ne le liste pas. Détail : commit `fbaf4e4` ; `main` a avancé depuis (commit `b82f703`), donc à fusionner avant un déploiement.
- Tests : 256 tests Node (1 ajouté), étape de fumée en plus.

### V18 — Backend, pipeline et audience (30/12/2026)
- Relais `worker.js` : un seul délai de 9 s pour toutes les lectures (redirections et seconde page d’une épingle comprises), lecture HTML bornée en octets sans dépassement, adresse limitée à 2 000 caractères, méthode stricte (405), statuts honnêtes (400 adresse, 429 avec `Retry-After`, 502 page illisible), en-tête `Server-Timing`, journal JSON sans adresse complète (hôte et durée seulement).
- Compteurs d’audience sans cookie : `POST /api/event` dans le Worker (liste fermée d’événements et de pages, corps borné à 2 Ko, origine vérifiée, liaison `ANALYTICS` / `oobega_events` dans `wrangler.jsonc`) ; module `assets/js/core/analytics.js` (vue de page, recherche, fiche ouverte, favori, erreur ; rien si « Ne pas me pister » ou GPC) ; page Confidentialité mise à jour.
- Lecture des compteurs : `scripts/analytics_report.py` (API SQL Cloudflare, mode Markdown) et workflow `Audience agrégée` (à la main) ; jeton avec la permission « Account Analytics: Read » requis.
- Pipeline : `validate_catalogue.py` vérifie types, longueurs, caractères de contrôle, identifiants, libellés, adresses sans identifiants, doublons d’index ; `build_seo.py --check` dans la CI ; `enrich_creator_profiles.py` et `apply_cc_pages.py` refusent les entrées invalides au lieu de les ignorer ; `cache_previews.py` vérifie l’en-tête WebP et sort en erreur au-delà d’un budget d’échecs (`--allow-failures` pour passer outre) ; `check_live.py` compte un hébergeur injoignable comme un échec.
- Workflows : `timeout-minutes` partout, concurrence sur `Validate`, `Cache des aperçus` et `Aperçus depuis Tumblr`, étape de contrôle des pages générées.
- Tests : 265 tests Node (1 ajouté), 94 tests Python (8 ajoutés).

### V19 — Boutique : filtres actifs et panneau stable (30/12/2026)
- Boutique : une rangée de pastilles au-dessus du public montre les filtres actifs (recherche, rayon, sous-rayon, type, créateur, état, image, tendance). Un clic retire le filtre ; « Tout effacer » apparaît dès deux filtres. Détail : `docs/PLAN-OOBEGA-V19.md`.
- Le panneau « Filtrer et trier » garde son état ouvert ou fermé quand l’entête est reconstruit (changement de rayon), y compris sous 860 px.
- La liste « Où elle en est » est partagée entre le menu et les pastilles.
- Relais (`worker.js`) : le délai de `describe` passe par un minuteur explicite, effacé à la fin. Sous Node 22 (CI), `AbortSignal.timeout` laissait la boucle d’événements se vider et six tests de relais échouaient ; ils passent maintenant sous Node 22 et Node 24.
- Un test ajouté. Cache service worker incrémenté.

- Tests : 271 tests Node (9 ajoutés), 94 tests Python (8 ajoutés).

### V20 — Langues et décisions produit (30/12/2026)
- Interface multilingue : `assets/js/core/i18n.js` suit la langue du navigateur (français ou anglais), avec choix manuel dans l’en-tête (`#langSelect`) et `?lang=en` dans l’adresse ; langue du document mise à jour (`<html lang>`). Dictionnaire français → anglais et règles pour les nombres, pluriels et libellés d’accessibilité ; les titres et noms des CC ne sont pas traduits. Les pages `confidentialite.html` et `signaler.html` restent en français.
- Nombres et dates : formatage dans la locale du navigateur (`Intl.NumberFormat()` et `toLocaleDateString()` sans locale forcée).
- PRD (ce document) : l’hypothèse « surtout francophones » est remplacée par la langue du navigateur ; décision du 30/12/2026 : les aperçus sont hébergés localement, les archives CC des créateurs ne sont pas réhébergées.
- Assistant : `scripts/wizard_audience.sh` (`bash scripts/wizard_audience.sh`) guide le lancement du workflow « Audience agrégée » et la lecture du tableau.
- Tests : 270 tests Node (6 ajoutés), 94 tests Python.

### V21 — Thème clair et sombre (30/12/2026)
- Bouton lune/soleil dans l’en-tête (`#themeToggle`, `aria-pressed`, libellé traduit FR/EN) ; le choix est gardé dans `localStorage` (`oobega.theme`), sinon le site suit `prefers-color-scheme` et ses changements.
- `assets/theme.js`, script bloquant placé dans `<head>` avant `assets/styles.css` sur `index.html`, `confidentialite.html` et `signaler.html` : thème posé avant le premier rendu, sans flash ; `meta color-scheme` et `theme-color` mis à jour.
- Palette sombre dans `:root[data-theme='dark']` : fond, surfaces, texte, liens, boutons, dialogues, filtres, cartes, messagerie, squelettes, émoticônes, pied de page ; cartes colorées `t0` à `t5` et boutons ronds adaptés ; `color-scheme: dark` pour les contrôles natifs.
- Vérifié en navigateur sans tête (fr et en, bureau et mobile) : Découvrir, Boutique et filtres, fiche, panier, Créateurs, Mes Mods, Connexions, Cabine, ajout de lien, Confidentialité, Signalement ; aucune erreur de console.
- Tests : 278 tests Node (7 ajoutés), 94 tests Python.

### V22 — Documents fusionnés (30/12/2026)
- Histoires et points ouverts réunis dans ce PRD : `What has been done.md`, `docs/AUDIT-2-SUIVI.md` et `docs/MOBILE-ISSUES.md` sont fusionnés ici (historique, suivi de l’audit n°2, points mobiles). Les anciens fichiers sont supprimés.
- `docs/LAUNCH.md` est fusionné dans `docs/DEPLOIEMENT.md` (déploiement, lancement et changement de domaine).
- `docs/SECURITY-AUDIT.md` et `docs/SECURITY-CHECK-20.md` sont fusionnés dans `docs/SECURITE.md`.
- `docs/SPEC-APERCUS-TUMBLR.md` et `docs/OOBEGA-TUMBLR-AUDIT.md` sont fusionnés dans `docs/APERCUS-TUMBLR.md`.
- Restent séparés : les plans datés `docs/PLAN-OOBEGA-V2.md` à `V19.md` (un plan par version), l’étude `docs/OOBEGA-RESEARCH-REFERENCES.md`, la conception d’origine `docs/superpowers/specs/`, les listes de travail `docs/NOMS-A-VERIFIER.md` (écrite par le workflow d’aperçus) et `docs/PAGES-CC-A-VERIFIER.md`, et l’image `docs/oobega-catalogue.png`.
- Références mises à jour dans `README.md` et les plans datés ; aucun test, script ni workflow ne dépendait des anciens fichiers (sauf `docs/NOMS-A-VERIFIER.md`, conservé).

### V23 — Revue d’utilisabilité (heuristiques de Nielsen) (30/12/2026)
- Revue des pages réelles (Découvrir, Boutique, fiche, Créateurs, panier, Mes Mods, Connexions) sur ordinateur et mobile, en français et en anglais.
- Corrigé : icône de recherche invisible dans le champ mobile ; langue accessible sur mobile dans Connexions et réglages ; crédit « aperçu officiel » traduit en anglais ; lien « Effacer les filtres » masqué quand aucun filtre n’est actif ; message « Aucun résultat » avec bouton « Effacer la recherche » ; boutons favori et panier des cartes à 44 px ; onglets de la Boutique sur plusieurs lignes sur mobile ; texte « oui/non » des états agrandi.
- Laissé à décider : barre de navigation mobile à 6 entrées (texte à 11 px), actions destructrices sans annulation, aide à compléter, pages légales en français seulement.
- Tests : 278 tests Node, 94 tests Python, test de fumée.

### V24 — Boutique : variante Rayons et repères visuels (30/12/2026)
- Boutique : filtres dans une colonne à gauche (groupes Rayon, Pièce et créateur, État et tri), bouton « Tout effacer », légende des losanges d’état ; résultats à droite avec un bandeau « N pièces · dans CAS · tri : nom ». Un champ réglé se voit (accent), les pastilles des filtres actifs restent au-dessus du public, l’onglet Catalogue affiche son nombre de pièces. Détail : `docs/PLAN-OOBEGA-V24.md`.
- Cartes : badge « Aperçu » (image de la page du créateur) ou « Vignette jeu » sur l’image, point de couleur devant l’état ; ces repères servent sur toutes les grilles.
- Créateurs : les noms suivent l’écriture du catalogue (variante la plus fréquente). Un nom lu sur une page publique remplace le nom du catalogue seulement s’il est plus complet (majuscules, accents en plus) et sans caractère spécial (tirets, points, apostrophes, « & » admis) ; les titres de page restent utilisés.
- Prototype : la préversion publique a été dépubliée et les fichiers jetables retirés ; variante B retenue après revue, A et C écartées.
- Anglais : nouveaux libellés traduits. Cache service worker incrémenté. Garde ajoutée (`tests/site_audit.test.mjs`), test de fumée mis à jour.
- Tests : 281 tests Node, 94 tests Python.

### V25 — Fiche CC : la pièce d’abord (30/12/2026)
- Fiche d’un CC : une seule action principale (première page d’obtention ou bouton coffre/Mods en plein cobalt, 52 px), états en losanges sur une ligne, « Fiche non vérifiée » en pastille sous le créateur, groupes secondaires (Coffre, Collections, Fichiers, Mes notes, Pages et liens) séparés par un filet et un titre court, « Du même créateur » en pleine largeur, « Signaler » et « Supprimer ce lien » dans un pied discret. Galerie collante sur ordinateur, image pleine largeur sur mobile. Direction et approches : `docs/superpowers/specs/2026-12-30-fiche-cc-design.md`, détail : `docs/PLAN-OOBEGA-V25.md`.
### V26 — Pages catalogue en deux langues et avec thème (30/12/2026)
- Pages statiques `catalogue/` : chaque page créateur et l’index existent en français (`catalogue/`) et en anglais (`catalogue/en/`), avec lien de langue, `hreflang`, sitemap bilingue et titres de types traduits. La capsule de verre, le bouton de thème (même script `assets/theme.js` et même choix que l’application ; CSP `script-src 'self'`) et un pied de page remplacent la liste nue. Index en grille de tuiles, listes avec pastille de type, bouton « Voir dans l’application ». Libellés internes (« À examiner », etc.) masqués comme dans l’application.
- Anglais : « Pages et liens » traduit. Cache service worker incrémenté. Garde ajoutée (`tests/site_audit.test.mjs`).
- Tests : 280 tests Node, 94 tests Python.

### V27 — Mouvement emprunté (30/12/2026)
- Pages `catalogue/` : fondu croisé entre pages (`@view-transition`), entrée en cascade des douze premiers éléments, titre de CC souligné du bord gauche au survol, pastille de type qui s’accentue au survol de la ligne, icône du bouton de thème qui tourne. Liens avec les références validées (`transitions.dev`, `beui.dev`, `affectui`, `bencho.dev`).
- Fiche d’un CC : ouverture plus posée (`detail-in`), pastille cobalt qui glisse jusqu’à la vignette active, squelette puis fondu de la grande image au changement de vignette, losanges d’état qui éclosent, secousse du champ d’adresse en erreur, ligne « Aucun fichier rangé ici pour ce CC. » quand le coffre est vide. Détail : `DESIGN-SYSTEM.md` (section Mouvement).
### V28 — Bibliothèques : garder le meilleur composant (30/12/2026)
- Comparaison avec `transitions.dev` là où l’idée existe déjà : fermeture animée de la fiche (150 ms, échelle 0.96, croix/fond/Échap), galerie en fondu-flou croisé (squelette flouté puis image nette), secousse d’erreur à quatre segments avec bordure rouge temporaire, toast à deux horloges (350 ms / 250 ms) avec flou et zoom, rebond du cœur favori. Conservé tel quel : pastille de galerie (largeur fixe), entrée des listes du catalogue (pages statiques), chips de collections. Détail : `DESIGN-SYSTEM.md`.
### V29 — Contraste du thème sombre (WCAG AA) (30/12/2026)
- Revue de la palette sombre et de tous les composants (texte, texte secondaire, liens, désactivé, bordures, champs, placeholders, anneaux de focus, survol et actif, cartes, pastilles, squelettes, dialogues, messages, panier, Mes Mods, Connexions, Cabine, en-tête capsule et ses menus Rayons et Réglages, fiche CC, Boutique en rayons) sur les pages réelles, bureau et mobile, en français et en anglais.
- Corrigé : bordures `--line` `#6A63A0` (3:1 sur le fond et les surfaces), liens `--cobalt` `#A98BFF` et suppression de la règle sombre qui écrasait la couleur des pastilles actives ; titres du pied de page lisibles ; bordures et fonds de la recherche, du sélecteur de langue et du bouton de thème ; placeholders avec `--ink-soft` ; survol des liens, des menus Rayons/Réglages, du sélecteur de langue et du bouton de thème en blanc (bordure claire au survol) ; entrée active des menus en texte sombre sur gem et « Réglages » actif en blanc souligné ; pastille active de la barre mobile restaurée ; capsule et menus en verre sombre plus opaques (94 % / 93 %, 97 % / 96 % au défilement) pour garder le contraste au-dessus d’un contenu clair ; bouton panier pressé (fond gem, icône sombre) ; squelettes plus contrastés ; bouton principal `#7246EE` (survol `#7850F0`) et bordure visible sur les dialogues ; lignes désactivées et filtres actifs à 75 % ; filtre réglé de la Boutique en `--cobalt` avec champ clair sur `#2A1F5C`.
- Thème clair inchangé (mêmes jetons et mêmes teintes de l’en-tête) ; seuls les placeholders passent à `--ink-soft`.
- Contrôle réutilisable : `node tests/contrast.mjs` (Playwright : pages et états en sombre, palette, composants isolés, en-tête capsule et menus déroulants au pire cas, survols, focus clavier, mobile) ; lancé dans le job `smoke` de la CI. Vérifié sans échec.
- Tests : 297 tests Node, 94 tests Python, test de fumée et contrôle de contraste.

### V30 — Accroches et pages de l’application (30/12/2026)
- Accroche d’accueil : « Trouve tes CC. Range-les. Installe-les. » ; texte d’introduction qui montre le trajet catalogue → page du créateur → dossier Mods, avec « Tout reste sur ton appareil ».
- Un texte sous le titre de chaque page principale : Boutique, Créateurs, Mon coffre, Mes Mods, La cabine. Pied de page et métadonnées de `index.html` alignés sur la promesse (trouver, ranger, installer).
- Bouton principal de l’accueil : « Trouver un CC ». Le texte « Voir ce qui est installé » devient « Voir ce qui est vraiment installé ».
- Anglais suivi dans `assets/js/core/i18n.js`. Cache service worker incrémenté.
- Tests : 297 tests Node, 94 tests Python, test de fumée et contrôle de contraste.
### V31 — GradientDeck UI : trois idées reprises (30/12/2026)
- Étude de `ui.gradientdeck.com` (1 295 fichiers `DESIGN.md` de vrais sites, sans code d’animation) et comparaison avec nos composants. Repris : le bouton « Voir … de plus » posé sur un fondu de fin de grille, la dernière rangée s’effaçant dans le fond de la page (The Pudding) ; un filet clair de 1 px autour des images des cartes et des étagères en thème sombre (OpenSea, Letterboxd) ; un bouton rond d’envoi accentué dans la recherche de l’en-tête dès qu’un texte est saisi, à la place du rappel « Ctrl K » (Shop). Gardés tels quels : capsule de verre, pastilles de filtres à 44 px, onglets soulignés, modales, bascule de thème à icônes, cœur des favoris. Détail : `DESIGN-SYSTEM.md`.
### V32 — Typographie : petits mots en minuscules (30/12/2026)
- Règle des textes courts : majuscule au début de chaque mot, sauf les prépositions et les conjonctions de coordination (FR et EN) ; le premier mot garde sa majuscule. Exemples : « Télécharger sur Seoul-Soul.Com » (avant : « Télécharger Sur Seoul-Soul.Com »), « Filtres et Tri », « Ajouter au Panier ». Les articles gardent leur majuscule.
- La règle s’applique en JavaScript (`titleCase` dans `assets/js/core/i18n.js`, même guetteur DOM que la traduction anglaise ; sélecteurs `TITLE_SEL` et `KEEP_SEL`). L’ancienne règle CSS `text-transform: capitalize` est retirée. Pages `catalogue/` recasées à la génération (`title_case` dans `scripts/build_seo.py`) ; `confidentialite.html` et `signaler.html` mises à jour à la main.
- Tests ajoutés (Node et Python). Détail : `DESIGN-SYSTEM.md` (Typographie des textes courts).

### V33 — Aperçus : sites qui bloquent, hygiène GitHub (30/12/2026)
- Sites qui bloquent, essais du 30/12 : Wix répond 403 même avec une empreinte TLS de navigateur (`curl_cffi` : Chrome, Safari, Firefox) ; les relais d'image `wsrv.nl` et `images.weserv.nl` reçoivent aussi 403 de Wix ; les relais CORS publics (`allorigins.win`, `codetabs.com`, `corsproxy.io`) échouent ou demandent une clé payante. Patreon : `robots.txt` lisible, pages permises, mais les pages répondent 403 (contrôle Cloudflare) au serveur, à `curl_cffi` et à `r.jina.ai` (« Just a moment… »). Wayback Machine garde des instantanés de pages de créateur, mais archive.org n'était pas joignable depuis l'environnement de test, et l'instantané d'une page de créateur ne montre pas le CC. Conclusion : ces deux sites restent hors de portée d'un client HTTP ; il faudrait un vrai navigateur (Playwright, FlareSolverr, Camoufox), dépendance que le projet n'a pas, et Patreon garderait son contrôle anti-robot. Aucune règle de code changée : Wix garde ses images distantes, Patreon reste à la main. Détail : `README.md` (Sites qui bloquent).
- Pages candidates de `docs/PAGES-CC-A-VERIFIER.md` vérifiées : le dossier SimFileShare de Northern Siberia Winds (`/folder/248024/`) contient le fichier exact ; ajouté comme Page du CC dans `scripts/cc-pages.json` (dossier partagé par Fearthecookie). MB : dossier de MAGIC-BOT, mais aucun fichier « AFM teeth braces high poly » dedans. Jius : blog lu en entier (415 billets), aucun billet nommé « AnkleBoots04 » ni « BuckleMules01 ». POYOPOYO : page Patreon inaccessible (403).
- Hygiène GitHub : 7 vieilles branches supprimées (`feat/cc-vault-app-shell`, `feat/cc-vault-product-foundation`, `feature/tsr-clipboard-integration`, `fix/rust-tauri-design-system`, `master`, `rebuild/android-compose-foundation`, `refonte-decouvrir-desktop` déjà fusionnée) ; restent `main` et `previews/auto`. Les 5 PR ouvertes portées par ces branches (#1, #7, #8, #9, #10) sont fermées avec elles. Aucune PR ouverte.
- Secret scanning : la liste des alertes répond sans erreur (liste vide) → le scan des secrets est actif sur le dépôt public, aucune alerte. Création de PR par GitHub Actions activée par Jan : le workflow « Aperçus depuis Tumblr » est relancé ; son passage du 29/12 avait échoué à la seule étape « Proposer en PR ».
- CurseForge, Nexus, Raindrop : toujours non testés (clés personnelles absentes de l'environnement).
