# CC Swiper — référentiel de conception de l’interface

## Priorité P0 — Principes fondamentaux de conception

Les principes ci-dessous constituent le cadre de référence de toute conception, refonte ou évolution de CC Swiper. Ils doivent guider l’architecture de l’information, la structure des écrans, la conception des composants, les interactions et les parcours utilisateurs.

Ces principes doivent se traduire par des décisions de conception observables. Ils ne doivent pas être simplement mentionnés dans les comptes rendus. Tout arbitrage significatif doit être justifié, et toute contradiction avec un principe doit être évaluée au regard du contexte fonctionnel. Leur application ne doit jamais introduire de complexité ni d’ornementation sans bénéfice utilisateur démontrable.

### 1. Effet esthétique-utilisabilité (Aesthetic-usability effect)

Une interface visuellement soignée est généralement perçue comme plus simple à utiliser et plus fiable. La qualité esthétique doit renforcer la lisibilité, la confiance et l’efficacité d’utilisation.

**Application à CC Swiper :**
- Soigner la typographie, les espacements, l'alignement, les proportions, les icônes et la cohérence des composants.
- Donner aux cartes de CC, filtres, aperçus et actions une finition cohérente et intentionnelle.
- Ne jamais sacrifier la lisibilité, l'accessibilité ou la clarté fonctionnelle à un effet esthétique.
- Éviter les décorations gratuites, les effets de mode et les composants qui semblent cliquables sans l'être.

### 2. Loi de proximité (Law of proximity)

La proximité spatiale conduit l’utilisateur à associer des éléments entre eux. Les espacements doivent donc rendre explicites les relations fonctionnelles et la hiérarchie de l’information.

**Application à CC Swiper :**
- Rapprocher chaque libellé de son champ, chaque filtre de sa valeur et chaque action de l'élément qu'elle concerne.
- Séparer visuellement les groupes distincts : informations du CC, créateur, catégories, compatibilité et actions.
- Utiliser des espacements cohérents pour montrer les relations ; ne pas compenser une mauvaise organisation avec des séparateurs partout.

### 3. Effet Von Restorff (Von Restorff effect)

Un élément qui se distingue nettement de son environnement est davantage remarqué et mémorisé.

**Application à CC Swiper :**
- Réserver l'accent visuel aux éléments qui méritent réellement l'attention : action principale, état important, alerte ou information décisive.
- Faire ressortir un CC sélectionné, un filtre actif ou une action prioritaire sans mettre tous les éléments en concurrence.
- Ne pas multiplier les couleurs vives, badges, contours ou boutons accentués : si tout ressort, rien ne ressort.

### 4. Effet Zeigarnik (Zeigarnik effect)

Les tâches interrompues restent plus facilement présentes à l’esprit. L’interface peut faciliter leur reprise en conservant le contexte et en rendant leur état d’avancement explicite.

**Application à CC Swiper :**
- Préserver, lorsque c'est pertinent, l'état d'une recherche, les filtres choisis, la sélection de CC ou une opération interrompue.
- Montrer clairement la progression et ce qu'il reste à faire lors d'une installation, d'un téléchargement, d'un import ou d'une organisation.
- Proposer une reprise explicite plutôt que faire recommencer inutilement l'utilisateur.
- Ne pas créer artificiellement des tâches inachevées, des compteurs anxiogènes ou des notifications insistantes.

### 5. Loi de Tesler / loi de conservation de la complexité (Tesler's law)

Toute application possède une complexité intrinsèque. On ne peut pas toujours la supprimer, mais on peut décider si elle doit être supportée par le système ou imposée à l'utilisateur.

**Application à CC Swiper :**
- Automatiser les opérations répétitives et les décisions prévisibles lorsque c'est sûr.
- Prendre en charge les détails techniques des fichiers, métadonnées, chemins, doublons et opérations de bibliothèque autant que possible.
- Ne demander à l'utilisateur que les choix nécessitant réellement son jugement.
- Ne pas masquer une complexité qui doit rester contrôlable : rendre les options avancées accessibles au bon moment.

### 6. Loi de Prägnanz (Law of Prägnanz)

La perception humaine tend à organiser les formes et les structures selon les configurations les plus simples, stables et ordonnées.

**Application à CC Swiper :**
- Préférer des structures visuelles simples, des formes reconnaissables et des regroupements faciles à comprendre.
- Réduire les variations inutiles de cartes, de boutons, de navigation et de présentation des métadonnées.
- Utiliser une grille et des règles d'alignement constantes pour rendre le catalogue immédiatement lisible.
- Simplifier sans effacer les distinctions utiles entre types de CC ou états.

### 7. Effet de position sérielle (Serial position effect)

Les premiers et les derniers éléments d’une séquence sont généralement mieux mémorisés que ceux situés au milieu.

**Application à CC Swiper :**
- Placer les contenus et actions les plus importants au début ou à la fin d'une liste lorsque l'ordre le permet.
- Dans une navigation, donner une place évidente aux destinations principales et aux actions de fin de parcours.
- Pour les longues listes, ajouter recherche, filtres, catégories ou repères afin que les éléments du milieu ne deviennent pas difficiles à retrouver.
- Ne pas modifier arbitrairement l'ordre de résultats lorsque la pertinence, la date ou le tri choisi par l'utilisateur doit primer.

### 8. Divulgation progressive (Progressive disclosure)

Présenter d'abord les informations et actions essentielles, puis révéler les options secondaires ou avancées lorsque l'utilisateur en a besoin.

**Application à CC Swiper :**
- Sur une carte de CC, montrer d'abord l'aperçu, le nom et les informations déterminantes ; placer les métadonnées secondaires et actions avancées dans une vue détaillée ou un menu contextuel.
- Garder les filtres courants accessibles et regrouper les réglages rares dans une zone secondaire.
- Éviter les écrans surchargés de paramètres, d'actions et de texte.
- Ne pas cacher une information essentielle, un état critique ou une action nécessaire derrière plusieurs niveaux.

### 9. Loi de la région commune (Law of common region)

Les éléments placés dans une même zone délimitée sont perçus comme appartenant à un groupe.

**Application à CC Swiper :**
- Regrouper visuellement les informations d'un même CC, les contrôles d'un filtre ou les options d'une même opération.
- Utiliser cartes, panneaux ou surfaces communes quand elles clarifient réellement les relations.
- Veiller à ce que les limites d'un conteneur correspondent à un groupe logique.
- Éviter d'imbriquer des cartes et panneaux sans nécessité : trop de boîtes rendent la hiérarchie confuse.

### 10. Effet de gradient d'objectif (Goal-gradient effect)

La motivation tend à augmenter à mesure que l'utilisateur se rapproche d'un objectif identifiable.

**Application à CC Swiper :**
- Pour les parcours multi-étapes, montrer la progression, l'étape actuelle et les étapes restantes.
- Donner un retour clair après chaque action réussie : CC ajouté, fichier importé, téléchargement terminé ou sélection appliquée.
- Découper les opérations longues en étapes compréhensibles avec un résultat visible.
- Ne pas afficher de progression fictive ni promettre une durée ou un résultat non vérifié.

### 11. Loi de similarité (Law of similarity)

Les éléments qui se ressemblent visuellement sont perçus comme ayant une fonction ou une nature similaire.

