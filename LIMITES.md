# LIMITES.md — ce qu'on accepte, ce qu'on refuse, les budgets

Décisions et chiffres du dépôt au 31/12/2026. Chaque ligne dit la limite, pas l'envie.

## Accepté

- Catalogue public de 5 108 fiches, en 6 fichiers `assets/catalogue-01..06.ndjson`, avec manifeste et empreinte SHA-256.
- Coffre local dans le navigateur (IndexedDB) : favoris, liens, collections, notes, copies de fichiers.
- Jetons et clés d’API (Raindrop, CurseForge) toujours chiffrés dans le navigateur avec le mot de passe de l’utilisateur (PBKDF2 SHA-256 600 000 tours, AES-GCM 256). Oobega et son hébergeur ne les voient jamais.
- Aperçus hébergés localement : images réduites à 640 px, en WebP dans `assets/previews/`, créditées, avec lien vers la source. Les sites qui bloquent (Wix, Patreon) restent en image distante.
- La piste Tumblr est épuisée pour ces fiches.
- Signalement « aperçu fait par IA » : on retire l'aperçu et on laisse un placeholder. La fiche reste, avec l'affiche texte prévue par `assets/js/ui/card.js` quand une fiche n'a pas d'image. Jan ajoute ensuite sa propre photo prise dans son jeu.
- Interface en français et en anglais (langue du navigateur, choix manuel, `?lang=en`).
- Thème clair et sombre, réglage système par défaut, choix gardé dans `localStorage`.
- Deux hébergements : GitHub Pages et la copie Cloudflare (`oobega.ja3kies.workers.dev`). Le relais Cloudflare `worker.js` lit les pages des créateurs.
- Compteurs d'audience agrégés, sans cookie, sans traceur, pages et événements en liste fermée. Rien n'est envoyé si « Ne pas me pister » ou GPC est actif.
- Pages `catalogue/` en français et en anglais (139 + 139 + index), `sitemap.xml`, `llms.txt`, générés.
- `Mes Mods` : lire et ranger les fichiers locaux ; jamais d'écrasement ni de suppression définitive (retrait vers `Mods/_Oobega retirés`).

## Refusé

