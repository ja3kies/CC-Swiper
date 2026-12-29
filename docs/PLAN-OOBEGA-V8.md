# Plan V8 — Lisibilité par les moteurs et les robots IA (29/12/2026)

## Constat
- Les adresses `#/…` ne sont pas lues : un robot ne reçoit que la coquille.
- Les données brutes existent déjà (`assets/catalogue-*.ndjson`).
- `robots.txt` et `sitemap.xml` existent ; sur `ja3kies.github.io/CC-Swiper/`, `robots.txt` est ignoré (il n'est lu qu'à la racine du domaine).

## Faire
1. `scripts/build_seo.py` (bibliothèque standard) : pages HTML statiques `catalogue/` (liste des créateurs, une page par créateur avec ses CC et leurs liens), `sitemap.xml`, `llms.txt` (adresses brutes).
2. Liens vers `catalogue/` depuis `index.html` pour que les robots le trouvent.
3. Génération automatique : ajout à `scripts/sync.py`, déjà lancé à chaque push par `sync.yml`.

## Pas fait
- Pas de second format JSON (le NDJSON sert déjà).
- Inscription Search Console / Bing : demande le compte du propriétaire.

## Résultat
- `catalogue/` (139 pages), `sitemap.xml`, `llms.txt` générés ; lus sans JavaScript à 390 px.
- Régénérés par `sync.py` (hook et `sync.yml`).
- Reste au propriétaire : Search Console et Bing (balise de vérification), puis envoyer le sitemap.
