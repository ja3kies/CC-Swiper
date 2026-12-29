# Version mobile — points à reprendre

Décision du 29/12/2026 : la version ordinateur passe d’abord. Ce fichier garde les points mobiles rencontrés pendant ce travail, pour ne pas les perdre.

## Découvrir — refonte desktop (29/12/2026)

Points mobiles vus pendant la refonte de l'onglet Découvrir, à reprendre après la version desktop :

- Le pied de page n'a pas encore été retravaillé pour mobile (grille et liens à vérifier).
- Le titre de la loge « Habille tes Sims. On range le reste. » doit être relu sur petits écrans après les changements desktop.
- La section « Tendance » remplace « En images » : vérifier le défilement horizontal et la lisibilité des cartes.
- Les raccourcis par envie défilent horizontalement ; vérifier qu'on voit bien qu'il y a d'autres puces.
- La barre de navigation fixe en bas peut masquer le bas de la section « Créateurs à découvrir ».

## Points ouverts

1. **Ajouter une page de créateur au doigt.**
   Le clic droit n’existe pas sur téléphone. Le seul chemin est : ouvrir la fiche → « Modifier la fiche » → fenêtre → « Ajouter sa page ».
   Beaucoup de vignettes affichent « Aucune page connue ».
   Idée : un bouton « Ajouter une page » visible sur la fiche (ou sur la vignette), sans clic droit.
   La note de l’annuaire dit maintenant « Sur ordinateur, le clic droit ouvre l’ajout rapide d’un lien. » À simplifier quand un ajout tactile existera.

2. **Aperçus des CC invisibles sur téléphone.**
   Les aperçus s’affichent au survol ou au focus clavier. Sur un écran tactile, il n’y a pas de survol : la règle `@media (hover: none)` masque l’aperçu.
   Idée : montrer l’aperçu dans la fiche, ou accepter qu’il reste réservé à l’ordinateur.

3. **Aperçus chargés pour rien sur mobile.**
   Depuis le 29/12/2026, les images d’aperçu ne se chargent plus qu’au premier survol ou focus. Sur téléphone, aucun chargement ne devrait donc avoir lieu. À confirmer sur un vrai appareil : la règle `@media (hover: none)` n’a pas pu être testée (le navigateur de test avait une souris).

## Vérifié sans défaut (29/12/2026, 390 px)

- Annuaire : deux colonnes alignées, pas de débordement horizontal.
- Fiche créateur : « Ses CC » avant « Ses pages », formulaire ajouté replié, boutons de la fiche sur plusieurs lignes sans casser la mise en page.
- « Modifier la fiche » et « Corriger la graphie du nom » sont accessibles au doigt (pas de clic droit nécessaire).

## Non vérifié sur mobile

- La nouvelle recherche et le tri dans « Ses CC » d’une fiche.
- Le filtre « Dans ton jeu » de l’annuaire.
- Le formulaire « Corriger la graphie du nom » dans la fenêtre créateur, sur petit écran.
- Clavier seul, lecteur d’écran, Safari, Firefox, vraies images.
