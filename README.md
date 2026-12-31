# Oobega — le petit monde de tes CC Sims 4

Découvrir, ranger, télécharger et installer ses CC. Site statique, sans compte ni serveur : tout reste dans le navigateur. Projet libre, sans lien avec Electronic Arts, Maxis ni les plateformes citées.

## Créateurs et vitrine

- Onglet Créateurs : « Ajouter un lien » (ou clic droit / appui long) associe une page Patreon, Tumblr… à un créateur. Ses CC sans page héritent de ce lien : recherche du titre sur Tumblr, profil ailleurs. Ce n’est pas présenté comme la page du CC.
- Accueil : 5 autres CC toutes les 15 secondes ; pause au survol, au focus ou par bouton.

## Lecture des pages (relais)

`worker.js` est un Worker Cloudflare : `GET /api/meta?url=`. Il ne lit que des plateformes connues (et WordPress/Blogspot), limite à 100 demandes par minute et par adresse, et ne renvoie que des métadonnées. Il se déploie seul à chaque changement sur `main` (`.github/workflows/deploy-worker.yml`, secrets `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID`). Son adresse est dans `RELAY` (`assets/js/core/page-meta.js`) : `https://oobega.ja3kies.workers.dev`. Le site lit donc les pages par ce relais, sans lecteur tiers. Si `RELAY` est vide, les lecteurs tiers restent utilisés.

## Images d’aperçu (cache local)

`scripts/cache_previews.py` télécharge chaque image d’aperçu affichée par le site (230 images pour 488 fiches aujourd’hui ; les images Wix restent distantes, Wix refusant les centres de données), la réduit à 640 px et l’écrit en WebP dans `assets/previews/` (4,5 Mo en tout). `assets/preview-cache.json` donne l’adresse source → fichier local. Le site lit le fichier local ; si une image manque, il garde l’adresse distante. Le workflow `Cache des aperçus` (`.github/workflows/cache-previews.yml`) complète le cache chaque lundi, à la main ou après une poussée qui change le catalogue, et propose une PR `previews/cache` ; le ramassage Tumblr range les images qu’il ajoute dans sa propre PR `previews/auto`. `scripts/validate_catalogue.py` vérifie que chaque aperçu de fiche est dans `assets/preview-index.ndjson` avec la même image, et que les nouvelles correspondances Tumblr suivent la règle du nom (`scripts/preview_match.py`). Le site ne charge pas `preview-index.ndjson` au démarrage : la fiche porte déjà son image, son texte et son crédit. À la main : `python3 -m pip install pillow`, puis `python3 scripts/cache_previews.py` (`--check` vérifie sans réseau, `--force` retélécharge tout).

