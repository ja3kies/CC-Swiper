# Plan V13 — Session réparation (30/12/2026)

## Trouvé
1. `index.html` préchargeait `assets/preview-index.ndjson` (489 Ko, 62 Ko gzip) alors que le site ne le lit plus. Le navigateur affichait un avertissement de console à chaque ouverture.
2. Catalogue : la fiche RIMINGS `767ad911c746ca` gardait une entité HTML échappée deux fois (`&amp;amp;`) dans son titre et son nom de fichier.
3. Page Confidentialité : le texte citait « Effacer toutes les données » ; le bouton de Connexions s’appelle « Effacer mes données ».
4. Boutique : l’aide du filtre « Tendance » promettait « une pièce par créateur » ; le filtre trie en fait toutes les pièces avec aperçu, une par créateur d’abord.
5. Workflow `Cache des aperçus` : si GitHub refuse de créer la PR, le travail devenait rouge. `Aperçus depuis Tumblr` avait déjà le repli.

## Sans défaut (vérifié)
- Tests (252 Node + 85 Python au 30/12/2026 ; 248 + 78 le 30/12 avant les tests ajoutés en V14), manifeste, catalogue, cache des aperçus, `check_live.py`.
- Onglets Découvrir, Boutique, Créateurs, fiche créateur, Coffre, Mes Mods, Connexions, Cabine : aucune erreur de page ni de console dans Chromium, sur la version en ligne.
- Favori, panier, fiche, création de collection, suggestions clavier, « Afficher d’autres pièces ».
- Liens locaux des 694 références des pages `catalogue/` et des 142 adresses du plan de site : aucun mort.

## Non traité (chantiers)
Créateurs inconnus, aperçus manquants, aperçus au doigt, domaine propre, Safari et Firefox.
