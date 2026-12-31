# Langues

## Problème
Parler la langue du visiteur sans traduire les noms propres.

## Comportement attendu
- Français et anglais annoncés et complets : langue du navigateur, choix manuel dans l'en-tête (`#langSelect`), `?lang=en`.
- Traduction au rendu depuis le dictionnaire français → anglais (`assets/js/core/i18n.js`).
- Titres et noms de CC jamais traduits ; `<html lang>` mis à jour ; nombres et dates dans la locale du navigateur.
- Décision du 31/12/2026 : fr et en seulement sont affichés ; les dictionnaires `es`, `ko`, `ru`, `zh` restent dans le dépôt, gelés.
- Le compteur d'audience note la langue affichée (`fr`, `en`, `es`, `ko`, `ru`, `zh`, sinon `autre`).

## Limites
- `confidentialite.html` et `signaler.html` restent en français.
- La détection navigateur et le sélecteur sont encore en 6 langues : chantier code à valider (langue par défaut fr/en). D'ici là, un visiteur es/ko/ru/zh voit l'interface non relue.
- Aucun relecteur natif pour es, ko, ru, zh.

## Critères de test
- `tests/i18n.test.mjs`.
- `scripts/test_build_seo.py` (pages `catalogue/` fr et en, `hreflang`).

## État
fr et en en place ; 4 dictionnaires gelés ; règle fr/en à appliquer dans le code.
