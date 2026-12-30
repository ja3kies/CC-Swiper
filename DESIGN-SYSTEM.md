# Oobega — système visuel

## Psychologie des couleurs (appliquée à l'ensemble de l'interface)

Chaque couleur de la palette porte une signification psychologique précise. Cette signification guide l'usage de chaque couleur dans toute l'interface. Les jetons sémantiques (`--color-trust`, `--color-success`, etc.) expriment cette intention.

| Couleur | Jeton | Psychologie | Usage dans l'interface |
|---|---|---|---|
| Bleu-violet (cobalt) | `--color-trust` / `--color-info` | Confiance, stabilité, professionnalisme, information | Liens, actions principales, focus, champs actifs, information neutre |
| Vert (live) | `--color-success` | Réussite, complétion, croissance, « go » | État installé, confirmation, succès, validation |
| Jaune-ambre (sun) | `--color-warning` | Attention, prudence, énergie, mise en garde | Avertissements, sélection active, mise en avant |
| Rouge (danger) | `--color-danger` | Urgence, erreur, danger, arrêt | Actions destructives, erreurs, états critiques |
| Rose (pink) | `--color-affection` | Amour, affection, chaleur, lien social | Favoris, état pressé, engagement émotionnel |
| Violet (orchid) | `--color-creativity` | Créativité, premium, spécial, inspiration | État sauvegardé, contenu spécial, créatif |
| Vert vif (gem) | `--color-energy` | Énergie, motivation, action primaire, « go » | Bouton principal (CTA), navigation active, gemme |
| Sarcelle (teal) | `--color-calm` | Calme, équilibre, fraîcheur, sérénité | Accents doux, soulignements, dégradés calmes |

**Règles d'application :**
1. Une couleur n'est jamais utilisée pour un sens opposé à sa psychologie (pas de rouge pour un succès, pas de vert pour une erreur).
2. Les états d'un CC suivent une progression psychologique : sauvegardé (créativité) → source (confiance) → téléchargé (attention) → installé (succès).
3. Les toasts portent la couleur de leur type : succès (vert), avertissement (jaune), erreur (rouge), information (bleu).
4. Les actions destructives sont toujours rouges, jamais une autre couleur.
5. Le bouton principal (CTA) est toujours vert vif (énergie), jamais une autre couleur.
6. Les favoris sont toujours roses (affection), jamais une autre couleur.
7. En thème sombre, les couleurs s'adaptent mais gardent leur signification psychologique.

**Principe directeur :** la couleur communique le sens avant le texte. Chaque couleur a un rôle psychologique fixe et cohérent dans toute l'interface.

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

Thème sombre (`:root[data-theme='dark']`) : fond `#0D0924`, surfaces `#1A1439`, texte `#F2EFFF`, texte secondaire `#B8B2DA`, liens `#A98BFF`, bordures `#6A63A0`, bouton principal `#7246EE` (texte blanc, survol `#7850F0`), vert gem `#B7FF2E` avec texte sombre. Les cartes colorées (`t0` à `t5`) ont leurs variantes sombres. Le bouton de l’en-tête suit le système par défaut et garde le choix manuel. L’en-tête est une capsule en verre sombre (`rgba(13, 9, 36, .94)` à `rgba(42, 26, 120, .93)`), comme ses menus déroulants. Le contraste AA est vérifié par `node tests/contrast.mjs` (texte 4,5:1 ; icônes, bordures et anneaux de focus 3:1).

Mouvement : mascotte qui flotte, cœur qui éclate, fiche qui se soulève, losange qui tourne, tirage de la cabine, plumbob de l’émoticône d’erreur et boucle du chargement qui tournent sur eux-mêmes (`assets/brand/emotes/*-spin.svg`). Tout s’arrête avec « réduire les animations ».

Mouvement (V26) : quatre courbes partagées dans `assets/styles.css` (`--ease-out`, `--ease-in`, `--ease-spring`, `--ease-snap`), jamais de `linear`. En-tête : capsule, marque, liens puis outils entrent en cascade ; les menus s’ouvrent en ressort avec liens échelonnés et se ferment plus vite ; la bascule de thème croise les icônes lune/soleil ; la capsule s’efface après 140 px de descente et revient dès que l’on remonte (désactivé sur mobile, avec un menu ouvert, dans la recherche ou si les animations sont réduites). Loge Découvrir : repère, titre, texte, actions, puces, chiffres (comptés en JS) puis cartes entrent en cascade ; une fois posée, elle respire (losange, cadre des cartes au survol) ; le tirage suivant entre en .62 s et sort en .36 s.