**Application à CC Swiper :**
- Employer les mêmes conventions visuelles pour les mêmes types d'actions, états et objets.
- Garder les boutons d'action, filtres, badges de statut et cartes cohérents dans toute l'application.
- Différencier clairement les actions destructives, les actions principales et les actions secondaires.
- Ne pas donner le même style à deux contrôles qui ont des effets très différents.

### 12. Reconnaissance plutôt que mémorisation (Recognition over recall)

La reconnaissance d’une option présentée à l’écran demande moins d’effort que le rappel de son nom, de son emplacement ou de son fonctionnement.

**Application à CC Swiper :**
- Montrer des aperçus, noms, miniatures, catégories et états reconnaissables plutôt que demander à l'utilisateur de mémoriser des identifiants.
- Fournir des suggestions, historiques récents et valeurs existantes lorsque cela facilite une recherche ou une sélection.
- Utiliser des libellés explicites et des icônes familières ; ne pas dépendre uniquement de la mémoire ou d'icônes ambiguës.
- Rendre les choix disponibles au moment où ils sont utiles.

### 13. Principe de Pareto (Pareto principle)

Une petite partie des fonctionnalités ou des causes peut représenter une grande partie de l'usage ou des résultats.

**Application à CC Swiper :**
- Identifier les tâches les plus fréquentes et optimiser en priorité la découverte, la recherche, le filtrage, la consultation et la gestion des CC.
- Donner un accès direct aux actions récurrentes sans encombrer l'interface avec toutes les possibilités.
- Prioriser les problèmes qui affectent le plus d'utilisateurs ou bloquent les parcours essentiels.
- Ne pas prendre le ratio 80/20 comme une mesure universelle : le vérifier avec les usages et les données disponibles.

### 14. Rasoir d'Occam (Occam's razor)

Lorsque plusieurs solutions répondent au besoin avec un niveau de qualité équivalent, privilégier celle qui repose sur le moins d’hypothèses et de complexité superflue.

**Application à CC Swiper :**
- Choisir le parcours, composant et modèle d'interaction les plus simples qui satisfont réellement le besoin.
- Éviter les étapes, options, dépendances, abstractions et variantes sans bénéfice utilisateur démontrable.
- Préférer une solution cohérente et maintenable à une accumulation de fonctionnalités.
- Ne pas confondre simplicité et sous-fonctionnalité : ne supprimer ni contrôles nécessaires, ni retours d'état, ni possibilités de récupération.

### 15. Loi de Parkinson (Parkinson's law)

Une tâche tend à mobiliser tout le temps et tout l’espace qui lui sont accordés.

**Application à CC Swiper :**
- Limiter les formulaires, panneaux, dialogues et parcours à ce qui est nécessaire à la tâche.
- Éviter qu'une action simple exige une configuration ou une confirmation disproportionnée.
- Donner des valeurs par défaut raisonnables et permettre les opérations rapides.
- Ne pas étendre une interface avec des champs ou étapes simplement parce que l'espace est disponible.

### 16. Principe de connexion uniforme (Uniform connectedness)

Les éléments reliés par un même trait, fond ou autre marque visuelle sont perçus comme appartenant au même ensemble, même s'ils sont éloignés.

**Application à CC Swiper :**
- Utiliser lignes de progression, connecteurs, surfaces communes ou indicateurs cohérents pour montrer les relations et l'ordre des étapes.
- Dans les opérations séquentielles, relier visuellement les étapes qui appartiennent au même parcours.
- Pour les statuts de téléchargement ou de traitement, rendre la continuité et les dépendances compréhensibles.
- Ne pas relier visuellement des éléments indépendants ni utiliser des traits décoratifs qui suggèrent une relation inexistante.

### 17. Paradoxe de l'utilisateur actif (Paradox of the active user)

Les utilisateurs expérimentés ou pressés ignorent souvent les instructions et veulent commencer immédiatement. Une expérience ne doit pas dépendre d'un tutoriel obligatoire.

**Application à CC Swiper :**
- Permettre d'effectuer directement les tâches évidentes sans imposer une visite guidée.
- Rendre les actions principales visibles et compréhensibles dès le premier usage.
- Fournir une aide contextuelle, facultative et accessible au moment du besoin.
- Prévoir des garde-fous et une récupération claire pour les actions risquées, même si l'utilisateur ignore l'aide.
- Ne pas bloquer l'accès au produit derrière un onboarding long.

### 18. Charge cognitive (Cognitive load)

La mémoire de travail étant limitée, chaque choix, information, étape ou élément visuel supplémentaire augmente la charge cognitive.

**Application à CC Swiper :**
- Réduire les décisions simultanées et présenter les informations selon leur importance.
- Employer des libellés courts et précis, des regroupements logiques et des motifs d'interaction familiers.
- Éviter les doublons, les filtres redondants, les notifications superflues et les écrans denses.
- Préserver la visibilité du contexte : l'utilisateur doit comprendre sur quel CC, quelle catégorie ou quelle opération il agit.
- Ne pas simplifier au point de rendre les actions opaques ou de supprimer les informations nécessaires à une décision.

### 19. Effet de défaut (Default effect)

Les utilisateurs tendent à conserver l'option présélectionnée. Les valeurs par défaut ont donc un impact réel et doivent être choisies avec soin.

**Application à CC Swiper :**
- Choisir des paramètres par défaut sûrs, utiles et adaptés au cas le plus courant.
- Préserver les préférences de l'utilisateur lorsqu'elles sont connues et toujours valides.
- Rendre les choix présélectionnés visibles, compréhensibles et modifiables.
- Ne jamais présélectionner silencieusement une option coûteuse, destructive, intrusive ou difficile à annuler.
- Vérifier que les valeurs par défaut ne biaisent pas involontairement les résultats ou les actions.

### 20. Règle du pic et de la fin (Peak-end rule)

L’évaluation globale d’une expérience est fortement influencée par ses moments les plus marquants et par la qualité de sa conclusion.

**Application à CC Swiper :**
- Soigner les moments clés : première découverte d'un CC, aperçu, ajout à la bibliothèque, téléchargement, import et confirmation de réussite.
- Terminer les opérations avec un résultat clair et une prochaine action pertinente, sans imposer une étape supplémentaire.
- Gérer les erreurs avec des explications utiles et un chemin de récupération, plutôt qu'un simple message d'échec.
- Éviter les interruptions, attentes opaques et confirmations trompeuses qui dégradent les moments décisifs.
- Ne pas masquer les problèmes intermédiaires sous une animation finale séduisante.

## Exigences transversales de conception et de mise en œuvre

1. **Valeur utilisateur :** appliquer ces principes afin d’améliorer la compréhension, l’efficacité, la fiabilité et le confort d’utilisation. Ne pas les appliquer dans le seul but de suivre une tendance esthétique.
2. **Application contextuelle :** en cas de tension entre plusieurs principes, arbitrer en fonction du besoin fonctionnel, de la sécurité, de l’accessibilité et de la cohérence du parcours. Documenter les compromis importants.
3. **Sobriété fonctionnelle :** toute carte, section, étape, animation, option ou notification ajoutée doit répondre à un besoin identifié et apporter un bénéfice vérifiable.
4. **Cohérence systémique :** vérifier l’application des décisions de conception sur l’ensemble des écrans et composants concernés afin d’éviter les incohérences.
5. **Couverture des états :** prévoir, selon le contexte, les états initial, chargement, vide, sélectionné, réussite, erreur, désactivé et interaction.
6. **Validation en conditions réelles :** vérifier le rendu et le comportement sur les formats d’écran et dans les scénarios d’usage concernés. La réussite de la compilation ne constitue pas une validation de la qualité de l’expérience utilisateur.
7. **Traçabilité des décisions :** pour toute refonte significative, relier les choix structurants aux principes pertinents et expliciter les compromis nécessaires. Éviter les justifications artificielles ou la citation systématique de principes sans lien direct avec le travail réalisé.

