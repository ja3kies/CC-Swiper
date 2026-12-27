# What has been done

Note de reprise pour Oobega (CC Swiper), site statique de CC Sims 4.
Dernière mise à jour : 27 décembre 2026.

## Site

- En ligne : https://ja3kies.github.io/CC-Swiper/
- Dépôt : https://github.com/ja3kies/CC-Swiper (branche `main`)
- Dernier commit : `d21a770` — retrait de ccsims et aperçus de créateurs
- Commit précédent : `6fcd7da` — onglet boutique CurseForge et aperçus de créateurs

## Ce qui a été fait

### Interface

- Audit visuel : palette du design system, tailles de police, suppression des effets de survol, empilement mobile.
- Refonte boutique : onglets « Boutique Oobega » et « CurseForge », cartes produit avec image pleine largeur.
- Onglet CurseForge : les CC Sims 4 récents s'affichent dans la page (plus de pop-up).
  - Tri par défaut : `sortField=11` (date de publication), puis `updated`, `popular`, `downloads`.
  - Recherche, filtres CAS / Build & Buy, favoris, bouton Actualiser.
  - Clé API CurseForge demandée à l'utilisateur, stockée sur son appareil seulement.
- Chaque fiche garde le bouton « Page du créateur » en premier.

### Aperçus

- `ccsims.com` est banni : 88 aperçus et 88 liens supprimés. Le site est aussi bloqué dans les scripts et dans les tests.
- Aperçus repris des pages des créateurs (images originales, sans retouche ni IA) :
  - `seoul-soul.com` : 139 aperçus (posts SEOULSOUL, numéro de collection retrouvé dans le sitemap).
  - Tumblr des créateurs : 103 aperçus (GegeSims 82, imvikai 19, XiaoFuuu 1, adrienpastel 1).
- Total : **244 aperçus publics** sur 5084 CC, avant : 90 dont 88 `ccsims.com`.
- Les liens de collection SEOULSOUL faux (tous pointaient vers 2026 #200) sont corrigés vers le bon post.
- Chaque aperçu a un texte alternatif, un crédit et un lien « Source de l'aperçu ».

### Fichiers importants

- `index.html` : structure de la page, onglets, formulaires. Version des assets : `?v=20261227-4`.
- `assets/app.js` : catalogue, favoris, import cache/Mods, onglet CurseForge, affichage des aperçus.
- `assets/styles.css` : design de la boutique.
- `assets/catalogue-01..06.ndjson` : 5084 fiches CC.
- `assets/preview-index.ndjson` : journal des aperçus vérifiés.
- `assets/preview-index.ndjson` ne doit plus contenir `ccsims`.
- `scripts/extract_previews.py` : extraction avec liste blanche et limite de débit (`ccsims.com` interdit).
- `scripts/harvest_creator_previews.py` : récupère les aperçus SEOULSOUL et Tumblr des créateurs, puis met à jour le catalogue et l'index.
- `scripts/validate_catalogue.py` : validation (nombre de fiches, liens, hôtes d'aperçu approuvés).
- `scripts/test_extract_previews.py` : 17 tests.
- `sw.js` : cache `oobega-static-v8`.
- `RULES.md` et `DESIGN-SYSTEM.md` : règles du projet.

## Commandes utiles

```bash
node --check assets/app.js
python scripts/validate_catalogue.py
python scripts/test_extract_previews.py
python scripts/harvest_creator_previews.py --dry-run
```

Résultat attendu de la validation :

```
OK: 5084 records; 244 public previews; 1421 records with links; 1993 links; 1418 creator profiles; 190 Tumblr destinations.
```

## Limites connues

- 4840 CC n'ont pas encore d'aperçu.
  - 3664 fiches n'ont aucun lien de créateur.
  - Les pages CurseForge bloquent les robots (`403`). L'aperçu CurseForge ne marche qu'en direct avec une clé API.
  - Patreon ne montre que des images de profil (pas de preuve par CC). Elles sont rejetées.
  - Certains Tumblr n'ont pas de post retrouvé par le titre (simstefani, gorilla, rimings, thisisthem, etc.).
- Je n'ai pas vérifié automatiquement si les sites utilisent de l'IA. Seules les pages des créateurs eux-mêmes sont utilisées.
- L'onglet CurseForge n'a pas été testé avec une vraie clé API.
- Le rendu des nouveaux aperçus n'a pas été regardé dans un navigateur ; faire Ctrl+F5 pour vider le cache du service worker.

## Prochaines étapes possibles

1. Ajouter des aperçus pour les créateurs Tumblr manquants (chercher leurs anciens posts, ou un autre tag).
2. Ajouter les aperçus CurseForge au catalogue statique (demande une clé API au moment du build).
3. Compléter les fiches sans lien de créateur.
4. Tester l'onglet CurseForge avec une vraie clé API.
5. Regarder le rendu des 244 aperçus sur ordinateur et mobile.

## Pour reprendre la session

Ouvrir Freebuff dans le dossier `CC-Swiper` et écrire par exemple :

> Reprends Oobega. Lis « What has been done.md », puis continue avec la prochaine étape.

Ne pas oublier : l'utilisateur écrit en français. Répondre en français simple.
