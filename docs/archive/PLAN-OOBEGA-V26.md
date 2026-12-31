# Plan V26 : hero de Découvrir et onglets

## Constat (captures 1366, 1920, 390 px)
1. Colonne gauche du hero : grand vide entre les boutons et les rayons (`margin-top: auto`).
2. Changement d'onglet : le lien entier (texte compris) est morphé par la View Transition `navpill`.

## À faire
1. Remplacer les puces texte du hero par des tuiles avec une vraie image du catalogue par rayon
   (modèle « shop by category » type Zalando). Image entière, jamais recadrée. Tuiles remontées sous les boutons.
2. Une seule pastille qui glisse sous l'onglet actif, bord avant en premier (indicateur élastique,
   comme le TabLayout d'Android). Le texte ne bouge plus. `prefers-reduced-motion` respecté.

## Vérification
Captures bureau et mobile, tests, CI.