**Principe directeur :** rendre les actions essentielles immédiatement compréhensibles, réduire les efforts inutiles, accompagner l’utilisateur sans le contraindre et préserver son contrôle sur les opérations.


## Priorité P0 — Règles de typographie, de couleur et de finition visuelle

Les 20 recommandations ci-dessous sont issues de la transcription fournie. La légende de la vidéo attribue 12 conseils aux publications de Dan Liu (« 10 practical tips for improving your text layout » et « 10 practical tips for choosing colors ») et 8 aux principes d’Emil Kowalski publiés sur aiforui.dev. La source ne permettant pas d’identifier l’auteur de chaque conseil individuellement, aucune attribution plus précise ne doit être ajoutée.

Ces recommandations complètent les principes fondamentaux présentés précédemment. Leur application doit être vérifiée dans les écrans, composants, états et parcours de CC Swiper. Les proportions indiquées constituent des repères de conception et non des contraintes absolues ; leur pertinence doit être évaluée au regard du rendu, de la lisibilité et de l’accessibilité.

### Typographie et lisibilité

1. **Aligner les longs paragraphes à gauche.** Ne pas centrer les paragraphes longs : l'alignement à gauche facilite le retour à la ligne suivante et la lecture. Réserver le centrage aux contenus courts qui s'y prêtent.
2. **Dimensionner le texte des boutons proportionnellement.** À titre indicatif, la hauteur apparente du texte peut correspondre à environ la moitié de la hauteur du bouton. Ajuster selon la police, la densité, la taille tactile et la plateforme ; ne jamais réduire la lisibilité.
3. **Garder le texte courant en graisse normale.** Utiliser principalement une graisse régulière pour le texte courant. Réserver les graisses plus fortes aux titres, emphases et informations prioritaires afin de préserver une hiérarchie typographique perceptible.
4. **Donner aux titres une interligne plus serrée que celle du texte courant.** Les titres peuvent avoir une interligne plus compacte ; le texte courant doit conserver assez d'espace pour être lu confortablement.
5. **Utiliser la casse phrase (sentence case) pour les libellés.** Sur les fonds colorés en particulier, préférer « Ajouter à la bibliothèque » à une capitalisation de chaque mot (« Ajouter À La Bibliothèque »). Garder une convention cohérente dans toute l'application.
6. **Aligner les textes de tailles différentes sur leur ligne de base.** Dans un même groupe typographique, aligner les chiffres, unités, libellés ou éléments de tailles différentes sur la ligne de base plutôt que de les centrer verticalement.
7. **Placer les libellés au-dessus des champs.** Ne pas utiliser un placeholder comme seul label : il disparaît à la saisie. Le champ doit garder un libellé visible au-dessus de lui, avec le placeholder réservé à un exemple ou une indication complémentaire.
8. **Aligner les chiffres par leurs chiffres significatifs.** Dans les colonnes et valeurs empilées (prix, tailles, compteurs, totaux), utiliser un alignement numérique cohérent afin que les chiffres se comparent facilement. Pour les nombres de même nature, privilégier l'alignement à droite ou tabulaire lorsque cela convient.
9. **Utiliser une unité d'espacement liée à la petite taille de texte.** La transcription indique : « Space it by the smaller text height » (0:52), sans identifier précisément les éléments concernés. Cette recommandation ne doit donc pas être généralisée. Lorsqu’un même groupe associe plusieurs tailles de texte, un espacement référencé à la hauteur du plus petit texte peut être évalué, puis validé visuellement.

### Couleurs et profondeur

10. **Éviter le gris parfaitement neutre lorsqu'il paraît terne.** Un gris légèrement teinté, par exemple vers le bleu, peut mieux s'intégrer à une interface froide. Choisir la teinte selon la palette réelle de CC Swiper et vérifier le contraste.
11. **Teinter le texte plutôt que d'utiliser systématiquement le noir pur.** Employer des couleurs de texte légèrement teintées et adaptées au thème, tout en maintenant un contraste suffisant. Ne pas remplacer le noir par une teinte faible qui nuit à la lecture.
12. **Conserver la même famille de teinte dans les nuances d'une couleur.** Faire varier principalement la luminosité et, si nécessaire, la saturation sans laisser chaque nuance dériver vers une autre teinte. Les palettes doivent rester cohérentes entre états et composants.
13. **Construire les ombres avec plusieurs couches subtiles.** Éviter une ombre unique, forte et artificielle. Combiner si utile plusieurs ombres discrètes avec des flous et opacités différents ; préférer l'absence d'ombre à un effet excessif.
14. **Atténuer les couleurs de marque dans les tableaux.** Les couleurs de marque ne doivent pas dominer les données tabulaires. Les utiliser avec retenue pour les accents ou états utiles, et préserver la hiérarchie des lignes, colonnes et valeurs.

### Espacement, actions et hiérarchie

15. **Éloigner les actions destructives des actions de validation.** Garder « Supprimer » physiquement et visuellement à distance de « Enregistrer » ou d'une action positive afin de réduire les erreurs de manipulation. Une confirmation reste nécessaire lorsque le risque le justifie.
16. **Prévoir davantage de marges internes horizontal et supérieur.** Ne pas compresser le contenu contre les bords : donner une marge latérale et supérieure confortable, puis harmoniser les espacements avec la grille globale. Vérifier les petits écrans pour éviter de gaspiller l'espace utile.
17. **En mode sombre, donner plus d'espace au-dessus d'un titre qu'en dessous.** Utiliser une séparation supérieure plus généreuse pour distinguer le titre du contenu précédent, tout en le gardant visuellement lié au contenu qui suit. Ajuster selon la hiérarchie et le contexte, sans appliquer un ratio arbitraire.
18. **Rendre les boutons explicites.** Ne pas utiliser des libellés génériques comme « Submit » ou « Valider » lorsqu'une action plus précise est possible. Nommer le résultat réel : « Ajouter à ma bibliothèque », « Enregistrer les filtres », « Importer les fichiers », etc.
19. **Donner un appel à l’action utile aux états vides des pages d'accueil ou de destination.** Un état vide doit expliquer brièvement pourquoi il n'y a aucun contenu et proposer une prochaine action pertinente (rechercher, importer, ajouter, réinitialiser). Ne pas ajouter de appel à l’action artificiel si aucune action utile n'existe.
20. **Rendre le appel à l’action principal nettement visible.** Le conseil source recommande de le rendre « way bigger than what feels normal ». Pour CC Swiper, interpréter cela comme une présence visuelle et une zone tactile suffisamment généreuses pour l'action principale, pas comme un bouton démesuré. Respecter la hiérarchie, les tailles tactiles accessibles et l'équilibre de l'écran.

### Protocole de vérification