Le ramassage Tumblr (`scripts/harvest_creator_previews.py`, workflow `Aperçus depuis Tumblr`) lit jusqu’à 4 000 billets par blog : les gros blogs en ont plus de 3 000. Il respecte `robots.txt` et ne garde que les billets du créateur. Une correspondance compte seulement si le nom du CC ouvre le titre ou le slug du billet (après un court préfixe), ou remplit un tag ; les nombres comptent (« FHair 18 » n’est pas « FHair 026 »). Un billet de collection qui cite le CC au milieu de trente autres est écarté : son image ne montre pas ce CC. Contrôle du 29/12 : 169 des 223 nouvelles correspondances gardées, 54 retirées (413 aperçus au lieu de 467). Tumblr limite les demandes : le script respecte `Retry-After`, sinon attend 8, 16, 32 puis 60 s après un 429 ou un 503, lit une page toutes les secondes et réessaie une page coupée. Une page « Rate limit exceeded » n’est plus prise pour un refus de robots.txt : le blog est réessayé au passage suivant. Deuxième passage du 29/12 : 66 aperçus ajoutés (479 au total, 223 images en cache, 5 Mo) ; `sims3melancholic` (2 406 billets) reste à réessayer. Patreon : `robots.txt` lisible et pages permises, mais les pages répondent 403 (contrôle Cloudflare) : ses pages et aperçus restent ajoutés à la main (`scripts/cc-pages.json`, `scripts/creator-profiles.json`). Les pages des créateurs sur leur propre site (WordPress) se lisent par sitemap (`seoul-soul.com`). Les profils Tumblr liés en `www.tumblr.com/<nom>` (et `/blog/view/<nom>/<id>`) se lisent comme les sous-domaines : 3 blogs en plus (`poyopoyosim`, `sims4lvan`, `sushi--77`), 7 aperçus pour POYOPOYO, puis 2 de plus sans cache local (488 au total, 527 entrées d’index, 230 images en cache, 4,5 Mo). Les images Wix (`static.wixstatic.com`) répondent 403 aux centres de données : elles restent distantes (`REMOTE_ONLY_HOSTS` / `UNCACHED_HOSTS`), le navigateur du visiteur les charge depuis le site du créateur. Le script lit aussi les sites des créateurs déjà liés dans les fiches (`CREATOR_SITES` : andirz.com, cecesimsxo.com et ppoyyopoyo.wixsite.com par sitemap ; dhreamcc.tumblr.com par page liée ; `--only-sites` pour eux seuls). Le nom du CC est cherché dans le slug de l’adresse avant de télécharger la page, puis la règle du nom est appliquée au vrai titre. 3 fiches de POYOPOYO la passent sur le blog Wix : 2 ont leur aperçu (`Eyelids N5`, `Female Body Presets N1 2`), avec une image distante, et la troisième (`ELDERLY FEMALE FACE MASK`) reste sans aperçu. Aucune correspondance sur les 3 autres sites (andirz : 28 fiches sous une page « Better Pie Menu » ; cecesimsxo : 12 noms différents des 248 pages produit ; dhream : 3 fiches « n1/n2/n3 » sous un titre sans numéro).

### Sites qui bloquent — essais du 30/12/2026

Aucune empreinte de navigateur ne débloque ces sites depuis un serveur : le refus vient de l'adresse du serveur, pas de la requête.

- **Wix** (`static.wixstatic.com`) : 403 avec ou sans en-tête de navigateur, et avec `curl_cffi` (empreintes Chrome, Safari, Firefox). Les relais d'images publics `wsrv.nl` et `images.weserv.nl` reçoivent aussi 403 de Wix ; `allorigins.win` et `codetabs.com` répondent 5xx, `corsproxy.io` demande une clé payante. Les images Wix restent donc distantes, chargées par le navigateur du visiteur. Pour les mettre en cache, il faudrait un navigateur réel (Playwright) ou un téléchargement à la main.
- **Patreon** : les pages répondent 403 (contrôle Cloudflare) au serveur, avec un en-tête de navigateur, avec `curl_cffi` et via `r.jina.ai` (page « Just a moment… »). Wayback Machine garde des instantanés de pages de créateur, mais archive.org n'était pas joignable depuis l'environnement de test, et un instantané de page de créateur ne montre pas un CC précis. L'API Patreon demande l'OAuth du créateur. Les 866 fiches liées à Patreon sans aperçu restent à la main.
- **Tumblr** : l'API publique `api/read/json` (sans clé) reste le meilleur gisement ; relancer le workflow suffit.

## Thème clair et sombre

Le bouton lune/soleil de l’en-tête bascule entre le thème clair et le thème sombre. Par défaut, le site suit le réglage du système (`prefers-color-scheme`) ; un choix manuel est gardé dans `localStorage` (`oobega.theme`). `assets/theme.js` est un script bloquant placé dans `<head>` avant `assets/styles.css` sur `index.html`, `confidentialite.html` et `signaler.html` : le thème est posé avant le premier rendu, sans flash. La palette sombre est dans le bloc `:root[data-theme='dark']` de `assets/styles.css`.

## Langues

L’interface suit la langue du navigateur : français ou anglais (`assets/js/core/i18n.js`). Un choix manuel est possible dans l’en-tête, ou avec `?lang=en` dans l’adresse. En anglais, les textes affichés sont traduits au rendu depuis le dictionnaire français → anglais ; les titres et noms des CC ne sont jamais traduits. Les pages `confidentialite.html` et `signaler.html` restent en français.

## Mesure d’audience

