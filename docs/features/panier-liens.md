# Panier et liens

## Problème
Préparer une liste de CC à télécharger ou à partager, sans compte.

## Comportement attendu
- Panier local dans le navigateur.
- Bouton « Télécharger » par pièce quand la fiche a un identifiant SFS (archive : le libellé dit ZIP ou RAR).
- Jusqu'à 3 pages par CC.
- Liste de liens à partager.
- Jetons chiffrables par mot de passe (PBKDF2, 600 000 tours, 8 caractères minimum).
- Sauvegarde et restauration avec la sauvegarde JSON.

## Limites
- Le panier reste sur l'appareil : pas de synchronisation entre appareils.
- Un jeton en clair reste lisible par une extension du navigateur.

## Critères de test
- `tests/v3.test.mjs`, `tests/store.test.mjs`.
- `tests/contrast.mjs` : contraste du panier en thème sombre.

## État
En place.
