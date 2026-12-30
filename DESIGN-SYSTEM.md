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

Thème sombre (`:root[data-theme='dark']`) : fond `#0D0924`, surfaces `#1A1439`, texte `#F2EFFF`, texte secondaire `#B8B2DA`, liens `#A98BFF`, bordures `#6A63A0`, bouton principal `#7246EE` (texte blanc, survol `#7850F0`), vert gem `#B7FF2E` avec texte sombre. Les cartes colorées (`t0` à `t5`) ont leurs variantes sombres. Le bouton de l’en-tête suit le système par défaut et garde le choix manuel. L’en-tête est une capsule en verre sombre (`rgba(13, 9, 36, .94)` à `rgba(42, 26, 120, .93)`). Le contraste AA est vérifié par `node tests/contrast.mjs` (texte 4,5:1 ; icônes, bordures et anneaux de focus 3:1).

Mouvement : mascotte qui flotte, cœur qui éclate, fiche qui se soulève, losange qui tourne, tirage de la cabine, plumbob de l’émoticône d’erreur et boucle du chargement qui tournent sur eux-mêmes (`assets/brand/emotes/*-spin.svg`). Tout s’arrête avec « réduire les animations ».
