# Mon coffre

## Problème
Retrouver ce que l'on a repéré, rangé, annoté ou copié, sans compte ni serveur.

## Comportement attendu
- Favoris, liens, collections, notes, copies de fichiers.
- Fichiers copiés dans le coffre : 200 Mo maximum, bouton « Télécharger ».
- La sauvegarde JSON ne contient pas les fichiers du coffre.
- Suppression des faux doublons « Sans titre », adresses sans `https://` acceptées, titres de secours lisibles.
- Tout reste dans IndexedDB du navigateur.

## Limites
- 200 Mo de fichiers maximum dans le coffre.
- Effacer les données du navigateur efface le coffre.
- La sauvegarde JSON ne sauvegarde pas les fichiers.

## Critères de test
- `tests/store.test.mjs`, `tests/v3.test.mjs`.
- `tests/contrast.mjs` : coffre en thème sombre.

## État
En place.
