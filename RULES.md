# CC Swiper — règles de design produit

## Priorité P0 — Appliquer les 20 lois de design

Ces principes sont des règles de conception à prendre en compte dans toute création, refonte ou évolution de CC Swiper. Ils doivent influencer concrètement l'architecture de l'information, les écrans, les composants, les interactions et les parcours.

Ils ne sont pas une liste décorative à citer dans les comptes rendus : l'agent doit les appliquer au produit, expliquer les arbitrages importants et éviter les interfaces qui les contredisent. Leur application doit rester adaptée au contexte réel de CC Swiper ; ne pas ajouter de complexité ou d'éléments visuels uniquement pour « cocher » une loi.

### 1. Effet esthétique-utilisabilité (Aesthetic-usability effect)

Une interface soignée paraît plus facile et agréable à utiliser, et inspire davantage confiance. La qualité visuelle doit donc soutenir la perception de fiabilité et la facilité d'usage.

**Application à CC Swiper :**
- Soigner la typographie, les espacements, l'alignement, les proportions, les icônes et la cohérence des composants.
- Donner aux cartes de CC, filtres, aperçus et actions une finition cohérente et intentionnelle.
- Ne jamais sacrifier la lisibilité, l'accessibilité ou la clarté fonctionnelle à un effet esthétique.
- Éviter les décorations gratuites, les effets de mode et les composants qui semblent cliquables sans l'être.

### 2. Loi de proximité (Law of proximity)

Les éléments proches les uns des autres sont perçus comme appartenant au même groupe. La distance doit rendre la structure compréhensible sans explication supplémentaire.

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

Les tâches commencées mais inachevées restent davantage présentes à l'esprit. Une interface peut aider l'utilisateur à reprendre et terminer une action interrompue.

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

Le cerveau tend à interpréter les formes et structures de la manière la plus simple, stable et ordonnée possible.

**Application à CC Swiper :**
- Préférer des structures visuelles simples, des formes reconnaissables et des regroupements faciles à comprendre.
- Réduire les variations inutiles de cartes, de boutons, de navigation et de présentation des métadonnées.
- Utiliser une grille et des règles d'alignement constantes pour rendre le catalogue immédiatement lisible.
- Simplifier sans effacer les distinctions utiles entre types de CC ou états.

### 7. Effet de position sérielle (Serial position effect)

Les utilisateurs retiennent généralement mieux les premiers et les derniers éléments d'une série que ceux du milieu.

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

Il est plus facile de reconnaître une option visible que de devoir se souvenir de son nom, de son emplacement ou de son fonctionnement.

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

Quand plusieurs solutions répondent correctement au besoin, privilégier celle qui comporte le moins d'hypothèses, de pièces et de complexité superflue.

**Application à CC Swiper :**
- Choisir le parcours, composant et modèle d'interaction les plus simples qui satisfont réellement le besoin.
- Éviter les étapes, options, dépendances, abstractions et variantes sans bénéfice utilisateur démontrable.
- Préférer une solution cohérente et maintenable à une accumulation de fonctionnalités.
- Ne pas confondre simplicité et sous-fonctionnalité : ne supprimer ni contrôles nécessaires, ni retours d'état, ni possibilités de récupération.

### 15. Loi de Parkinson (Parkinson's law)

Une tâche tend à prendre tout le temps et l'espace qu'on lui accorde.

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

La mémoire de travail est limitée. Chaque choix, information, étape et élément visuel supplémentaire consomme une partie de l'attention disponible.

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

L'impression globale d'une expérience dépend fortement de ses moments les plus marquants et de la manière dont elle se termine.

**Application à CC Swiper :**
- Soigner les moments clés : première découverte d'un CC, aperçu, ajout à la bibliothèque, téléchargement, import et confirmation de réussite.
- Terminer les opérations avec un résultat clair et une prochaine action pertinente, sans imposer une étape supplémentaire.
- Gérer les erreurs avec des explications utiles et un chemin de récupération, plutôt qu'un simple message d'échec.
- Éviter les interruptions, attentes opaques et confirmations trompeuses qui dégradent les moments décisifs.
- Ne pas masquer les problèmes intermédiaires sous une animation finale séduisante.

## Règles d'arbitrage et de mise en œuvre

1. **Priorité à l'utilisateur :** appliquer les principes pour rendre CC Swiper plus compréhensible, efficace, fiable et agréable, pas pour suivre une tendance visuelle.
2. **Pas d'application mécanique :** si deux lois entrent en tension, privilégier le besoin réel, la sécurité, l'accessibilité et la cohérence du parcours. Documenter les compromis significatifs.
3. **Pas de complexité gratuite :** toute nouvelle carte, section, étape, animation, option ou notification doit avoir une utilité démontrable.
4. **Cohérence globale :** un principe validé sur un écran doit être vérifié dans les autres écrans concernés afin d'éviter des comportements contradictoires.
5. **États complets :** concevoir les états par défaut, chargement, vide, sélectionné, succès, erreur, désactivé et interaction lorsque pertinents.
6. **Vérification réelle :** contrôler le rendu et le comportement sur les tailles d'écran et scénarios concernés. Une compilation réussie ne prouve pas à elle seule la qualité UX.
7. **Justification :** pour toute refonte importante, relier les décisions majeures aux lois pertinentes et expliquer brièvement les compromis ; ne pas produire une liste artificielle des 20 lois dans chaque réponse.

**Principe directeur :** une bonne interface rend l'essentiel évident, réduit l'effort inutile, guide sans contraindre et laisse l'utilisateur garder le contrôle.
