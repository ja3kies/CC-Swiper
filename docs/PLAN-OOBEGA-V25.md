# Plan Oobega V25 — Fiche CC : la pièce d’abord

Date : 30 décembre 2026. Suite de V24 (Boutique en rayons).

## Constat

- La fiche d’un CC empile tout dans une colonne : le bouton d’obtention a le même poids qu’un formulaire ou un lien, le formulaire « Lier cette page » se place sous le bouton de téléchargement, les états forment un tableau oui/non, et « Du même créateur » est serré à droite.
- Sur mobile, l’image prend presque tout le premier écran : le titre et le bouton arrivent tard.

## Changements

1. **Une action principale** : la première page d’obtention (ou le bouton coffre/Mods/installation) devient le bouton plein cobalt, large et haut (52 px). Les autres pages restent en contour.
2. **En-tête** : titre, créateur (lien), catégorie ; « Fiche non vérifiée » devient une pastille sous le créateur au lieu d’une note au milieu de la fiche.
3. **États en losanges** : les quatre états (Enregistré, Source connue, Téléchargé, Installé) tiennent sur une ligne avec leur losange coloré, comme sur les cartes. Les mots oui/non restent lisibles.
4. **Groupes secondaires** : Coffre, Collections, Fichiers, Mes notes, Pages et liens sont séparés par un filet et un titre court (règle des majuscules, même convention que les groupes de la Boutique). Dans « Pages et liens » : pages ajoutées, liens, formulaire d’ajout, suggestions.
5. **Pleine largeur** : « Du même créateur » passe sous les deux colonnes ; « Signaler cette fiche » et « Supprimer ce lien du coffre » forment un pied discret.
6. **Galerie collante** à gauche sur ordinateur, bornée au bloc en deux colonnes pour ne pas recouvrir « Du même créateur ».
7. **Anglais** : « Pages et liens » traduit. **Cache** : version du service worker incrémentée.
8. **Garde** : `tests/site_audit.test.mjs` vérifie la structure de la fiche et ses styles.

## Fichiers

- `assets/js/ui/detail.js`, `assets/styles.css`, `assets/js/core/i18n.js`, `assets/sw.js` (cache via `scripts/sync.py`).
- `tests/site_audit.test.mjs`, `docs/PRD.md`, `docs/superpowers/specs/2026-12-30-fiche-cc-design.md`, `DESIGN-SYSTEM.md`.

## Contrôles

- `node --test tests/*.test.mjs`, tests Python de `scripts/`, `build_seo.py --check`.
- Test de fumée (`tests/smoke.mjs`) dans la CI après poussée.
- Captures avant/après : ordinateur et mobile, clair et sombre, français et anglais.

## Hors périmètre

- Pages statiques `catalogue/` (liste par créateur), header, Boutique, autres fenêtres, déplacement de domaine, refonte des libellés existants.