- Héberger les archives CC des créateurs : le bouton mène à leur page.
- Compte, serveur applicatif, base de données, synchronisation entre appareils, paiement.
- Cookies, traceurs tiers, bannière de consentement, publicité.
- Scripts ou CDN tiers à l'exécution (CSP stricte, polices et icônes servies par le site).
- Nouveaux connecteurs (Raindrop, CurseForge, Nexus restent en l'état ; appels réels non testés).
- Refonte du design ou de la cabine sans demande.
- Aperçus d'un site qui fabrique des images IA (sims4mods.cc nommé) : jamais acceptés, domaine refusé dans les scripts.
- Relancer le domaine personnalisé : décision en pause, ne pas rouvrir le sujet.

## En attente de décision de Jan

- **Langues.** Le site gère 6 dictionnaires (`fr`, `en`, `es`, `ko`, `ru`, `zh`) alors que README et PRD annoncent français et anglais. `fr` et `en` sont actifs ; les quatre autres sont gelés en attendant la décision.
- **Hébergement double.** GitHub Pages et Cloudflare servent la même chose. Gardé telles quelles pour l'instant ; le coût est le contrôle en ligne sur les deux hôtes.

## Budgets techniques

| Élément | Budget | Source |
| --- | --- | --- |
| Catalogue | 6 morceaux NDJSON, 5 108 fiches, manifeste + SHA-256 vérifiés en CI | `README.md`, `validate_catalogue.py` |
| Aperçus en cache | 640 px de large, WebP, environ 230 images pour 4,5 Mo | `scripts/cache_previews.py` |
| Coffre local | 200 Mo | `docs/SECURITE.md` |
| Archive ZIP lue | 1 Go décompressé max (arrêt à la taille annoncée) | `docs/SECURITE.md` |
| Installation directe | 500 Mo max | `docs/SECURITE.md` |
| Relais `/api/meta` | 100 demandes par minute et par adresse, délai global 9 s, adresse 2 000 caractères max | `worker.js` |
| Compteur `/api/event` | corps 2 Ko max, événements et pages en liste fermée | `worker.js`, `docs/PRD.md` |
| Polices | Bricolage Grotesque (titres), DM Sans (texte et boutons), JetBrains Mono (badges et compteurs) ; woff2, total environ 246 Ko | PR #44 |
| Dépendances sur `main` | zéro paquet, pas de `package.json` | `docs/SECURITE.md` |

## Budgets de code et de données

- **Fichiers générés** (ne pas éditer à la main) :
  - `catalogue/` (140 fichiers français, 139 anglais), `sitemap.xml`, `llms.txt` : `scripts/build_seo.py` ;
  - `assets/catalogue-*.ndjson`, `assets/catalogue-manifest.json` : scripts de données puis `scripts/sync.py` ;
  - `assets/previews/`, `assets/preview-cache.json` : `scripts/cache_previews.py` ;
  - `sw.js` (version de cache) : `scripts/sync.py`.
- **Fichiers autorisés pour une modification à la main** : `assets/styles.css`, `assets/js/**`, `index.html`, `confidentialite.html`, `signaler.html`, `worker.js`, `sw.js` (code), `scripts/**`, `tests/**`, `docs/**`, `*.md`, `.github/workflows/**`, `extension/**`.
- **Données** : jamais de nom de créateur inventé, jamais d'identifiant ou d'adresse IP dans les compteurs, adresses sans identifiants dans le catalogue (vérifié par `validate_catalogue.py`).
- **Images distantes** : seulement les hôtes qui répondent 403 aux centres de données (`REMOTE_ONLY_HOSTS`, `UNCACHED_HOSTS`).

## Tests

Un test reste s'il empêche une erreur déjà vue de revenir. Pas de nombre cible.

- **Avant une PR (bloquant, une commande)** : `node --test tests/*.test.mjs` et `python3 -m unittest discover -s scripts -p 'test_*.py'`. Si la PR touche aux données : `validate_catalogue.py`, `build_catalogue_manifest.py --check`, `build_seo.py --check`.
- **En CI seulement** : ESLint, `node --check`, `smoke.mjs`, `contrast.mjs`, le manifeste, le catalogue, les pages générées, le cache des aperçus, et `Site en ligne` après une poussée sur `main`.
- **Rouge sur `main`** : corrigé ou retiré le jour même. Un test obligatoire rouge empêche la fusion ou le correctif suivant. Un test qui échoue ne se répare pas en changeant la chaîne attendue sans le justifier dans la PR.
- **Gardé** : comportement (recherche, coffre, Mods, service worker, relais, i18n, analytics), intégrité des données, sécurité, aperçus (règle du nom, réseau simulé). Toute nouvelle règle de données, de sécurité ou d'accessibilité vient avec un test.
- **Supprimé** : gardes de `site_audit.test.mjs` sur des phrases de doc ou des noms de workflow (garder 3 gardes structurelles au maximum : version du cache, préchargement, workflow en ligne) ; doublons. Un test retiré laisse sa règle ailleurs ou la justifie dans la PR.
- **Ignorés sans Pillow** : admis en local ; obligatoires en CI, où Pillow est installé.
- **État de `contrast.mjs` sur `main`** : à vérifier et dater (il est signalé rouge sur 48 à 66 contrôles d'accents en thème clair dans des PR). Tant que ce n'est pas établi, il reste en CI et son échec est traité comme un défaut bloquant.

## Budgets de documents

| Document | Maximum |
| --- | --- |
| `AGENTS.md` | 80 lignes |
| `RULES.md` | 100 lignes |
| `LIMITES.md` | 120 lignes |
| `DESIGN-SYSTEM.md` | 150 lignes |
| `docs/PRD.md` | 150 lignes |
| Plans datés | dans `docs/archive/` |
| Historique des versions | `CHANGELOG.md` |

## Budgets de CI

| Workflow | Limite de temps | Rôle |
| --- | --- | --- |
| `Validate CC Vault` | 15 min par job | tests Python et Node, ESLint, manifeste, catalogue, pages, cache |
| `Validate CC Vault` (job `smoke`) | 15 min | fumée navigateur et contraste AA |
| `Aperçus depuis Tumblr` | 45 min | ramassage hebdomadaire, PR `previews/auto` |
| `Cache des aperçus` | 30 min | cache WebP, PR `previews/cache` |
| `Relais Cloudflare` | 10 min | déploiement de `worker.js` |
| `Audience agrégée` | 10 min | rapport à la main |
| `Site en ligne` | — | vérifie le site public après poussée sur `main` |
| `Synchronisation automatique` | — | régénère `catalogue/`, `sitemap.xml`, `llms.txt` sur `main` |

Cible : 4 workflows (validation, synchronisation, aperçus, déploiement). Un changement qui en ajoute un doit en retirer ou en fusionner un autre.