- Contrôler les dimensions typographiques, la hauteur des boutons, les interlignes, les alignements sur la ligne de base, les marges internes et les espacements sur les appareils et formats d’écran ciblés.
- Vérifier les contrastes en modes clair et sombre, notamment pour les textes secondaires, textes indicatifs, surfaces teintées et états désactivés.
- Tester la disposition des actions destructives et de validation dans les parcours fonctionnels réels, et non uniquement dans des maquettes isolées.
- Contrôler les tableaux, colonnes numériques, formulaires, cartes de CC, états vides et appel à l’action dans leur contexte réel.
- Ne pas appliquer les recommandations de couleur ou d'espacement au détriment de l'accessibilité, de la cohérence du design system ou de la densité utile.
- Lorsqu’une recommandation est ambiguë ou dépend du contexte, expliciter l’interprétation retenue. Ne pas lui attribuer une précision que la source ne fournit pas.


---

# Addendum — Product craft, anti-vibecoding and preview intelligence (2026)

This addendum extends the existing interface rules. It does not replace the principles above or the current Oobega design system.

Reference index: [docs/OOBEGA-RESEARCH-REFERENCES.md](docs/OOBEGA-RESEARCH-REFERENCES.md).

## P0 — Distinctive product design, not generic generated UI

1. **Design for Oobega's actual job.** Oobega is a visual Sims 4 CC discovery catalogue with local collection intelligence. The catalogue, creator provenance and previews are the product. Do not turn the home screen into a generic analytics dashboard or a clone of a desktop file manager.
2. **No decorative UI without a job.** Every badge, stat, card, border, gradient, glow, illustration and animation must clarify identity, hierarchy, state, navigation or action. Remove anything that does none of these.
3. **Reject AI-slop patterns.** Avoid generic SaaS grids, rows of meaningless metric cards, glass panels, random sparkles, neon glow, gradient on every control, arbitrary blobs, emoji-as-icons, oversized empty hero sections and collections of identical rounded cards. A visual flourish must be intentional and specific to Oobega.
4. **One signature detail is stronger than many generic effects.** Use the approved Oobega identity, expressive but disciplined typography, the turquoise/pink/lime system and creator imagery. Do not invent a second mascot, redraw the logo or substitute the former gem icon.
5. **Content-first composition.** Reduce the distance between page entry and useful CC results. The catalogue should not be pushed below the fold by an oversized hero or onboarding section after setup is complete.
6. **Create hierarchy through size, position, contrast and spacing before adding more containers.** Avoid nested cards and panels that merely box everything.
7. **Competitor research is evidence, not a template.** Extract the user problem, capability and interaction principle from a reference, then design an original Oobega solution. Never copy logos, screenshots, proprietary code or distinctive layouts.

## P0 — Design system integrity

8. **Use semantic design tokens.** Colors, text roles, surfaces, borders, focus, spacing, radius, elevation and motion must come from named tokens. Do not introduce local one-off hex values for new components.
9. **Respect the Oobega palette roles.** Turquoise owns primary actions and focus; strong pink is selective expressive emphasis; lime is a small signature accent; deep ink carries information; light neutral/mint surfaces support content. Do not use bright turquoise, bright pink or lime as small text on white when contrast fails.
10. **Keep one icon language.** Use free Hugeicons Stroke Rounded icons on their 24px grid, with consistent sizes and stroke treatment. No emoji, Unicode glyphs or mixed icon libraries as production UI. Vendor only used SVGs locally, preserve the required MIT copyright notice and do not load an icon CDN at runtime.
11. **Icons must have accessible names or be decorative.** Use aria-label/title for icon-only actions; mark redundant icons aria-hidden. Never make an icon the only explanation for an unfamiliar action.
12. **Do not add a framework just to use an icon library.** The current application is vanilla HTML/CSS/JS. Prefer checked-in SVG assets or inline SVG markup.
13. **Keep typography purposeful.** Use a limited hierarchy, readable line lengths, deliberate weights and consistent baseline alignment. Do not style every label in uppercase or tiny tracked text.
14. **Use whitespace as structure, not waste.** Apply the existing spacing rhythm consistently. Group related controls; separate unrelated workflows. Preserve a high information-to-noise ratio on catalogue screens.
15. **Motion is functional.** Transitions should clarify state and hierarchy, remain brief and respect prefers-reduced-motion. No looping decorative animation or motion that delays interaction.

## P0 — Accessibility and interaction quality

16. **Meet WCAG 2.2 AA for normal text.** Verify contrast rather than judging by eye. Aim for 4.5:1 for normal text and 3:1 for large text and meaningful non-text UI boundaries.
17. **Never encode status by color alone.** Confirmed, lead, unknown, installed, missing and error states need visible text and/or a meaningful icon in addition to color.
18. **Visible keyboard focus is mandatory.** Test Tab, Shift+Tab, Enter, Space and Escape. Focus must not disappear behind custom styling or be lost when dialogs open/close.
19. **Prefer native semantic HTML.** Buttons should be buttons, links should navigate, labels must be associated with fields, and custom controls must meet their expected keyboard and ARIA behavior.
20. **Use adequate hit areas.** Follow WCAG 2.2 target-size guidance and favor comfortable touch targets on mobile; do not shrink icon-only buttons to fit a desktop layout.
21. **Feedback must be honest and immediate.** Show progress only when measured, success only after success, and precise errors with a recovery action. Do not use fake percentages, fake scan counts or vague “something went wrong” messages.
22. **Every asynchronous surface needs states.** Design loading, empty, error, offline, stale, permission-denied and partial-result states where relevant.
23. **Preserve user control.** Filters must be removable/resettable; dialogs must close predictably; destructive actions must be separated from safe actions and require proportionate confirmation.
24. **Do not lose work.** Notes, search state, filters and local operations should survive interruptions where feasible. Explain when an operation cannot be resumed.

## P1 — CC catalogue and imagery

25. **Previews are first-class content.** The image, item title, creator and category should form a scannable card. Do not treat previews as decorative wallpaper.
26. **Preserve image integrity.** Keep a predictable media frame, preserve useful aspect ratio, avoid cropping the item-defining region, and provide a neutral fallback. Do not upscale tiny source images as if they were high quality.
27. **Do not invent a preview.** Never use a creator avatar, website logo, ad banner or unrelated recommendation as an item's image. If no item-specific image is verified, show an unresolved/missing preview state.
28. **Expose provenance.** A public image must keep its source page URL and creator/source attribution when available. Clearly distinguish local extracted thumbnails from public creator-page imagery.
29. **Respect rights and source policies.** Do not bypass login, paywalls, anti-bot controls or access restrictions. Respect site terms and robots guidance. Do not rehost third-party art without permission or a suitable licence.
30. **No arbitrary client-side scraping.** GitHub Pages is static and browser fetches are constrained by CORS. Use an allowlisted, rate-limited build-time enrichment process for public creator pages; the frontend should consume a validated static index.
31. **Store image confidence and extraction provenance.** The metadata model must record the item ID, source page, resolved image URL, domain, extraction method, alt/title, credit, confidence, review status, checked timestamp and failure state.
32. **Treat OpenGraph as a candidate, not proof.** og:image may be a logo, profile image or site banner. Match page title, creator and image context to the item; ambiguous results go to manual review.
33. **Use a bounded pilot before bulk enrichment.** Test a representative sample across domains, measure candidate quality and failure causes, then scale only after evidence supports the adapter.
34. **Do not let image enrichment alter the user's private data.** Public preview metadata belongs in public catalogue/build assets; personal cache thumbnails and local matches stay inside the browser's existing IndexedDB model.

## P1 — Engineering and agent execution

