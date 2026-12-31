# Thème et apparence

## Problème
Lire le catalogue sans fatigue, de jour comme de nuit, sur ordinateur et téléphone.

## Comportement attendu
- Bouton lune/soleil dans l'en-tête (`#themeToggle`, `aria-pressed`).
- Thème du système par défaut (`prefers-color-scheme`), choix manuel gardé dans `localStorage` (`oobega.theme`).
- `assets/theme.js`, script bloquant dans `<head>` avant `styles.css` sur `index.html`, `confidentialite.html`, `signaler.html` : pas de flash.
- Palette sombre dans `:root[data-theme='dark']`. Couleur d'accent réglable dans Réglages (`data-accent`).
- Motion : quatre courbes partagées, aucun `linear`, tout s'arrête avec « réduire les animations ».

## Limites
- Contraste AA vérifié par `tests/contrast.mjs` ; l'état de ce test sur `main` reste à dater (règle des tests).

## Critères de test
- `tests/theme.test.mjs`, `tests/site_audit.test.mjs`.
- `tests/contrast.mjs`.

## État
En place ; contrôle de contraste à rejouer et dater.
