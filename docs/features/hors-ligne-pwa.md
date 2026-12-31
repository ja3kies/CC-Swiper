# Hors ligne (PWA)

## Problème
Ouvrir Oobega vite, même avec une mauvaise connexion, et garder une version à jour.

## Comportement attendu
- Service worker `sw.js` : « cache d'abord » pour les adresses versionnées (`?v=empreinte`) et les images d'aperçu au nom empreinté ; « réseau d'abord » pour le reste.
- Le service worker s'installe fichier par fichier ; un fichier absent ne bloque pas la mise à jour.
- Chaque changement de contenu change `CACHE = 'oobega-v…'` (fait par `scripts/sync.py`).
- Le nouveau service worker prend la main (`skipWaiting`), la page se recharge une fois, et cherche une mise à jour au retour sur l'onglet.
- Manifeste PWA : icônes 192 et 512, manifeste borné par `build_catalogue_manifest.py --check`.

## Limites
- Hors ligne, une adresse versionnée sans cache ne se replie pas sur une ancienne version.
- Le service worker ne met jamais en cache les réponses des plateformes.

## Critères de test
- `tests/sw.test.mjs`, `tests/site_audit.test.mjs`.
- `tests/smoke.mjs` : service worker installé.
- `tests/live.mjs` : cache en ligne égal au dépôt, aucun préchargement inutile.

## État
En place.
