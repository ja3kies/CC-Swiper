# CC Swiper — référentiel de conception de l’interface

## Priorité P0 — Règle de nommage technique (valable en permanence)

**Toute feature, interaction, mouvement, animation ou comportement doit être nommé dans le code par son nom technique reconnu en développement, en ingénierie, en UI et en UX.**

Cette règle s’applique à tout le temps, à tout nouveau code et à toute modification de code existant. Elle couvre notamment :

- Les animations CSS (ex. `fade-through`, `crossfade`, `slide-in`, `spring-ease`, `skeleton-reveal`, `shake`, `pop`, `cascade`)
- Les transitions (ex. `view-transition`, `fade-out`, `fade-in`, `opacity-transition`)
- Les interactions (ex. `hover-trigger`, `focus-visible`, `keyboard-navigation`, `drag-and-drop`, `long-press`, `swipe-gesture`)
- Les mouvements (ex. `entrance-animation`, `exit-animation`, `micro-interaction`, `parallax-scroll`)
- Les composants (ex. `modal-dialog`, `toast-notification`, `dropdown-menu`, `accordion-panel`, `tab-navigation`)
- Les états (ex. `loading-state`, `empty-state`, `error-state`, `success-state`, `disabled-state`)
- Les patterns (ex. `progressive-disclosure`, `lazy-loading`, `infinite-scroll`, `virtual-list`)

**Application :**
1. Utiliser le terme technique exact dans les noms de classes CSS, variables, fonctions, commentaires et identifiants.
2. Ne pas utiliser de termes vagues ou génériques (ex. `anim`, `move`, `thing`, `action`) à la place du nom technique.
3. Lorsqu’un nom technique existe dans la littérature UI/UX ou l’ingénierie, l’utiliser tel quel (ex. `fade-through`, pas `fade-through-animation` ni `transition-fade`).
4. Documenter le nom technique dans le commentaire à côté du code si le nom seul n’est pas suffisamment explicite.
5. Conserver la cohérence des noms techniques dans tout le dépôt : un même concept porte toujours le même nom.

**Principe directeur :** un développeur qui lit le code doit pouvoir identifier immédiatement, par le nom, la nature technique de chaque feature, interaction, mouvement et animation.

## Priorité P0 — Principes fondamentaux de conception

## Règle de travail — prototype et préversion publique

Cette règle s’applique à chaque session de travail sur le dépôt, pour toute modification visible de l’interface et toute question de design (structure, parcours, libellé, CTA, hiérarchie).

1. **Prototyper d’abord.** Construire un prototype jetable avec la démarche `prototype` (branche UI ou LOGIC selon la question). Le prototype est clairement marqué `PROTOTYPE`, reste isolé du code de production, permet de comparer les variantes par URL ou paramètre simple, et ne contient ni dépendance ni refonte lourde. Ne jamais fusionner le code du prototype.
2. **Publier une préversion publique temporaire.** Pour toute modification visible à valider, déployer sur l’environnement `preview` uniquement (jamais la production), vérifier l’URL publique et le rendu desktop avec Playwright, puis donner l’URL exacte à l’utilisateur.
3. **Retirer après la revue.** Garder la préversion publique pendant la revue. Dès que l’utilisateur confirme avoir terminé, dépublier l’environnement `preview`, supprimer le dossier temporaire de déploiement et nettoyer les fichiers de prototype et captures temporaires.
4. **Reporter la décision validée.** Intégrer la variante retenue dans le code de production, retirer les références `PROTOTYPE`, puis mettre à jour le cache/service worker si des assets définitifs changent.
5. **Garde-fous.** Ne pas inclure de service worker ou de cache obsolète dans le bundle de préversion s’il peut masquer les changements. Ne pas déployer en production, pousser sur `main` ni ouvrir de PR sans accord explicite de l’utilisateur.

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


## Priorité P0 — Réutilisation des solutions expertes (Reuse, Compose, Refine)

### Règle absolue : ne pas réinventer ce qui existe déjà

Oobega doit systématiquement privilégier les composants, bibliothèques, outils, patterns et solutions techniques déjà conçus, maintenus et éprouvés par des spécialistes. Le travail consiste d'abord à sélectionner, intégrer, composer, adapter et améliorer ces briques — pas à réimplémenter leurs fonctionnalités from scratch.

**Règles obligatoires :**
1. **Recherche avant développement :** avant de créer un composant, une interaction, un utilitaire ou une infrastructure, rechercher les solutions existantes adaptées au besoin et à la stack du projet.
2. **Pas de composants UI from scratch :** ne pas recréer boutons, champs, menus, popovers, dialogues, tooltips, onglets, accordéons, listes, tableaux, notifications, sélecteurs ou autres composants déjà disponibles dans une bibliothèque fiable.
3. **Bibliothèques UI prioritaires :** privilégier shadcn/ui et ses primitives Radix UI lorsque compatibles avec l'architecture. Chakra UI ou Material UI sont des alternatives acceptables si elles répondent mieux au besoin réel.
4. **Réutiliser l'écosystème existant :** examiner d'abord les dépendances, composants et patterns déjà présents dans le dépôt. Ne pas ajouter une deuxième bibliothèque pour une fonction déjà couverte de manière satisfaisante.
5. **Composer plutôt que dupliquer :** assembler les composants existants et les adapter au design system Oobega (tokens, variantes, tailles, états, styles), sans fork ni copie inutile de leur implémentation.
6. **Privilégier les solutions professionnelles :** réutiliser les bibliothèques reconnues, les standards de plateforme, les API natives et les outils spécialisés plutôt que développer des alternatives maison.
7. **Pas de dépendance ajoutée sans justification :** vérifier la maintenance, la licence, l'accessibilité, la compatibilité, le poids, la sécurité et le coût de maintenance avant toute adoption.
8. **Exceptions limitées :** une implémentation spécifique n'est autorisée que si aucune solution existante adaptée n'existe, si les solutions disponibles ne satisfont pas une exigence essentielle, ou si leur intégration crée une complexité disproportionnée. Documenter brièvement la recherche et la raison de l'exception.
9. **Ne pas confondre personnalisation et réécriture :** une identité visuelle propre à Oobega doit être obtenue par composition, thèmes, tokens, variantes et styles, pas par la reconstruction de composants standards.
10. **Combiner les expertises :** s'appuyer sur le travail complémentaire de professionnels (design systems, accessibilité, ergonomie, sécurité, performance, architecture et ingénierie) lorsque cela améliore la qualité du produit. Vérifier les recommandations dans le contexte réel d'Oobega au lieu de les appliquer aveuglément.

### Adaptation à la stack actuelle

Le dépôt est actuellement une application web statique sans configuration npm/package.json à sa racine. Il ne faut donc pas introduire shadcn/ui, Radix UI, Chakra UI ou Material UI sans une décision d'architecture préalable. Avant toute migration, évaluer le coût et les bénéfices d'une adoption par rapport au fonctionnement statique existant, aux contraintes GitHub Pages et aux fonctionnalités déjà en place.

### Principe directeur

**Reuse, Compose, Refine.** Réutiliser le meilleur de l'existant, composer des solutions cohérentes, puis les affiner pour Oobega. Le développement from scratch est l'exception documentée, jamais le réflexe.
