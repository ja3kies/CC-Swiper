# Plan V7 (29/12/2026)

## Demande
Refondre l'onglet Créateurs (bonnes idées mal réalisées) ; ajouter à la Boutique des filtres Femme, Homme, Enfant.

## 1. Créateurs : annuaire puis page par créateur
Idées reprises des demandes précédentes.
- Annuaire : recherche, tri (pièces, nom), filtre par site (Patreon, Tumblr, CurseForge, sans page), cartes avec photo entière (jamais rognée), nombre de pièces, logos des sites.
- Page `#/createurs?name=…` : grande photo, boutons vers ses pages, ajout d'un lien sur place, correction de la graphie, ses CC avec le filtre public et la pagination.
- Clic droit sur une carte : toujours la fenêtre d'ajout de lien. Le nom sur la fiche et à l'accueil mène à la page créateur.

## 2. Filtre public
- Déduit seulement de marques explicites du titre ou du fichier (`female`, `yf`, `_F`, `male`, `am`, `_M`, `child`, `toddler`, `cu`…). `unisex`, `au` : Femme et Homme.
- Pas de marque : la pièce n'est classée nulle part (le nombre est affiché). Rien n'est deviné.
- Pastilles « Tous, Femme, Homme, Enfant » au-dessus des résultats.

## Résultat
- Annuaire, page créateur, ajout et retrait de lien, clic droit, filtre public : vérifiés à 360 px et 1366 px (images remplacées par un motif), sans débordement ni erreur.
- Public déduit des seules marques explicites : Femme 351+, Homme 256, Enfant 103 ; environ 85 % des pièces Créer un Sim n'en portent aucune.
- Fusion avec les commits parallèles : accents abîmés dans styles.css et views.js réparés.
- Non vérifié : Safari, Firefox, vraies images, clavier seul.
