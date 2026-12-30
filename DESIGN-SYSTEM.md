# Oobega — système visuel

Source de vérité : les jetons en tête de `assets/styles.css`. Références : univers Sims 4 (losange, pastilles rondes, sans élément officiel EA), parcours façon Zalando, mascotte Oobega, DESIGN.md « Discord » de getdesign.md.

| Jeton | Valeur | Usage |
|---|---|---|
| ink | `#170B42` | texte, en-tête |
| paper | `#F8F9FC` | fond |
| cobalt (violet) | `#6324E6` | action, liens |
| teal | `#14c4bd` | soulignés, dégradés |
| gem | `#96FF00` | bouton principal, fond foncé ou texte foncé seulement |
| pink | `#e0338a` | favoris |
| live | `#0b7a5c` | installé |

Titres : Poppins 700. Texte : DM Sans. Boutons en pilule, fiches arrondies à 16 px. La loge de Découvrir utilise le rideau cobalt à motif losange, le joyau gem et des tirages photo blancs inclinés.

Thème sombre (`:root[data-theme='dark']`) : fond `#0D0924`, surfaces `#1A1439`, texte `#F2EFFF`, texte secondaire `#B8B2DA`, liens `#BBA6FF`, bouton principal `#6B3DE8` (texte blanc), vert gem `#B7FF2E` avec texte sombre. Les cartes colorées (`t0` à `t5`) ont leurs variantes sombres. Le bouton de l’en-tête suit le système par défaut et garde le choix manuel.

Mouvement : mascotte qui flotte, cœur qui éclate, fiche qui se soulève, losange qui tourne, tirage de la cabine, plumbob de l’émoticône d’erreur et boucle du chargement qui tournent sur eux-mêmes (`assets/brand/emotes/*-spin.svg`). Tout s’arrête avec « réduire les animations ».

Mouvement (V26) : quatre courbes partagées dans `assets/styles.css` (`--ease-out`, `--ease-in`, `--ease-spring`, `--ease-snap`), jamais de `linear`. En-tête : capsule, marque, liens puis outils entrent en cascade ; les menus s’ouvrent en ressort avec liens échelonnés et se ferment plus vite ; la bascule de thème croise les icônes lune/soleil ; la capsule s’efface après 140 px de descente et revient dès que l’on remonte (désactivé sur mobile, avec un menu ouvert, dans la recherche ou si les animations sont réduites). Loge Découvrir : repère, titre, texte, actions, puces, chiffres (comptés en JS) puis cartes entrent en cascade ; une fois posée, elle respire (losange, cadre des cartes au survol) ; le tirage suivant entre en .62 s et sort en .36 s.

Fiche d’un CC : une seule action principale pleine cobalt (52 px de haut, pleine largeur de la colonne), des groupes secondaires séparés par un filet et un titre court (règle des majuscules, comme les groupes de la colonne de rayons), les quatre états en losanges colorés, et « Du même créateur » en pleine largeur sous les deux colonnes.

## Typographie des textes courts (règle unique, FR et EN)

Tous les textes courts de l’interface prennent une majuscule au début de chaque mot, petits mots compris : titres, onglets, boutons, en-têtes de tableau, filtres, badges, menus, titres des étagères et de la table de Découvrir, libellés de champs. Exemples : « Mode Sombre », « Filtres Et Tri », « Ajouter Au Panier ».

- **Une seule règle CSS**, dans `assets/styles.css` (bloc « Règle typographique unique ») : `text-transform: capitalize` sur les éléments de texte court, puis la liste des exceptions. Les sources (HTML, JS, dictionnaire anglais) restent en casse de phrase ; l’affichage s’applique en français et en anglais.
- **Les phrases et paragraphes** (paragraphes, notes, aides, descriptions, légendes longues) gardent la casse normale d’une phrase.
- **Les titres de CC et les noms de créateurs ne changent jamais** : ils sont exclus de la règle (`.card-title`, `.poster-name`, `.poster-by`, `.card-meta`, `#detailTitle`, `#remoteTitle`, `.byline-creator`, `#makerHead h1`, `.creator-cell`, `.casting-card`, `.suggest`, `.batch-list`, `.loge-item`) ou marqués `data-keep-case` quand ils sont dynamiques (pseudo dans une pastille de filtre actif, nom de collection, titre saisi, question longue).
- **Un mot composé ou un nom propre s’écrit toujours pareil** (ex. « CC », « Sims 4 », « CurseForge ») : la règle ne change jamais les autres lettres, seulement la première de chaque mot.
- **Pour ajouter un texte court** : utiliser l’un des sélecteurs de la règle. Pour un contenu dynamique ou une phrase, ajouter l’élément aux exceptions ou poser `data-keep-case`.
