# Connexions et sauvegarde

## Problème
Importer ses favoris existants, sauvegarder ses données locales et pouvoir tout effacer.

## Comportement attendu
- Raindrop : import des pins ; jeton de test fourni par le joueur.
- CurseForge : clé personnelle.
- Vignettes du jeu.
- Sauvegarde JSON : exporter puis restaurer (sans les fichiers du coffre).
- « Effacer mes données » : efface le stockage local et les caches du site.
- Langue et thème réglables dans Réglages ; couleur d'accent disponible.

## Limites
- Appel réel Raindrop non testé.
- La sauvegarde ne sauvegarde pas les fichiers du coffre.
- Les jetons restent dans le navigateur, lisibles par une extension.

## Critères de test
- `tests/store.test.mjs`, `tests/core.test.mjs`.
- `tests/relay.test.mjs` (métadonnées lues via le relais).
- `tests/smoke.mjs` : page Connexions.

## État
En place ; appels réels non vérifiés.
