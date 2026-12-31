# Recherche et filtres

## Problème
Trouver une pièce par son nom, son créateur, son rayon ou son type, même avec une faute de frappe.

## Comportement attendu
- Recherche par mots, synonymes FR/EN, pluriels simples, faute de frappe rattrapée quand rien ne sort. Mots collés coupés (« ElviraDress »).
- Filtres : rayon, sous-rayon, type de pièce, créateur, public (Femme, Homme, Enfant), état, « avec une image », « Tendance ». Tri.
- Boutique : filtres à gauche en trois groupes, pastilles des filtres actifs, « Tout effacer », bandeau de contexte.
- Sur mobile, les filtres sont dans un panneau replié (contrôle « Affiner »).
- Le champ de recherche de l'en-tête suit la recherche active de la page.

## Limites
- La portée de recherche `#searchScope` a été retirée (V35).
- Pas d'index de recherche local pour les fiches sans page statique (voir PR #41, non fusionnée).

## Critères de test
- `tests/core.test.mjs` (requêtes, synonymes, pluriels), `tests/metadata.test.mjs`.
- `tests/smoke.mjs` : recherche, focus, contexte de rayon, filtres actifs.
- `tests/discover.test.mjs`.

## État
En place.
