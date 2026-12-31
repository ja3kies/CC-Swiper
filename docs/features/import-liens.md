# Import de liens

## Problème
Ajouter un CC ou une page de créateur à partir de son adresse, sans tout recopier à la main.

## Comportement attendu
- « Ajouter un lien » lit la page : titre, créateur, page du créateur, photo, image, description.
- Lecteurs : relais Oobega en premier, puis AllOrigins, CodeTabs, Microlink si `RELAY` est vide. Seule l'adresse de la page est transmise.
- Champs visibles et modifiables ; ce que l'utilisateur a écrit n'est jamais écrasé. Les valeurs automatiques s'effacent si l'adresse change.
- Ajout de plusieurs liens : jusqu'à 24 adresses, 3 en parallèle, puis liste à cases pour confirmer.
- Le catalogue local complète créateur, catégorie, description et image quand la page est connue.

## Limites
- L'import dépend du relais pour les hôtes qui répondent 403 (Patreon, Wix).
- Une page illisible laisse les champs vides.

## Critères de test
- `tests/metadata.test.mjs`, `tests/relay.test.mjs`, `tests/core.test.mjs`.

## État
En place.
