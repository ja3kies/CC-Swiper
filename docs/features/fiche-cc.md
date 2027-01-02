# Fiche CC

## Problème
Voir une pièce, son image, ses états, ses liens d'obtention et ce qui existe autour, sans quitter le catalogue.

## Comportement attendu
- Fenêtre modale : image ou galerie, titre, créateur, pastille « Fiche non vérifiée » si titre et créateur sont devinés.
- Une seule action principale (52 px, plein cobalt) : bouton « Télécharger » quand la fiche a un identifiant SFS, sinon bouton coffre/Mods ou première page d'obtention.
- Bouton « Télécharger » : adresse directe SimFileShare (`/download/<id>/?dl`), un clic, sans page intermédiaire. Pour une archive, le libellé dit le format (« Télécharger le ZIP » ou « Télécharger le RAR »). La provenance est indiquée (créateur ou tiers). Sans identifiant SFS, aucun bouton et la fiche reste entière.
- États en losanges : sauvegardé, source, téléchargé, installé.
- Groupes secondaires séparés par un filet : Coffre, Collections, Fichiers, Mes notes, Pages et liens.
- « Du même créateur » en pleine largeur, « Signaler » et « Supprimer ce lien » dans un pied discret.
- Galerie collante sur ordinateur, image pleine largeur sur mobile.

## Limites
- Aucun fichier n’est hébergé par Oobega : le bouton pointe vers SimFileShare.
- La galerie n'apparaît que si la fiche a plusieurs images (souvent des vignettes du jeu).
- « Fiche non vérifiée » reste affichée tant que titre et créateur ne sont pas confirmés.

## Critères de test
- `tests/core.test.mjs`, `tests/links-scheme.test.mjs`.
- `tests/smoke.mjs` : ouverture de la fiche.
- `tests/contrast.mjs` : contrastes clair et sombre de la fiche.

## État
En place.