35. **Read the project instructions first.** Follow AGENTS.md, CLAUDE.md, RULES.md, DESIGN-SYSTEM.md and relevant SKILL.md files; deeper scoped instructions take precedence where applicable.
36. **Use one lead agent.** At most two subagents may be used for independent read-only research or review. Never spawn multiple agents to edit the same files or run redundant full-repository analyses.
37. **Read narrowly.** Search file names and symbols, inspect targeted ranges and use concise summaries. Do not load all 5,084 catalogue entries or dump the entire application into context when a schema sample or targeted grep is enough.
38. **Do not repeat broad research already documented.** Start with the research references file; perform only targeted searches for genuinely unresolved or changed facts.
39. **Make incremental, reviewable changes.** Separate UI work, preview-pipeline work and data migrations into coherent commits. Avoid simultaneous unrelated rewrites.
40. **Protect the existing data model.** Keep IndexedDB database name cc-vault-local and preserve favorites, notes, thumbnails, local scan matches and backup/restore. Do not modify local personal files or upload them.
41. **No speculative dependencies.** Use native platform capabilities where practical. Add a dependency only when a specific need, maintenance status, licence, bundle impact and alternative have been evaluated.
42. **Validate each layer.** Run catalogue validation, JavaScript syntax checks, relevant unit/integration tests, and browser checks at representative desktop/mobile widths. Inspect console/network errors and keyboard operation.
43. **Report actual evidence.** Distinguish tests run from manual inspection and assumptions. Do not claim browser validation, source extraction success or deployment success without observing it.
44. **Do not merge or publish without authorization.** Work in a task branch, create a reviewable PR, keep it draft until the user approves, and never force-push or overwrite another person's changes.

## P1 — Image pipeline acceptance criteria

45. A pilot must demonstrate a source-page extraction on more than one supported domain, with source attribution, meaningful alt text and a stable fallback.
46. The extractor must skip duplicate page URLs, cache prior results, bound network concurrency and retry only transient errors.
47. A failed parse, blocked page or inaccessible image must never break catalogue rendering.
48. An ambiguous image candidate must remain unverified; do not silently attach it to the wrong CC.
49. Tests must cover missing og:image, a page-logo og:image, multiple product images, lazy-loaded srcset, redirect, 404, non-image response, timeouts, duplicate URL and malformed source URL.
50. The enrichment workflow must be manual/scheduled or incremental, not a full scrape on every CSS/HTML change.

---

# Addendum — Secure engineering, threat model & anti-vibecoding controls (2026)

This section is mandatory for every code change, including small UI changes, generated code, scripts, GitHub Actions and data-enrichment jobs. Security is a design constraint, not a final polish step.

## P0 — Security before implementation

1. **Threat-model every new trust boundary.** Before implementation, identify assets, actors, entry points, trust boundaries, attacker-controlled inputs, sensitive data, expected abuse cases and the impact of failure. Keep the threat model proportional but explicit.
2. **Treat all external content as hostile input.** Creator pages, API responses, preview URLs, filenames, package metadata, JSON imports, image metadata and catalogue records can be malformed or malicious. Never trust a field because it came from a known website or a generated dataset.
3. **Never execute Mods or uploaded content.** Oobega may inspect data as bytes, but must never execute .package/.ts4script content, embedded code, scripts, shell fragments or files selected by an untrusted source.
4. **No secrets in the frontend or repository.** API keys, OAuth tokens, signing keys and credentials belong only in the minimum required GitHub Actions secret or protected environment. Never put them in HTML, JavaScript, catalogue files, commits, logs, test fixtures or screenshots. Assume every value shipped to GitHub Pages is public.
5. **Least privilege by default.** GitHub Actions workflows should declare the smallest possible permissions. Separate read-only validation from publishing. Give write/deploy permissions only to the job that needs them, and only for the required environment and duration.
6. **Do not expose secrets to untrusted pull-request code.** Never use `pull_request_target` to check out and execute code from a contributor branch with write permissions or secrets. Do not deploy previews from untrusted forks with production credentials.
7. **Pin third-party GitHub Actions to a verified full commit SHA.** Do not rely on mutable major-version tags for privileged workflows. Review action ownership, repository, release history, permissions and transitive dependencies before adoption.
8. **Keep the dependency surface small.** Prefer the standard library and platform primitives where practical. For every added dependency, review maintenance, ownership, licence, install scripts, transitive tree, known vulnerabilities and bundle/build impact. Pin versions and keep lockfiles reproducible.
9. **No hidden telemetry.** Do not add analytics, fingerprinting, remote error reporting or background uploads. Public catalogue enrichment must not transmit local Mods paths, local thumbnails, favorites, notes, backups or personal library metadata.
10. **Fail closed on security uncertainty.** If a source is unauthorized, blocked, malformed, ambiguous or outside the documented allowlist, skip it and record a safe reason. Never downgrade to a less secure method automatically.

## P0 — Network, URL and crawler security

11. **Use an exact hostname allowlist.** Do not accept arbitrary hosts or broad substring checks such as `hostname.includes("tumblr.com")`. Match exact hostnames or carefully validated subdomains with a dot-boundary. Keep page hosts and image/CDN hosts in separate lists.
12. **Require HTTPS.** Reject HTTP, protocol-relative URLs, non-web schemes, URL credentials, malformed ports, control characters, encoded control characters and unexpected URL forms. Reject `javascript:`, `data:`, `file:`, `blob:`, `ftp:` and custom schemes in external-source fields.
13. **Defend against SSRF and DNS rebinding.** Resolve hosts and reject loopback, private, link-local, multicast, unspecified, reserved and IPv4-mapped IPv6 addresses. Revalidate every redirect target. Where a server-side runner performs requests, pin the resolved address for the connection or use an egress layer that prevents private-network access; a preflight DNS check followed by a fresh unpinned lookup is not sufficient protection.
14. **Block redirects to unapproved destinations.** Limit redirect hops, reject loops, revalidate scheme/hostname/IP on every hop and never follow a redirect from an approved public host to localhost, a private IP, cloud metadata endpoint or a non-approved domain.
15. **Do not fetch arbitrary image URLs on behalf of users.** The extractor may only inspect page URLs from validated catalogue records and approved source adapters. Image URLs extracted from a page must independently pass scheme/host checks before being emitted.
16. **Bound every network operation.** Set connect/read timeouts, maximum response bytes, maximum page count, total run budget, bounded concurrency, per-host delays and bounded retries. Honor `Retry-After`; back off on 429/5xx and stop on repeated blocking. Never retry a 403, robots denial or policy refusal as if it were transient.
17. **Use an honest, identifiable User-Agent.** Identify Oobega and provide a project/contact URL where practical. Do not impersonate a browser, rotate identities, use residential proxies, conceal location or attempt to evade rate limits.
18. **Respect robots.txt and terms independently.** Robots permission is not legal permission; a path not disallowed is not proof that scraping is authorized. Review the current terms, API agreement, creator licence and privacy implications before enabling an adapter.
19. **Never bypass access controls.** Do not evade login, OAuth, paywalls, CAPTCHA, anti-bot pages, signed URL expiry, geographic restrictions, rate limits, DRM or other technical controls. A 403/429 is a stop signal, not a challenge.
20. **Do not use public CORS proxies or proxy chains.** They can expose URLs/data, undermine source identity and create SSRF/privacy risks. Use official APIs or a controlled, documented build-time request path.
21. **Never parse or execute remote HTML as application markup.** Parse only bounded text and explicitly selected metadata. Do not insert creator HTML, SVG, CSS, scripts or iframe code into the Oobega DOM.
22. **Validate response type and size.** Reject unexpected content types, oversized bodies, invalid character encodings, malformed JSON, suspicious compression ratios and pages that exceed parsing limits. A server claiming `image/*` is not sufficient proof that the content is a safe image.
23. **Use separate, documented page and media policies.** A permitted page URL does not imply that every embedded CDN URL is permitted. Preserve the source page and creator attribution; do not hotlink or rehost an image where terms or licensing do not allow it.