Menu Boutique (V27b) : reprend les codes du prototype B. Panneau blanc (`var(--white)`, bord 16 px, ombre douce, min 248 px), liens encre avec flèche `→` qui avance au survol, fond `--paper` au survol, rayon actif en cobalt clair. Ouverture depuis le déclencheur : fondu + `translateY(-6px)` + `scale(.97)` en .28 s, liens échelonnés de .035 s (opacité + translation), fermeture plus rapide. En thème sombre, panneau indigo profond cohérent avec la capsule (mêmes liens clairs, actif gem). Sur mobile, le panneau s’ouvre au-dessus de la barre du bas.

Fiche d’un CC : une seule action principale pleine cobalt (52 px de haut, pleine largeur de la colonne), des groupes secondaires séparés par un filet et un titre court (règle des majuscules, comme les groupes de la colonne de rayons), les quatre états en losanges colorés, et « Du même créateur » en pleine largeur sous les deux colonnes. Le coffre vide le dit en une ligne (« Aucun fichier rangé ici pour ce CC. ») au lieu de laisser un vide.

Mouvement emprunté aux références validées (`transitions.dev`, `beui.dev`, `affectui`, `bencho.dev`), en CSS simple, sans React ni dépendance : pages catalogue en fondu croisé d’une page à l’autre (`@view-transition`), entrée en cascade des douze premiers éléments d’une liste, titre de CC qui se souligne du bord gauche, pastille d’onglet qui glisse sur la vignette active de la galerie, losanges d’état qui éclosent, boîte de la fiche qui s’ouvre en douceur. Tout obéit à « réduire les animations ».

Comparaison avec les composants de `transitions.dev` quand l’idée existe déjà chez nous : la boîte de la fiche se referme maintenant en 150 ms, échelle 0.96 (croix, fond, Échap), au lieu de disparaître net. La galerie garde sa pastille-pilule (largeur fixe, pas besoin de mesure JS) et reprend le « squelette qui s’efface et floute, contenu qui arrive net » (0,34 s). La secousse d’erreur reprend les quatre segments à courbe propre (6 px / 4 px) et ajoute la bordure rouge qui revient en 280 ms. Le toast reprend les deux horloges (ouverture 350 ms, fermeture 250 ms) avec flou et léger zoom. Le cœur des favoris reprend le petit rebond. Les ids de catalogue restent en entrée seule (pages statiques) ; le tiroir de chips ne s’applique pas aux collections (mêmes boutons, pas d’ajout ni de retrait de nœud).

Comparaison avec GradientDeck UI (V31) : le bouton « Voir … de plus » reprend le fondu de fin de grille de The Pudding (la dernière rangée s’efface dans le fond de la page, le bouton se pose sur le fondu). En thème sombre, un filet clair de 1 px borde les images des cartes et des étagères (OpenSea, Letterboxd). La recherche de l’en-tête reprend le bouton d’envoi rond et accentué de Shop dès qu’un texte est saisi, à la place du rappel « Ctrl K ». Gardés tels quels : capsule de verre (Feeld, Agentcard), pastilles de filtres à 44 px (OpenSea en fait 28 px), onglets soulignés, modales, bascule de thème à icônes, cœur des favoris.

## Typographie des textes courts (règle unique, FR et EN)

Tous les textes courts de l’interface prennent une majuscule au début de chaque mot, sauf les prépositions et les conjonctions de coordination, qui restent en minuscules ; le premier mot garde sa majuscule. Titres, onglets, boutons, en-têtes de tableau, filtres, badges, menus, titres des étagères et de la table de Découvrir, libellés de champs. Exemples : « Mode Sombre », « Filtres et Tri », « Ajouter au Panier », « Télécharger sur Seoul-Soul.Com », « Voir 48 de Plus ».