Aucun cookie, aucun traceur tiers, aucune bannière. Le site envoie au Worker (`POST /api/event`) un compteur agrégé : événement (`page_view`, `search`, `detail_open`, `favorite`, `error`) et nom de page grossier (`boutique`, `item`…). Jamais de recherche écrite, d’identifiant de pièce ni d’adresse IP dans la donnée. Le Worker range le jour, l’événement et la page dans Analytics Engine (`oobega_events`). Rien n’est envoyé si le navigateur demande « Ne pas me pister » ou le signal GPC. Lecture : workflow `Audience agrégée` (à la main) ou `python3 scripts/analytics_report.py --days 7`. Le script `scripts/wizard_audience.sh` (`bash scripts/wizard_audience.sh`) accompagne le lancement du workflow et la lecture du tableau dans le navigateur. Le jeton Cloudflare a besoin de la permission « Account Analytics: Read ». Le relais `worker.js` utilise un délai global de 9 s, répond 502 quand une page est illisible et journalise seulement l’hôte et la durée (Cloudflare Workers Logs).

## Ce que ça fait

- **Découvrir / Boutique / Créateurs** : catalogue public de 5 084 fiches (488 avec image), rayons, filtres, liens vers les pages d’origine. Le sélecteur « Portée de la recherche » du haut de page choisit le périmètre : « All CC », « Build & Buy », « CAS & Poses » ou « Poses ». « Poses » ajoute le sous-rayon « Poses & animations » au rayon CAS : l’adresse ressemble à `#/boutique?category=CAS&subcategory=Poses+%26+animations` (le mot exact est `Poses & animations`, les espaces et le `&` sont encodés dans l’URL). Une URL déjà ouverte avec ce sous-rayon remet la portée sur « Poses ».
- **La cabine** : haut, bas, coiffure, bijoux… pièce par pièce ou au hasard ; type deviné d’après le nom.
- **Panier**, liste de liens à partager, jusqu’à 3 pages par CC, jetons chiffrables par mot de passe.
- **[Extension](./extension/)** « Garder dans Oobega » (ne télécharge rien).
- **Mon coffre** : favoris, liens, collections, notes, et copies de tes fichiers avec bouton **Télécharger**.
- **Mes Mods** : parcourir, installer `.package`, `.ts4script`, `.zip`, désactiver, retirer, annuler, trouver les doublons.
- **Connexions** : Raindrop, CurseForge, vignettes du jeu, sauvegarde, effacement des données.

## Fichiers

Oobega n’héberge pas les fichiers des créateurs. **Télécharger** donne la copie que tu as ajoutée au coffre (200 Mo max) ou le fichier de ton dossier suivi ; sinon le bouton mène à la page du créateur. La sauvegarde JSON ne contient pas les fichiers du coffre.

Jamais d’écrasement ni de suppression définitive dans Mods : un fichier retiré va dans `Mods/_Oobega retirés`. Ferme le jeu avant de déplacer des fichiers.

## Sécurité

Pas de serveur ni de base SQL, donc pas d’injection SQL possible. Contre l’injection HTML : gabarits échappés, Trusted Types, CSP stricte, refus d’affichage dans un cadre. Limites : pas d’en-têtes HTTP sur GitHub Pages ; les images distantes voient ton adresse IP ; une extension du navigateur peut lire tes jetons.

## Limites

- Écrire dans le dossier Mods demande Chrome ou Edge sur ordinateur.
- **CurseForge** : ta propre clé ; leurs conditions interdisent un produit concurrent, demande leur accord avant de diffuser.
- **Raindrop** : jeton de test. **Nexus** : recherche seule. **The Sims Resource** : liens seulement.
- Appels réels à Raindrop, CurseForge et Nexus **non testés**. Fichiers et vignettes testés avec des données de synthèse.

## Développement

```bash
python3 -m http.server 8000
node --test tests/*.test.mjs
python3 -m unittest discover -s scripts -p 'test_*.py'
python3 scripts/validate_catalogue.py
python3 scripts/build_catalogue_manifest.py --check
python3 scripts/build_seo.py --check
# Test de fumée navigateur (Playwright + Chromium) : accueil, aperçu local, recherche, fiche, créateurs, service worker.
npm install --no-save playwright && npx playwright install chromium
node tests/smoke.mjs
# Contrôle de contraste du thème sombre (WCAG AA) : texte 4,5:1 ; icônes, bordures et focus 3:1.
node tests/contrast.mjs
```

