# Plan V30 : mode sombre (bureau et mobile)

Constat : onglet actif illisible (blanc sur vert) au bureau, rectangle parasite derrière la vitrine,
bordures très claires, puces choisies éblouissantes, couleurs sombres écrites en dur à plusieurs endroits.

Méthode éprouvée (Material 3, Radix Colors) : une échelle de surfaces par élévation, peu saturée.
`--paper` (fond) < `--white` (surface) < `--raised` (élevé) ; `--line` discret ; `--field-line` 3:1 pour les champs.
Les règles sombres n'utilisent plus que ces jetons. Les images restent entières, juste un peu atténuées.
Vérification : captures de chaque écran et mesure du contraste des textes (4,5:1).

## Correctif CI
- Contrôle `tests/contrast.mjs` : contours à 3:1 (`--line`), séparateurs décoratifs sur `--hair`, survol onglet actif et menu Réglages corrigés.
- Lancer `node tests/contrast.mjs` avant tout changement du thème sombre.
