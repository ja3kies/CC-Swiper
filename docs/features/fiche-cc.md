# Fiche CC

## Problème
Voir une pièce, son image, ses états, ses liens d'obtention et ce qui existe autour, sans quitter le catalogue.

## Comportement attendu
- Fenêtre modale : image ou galerie, titre, créateur, pastille « Fiche non vérifiée » si titre et créateur sont devinés.
- Une seule action principale (52 px, plein cobalt) : première page d'obtention, ou bouton coffre/Mods.
- États en losanges : sauvegardé, source, téléchargé, installé.
- Groupes secondaires séparés par un filet : Coffre, Collections, Fichiers, Mes notes, Pages et liens.
- « Du même créateur » en pleine largeur, « Signaler » et « Supprimer ce lien » dans un pied discret.
- Galerie collante sur ordinateur, image pleine largeur sur mobile.

## Limites
- La galerie n'apparaît que si la fiche a plusieurs images (souvent des vignettes du jeu).
- « Fiche non vérifiée » reste affichée tant que titre et créateur ne sont pas confirmés.

## Critères de test
- `tests/core.test.mjs`, `tests/links-scheme.test.mjs`.
- `tests/smoke.mjs` : ouverture de la fiche.
- `tests/contrast.mjs` : contrastes clair et sombre de la fiche.

## État
En place.