## P0 — Browser, DOM and content security

24. **Do not build HTML from untrusted strings.** Prefer `textContent`, safe DOM construction and fixed templates. If rich text is essential, use a maintained sanitizer with a narrow allowlist and tests. HTML escaping alone must not be bypassed later by a second rendering path.
25. **Never use eval-like execution.** No `eval`, `new Function`, string-based timers, dynamic script injection or interpreting imported catalogue/backup fields as code.
26. **Use safe external-link behavior.** External links opened in a new tab must use `rel="noopener noreferrer"`; display a clear source-domain label and avoid misleading link text. Validate URLs before assigning them to `href` or `src`.
27. **Adopt a restrictive Content Security Policy where hosting allows it.** Prefer self-hosted scripts, styles and icons; prohibit `unsafe-eval`; avoid broad wildcards; explicitly document any required remote image origins. If GitHub Pages headers are unavailable, use a carefully tested meta CSP as a partial control and document its limits.
28. **Avoid unsafe SVG ingestion.** Do not inline arbitrary third-party SVG. Use raster images or sanitized, locally controlled assets; never treat an SVG from an untrusted URL as trusted markup.
29. **Protect against resource exhaustion.** Bound search input length, parsing depth, regex complexity, JSON import sizes, image dimensions, archive expansion, worker duration and DOM nodes. Avoid catastrophic-backtracking regular expressions.
30. **Keep browser storage data scoped and validated.** Validate imported backup schemas and record ownership/identity before writes. Do not trust an imported `itemId`, filename, thumbnail ID or status. Use transactional writes and recoverable migrations.
31. **Preserve user data with migrations and rollback.** Do not rename or recreate `cc-vault-local` casually. Every IndexedDB schema change requires a migration plan, compatibility test, backup/restore test and recovery path. Never clear stores as a shortcut.
32. **Treat local file names and paths as untrusted.** Normalize and constrain paths to an explicitly selected root. Prevent traversal, symlink escape, drive/UNC path surprises and shell injection. Never concatenate file names into shell commands.
33. **Protect archive and binary parsers.** If archives or package resources are inspected, cap entry count, nesting, file size, decompressed size and processing time. Reject path traversal and symlink entries. Parse read-only and fail safely on corrupt/truncated data.
34. **Do not leak local paths or content in diagnostics.** Redact usernames, absolute Mods paths, file contents, creator access tokens and personal metadata from console logs, CI output, reports and screenshots.

## P0 — Source-specific authorization matrix

35. **Tumblr: official API only, never page scraping.** Tumblr's developer agreement explicitly prohibits downloading and parsing whole Tumblr pages to build app features beyond the API. Any Tumblr integration must use an approved official API/oEmbed route and registered credentials; never crawl `*.tumblr.com` HTML. The current published defaults are 1,000 calls/hour and 5,000/day per consumer key. API content must retain posting-blog/source attribution, reflect notified changes/removals/visibility changes within 24 hours, and must not be stored or cached for more than 3 days. Until the refresh/deletion lifecycle and credentials exist, keep this adapter disabled.
36. **Patreon: no scraping or indexing without prior permission.** Patreon’s Security Policy expressly prohibits crawling, scraping or indexing Patreon information unless Patreon has first approved the use. Treat Patreon links as link-out only unless written permission and an authorized integration are secured.
37. **The Sims Resource: no automated data mining by default.** Its Terms prohibit data mining, robots and similar data-gathering/extraction methods. Do not crawl TSR for metadata or images unless a separate written authorization or explicitly approved API/license supersedes that restriction.
38. **CurseForge: no unofficial scraping or cached API mirror.** Use only an integration explicitly permitted for Oobega's use case. Review current third-party API terms before requesting/storing data: terms surfaced during research restrict saving/caching API data and building competing services. A 403 must never trigger a proxy, browser impersonation or alternate scraping path.
39. **SimFileShare: use as a creator-provided file host, not as a catalogue.** Its FAQ says users cannot browse a directory of all uploaded files. Follow the creator's direct link; do not invent a site-wide discovery crawler.
40. **Mod The Sims and other creator sites: verify before enabling.** If current site-level terms, robots policy, API documentation and relevant creator terms have not been reviewed, allow only a human-facing link-out. Do not assume a public page grants automated extraction rights.
41. **CC Sims, SEOULSOUL and every additional host: explicit per-domain review.** Each adapter needs a dated record of the reviewed terms/robots policy, permitted route, rate limit, allowed fields, media policy and contact/attribution obligations. A previously successful HTTP request or a 200 response is not evidence of permission.

## P0 — Build, CI and release security

42. **Separate validation, enrichment and deployment.** Validation must be read-only. Enrichment must run with bounded network access and no production deploy permissions. Deployment receives only the validated static artifact and the minimum Pages permission it needs.
43. **Do not run untrusted data-generation code with deployment secrets.** Never expose repository secrets to workflows triggered by untrusted forks, issue comments or arbitrary pull-request code.
44. **Validate generated artifacts before publication.** Check schema, URL allowlists, record counts, duplicate IDs, attribution, image hosts, file sizes and expected diffs. Publish atomically; do not leave a partially written manifest.
45. **Keep provenance and audit output.** Record source URL, host, adapter/parser version, extraction method, checked time, decision, confidence and a safe failure code. Do not store full HTML or unnecessary personal data.
46. **Make enrichment idempotent and incremental.** A rerun over the same source must not duplicate records, alter unrelated catalogue entries or trigger an unbounded crawl. Keep a dry-run and bounded `--limit` mode.
47. **Use a rollback path.** Preserve the last known-good preview index and deployment artifact. A failed enrichment must not replace a working catalogue with an empty/partial index.
48. **Run security tests, not only happy-path tests.** Include malformed URLs, userinfo, encoded hosts, DNS/private IP, redirect chains, redirect to private IP, oversized bodies, invalid content types, malformed JSON-LD, hostile HTML strings, path traversal, archive bombs, import schema mismatch, stale/partial manifests and 403/429 handling.
49. **Keep CI output non-sensitive.** Use synthetic fixtures; never attach private Mods folders, local thumbnails, backups or real user paths to CI artifacts.
50. **Document residual risk.** A passing test suite does not prove a system secure. State the threat classes covered, tests executed, unresolved risks and any source integration intentionally disabled.

## P0 — Anti-vibecoding: failure modes and required countermeasures

