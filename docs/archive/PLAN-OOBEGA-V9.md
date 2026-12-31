# Plan V9 — Onglet Créateurs, seconde passe (29/12/2026)

## Constat (relecture du code et des 137 créateurs)
- Données : les pages ajoutées à la main sont rangées sous l'orthographe exacte du nom ; si une source change la graphie, elles disparaissent de la page créateur.
- Données : 41 créateurs sans page, dont des noms douteux (MB, BR, WS, S, Y, as) et des variantes probables de « DogangJe / 大侠周 ». Pas de fusion devinée.
- Écran : page créateur sans recherche ni filtre de type (jusqu'à 231 pièces).
- Écran : « Tous les créateurs » oublie les filtres ; la recherche ignore les autres graphies ; une adresse sans https:// est refusée ; « clic droit » n'a pas de sens au doigt.

## Faire
1. `pagesOf(map, nom)` : retrouver les pages par nom normalisé, partout.
2. Page créateur : recherche + filtre de type.
3. Retour avec filtres conservés, recherche sur toutes les graphies, https:// ajouté tout seul, texte « clic droit ou appui long ».
4. Balise et fichier de vérification Google.