Pour capturer les pages clés avant une modification puis comparer après :

```bash
npm install --prefix /tmp/cc-swiper-playwright --no-save --no-audit --no-fund playwright@1.66.1
/tmp/cc-swiper-playwright/node_modules/.bin/playwright install --only-shell chromium
PLAYWRIGHT_DIR=/tmp/cc-swiper-playwright node scripts/visual_regression.mjs capture
PLAYWRIGHT_DIR=/tmp/cc-swiper-playwright node scripts/visual_regression.mjs compare
```

La première commande crée les références locales ; la seconde enregistre les nouvelles captures, le pourcentage de pixels modifiés, les images de diff et un rapport dans `.visual-regression/`. Les captures couvrent l’accueil, Découvrir, Boutique, une fiche CC, une page créateur et la page Confidentialité, chacune en mobile 390 px et bureau 1440 px avec thèmes clair et sombre. Playwright et Chromium sont requis ; la variable `PLAYWRIGHT_DIR` est facultative si Playwright est résolvable directement par Node. Le dossier reste ignoré par Git : chaque personne crée ses propres références sur l’état qu’elle veut comparer.

Le workflow GitHub Actions **Visual regression** se déclenche sur une PR qui change `site/`, `assets/`, les CSS ou des fichiers HTML, ou manuellement dans **Actions → Visual regression → Run workflow**. La première exécution sans référence en crée une ; pour remplacer la référence partagée, lancer manuellement sur `main` et cocher `refresh_baseline`. Le résumé du run nomme les captures modifiées et leur pourcentage. Télécharger l’artefact `visual-regression-*` pour voir les PNG de référence, les captures courantes, les images de diff roses et `comparison.json`.

Au 30 décembre 2026 : 297 tests Node et 94 tests Python. La CI (`.github/workflows/validate.yml`) lance aussi ce test de fumée et le contrôle de contraste dans un job `smoke`. Ils créent leur propre serveur local et bloquent les requêtes externes. Chromium sans tête (`--only-shell`, 303 Mo au lieu de 739 Mo) est gardé en cache entre deux passages (`actions/cache` v4.3.0, clé liée à la version de Playwright) ; sur un cache trouvé, seul `--with-deps` réinstalle les bibliothèques système. Le dépôt est public : les minutes Actions sont gratuites. Le job reste sur chaque poussée et chaque PR, car les changements arrivent surtout par poussée directe sur `main`.

Après chaque poussée sur `main`, le workflow `Site en ligne` (`.github/workflows/live-check.yml`) attend le déploiement de GitHub Pages et de Cloudflare (`python3 scripts/check_live.py --wait 180`, trois essais en suivant le dernier `main`), puis lance `node tests/live.mjs` sur le site public : versions, cache du service worker, catalogue complet, préchargements inutiles, erreurs de console, fiche et créateurs. En local : `node tests/live.mjs` (Playwright + Chromium requis, `LIVE_URL` pour viser une autre adresse).

Sans dépendance ni build. Documents : [PRD, état et historique](./docs/PRD.md), [déploiement et lancement](./docs/DEPLOIEMENT.md), [sécurité](./docs/SECURITE.md), [aperçus Tumblr](./docs/APERCUS-TUMBLR.md), [plan v3](./docs/PLAN-OOBEGA-V3.md), [plan v2](./docs/PLAN-OOBEGA-V2.md), [conception](./docs/superpowers/specs/), [système visuel](./DESIGN-SYSTEM.md).

## Droits

Code sous licence MIT (`LICENSE`). Elle ne couvre ni les créations, ni les images, ni les marques des créateurs tiers. Les images d’aperçu copiées dans `assets/previews/` restent à leurs créateurs : elles servent seulement d’aperçu, avec le crédit et le lien vers la page d’origine. Polices Poppins et DM Sans sous OFL (`assets/fonts`).

Icônes de sites : Simple Icons (CC0) ; les marques restent à leurs propriétaires.