51. **Do not confuse a convincing UI with a working feature.** Every visible control must have a real, tested behavior, state transition and error path. Remove dead buttons, fake integrations and decorative settings.
52. **Do not accept happy-path-only implementations.** Test empty data, malformed input, slow/offline network, permission denial, duplicates, partial failure, cancellation, reloads and recovery.
53. **Do not write tests that merely repeat the implementation.** Include independent expected values, adversarial fixtures and regression cases. A mock proves only the mocked contract; use a small number of deterministic integration tests for real boundaries.
54. **Do not weaken tests to make a build green.** Never delete assertions, skip failing tests without explanation, swallow exceptions, or change expected results to match incorrect behavior.
55. **Do not trust generated dependencies or copied snippets.** Check official documentation, version compatibility, licensing, maintenance and security advisories. Generated code is a proposal, not a trusted library.
56. **Do not make speculative architecture changes.** No framework migration, state rewrite, new backend, worker, database or dependency unless a documented requirement justifies it and a migration/rollback plan exists.
57. **Do not produce giant unreviewable rewrites.** Make focused diffs. Preserve established behavior unless it is intentionally changed. Explain every data model, routing, cache or storage migration.
58. **Do not hide uncertainty behind polished language.** Label inferred metadata, unverified sources and TODOs. Never claim a source was checked, a test passed, a browser was inspected or a deployment succeeded unless there is recorded evidence.
59. **Do not substitute visual inspection for accessibility testing.** Verify semantics, keyboard, screen reader names, focus, contrast and reduced motion; do not claim accessibility because the page looks clean.
60. **Do not confuse linting with security.** Syntax checks and formatters do not detect authorization errors, XSS, SSRF, path traversal, unsafe redirects, broken privacy boundaries or dependency compromise.
61. **Do not silently ignore failures.** Catch only errors that have a meaningful recovery path; surface a safe message and preserve prior data. Never convert a network error into a fake “no results” state.
62. **Do not add unbounded automation.** Every crawler, scan, import or loop needs an explicit scope, ceiling, cancellation/timeout behavior and rate limit.
63. **Do not let AI make irreversible decisions.** Destructive operations, data deletion, permission changes, account actions and publication require explicit, context-appropriate user intent.
64. **Do not call work complete after a local-only check.** Verify the same build command, data fixtures, workflow permissions and deployment path used in production. Report local tests and remote CI separately.
65. **Require an independent review for security-sensitive changes.** Changes touching network fetches, imports, file parsing, IndexedDB migrations, authentication, permissions, GitHub Actions, deployment or CSP need a second read-only review focused on abuse cases and unintended side effects.
66. **Keep the implementation smaller than the imagined feature.** Ship the smallest authorized, observable, reversible slice; add complexity only when real user needs and verified evidence justify it.

---

# Addendum — Refactoring UI, Apple HIG, design books & Oobega micro-interactions

Référentiel détaillé : [docs/UI-DESIGN-PLAYBOOK.md](docs/UI-DESIGN-PLAYBOOK.md). Ces règles complètent les règles existantes ; elles ne remplacent ni le design system Oobega ni les exigences de sécurité et d'accessibilité.

## P0 — Méthode de design et hiérarchie

67. **Inspecter avant de concevoir.** Identifier le HTML/CSS/JS réellement utilisé, les tokens, composants, breakpoints et contraintes avant toute modification. Le système existant prime sur les exemples de livres ou de skills.
68. **Concevoir la tâche avant le shell.** Partir d'une tâche réelle (chercher, prévisualiser, ajouter aux favoris, retrouver un fichier) plutôt que d'une sidebar ou d'un dashboard abstrait.
69. **Livrer la plus petite version utile.** Ne pas maquetter des fonctionnalités non implémentées. Itérer sur le produit réel et éviter les fonctions périphériques qui empêchent la livraison du besoin principal.
70. **Hiérarchie avant décoration.** Classer les contenus en primaire, secondaire et tertiaire ; classer les actions en une principale et quelques actions secondaires/tertiaires.
71. **Renforcer un élément en atténuant ses concurrents.** Ne pas augmenter sans fin taille, saturation ou ombre pour rendre une chose importante.
72. **Limiter les degrés de hiérarchie.** Trois niveaux lisibles suffisent généralement ; documenter les exceptions au lieu de multiplier les nuances.
73. **Séparer sémantique et apparence.** Choisir les balises HTML selon leur sens ; régler leur style visuel séparément.
74. **Concevoir en niveaux de gris avant la couleur.** La hiérarchie, les groupes et les états doivent rester compréhensibles sans la palette de marque.
75. **Une échelle par famille de valeurs.** Typographie, espacements, tailles, rayons, bordures, opacité, élévation et z-index viennent de tokens définis. Justifier toute valeur isolée.
76. **Espace de groupe supérieur à l'espace interne.** L'espace autour des groupes dépasse clairement celui entre leurs éléments : formulaire, métadonnées, titres, toolbar et listes.
77. **La grille sert le contenu.** Utiliser les alignements pour créer cohérence, mais autoriser les ruptures éditoriales rares et justifiées. Ne pas décaler au hasard.
78. **Dimensionner selon le contenu.** Préférer largeur optimale/max-width à l'étirement systématique. Ne pas forcer un contenu dense dans une colonne étroite ni agrandir artificiellement un formulaire court.
79. **Éviter la proportionnalité mécanique sur mobile.** Les gros éléments peuvent devoir se réduire plus vite que les petits ; conserver la hiérarchie au lieu de réduire toute la page uniformément.
80. **Aligner les tailles différentes sur la ligne de base** lorsque cela facilite la comparaison.
81. **Gérer la mesure du texte.** Viser environ 45–75 caractères par ligne pour le texte courant, puis adapter au contexte, à la langue et au type de contenu. Ne pas appliquer cette mesure automatiquement aux tableaux.
82. **Limiter poids et couleurs de texte.** Utiliser des niveaux sémantiques cohérents ; éviter les graisses trop légères pour les textes d'interface.
83. **Ne pas utiliser de gris générique sur une surface colorée.** Définir une couleur dérivée de la surface et contrôler le contraste ; l'opacité n'est pas un substitut à la hiérarchie.
84. **Une action primaire visuelle par vue.** Les actions secondaires et tertiaires ne doivent pas rivaliser avec elle. Une action destructive n'est pas automatiquement dominante.
85. **La densité est un choix, pas un défaut.** Un écran dense peut être correct si ses groupes, ses colonnes et son rythme sont intentionnels ; l'espace vide excessif n'est pas une vertu en soi.

## P0 — Couleurs, profondeur, images et finition

86. **La couleur amplifie une structure claire.** Elle ne doit jamais être le seul moyen de comprendre une catégorie, un statut ou une action.
87. **Définir dominante, soutien et accent.** Les couleurs de marque n'ont pas toutes le même poids ; l'accent doit rester rare.
88. **Respecter le système Oobega.** Réutiliser les rôles sémantiques turquoise, rose, lime, encre et surfaces. Ne pas introduire une nouvelle palette par inspiration isolée.
89. **Vérifier la couleur en contexte.** Ne pas appliquer la psychologie des couleurs comme une loi universelle ; tester les combinaisons sur les vrais contenus.
90. **La profondeur décrit une relation.** Les ombres sont réservées aux niveaux d'élévation et aux interactions, pas appliquées sur chaque carte.
91. **Cohérence de la lumière.** Si un élément est en relief ou en creux, ses indices visuels suivent un modèle cohérent ; éviter les effets photoréalistes inutiles.
92. **Réduire les bordures.** Séparer d'abord par l'espacement, puis par la surface, puis par une bordure si nécessaire.
93. **Donner à chaque image sa bonne taille et son bon cadrage.** Pas d'agrandissement d'un petit asset flou, de screenshot réduit à l'illisible ou de recadrage qui masque l'identité du CC.
94. **Art direction des images.** Vérifier que cadrage, orientation et espace autour du sujet guident le regard vers l'information associée.
95. **Texte sur image : résoudre le problème à la source.** Ajuster cadrage, placement, overlay ou contraste de l'image avant d'ajouter une ombre de texte excessive.
96. **Les états vides sont des états de produit.** Prévoir une explication et une prochaine action utile ; masquer les filtres et commandes sans effet quand la collection est vide.
97. **Personnaliser un composant seulement avec une raison.** Les menus, sélecteurs et cartes peuvent être enrichis si cela améliore la compréhension, pas pour prouver l'originalité.

