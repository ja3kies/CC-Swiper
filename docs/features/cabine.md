# La cabine

## Problème
Composer une tenue complète (haut, bas, coiffure, bijoux…) à partir des CC du catalogue.

## Comportement attendu
- Tirage pièce par pièce ou au hasard ; type deviné d'après le nom.
- Filtres Tous / Femme / Homme / Enfant.
- Tenue mémorisée ; pièces gardées conservées entre deux tirages.
- Classement et maquillage corrigés (V10).

## Limites
- Le type est deviné : les erreurs restent possibles.
- Pas de refonte prévue sans décision produit.

## Critères de test
- `tests/cabine.test.mjs`.
- `tests/smoke.mjs` : ouverture de la cabine.

## État
En place.
