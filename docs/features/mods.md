# Mes Mods

## Problème
Installer, ranger et mettre à jour ses fichiers `.package`, `.ts4script` et `.zip` sans casser son jeu.

## Comportement attendu
- Parcourir, installer, désactiver, retirer, annuler, trouver les doublons.
- Comparer le dossier Mods au catalogue : coller la liste des noms, choisir des fichiers ou les déposer. Seuls les noms sont gardés dans IndexedDB.
- Compteur « X fichiers, Y reconnus, Z inconnus », pièces possédées, manquantes, doublons, kits commencés `X / Y`.
- Jamais d'écrasement ni de suppression définitive : un fichier retiré va dans `Mods/_Oobega retirés`.
- Avertissement avant installation d'un `.ts4script` (code exécuté avec le jeu).
- Archive ZIP : arrêt à la taille annoncée, 1 Go maximum ; installation directe 500 Mo maximum.

## Limites
- Écrire dans le dossier Mods demande Chrome ou Edge sur ordinateur.
- Un `.ts4script` hostile ne peut pas être analysé par le site.
- Fermer le jeu avant de déplacer des fichiers.

## Critères de test
- `tests/store.test.mjs`, `tests/integrity.test.mjs`.
- `tests/mod-inventory.test.mjs` (PR #42), `tests/smoke.mjs` (import par collage, choix, dépôt).

## État
En place. Comparaison au catalogue : PR #42, en attente de fusion.
