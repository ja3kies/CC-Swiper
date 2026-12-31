# Relais de pages

## Problème
Lire les métadonnées d'une page publique (titre, image, créateur) sans lecteur tiers.

## Comportement attendu
- `GET /api/meta?url=` sur le Worker Cloudflare (`https://oobega.ja3kies.workers.dev`).
- Plateformes connues et WordPress/Blogspot seulement ; redirections revérifiées, 5 sauts maximum.
- 100 demandes par minute et par adresse, délai global 9 s, lecture HTML bornée en octets, adresse 2 000 caractères maximum.
- Statuts : 400 adresse, 405 méthode, 429 avec `Retry-After`, 502 page illisible, 200 métadonnées.
- Journal : seulement l'hôte et la durée. En-tête `Server-Timing`.
- Origine : `https://ja3kies.github.io` ou l'origine du Worker.

## Limites
- Wix et Patreon répondent 403 aux serveurs.
- Le Worker se déploie seul sur poussée `main` (workflow `Relais Cloudflare`).

## Critères de test
- `tests/relay.test.mjs`.

## État
En place.
