# Plan V4 (29/12/2026)

## Demande
1. Recherche web « nom du CC + créateur » et ajout des liens `cc-page` sur des sites vérifiés.
2. Faire ce qui reste dans les `.md` (surtout `docs/PRD.md` (section « Suivi de l’audit n°2 »)).
3. Toujours mettre le plan à jour avant de commencer.

## 1. Liens de CC
- Sites acceptés : CurseForge, Patreon, Tumblr, The Sims Resource, site officiel du créateur.
- Un lien n’entre que si l’adresse vient d’un résultat de recherche ou d’une page lue, et si le nom de la pièce **et** le créateur concordent. Aucune adresse devinée.
- Créateurs avec le plus de CC sans page et un profil connu d’abord.
- Liens gardés dans `scripts/cc-pages.json` (source), appliqués au catalogue par `scripts/apply_cc_pages.py`, manifeste reconstruit.

## 2. Reste de l’audit, petit et utile
- N2 : si le catalogue ne correspond pas au manifeste, le relire sans cache avant d’échouer.
- 11 : « Du même créateur » sur la fiche.
- 14 : page Créateurs en grille compacte, 48 par page.
- 16 (partie) : cibles tactiles de 44 px.

Hors plan : aperçus 40 % (sites bloqués aux robots), pages statiques par CC, mode sombre, analytics (jeton Cloudflare requis).

## Résultat
- §1 : 72 liens ajoutés (GegeSims). Budget de recherche de la séance épuisé ; 4835 fiches sans page.
- §2 : fait (16 en partie).