## P0 — Principes Apple HIG transposés au Web

98. **Purpose :** chaque vue sert un besoin clair et met la tâche prioritaire à portée.
99. **Agency :** préserver la liberté d'exploration, les filtres modifiables, l'annulation et le contexte ; rendre les parcours guidés échappables.
100. **Responsibility :** expliquer la confidentialité, minimiser les données collectées et ne jamais envoyer les données personnelles locales au catalogue public.
101. **Familiarity :** appliquer de façon stable les mêmes comportements aux boutons, menus, champs et cartes ; ne pas inventer des gestes sans alternative.
102. **Flexibility :** prendre en charge clavier, souris, tactile et technologies d'assistance ; adapter le contenu sans supprimer la fonction.
103. **Simplicity :** retirer ce qui n'aide ni la tâche ni la compréhension, sans appauvrir les fonctionnalités utiles.
104. **Craft :** vérifier vrais contenus, états, performances et tailles d'écran ; reprendre le travail après livraison si des problèmes sont découverts.
105. **Delight :** donner de la personnalité aux détails utiles ; jamais ralentir, masquer ou détourner l'attention de la tâche.
106. **Recherche principale visible.** Fournir un point d'entrée clairement identifiable, avec périmètre explicite, filtres visibles et suggestions utiles lorsque les données le permettent.
107. **Toolbars sans surcharge.** Regrouper les actions par fonction et déplacer les actions secondaires dans un menu de débordement si nécessaire.
108. **Boutons avec press state.** Un bouton personnalisé doit réagir visiblement à l'activation ; sa zone tactile doit être généreuse et son libellé explicite.
109. **Menus contextuels ciblés.** Un menu ne contient que les commandes liées à l'élément concerné ; actions courantes en premier, indisponibles masquées, destructives à la fin, pas de sous-menus profonds.

## P0 — Sémantique et accessibilité des interactions

110. **HTML natif avant ARIA.** Préférer boutons, liens, champs, accordéons et contrôles natifs. Ajouter ARIA uniquement lorsque la sémantique manque.
111. **Rôles stables, états exacts.** Les rôles décrivent le contrôle ; les états comme aria-expanded, aria-checked et aria-busy reflètent son comportement réel.
112. **Navigation clavier complète.** Tab, Shift+Tab, Enter, Space et Escape fonctionnent dans les parcours concernés ; l'ordre de focus est logique.
113. **Focus toujours visible.** Ne jamais supprimer l'indication de focus sans alternative ; utiliser un indicateur contrasté, visible et non recouvert.
114. **Dialogues avec gestion du focus.** À l'ouverture, placer le focus au bon endroit ; à la fermeture, le restaurer au déclencheur lorsque possible.
115. **Annonces live mesurées.** Utiliser des messages courts pour les résultats d'opérations asynchrones importantes ; ne pas annoncer chaque frappe ou incrément de compteur.
116. **Ne pas improviser les composants composites.** Tabs, carrousels, sliders, menus, tooltips et accordéons suivent un modèle clavier/lecteur d'écran vérifié.
117. **Progressive enhancement.** Le contenu et sa structure restent compréhensibles avant l'ajout des styles et scripts ; les améliorations enrichissent la base sans la remplacer.

## P0 — Micro-interactions et motion

118. **Chaque micro-interaction est un couple déclencheur → retour.** Elle confirme un geste, montre un état, prévient une erreur, guide l'attention ou exprime la marque.
119. **Feedback local et immédiat.** Montrer le résultat près du contrôle ou du contenu concerné ; adapter l'intensité à l'importance de l'action.
120. **Une seule grammaire de motion.** Utiliser quelques durées et courbes partagées ; pas d'animation différente pour chaque composant.
121. **Respecter prefers-reduced-motion.** Remplacer déplacements importants et zooms par des états statiques ou des fondus sobres ; ne jamais communiquer une information uniquement par le mouvement.
122. **Privilégier transform et opacity.** Éviter les animations qui déclenchent un recalcul de layout à chaque frame ; ne jamais bloquer une action pendant une transition.
123. **Hover n'est jamais le seul accès.** Tout effet révélé au survol est aussi disponible au focus clavier et au toucher.
124. **Favoris réversibles.** Le cœur peut se remplir et effectuer une légère impulsion unique ; le second appui retire le favori sans confirmation.
125. **Copie explicite.** Après copie d'un nom de fichier, remplacer brièvement l'icône par une coche et annoncer « Copié » ; fournir un fallback sélectionnable en cas d'échec.
126. **Ajout à une collection satisfaisant.** Une miniature peut rejoindre visuellement la pile de la collection ; désactiver le mouvement en mode réduit ou pour les actions de masse.
127. **Filtres synchronisés.** La puce active, le compteur et la grille reflètent le même état ; pas de rechargement visuel complet.
128. **Transition carte → détail.** Préserver l'identité de l'image entre la carte et la fiche, le scroll et le focus ; le retour ramène au contexte d'origine.
129. **Scan local honnête.** La progression reflète le travail réel ; les nouvelles correspondances peuvent être signalées une fois, sans scintillement continu.
130. **Images chargées progressivement.** Conserver le ratio pendant le chargement, afficher un placeholder cohérent et révéler l'image sans déplacer le contenu.
131. **Import/export explicite.** Montrer l'état réel, la réussite ou l'erreur et les moyens de récupération ; aucun pourcentage fictif.
132. **Signature de marque rare.** Une micro-surprise propre à Oobega peut ponctuer une réussite ou un état vide, sans mascotte concurrente ni animation permanente.
133. **Pas d'animation gadget.** Pas de loops, confettis répétés, parallaxe, flash, son automatique ou animation qui empêche d'utiliser l'interface.
134. **Plus l'interaction est répétée, plus le feedback est discret.** Les animations de recherche et de filtrage doivent devenir presque imperceptibles après les premières utilisations.
135. **Un feedback animé a toujours un équivalent accessible.** État sémantique, texte, icône et annonce adaptée communiquent le résultat sans exiger de voir le mouvement.

## P1 — Audit et acceptation

136. **Audit dans l'ordre causal.** Hiérarchie → espacement → typographie → couleur → profondeur → images → finition. Ne pas polir une structure qui ne fonctionne pas.
137. **Tester les cas limites.** Longs titres, noms de créateurs, absence d'images, zéro résultat, grand volume, lenteur, hors ligne, erreur et interruption.
138. **Vérifier au moins trois largeurs.** Desktop, tablette et mobile ; tester la grille et les toolbars réellement.
139. **Inspecter l'interface rendue.** Les captures d'écran et interactions réelles sont indispensables ; la lecture du CSS seule ne prouve pas la qualité du rendu.
140. **Documenter les écarts.** Distinguer règles issues d'un ouvrage, recommandations externes, seuils WCAG et décisions Oobega. Ne jamais présenter une valeur indicative comme une norme.

Le détail des raisons, exemples et références est dans docs/UI-DESIGN-PLAYBOOK.md.