- **Une seule règle, en JavaScript** : `titleCase` dans `assets/js/core/i18n.js`. Elle s’applique à chaque texte court au rendu et à chaque changement du DOM (même guetteur que la traduction anglaise), dans les deux langues. Le CSS ne sait pas sauter de mots : l’ancienne règle `text-transform: capitalize` est retirée. Les listes `TITLE_SEL` (éléments concernés) et `KEEP_SEL` (exceptions) remplacent les sélecteurs CSS. Le découpage des mots ne change pas : le tiret et le point séparent les mots, l’apostrophe non (« l’application » → « L’application », « peut-être » → « Peut-Être »).
- **Petits mots en minuscules** (sauf en premier mot) : prépositions du français (à, de, en, sur, sous, dans, par, pour, avec, sans, chez, vers, entre, contre, avant, après, depuis, pendant, durant, selon, malgré, parmi, sauf, hors, jusque, dès, via, outre) et leurs contractions (au, aux, du, des, d’, jusqu’), conjonctions de coordination (et, ou, mais, donc, or, ni, car), puis les prépositions et conjonctions anglaises (of, in, on, to, for, with, from, and, or, but…). Les articles (le, la, les, un, une, the, a…) gardent leur majuscule.
- **Pages statiques** : les pages `catalogue/` ne chargent que `theme.js` ; `scripts/build_seo.py` (`title_case`) applique la même règle à la génération. `confidentialite.html` et `signaler.html` portent leur casse écrite à la main.
- **Les phrases et paragraphes** (paragraphes, notes, aides, descriptions, légendes longues) gardent la casse normale d’une phrase.
- **Les titres de CC et les noms de créateurs ne changent jamais** : ils sont exclus de la règle (`.card-title`, `.poster-name`, `.poster-by`, `.card-meta`, `#detailTitle`, `#remoteTitle`, `.byline-creator`, `#makerHead h1`, `.creator-cell`, `.casting-card`, `.suggest`, `.batch-list`, `.loge-item`) ou marqués `data-keep-case` quand ils sont dynamiques (pseudo dans une pastille de filtre actif, nom de collection, titre saisi, question longue).
- **Un mot composé ou un nom propre s’écrit toujours pareil** (ex. « CC », « Sims 4 », « CurseForge ») : la règle ne change jamais les autres lettres, seulement la première de chaque mot.
- **Pour ajouter un texte court** : utiliser l’un des sélecteurs de `TITLE_SEL` (dans `assets/js/core/i18n.js`). Pour un contenu dynamique ou une phrase, ajouter l’élément à `KEEP_SEL` ou poser `data-keep-case`.


## Références d’interface validées (à consulter avant tout nouveau design)

Jan a validé ces bibliothèques comme références de mouvement et de style. Le site reste en JavaScript simple : on reprend les idées, les rythmes et les styles, jamais le code React.

- **Transitions.dev — https://transitions.dev/library.html** : transitions prêtes à copier (menu qui s’ouvre depuis son déclencheur, pastille d’onglet qui glisse, squelette qui se fond dans le contenu, nombre qui roule, secousse d’erreur).
- **beui.dev — https://beui.dev/** : composants animés gratuits, règles de mouvement, respect de « réduire les animations ».
- **Bencho — https://bencho.dev/blocks** : blocs interactifs gratuits (carrousel au glissement, carte qui s’incline, accordéon d’images).
- **Affect UI — https://www.affectui.com/components** : dropdown-menu, segmented-control, hover-card, badge, skeleton, kbd.
- **HorizonX — https://horizonx.so/explore** : catalogues de kits animés.
- **Motion Sites — https://www.motionsites.ai/templates/all** : catalogues de templates animés.
- **GradientDeck UI — https://ui.gradientdeck.com/** : 1 295 fichiers `DESIGN.md` de vrais sites (couleurs, typographie, espacements, composants, règles). Pas de code d’animation : on y lit des façons de faire, comme le bouton « voir plus » posé sur un fondu de fin de grille (The Pudding), le filet clair de 1 px autour des images sur fond sombre (OpenSea, Letterboxd) ou le bouton d’envoi rond et accentué d’un champ de recherche (Shop).

Règles communes à garder : une seule idée de mouvement par élément, entrée en 2 ou 3 propriétés ensemble, sortie plus rapide que l’entrée, échelonnement court (30 à 60 ms), courbes non linéaires, et arrêt complet avec `prefers-reduced-motion: reduce`. Les menus s’ouvrent depuis leur déclencheur (origine en haut, près du bouton).
