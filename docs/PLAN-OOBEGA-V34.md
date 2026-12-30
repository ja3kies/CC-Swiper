# V34 : pluriels justes et chasse aux gros bugs

- Pluriels : règles Unicode CLDR via `Intl.PluralRules` (sans dépendance), mots vérifiés sur Wiktionary.
- Analyse du code (variables non déclarées, comme le plantage de la Boutique).
- Parcours de tous les écrans : erreurs, débordements, boutons qui couvrent les images.
- Ajouter au CI le contrôle qui aurait bloqué le plantage.

## Fait
- Doublons de traduction retirés (« Annuler » affichait « Undo » en anglais).
- Chiffres du hero accordés en russe (Wiktionary + règles CLDR).
- Cabine : cœur et panier hors de l’image.
- ESLint dans le CI (`eslint.config.mjs`).
