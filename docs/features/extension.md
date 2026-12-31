# Extension « Garder dans Oobega »

## Problème
Ajouter un CC ou un lot de liens pendant que l'on parcourt Patreon, Tumblr, Pinterest ou un blog.

## Comportement attendu
- L'extension lit la page demandée quand on clique dans son panneau : titre, description, image, créateur, page, photo.
- Elle envoie le résultat au site pour préremplir le formulaire ; rien n'est ajouté sans confirmation.
- Lot de liens depuis une page de liste ; les faux clics sont ignorés.
- Elle ne télécharge rien.

## Limites
- Le panneau n'a pas été essayé sur les vrais sites.
- L'adresse du site est dans `extension/content.js` (`APP`).

## Critères de test
- `tests/links-scheme.test.mjs`, `tests/metadata.test.mjs`.
- Pas de test navigateur réel dans la CI.

## État
En place, à recharger dans le navigateur après changement d'adresse.
