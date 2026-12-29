# Plan V5 (29/12/2026)

## Demande
Kit logo Oobega (d'après la planche fournie), intégration au site, audit de bugs : la page d'accueil affiche une erreur de manifeste ou charge sans fin.

## 1. Démarrage cassé (causes trouvées)
- `assets/js/ui/views.js` : `await` dans une fonction non `async` : le module ne se charge pas.
- `assets/catalogue-manifest.json` : taille et empreinte fausses depuis f79337f.
- La CI les signalait, mais n'empêche pas la publication. Ajouter un message visible quand l'application ne démarre pas.

## 2. Kit logo
- SVG redessinés d'après la planche : symbole, logo horizontal clair et sombre, favicon ; PNG 192, 512, masquable, Apple, image de partage.
- Palette : #170B42, #6324E6, #96FF00, #00E5FF, #F8F9FC.
- Intégrer : en-tête, favicon, manifeste, métadonnées, service worker.

## 3. Audit
Tests, parcours de chaque page au navigateur (mobile et bureau), relecture des commits de la nuit. Corriger les bugs prouvés.

## Résultat
- Démarrage réparé (f974e9b). Cause 2 bis : un message apparaît après 8 s si l'application ne démarre pas.
- Kit logo : `assets/brand/` (voir son README), produit par `scripts/build_brand.py`, intégré.
- Audit (360 et 1366 px) : pause de la vitrine non relue, `ndjson.js` absent du cache hors ligne, débordement de la Cabine à 360 px, `aria-pressed` vide. Corrigés.
- Non testé : Safari, Firefox, images et services externes (bloqués ici), dossier Mods réel.
