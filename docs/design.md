# Design et accessibilité

Ce guide rassemble les règles durables de conception de l’interface. Les spécifications et plans datés dans `docs/superpowers/specs/` et `docs/PLAN-OOBEGA-*.md` décrivent des travaux particuliers ; ils ne remplacent pas ces règles.

## Typographie et libellés

- Les libellés courts utilisent une majuscule à chaque mot : « Ajouter au Panier ». Les textes explicatifs et phrases utilisent une casse normale. Les noms propres et noms de CC gardent leur graphie d’origine.
- Futura est la police requise pour les éléments de marque. Le CSS actuel définit Poppins pour les titres et DM Sans pour le texte ; ne pas substituer Futura aux polices d’interface. **Pourquoi :** la typographie de marque doit rester distincte des polices d’interface.
- Le kit de marque documente actuellement Poppins Bold et aucun fichier Futura n’est déclaré dans le dépôt. Vérifier la disponibilité de la police avant de la charger ; ne pas ajouter un fichier de police absent comme si le dépôt le fournissait.
- Garder les libellés explicites, les champs avec un vrai label et les paragraphes longs alignés à gauche.

## Icônes

- Utiliser les icônes outline Tabler, grille 24 px et trait 2 px, depuis le sprite local `#i-*` dans `index.html`. Le chargement d’un CDN n’est pas requis.
- Garder `class="icon"` et `aria-hidden="true"` pour les icônes décoratives ; fournir un nom accessible quand une icône porte seule une action.
- Les marques tierces peuvent garder un symbole de marque dédié lorsqu’il n’existe pas d’icône Tabler adaptée. La licence des sources locales est dans `assets/icons/LICENSE-tabler.md`.

## Couleurs, thèmes et focus

- Les jetons CSS dans `assets/styles.css` sont la source de vérité des couleurs. Ajouter des couleurs via les jetons et vérifier les états clair et sombre.
- Le thème sombre vise WCAG AA : texte ≥ 4,5:1 ; icônes, bordures et indicateurs de focus ≥ 3:1. Vérifier avec `node tests/contrast.mjs` (Playwright et Chromium requis).
- Le focus clavier doit rester visible. Ne pas utiliser la couleur comme seul moyen d’indiquer un état.
- Respecter `prefers-reduced-motion: reduce` pour les animations et transitions.

## Composants et revue

- Réutiliser les styles et composants en place avant d’en ajouter ; éviter les variantes visuelles sans besoin identifié.
- Prévoir les états utiles (chargement, vide, erreur, succès, désactivé) et des cibles tactiles lisibles.
- Vérifier les tailles d’écran et les contrastes touchés par un changement. Le contrôle automatisé de contraste complète une vérification de parcours, il ne la remplace pas.
