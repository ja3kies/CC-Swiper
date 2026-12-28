# What has been done

Note de reprise pour Oobega (CC Swiper), site statique de CC Sims 4.
Dernière mise à jour : 28 décembre 2026.

## Site

- GitHub Pages : https://ja3kies.github.io/CC-Swiper/
- Cloudflare Pages : https://oobega.pages.dev (mise en place à vérifier)
- Dépôt : https://github.com/ja3kies/CC-Swiper (branche `main`)

## État actuel

Oobega v2 est dans `main`, fusionnée avec le travail du 27 décembre.

- Gardé : les 244 aperçus de créateurs, le retrait de `ccsims.com`, les scripts, le catalogue corrigé.
- Gardé autrement : les nouveautés CurseForge sont dans Boutique > CurseForge (tri « Nouveautés » par défaut). La clé déjà saisie est reprise. Les résultats ne sont plus mis en cache (interdit par CurseForge).
- Remplacé par la v2 : l'interface du 27 décembre (`index.html`, `assets/app.js`, `assets/styles.css`, `sw.js`). Elle reste dans l'historique Git (commit `8361fd8`).

## v3 (28/12, branche `cc-vault`)

Voir `docs/PLAN-OOBEGA-V3.md`. Fait : panier, pages multiples par CC, cabine par type, images entières, avatars Tumblr, chiffrement des jetons, extension dans `extension/`, `_headers`.
Inspiration visuelle : VinUI (idées seulement, aucun code copié). Icônes de sites : Simple Icons (CC0).

## Fichiers importants

- `index.html`, `assets/styles.css` : page et design.
- `assets/app.js` et `assets/js/` : application (modules ES).
- `assets/catalogue-01..06.ndjson` : 5084 fiches.
- `assets/preview-index.ndjson` : aperçus vérifiés.
- `scripts/` : extraction, récolte et validation.

## Commandes utiles

```bash
node --test tests/*.test.mjs
python scripts/validate_catalogue.py
python scripts/test_extract_previews.py
python -m http.server 8000
```

## Limites connues

- 4840 CC sans aperçu.
- CurseForge, Raindrop et Nexus : appels réels non testés.
- Images des 244 aperçus non vérifiées à l'écran (sites bloqués dans l'environnement de test).
- Safari et Firefox non testés.

## Pour reprendre

Répondre en français simple. Lire ce fichier et `README.md`.
