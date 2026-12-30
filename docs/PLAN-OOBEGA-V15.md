# Plan V15 — Documentation à jour (30/12/2026)

## But
Relire `README.md`, `docs/` et `What has been done.md` (fusionné depuis dans `docs/PRD.md`), trouver les chiffres et les consignes périmés, puis les corriger d’après l’état réel du dépôt et du site en ligne.

## Chiffres vérifiés le 30/12/2026

| Élément | Valeur réelle |
| --- | --- |
| Fiches du catalogue | 5 084 |
| Fiches avec aperçu | 488 |
| Entrées de `preview-index.ndjson` | 527 |
| Images en cache local (`assets/previews/`) | 230 (4,5 Mo) |
| Aperçus distants (Wix) | 2 |
| Pages `catalogue/` | 139 |
| Adresses dans `sitemap.xml` | 142 |
| Fiches avec page de CC | 499 (4 585 sans) |
| Fiches avec au moins un lien | 1 716 (4 218 liens) |
| Créateurs distincts | 138 |
| Fiches sans créateur (« Non identifié ») | 3 147 |
| Tests Node | 252 |
| Tests Python | 85 |
| Workflows sur `main` | 6 |
| Branches distantes (dont `main`) | 20 |
| PR ouvertes | 10 |

## Corrections

- `What has been done.md` (fusionné depuis dans `docs/PRD.md`) : date du 30/12 ; adresse Cloudflare `https://oobega.ja3kies.workers.dev` à la place de `oobega.pages.dev` (qui ne répond pas) ; commandes en `python3` ; ajout des tests Python, du contrôle du manifeste et de `check_live.py` ; 488 aperçus, 230 images, 4,5 Mo ; 499 fiches avec page ; secrets du relais marqués comme en place ; limites connues actualisées ; entrée V15.
- `README.md` : PR `previews/cache` pour les images et `previews/auto` pour Tumblr ; le workflow `Cache des aperçus` part aussi après une poussée qui change le catalogue ; commandes de développement complétées ; nombre de tests.
- `docs/DEPLOIEMENT.md` : une PR par workflow (`previews/auto`, `previews/cache`) ; rôle de chaque workflow ; secrets du relais déjà en place (déploiement manuel réussi le 30/12, version `3ab2c3da`) ; réglage des PR automatiques encore à confirmer (aucune PR ouverte par GitHub Actions au 30/12).
- `docs/LAUNCH.md` (fusionné depuis dans `docs/DEPLOIEMENT.md`) : secrets déjà en place ; « autorisée par la CSP » ; en-têtes Cloudflare vérifiés.
- `docs/AUDIT-2-SUIVI.md` (fusionné depuis dans `docs/PRD.md`) : 488 aperçus sur 5 084 (9,6 %), 230 images, 4 596 fiches sans image ; relais déployé le 30/12 ; liens de navigation à 44 px depuis V12.
- `docs/SECURITY-CHECK-20.md` (fusionné depuis dans `docs/SECURITE.md`) : HTTPS forcé sur GitHub Pages (301 vérifié) ; en-têtes vérifiés sur Cloudflare ; nombre de commits (524 au 30/12) ; branches à supprimer en attente de réponse.
- `docs/MOBILE-ISSUES.md` (fusionné depuis dans `docs/PRD.md`) : corrections V12 listées (champ de recherche, cibles de navigation, transition, liens sans `https://`) et non vérifiées sur un vrai téléphone.
- `docs/PLAN-OOBEGA-V13.md` : tests 252 Node + 85 Python au 30/12.
- `docs/PLAN-OOBEGA-V14.md` : résultat du passage réel (travail 52646027154, essai 1, 8 étapes OK).

## Laissé tel quel
- Les plans datés (V2 à V12) et les audits datés (Tumblr du 28/12, références du 24/12, sécurité du 27/12) : ce sont des instantanés de leur date.
- `docs/NOMS-A-VERIFIER.md`, `docs/PAGES-CC-A-VERIFIER.md`, `docs/SPEC-APERCUS-TUMBLR.md` (fusionné depuis dans `docs/APERCUS-TUMBLR.md`) : toujours valables.

## Vérifié
- Chiffres recalculés par script sur le dépôt ; en-têtes et codes HTTP relevés par `curl` ; état des workflows et des PR lu sur l’API GitHub.
