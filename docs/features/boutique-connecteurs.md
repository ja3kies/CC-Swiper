# Boutique et connecteurs

## Problème
Chercher aussi les CC sur les plateformes où ils sont publiés, sans quitter Oobega pour autant.

## Comportement attendu
- Onglet Catalogue : le catalogue filtré.
- Onglet CurseForge : recherche avec la clé personnelle du joueur, tri « Nouveautés » par défaut, résultats non mis en cache.
- Onglet Nexus Mods : recherche seule.
- Onglet The Sims Resource : liens seulement, pas de lecture de catalogue.
- Liens externes ouverts dans un nouvel onglet, jamais de téléchargement automatique.

## Limites
- Appels réels à CurseForge et Nexus non testés.
- Les conditions de CurseForge demandent un accord avant un produit public.
- Aucun nouveau connecteur sans décision produit.

## Critères de test
- `tests/core.test.mjs` (parcours de liens), `tests/links-scheme.test.mjs`.
- `tests/smoke.mjs` : onglets de la Boutique.

## État
En place ; appels réels non vérifiés.
