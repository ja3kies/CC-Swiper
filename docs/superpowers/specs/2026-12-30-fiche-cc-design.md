# Fiche CC — direction visuelle et plan (30/12/2026)

## Intention

La fiche d’un CC (fenêtre `?item=…`) sert à répondre à trois questions, dans cet ordre : c’est quoi, comment je l’obtiens, où j’en suis. Aujourd’hui, tout est dans une seule colonne de même poids : l’action principale est un bouton contour comme les autres, un formulaire d’ajout de page se place juste sous le bouton de téléchargement, les états forment un tableau à quatre colonnes avec oui/non, et « Du même créateur » est serré dans la colonne de droite.

## Direction visuelle : « La pièce d’abord »

- **Une seule action principale** : le premier bouton d’obtention (téléchargement local, coffre ou page du créateur) est plein cobalt, large, plus grand (52 px). Les autres pages restent en contour.
- **Trois temps de lecture** : en-tête (titre, créateur, catégorie, étiquette « Fiche non vérifiée » en pastille) ; bloc d’action (bouton principal, favoris, panier) ; groupes secondaires calmes (Coffre, Collections, Fichiers, Mes notes, Pages et liens) séparés par un filet et un titre court (règle des majuscules), comme les groupes de la colonne de rayons de la Boutique.
- **Les états parlent le même langage que les cartes** : quatre losanges colorés (Enregistré, Source connue, Téléchargé, Installé) avec leur libellé, sur une ligne.
- **L’image reste en place** : galerie collante à gauche sur ordinateur, bornée au bloc en deux colonnes ; sur mobile, l’image garde toute la largeur et le titre suit sans marge haute.
- **Le créateur en pleine largeur** : « Du même créateur » passe sous les deux colonnes ; « Signaler cette fiche » et « Supprimer ce lien du coffre » rejoignent un pied discret.

## Ce qui ne change pas

- La capsule de verre du header, la colonne de rayons de la Boutique, les jetons de couleur, le thème clair/sombre (`data-theme`), le français et l’anglais (`i18n.js`), les actions (favoris, panier, collections, fichiers, notes, liens) et leurs attributs `data-*`.
- Aucun nouveau script, aucune dépendance, aucun changement de domaine (`site.config.json`).

## Approches écartées

- **Refonte en onglets** (Infos / Outils / Notes) : cache l’action et casse les parcours existants ; trop de code.
- **Fiche plein écran sans fenêtre** : change la navigation, le bouton retour et les tests ; hors demande.
- **Simple retouche de couleurs** : ne règle pas la hiérarchie (action noyée, formulaire au milieu).

## Fichiers

- `assets/js/ui/detail.js` : structure en sections (`detail-head`, `detail-get`, `detail-group`, `detail-more`, `detail-foot`), losanges d’état.
- `assets/styles.css` : bloc « V25 — Fiche CC » en fin de fichier, thème sombre et mobile compris.
- `assets/js/core/i18n.js` : « Pages et liens » en anglais.
- `tests/site_audit.test.mjs` : garde de structure.
- `docs/archive/PLAN-OOBEGA-V25.md`, `docs/PRD.md`, `DESIGN-SYSTEM.md`.
