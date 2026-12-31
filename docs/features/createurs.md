# Créateurs

## Problème
Retrouver les pages d'un créateur et tous ses CC, même quand le créateur a été deviné ou orthographié autrement.

## Comportement attendu
- Annuaire : recherche, filtre par site, tri, « Dans ton jeu », 48 créateurs par page.
- Une page par créateur : ses CC, ses pages, liens ajoutés à la main.
- « Ajouter un lien » : clic droit ou appui long sur ordinateur ; sur mobile : ouvrir la fiche → « Modifier la fiche » → « Ajouter sa page ».
- Les CC sans page héritent du lien du créateur : recherche du titre sur Tumblr, profil ailleurs. Ce n'est pas présenté comme la page du CC.
- Un nom lu sur une page publique remplace le nom du catalogue seulement s'il est plus complet et sans caractère spécial.

## Limites
- Profils vérifiés partiels (54 sur 139 au 30/12/2026).
- Les aperçus au survol ne servent pas sur écran tactile.
- Ajout de page au doigt : chemin long (point ouvert).

## Critères de test
- `tests/creator-links.test.mjs`, `tests/creator-pages.test.mjs`.
- `tests/smoke.mjs` : annuaire des créateurs.

## État
En place.
