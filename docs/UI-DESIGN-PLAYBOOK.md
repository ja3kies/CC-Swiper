# Oobega — UI Design Playbook

> Référentiel opérationnel de direction artistique, de composition, d’UX, d’accessibilité et de micro-interactions.
> Version 1.0 · 24 décembre 2026

## Objectif et statut

Ce document traduit en règles applicables à Oobega les idées utiles de Refactoring UI, des Apple Human Interface Guidelines, de manuels ouverts de design graphique et web, et de recherches spécialisées en micro-interactions.

Il ne s'agit pas d'une copie de ces ouvrages. Les règles sont reformulées et contextualisées pour Oobega. Les recommandations propres à Apple sont adaptées au Web ; elles ne doivent pas être recopiées comme si Oobega était une application iOS. Les valeurs de mouvement proposées sont des tokens de départ, pas des normes universelles.

### Ordre de priorité

1. Sécurité, confidentialité, accessibilité et intégrité des données.
2. Fonction réelle et besoins des personnes qui utilisent Oobega.
3. Identité et design system Oobega déjà établis.
4. Principes de ce playbook.
5. Préférences esthétiques ponctuelles.

Si deux recommandations se contredisent, expliciter le conflit et respecter la règle de priorité la plus élevée. Ne jamais écraser un système existant pour suivre un exemple trouvé dans un livre, un skill ou une bibliothèque de composants.

---

## 1. Corpus et méthode de recherche

### 1.1 Refactoring UI

**Skill GitHub consulté :** [edisonmbli/refactoring-ui-skill](https://github.com/edisonmbli/refactoring-ui-skill).

Le dépôt et les références principales ont été consultés : hiérarchie, layout et espacement, typographie, couleur, profondeur, images, finitions, tokens, recettes de composants, audit et anti-patterns de génération automatique. Le skill est un projet indépendant et non officiel ; son propre fichier d'attribution précise qu'il ne reproduit ni le texte ni les 284 illustrations du livre d'origine et que sa licence MIT ne couvre pas l'ouvrage commercial.

**Livre d'origine :** [Refactoring UI](https://www.refactoringui.com), par Adam Wathan et Steve Schoger. Le skill aide à appliquer et auditer des principes ; il ne remplace pas l'apprentissage visuel proposé par le livre.

### 1.2 Apple Human Interface Guidelines

Pages officielles étudiées :

- [Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles)
- [Motion](https://developer.apple.com/design/human-interface-guidelines/motion)
- [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)
- [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- [Searching](https://developer.apple.com/design/human-interface-guidelines/searching)
- [Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus)

Les principes d'expérience (intention, autonomie, confiance, familiarité, flexibilité, simplicité, qualité d'exécution et plaisir) sont transposables. Les gestes système, mesures typographiques en points et composants natifs Apple ne doivent pas être copiés littéralement dans le Web.

### 1.3 Livres numériques / EPUB et éditions web officielles

Les EPUB sont proposés sur les pages des éditeurs. Dans cet environnement, les fichiers EPUB binaires n'ont pas pu être extraits ; le contenu a été étudié au moyen des éditions HTML officielles qui accompagnent ces livres. Le playbook ne prétend donc pas être une analyse binaire des archives EPUB.

| Ouvrage | Source officielle | Licence indiquée par l'éditeur | Thèmes exploités |
|---|---|---|---|
| **Designing for the Web** — Mark Boulton | [designingfortheweb.co.uk](https://designingfortheweb.co.uk/) | CC BY-NC-ND 4.0 | processus, recherche, typographie, couleur, composition, grilles et art direction. |
| **Graphic Design and Print Production Fundamentals** — Graphic Communications Open Textbook Collective | [Open Textbook BC](https://opentextbc.ca/graphicdesign/) | CC BY 4.0, sauf indication contraire | espace négatif, figure/fond, contraste, hiérarchie, échelle, proximité, Gestalt, alignement, symétrie, rythme et répétition. |
| **Web Design Primer** — Richard Adams et Ahmed Sagarwala | [Toronto Metropolitan University Pressbooks](https://pressbooks.library.torontomu.ca/webdesign/) | CC BY 4.0, sauf indication contraire | sémantique Web, progressive enhancement, responsive design, images, CSS et animation. |
| **Web Accessibility for Developers** — Digital Education Strategies, The Chang School | [Toronto Metropolitan University Pressbooks](https://pressbooks.library.torontomu.ca/wafd/) | CC BY-SA 4.0, sauf indication contraire | rôles/états/propriétés ARIA, clavier, landmarks, régions live, boutons toggle, suggestions, tooltips, progress bars, accordéons, tabs et carrousels. |

**Précautions de droits :** ne pas recopier des passages, illustrations ou maquettes de ces ouvrages. Respecter les licences propres à chaque ressource et les éventuelles exceptions indiquées par les éditeurs. Les recommandations de ce document sont une synthèse appliquée à Oobega, pas une republication des livres.

### 1.4 Recherches UX et normes

- [NN/G — Microinteractions in User Experience](https://www.nngroup.com/articles/microinteractions/)
- [NN/G — The Role of Animation and Motion in UX](https://www.nngroup.com/articles/animation-purpose-ux/)
- [NN/G — Executing UX Animations](https://www.nngroup.com/articles/animation-duration/)
- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [MDN — prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)

---

## 2. Méthode de conception inspirée de Refactoring UI

### 2.1 Inspecter avant de décider

Avant toute intervention, identifier brièvement :
- les technologies réellement utilisées ;
- les tokens de couleur, typographie, espacement, rayon, bordure, profondeur et mouvement ;
- les composants et conventions en place ;
- les états clair/sombre et responsive ;
- les contraintes d'accessibilité, de données, de performance et de déploiement.

**Le design system existant gagne toujours.** Traduire les principes dans le vocabulaire Oobega. Ne pas importer des couleurs ou des valeurs d'un exemple. Ne pas migrer de framework, remplacer des tokens ou introduire une dépendance pour suivre un tutoriel.

### 2.2 Concevoir une vraie tâche avant le shell

Ne pas commencer par une sidebar, un tableau de bord abstrait ou une bannière géante. Choisir une tâche réelle :
- trouver un CC par nom, créateur ou sous-catégorie ;
- examiner une image et comprendre sa provenance ;
- enregistrer ou retirer un favori ;
- ranger un CC dans une collection ;
- retrouver un CC dans la bibliothèque locale.

Créer la version la plus petite qui rende la tâche utile, la tester dans le produit et l'améliorer. Ne pas maquetter des fonctions qui ne seront pas développées.

### 2.3 Classer le contenu et les actions

Avant le style, classer les informations en trois niveaux :
- **primaire** : ce qui permet d'accomplir la tâche ;
- **secondaire** : le contexte utile ;
- **tertiaire** : les détails rarement consultés.

Classer également les actions :
- une action principale par vue ou zone fonctionnelle ;
- quelques actions secondaires ;
- les actions tertiaires accessibles sans dominer visuellement.

La suppression n'est pas automatiquement l'action la plus visible ; sa dangerosité détermine les garde-fous, pas sa priorité visuelle.

### 2.4 Commencer en niveaux de gris

Construire d'abord la composition avec des surfaces neutres. La hiérarchie doit fonctionner sans turquoise, rose ni lime. Ajouter la couleur ensuite pour renforcer une structure déjà lisible.

Si un état ou une action devient incompréhensible lorsque la couleur disparaît, le design dépend trop de la couleur.

### 2.5 Travailler en cycles courts

1. Définir la tâche et le contenu.
2. Esquisser une version simple.
3. L'implémenter dans le produit.
4. Regarder les rendus réels aux tailles ciblées.
5. Corriger la structure avant les finitions.
6. Ajouter les détails visuels.
7. Tester les états limites et la récupération.

Une maquette est un outil de décision, pas une dette à défendre. Si l'implémentation révèle une difficulté, simplifier la version livrable plutôt que laisser une fonction inachevée.

### 2.6 Pré-flight et post-flight pour le code généré

Avant de générer une interface, produire un bref de contraintes : hiérarchie de contenu, action primaire, tokens existants, comportement attendu, états et interdictions visuelles. Après génération, réaliser un audit indépendant du rendu. Un générateur ne peut pas être son propre contrôle qualité.

---

## 3. Hiérarchie visuelle, composition et Gestalt

### 3.1 La hiérarchie est la fonction première du style

Un écran doit faire comprendre rapidement : où suis-je, quel contenu vois-je, que puis-je faire et quel sera le résultat de mon action ?

Utiliser dans cet ordre :
- position ;
- taille relative ;
- poids typographique ;
- contraste ;
- espace ;
- répétition et différence ;
- couleur comme renfort.

Si un élément ne se détache pas, atténuer d'abord ce qui lui fait concurrence au lieu d'augmenter systématiquement sa saturation, sa taille ou son ombre.

### 3.2 Trois niveaux de texte sont souvent suffisants

Définir des rôles sémantiques cohérents :
- texte principal ;
- texte secondaire ;
- texte tertiaire.

La différence peut venir du poids et du contraste autant que de la taille. Ne pas créer une nuance nouvelle pour chaque composant. Une interface éditoriale ou un tableau dense peut exiger une exception documentée.

### 3.3 Libellés et valeurs

Avant d'ajouter un libellé à chaque valeur, vérifier que le contexte ne rend pas déjà son sens évident.

Sur une carte Oobega :
- montrer le titre du CC en premier ;
- rapprocher créateur et catégorie ;
- donner un emplacement stable à l'état local ou à la source ;
- éviter les lignes répétées « label : valeur » quand la donnée peut se comprendre directement.

### 3.4 Gestalt et relations visuelles

Appliquer les principes de perception lorsque leur fonction est claire :
- **proximité** : rapprocher les éléments liés (titre/créateur, champ/libellé, image/légende) ;
- **similarité** : utiliser les mêmes conventions pour les éléments de même nature ;
- **continuité** : guider le regard le long des axes et alignements ;
- **fermeture** : utiliser une forme suggérée seulement si elle demeure immédiatement compréhensible ;
- **figure/fond** : isoler le sujet de l'environnement ;
- **symétrie et ordre** : stabiliser les structures répétées ;
- **répétition et rythme** : créer une cadence lisible, puis introduire une variation significative.

Ne pas empiler tous ces effets sur chaque écran. Un principe doit répondre à un problème identifié.

### 3.5 L'espace négatif est une matière active

L'espace vide peut :
- isoler une image ;
- donner une respiration à un titre ;
- distinguer deux groupes ;
- renforcer un point focal ;
- créer une pause entre deux zones.

Ne pas remplir une zone simplement parce qu'elle est libre. Inversement, ne pas appliquer un minimalisme vide à un écran de gestion dense : une densité élevée est acceptable lorsqu'elle sert le travail et reste organisée.

### 3.6 Grille et ruptures volontaires

Utiliser une grille cohérente pour aligner cartes, filtres et métadonnées. Elle crée unité et rythme.

Une rupture est possible pour une sélection éditoriale ou une image mise en avant, si elle marque une importance réelle. Des décalages aléatoires ne sont pas une direction artistique. Maîtriser la structure avant de la briser.

### 3.7 Cadrage et direction du regard

Les images de CC sont du contenu, pas du remplissage :
- préserver le détail qui permet d'identifier le CC ;
- éviter de couper coiffure, chaussures, mobilier ou élément distinctif ;
- utiliser le regard ou l'orientation d'un sujet pour guider vers le texte associé ;
- conserver de l'espace autour du sujet lorsque cela sert l'équilibre ;
- ne pas retourner une image si cela change un motif, un logo, un vêtement ou le rendu du CC.

---

## 4. Espacement, tailles et largeur

### 4.1 Créer une échelle d'espacement

Choisir une échelle limitée et réutilisable plutôt que d'ajuster chaque marge au hasard. Refactoring UI propose notamment une base de 16 px et des pas suffisamment différenciés ; le chiffre exact reste à confronter aux tokens Oobega.

- les valeurs voisines doivent produire une différence perceptible ;
- éviter les espacements presque identiques sans rôle distinct ;
- employer des valeurs plus grandes entre groupes qu'à l'intérieur d'un groupe ;
- justifier toute valeur isolée ;
- si une nouvelle valeur revient régulièrement, en faire un token documenté.

### 4.2 Espacement interne et externe

L'espace autour d'un groupe doit être perceptiblement plus grand que celui entre ses éléments. Vérifier :
- champs et libellés ;
- titres et paragraphes ;
- titres et sections ;
- métadonnées de cartes ;
- groupes de boutons ;
- navigation et toolbars.

Un titre trop proche du contenu précédent semble appartenir à la mauvaise section. Corriger l'espacement avant d'ajouter un séparateur.

### 4.3 La largeur doit servir le contenu

- fixer une largeur optimale aux contenus qui en ont une ;
- utiliser une largeur fluide lorsque l'espace supplémentaire améliore la tâche ;
- préférer un maximum de largeur et une réduction progressive à un grand nombre de breakpoints ;
- ne pas étirer un formulaire court sur tout l'écran ;
- ne pas comprimer un catalogue ou un tableau qui a besoin d'espace ;
- concevoir mobile-first quand cela aide à trouver la structure, puis exploiter l'espace desktop sans grossir artificiellement les contrôles.

### 4.4 Éviter la proportionnalité mécanique

Ne pas lier systématiquement la taille du titre, le padding de la carte et l'icône au texte voisin. Chaque propriété suit sa propre échelle.

Un titre très grand peut se réduire plus vite que le texte courant sur mobile. L'objectif est de conserver la hiérarchie et la lisibilité, pas de réduire toute la page uniformément.

---

## 5. Typographie et mise en forme du texte

### 5.1 Construire une échelle typographique

Définir les niveaux nécessaires et réutiliser les mêmes valeurs. Éviter les tailles arbitraires ajoutées pour un seul composant. Le poids et la couleur peuvent suffire à créer une distinction sans ajouter une taille.

Ne pas confondre balise sémantique et taille visuelle : un titre de section peut être petit tout en restant un véritable titre dans la structure du document.

### 5.2 Choisir les polices pour la personnalité et la lecture

Une police doit :
- exprimer la personnalité voulue ;
- rester lisible sur petits écrans ;
- couvrir les accents et langues nécessaires ;
- disposer des poids réellement utiles ;
- ne pas dégrader les performances.

Ne pas choisir une police simplement parce qu'elle est à la mode ou dans un exemple. Limiter le nombre de familles et donner un rôle clair à chacune.

### 5.3 Longueur de ligne et interlignage

Pour le texte courant, viser une mesure confortable, souvent autour de 45–75 caractères par ligne. Adapter au contenu, à la langue et au format ; cette mesure ne s'applique pas mécaniquement aux tableaux.

- augmenter l'interlignage lorsque les lignes sont longues ou les blocs denses ;
- le réduire pour les titres très grands lorsque la composition le supporte ;
- aligner les éléments typographiques de tailles différentes sur la ligne de base lorsque cela facilite la comparaison ;
- ne pas centrer des paragraphes de plusieurs lignes ;
- aligner les nombres à droite lorsqu'ils sont comparés en colonnes ;
- éviter la justification sans gestion correcte de la césure et des espacements.

### 5.4 Détails typographiques

- Ajuster légèrement le crénage des grands titres si cela améliore la cohésion.
- Les capitales demandent généralement plus d'espacement que les minuscules.
- Ne pas employer les capitales partout comme substitut à la hiérarchie.
- Préserver les caractères accentués, guillemets, apostrophes, tirets et points de suspension typographiques.
- Ne pas utiliser une police de titrage à petite taille si ses détails nuisent à la lecture.
- Éviter les lignes trop longues et les blocs centrés difficiles à suivre.

---

## 6. Couleur, contraste et identité

### 6.1 Une couleur doit avoir un rôle

Définir les rôles avant de choisir des nuances : action primaire, accent, surfaces, textes, succès, avertissement, erreur et information.

Pour Oobega, respecter le système déjà établi : turquoise pour l'action et l'orientation principales, rose pour l'expression sélective, lime pour les accents de signature, encre sombre pour la lecture et surfaces claires pour mettre les images en valeur. Ne pas créer une palette concurrente.

### 6.2 Dominante, soutien et accent

Distinguer :
- couleur dominante qui donne l'identité ;
- couleurs de soutien qui organisent les surfaces ;
- accent qui attire ponctuellement l'attention.

L'accent doit rester rare. Une interface où tout est accentué n'a plus de hiérarchie.

### 6.3 Couleur et culture

Les associations émotionnelles d'une couleur varient avec les cultures et les contextes. Ne jamais choisir une palette uniquement à partir d'un tableau de psychologie des couleurs. Tester la palette sur le contenu, le public, la marque et les usages concrets.

### 6.4 Concevoir sans couleur

Les états, catégories et actions doivent rester identifiables en niveaux de gris. Combiner couleur, texte, icône, forme ou position. Ne jamais coder « installé », « manquant », « favori » ou « erreur » uniquement par une nuance.

### 6.5 Contraste

- Respecter les seuils WCAG applicables : 4,5:1 pour le texte courant et 3:1 pour le grand texte et les éléments graphiques essentiels concernés.
- Mesurer réellement les paires de couleurs.
- Éviter les textes gris génériques sur surfaces saturées ; choisir une couleur adaptée à la surface.
- Ne pas réduire l'opacité d'un texte pour le rendre secondaire si cela détruit le contraste.
- Garder les couleurs de marque compatibles avec la lisibilité.

### 6.6 Construire une palette cohérente

Les palettes doivent varier en luminosité et saturation avec méthode. Prévoir suffisamment d'étapes pour différencier les surfaces et états, sans multiplier les nuances presque identiques. Les algorithmes de construction proposés dans Refactoring UI sont des méthodes de départ, pas une instruction d'écraser les tokens Oobega.

---

## 7. Profondeur, surfaces et bordures

### 7.1 La profondeur a une fonction

Une ombre n'est pas une décoration standard à appliquer sur chaque carte. Elle décrit une relation de profondeur ou un état d'interaction :
- bouton : profondeur discrète ;
- menu ou popover : élévation visible mais maîtrisée ;
- dialogue : niveau supérieur clairement séparé ;
- champ : surface plane ou légèrement en retrait si cela sert la compréhension.

### 7.2 Cohérence de la lumière

Lorsque des effets de relief sont utilisés, ils doivent suivre un même modèle. Un élément en relief peut recevoir un indice de lumière sur le dessus et une ombre dessous ; un élément enfoncé inverse ces indices. Éviter les effets photoréalistes non nécessaires.

### 7.3 Échelle d'élévation

Définir un nombre limité de niveaux d'élévation et un z-index nommé. Ne pas écrire une nouvelle ombre à chaque composant. Les niveaux de z-index et l'élévation visuelle doivent rester cohérents.

### 7.4 Interfaces plates et thèmes sombres

Une interface plate peut communiquer la profondeur par la luminosité, les surfaces et les espacements. En thème sombre, les ombres sombres deviennent souvent peu visibles : les surfaces plus claires peuvent signaler un niveau plus proche. Recalculer le contraste ; ne pas inverser simplement toutes les couleurs du thème clair.

---

## 8. Images, aperçus et art direction

### 8.1 Qualité et taille

- Choisir une image suffisamment nette pour son emplacement.
- Définir le ratio et les dimensions attendus pour éviter les sauts de mise en page.
- Générer ou sélectionner des variantes proches des tailles d'affichage.
- Ne pas agrandir un petit pictogramme ou un aperçu flou pour remplir une grande surface.
- Ne pas réduire une capture d'écran avec texte dense jusqu'à la rendre illisible.
- Optimiser poids et format selon les navigateurs actuels ; les listes de formats d'un ouvrage ancien ne sont pas une prescription moderne.

### 8.2 Cadrage des cartes CC

- Choisir un ratio adapté au type d'image (CAS, vêtement, cheveux, objet ou Build/Buy).
- Garder le sujet et son détail distinctif visibles.
- Utiliser object-fit et le point focal avec intention.
- Ne pas appliquer un recadrage unique qui coupe régulièrement les coiffures, chaussures ou meubles.
- Vérifier les images réellement présentes, pas seulement les placeholders.
- Conserver alt text, crédit et provenance séparément.

### 8.3 Texte superposé aux images

Si le texte n'est pas lisible sur une image, corriger d'abord l'image ou sa composition : déplacer le texte, modifier le cadrage, ajouter un overlay maîtrisé ou ajuster le contraste de l'image. Éviter les ombres de texte épaisses.

### 8.4 Images distantes et contenus non fiables

Une URL d'image n'est ni une preuve de droit ni une preuve de provenance. Appliquer les règles de source et de sécurité de RULES.md. Ne pas injecter de SVG externe non assaini dans le DOM. Préserver les crédits et liens vers les créateurs. Si l'aperçu n'est pas fiable, afficher un état manquant honnête.

### 8.5 La direction du regard

Les images peuvent guider l'œil vers le titre, le CTA ou la zone de détail. Vérifier l'orientation du personnage ou de l'objet dans les images héroïques et éditoriales. Un recadrage mal choisi peut faire sortir le regard de la composition.

---

## 9. Finition, composants et états

### 9.1 Améliorer les composants existants

Avant d'ajouter une décoration, améliorer ce qui existe : icônes cohérentes, liens identifiables, cases à cocher avec état sélectionné clair, boutons avec press state, focus visible et libellés précis. Utiliser le set Hugeicons adopté ; pas d'emoji comme icône de production.

### 9.2 Moins de bordures

Pour séparer deux zones, tester dans cet ordre :
1. un espacement mieux choisi ;
2. une différence subtile de surface ;
3. une bordure discrète si les deux précédents ne suffisent pas.

Ne pas border chaque carte, champ, ligne et sous-conteneur.

### 9.3 États vides, chargement et erreurs

Chaque fonctionnalité dépendante du contenu doit avoir les états chargement, vide, partiel, hors ligne, erreur, autorisation refusée, inconnu et normal. Un état vide explique ce qui manque et propose une action utile. Cacher les filtres et commandes qui ne peuvent rien faire tant que la collection est vide.

### 9.4 Réinventer avec discernement

Un menu, une liste ou un sélecteur peut être organisé en sections, colonnes et groupes s'ils deviennent plus compréhensibles. Ne pas réinventer un composant uniquement pour le rendre original.

---

## 10. Apple HIG adapté à Oobega

Les principes Apple étudiés sont : Purpose, Agency, Responsibility, Familiarity, Flexibility, Simplicity, Craft et Delight.

### 10.1 Purpose — utilité avant nouveauté

Identifier le besoin de la vue avant d'ajouter des éléments. Prioriser découverte, recherche, aperçu, créateur, favoris et bibliothèque. Ne pas recréer une fonction déjà résolue sans apporter une vraie valeur.

### 10.2 Agency — contrôle et réversibilité

L'utilisateur doit pouvoir explorer sans être enfermé dans un parcours. Garder les filtres modifiables, proposer une récupération lorsque c'est pertinent, conserver contexte/scroll/focus et éviter les tutoriels obligatoires.

### 10.3 Responsibility — confidentialité et transparence

Expliquer ce qui reste local et ce qui est public. Ne jamais envoyer les fichiers Mods, favoris, notes ou sauvegardes personnelles au catalogue. Demander les permissions uniquement lorsqu'elles sont nécessaires et en expliquer l'usage.

### 10.4 Familiarity — conventions cohérentes

Les contrôles identiques doivent avoir les mêmes comportements. Réutiliser les modèles familiers pour boutons, menus, recherche et dialogues. Un geste caché ne doit jamais être le seul moyen d'agir.

### 10.5 Flexibility — différents appareils et entrées

Prendre en charge clavier, souris, tactile et technologies d'assistance. Ne pas dépendre du hover : tout contrôle révélé au survol doit être disponible au focus et au toucher. Préserver la hiérarchie quand la disposition devient étroite.

### 10.6 Simplicity — clarté, pas appauvrissement

La simplicité n'est pas l'absence de fonctionnalités. C'est l'organisation des fonctions utiles et le retrait des éléments sans rôle. Une interface dense peut être simple si les groupes et actions sont lisibles.

### 10.7 Craft — qualité d'exécution

Soigner les états pressé, focus, disabled, loading et success. Tester les vrais contenus, les interactions, les performances et les tailles d'écran. La livraison n'est pas la fin de la maintenance.

### 10.8 Delight — surprise utile

Donner de la personnalité aux détails utiles. Ne pas ralentir, masquer ou détourner l'attention de la tâche au nom de l'effet « wow ». Le plaisir doit émerger de la qualité générale et de petites attentions pertinentes.

### 10.9 Recherche

- Donner à la recherche une place importante.
- Fournir un point d'entrée de recherche clairement identifiable.
- Afficher explicitement le périmètre : catalogue global, créateur, catégorie ou bibliothèque locale.
- Fournir suggestions, recherches récentes et corrections lorsque la qualité des données le permet.
- Afficher les filtres actifs et permettre de les retirer.
- Garder l'historique local et effaçable lorsqu'il est proposé.

### 10.10 Toolbars et actions

- Grouper les commandes par fonction.
- Éviter la surcharge.
- Déplacer les actions secondaires dans un menu dédié à l'étroit plutôt que réduire toutes les cibles.
- N'ajouter un menu de débordement que s'il résout un vrai problème.

### 10.11 Boutons

- Libellé clair, rôle identifiable et état pressé visible.
- Une zone d'activation confortable ; viser environ 44×44 CSS px lorsque possible, tout en respectant les critères WCAG applicables.
- Ne pas faire dépendre la compréhension d'une icône seule.
- Limiter le nombre de boutons remplis et visuellement dominants.

### 10.12 Menus contextuels

Un menu contextuel ne contient que les commandes liées à l'élément concerné. Mettre les actions fréquentes en premier, masquer les commandes impossibles, limiter les groupes et niveaux, placer les actions destructives à la fin et garder la fermeture Escape/clavier/tactile cohérente.

### 10.13 Feedback

Le feedback doit être proportionné à l'importance de l'événement :
- état courant discret, près du contenu ;
- réussite concise et temporaire ;
- erreur précise avec action de récupération ;
- avertissement interruptif seulement si un risque important (par exemple perte de données) le justifie.

Ne pas utiliser une modale pour chaque opération bénigne.

---

## 11. Progressive enhancement et accessibilité interactive

### 11.1 Construire une base fonctionnelle

Ordre recommandé : contenu et structure sémantique, navigation et liens réels, images et textes alternatifs, CSS de composition, puis JavaScript d'amélioration. Une panne de JavaScript ne doit pas rendre toute l'information inaccessible si une base HTML fonctionnelle est possible.

### 11.2 HTML sémantique avant ARIA

- Utiliser les balises natives appropriées.
- Préférer un vrai button, a, input, select, details ou summary à un div cliquable.
- Ajouter ARIA seulement lorsque le HTML natif ne décrit pas le comportement nécessaire.
- Les rôles décrivent le type de contrôle ; les états et propriétés doivent refléter le fonctionnement réel.
- Éviter les rôles redondants ou contradictoires.

### 11.3 Clavier et focus

Tout parcours doit être réalisable sans souris. Tab/Shift+Tab suivent un ordre prévisible ; Enter et Space activent les boutons selon leur sémantique ; Escape ferme les dialogues et menus. Un dialogue gère le focus à l'ouverture et le restitue à son déclencheur à la fermeture. Ne jamais supprimer l'indication de focus sans remplacement.

### 11.4 Régions live et annonces

Annoncer les opérations asynchrones réellement importantes : fin de scan, import réussi, erreur, mise à jour significative. Préférer des annonces polies pour les retours non urgents ; réserver les alertes urgentes aux cas qui exigent attention. Ne pas annoncer chaque frappe ou chaque incrément de compteur.

### 11.5 Contrôles composites

Tabs, accordéons, suggestions, tooltips, barres de progression et carrousels ont des attentes clavier et lecteur d'écran spécifiques. Utiliser un modèle vérifié et le tester plutôt que bricoler des combinaisons de rôles ARIA. Si un contrôle natif suffit, choisir le natif.

---

## 12. Micro-interactions Oobega : principe directeur

Une micro-interaction est un couple **déclencheur → retour ciblé**. Elle doit confirmer un geste, communiquer un état, prévenir une erreur, guider le regard ou exprimer la marque. Ce n'est pas une animation décorative sans déclencheur.

Pour chaque interaction, documenter :
1. le déclencheur ;
2. l'attente qu'elle confirme ;
3. l'information rendue plus claire ;
4. la zone où le retour apparaît ;
5. l'annulation ou l'inversion possible ;
6. l'équivalent clavier et lecteur d'écran ;
7. le comportement avec réduction des mouvements ;
8. les coûts de performance et les cas d'échec.

### 12.1 Qualités obligatoires

- immédiate : commence dès que l'action est reconnue ;
- locale : proche du contrôle ou du contenu ;
- courte : montre un changement puis s'arrête ;
- lisible : ne demande pas de deviner le mouvement ;
- réversible lorsque cela a du sens ;
- cohérente entre composants ;
- accessible sans devoir voir l'animation ;
- performante, sans décalage de layout ni blocage.

### 12.2 Grammaire de mouvement proposée

Ces valeurs sont des tokens de départ pour Oobega, pas des normes :

| Token | Durée indicative | Usage |
|---|---:|---|
| Press | 90–120 ms | retour de pression/clic |
| Micro | 120–160 ms | cœur, coche, puce |
| State | 160–210 ms | sélection, compteur, état |
| Enter | 190–240 ms | menu, panneau, détail |
| Emphasis | 240–300 ms | transition plus grande entre une carte et sa fiche |

Définir seulement quelques courbes : standard, entrée et sortie. Préférer transform et opacity ; éviter les animations répétées de width, height, top et left qui peuvent provoquer des recalculs de layout. Ne jamais retarder l'activation d'un contrôle pour attendre la fin d'une animation.

### 12.3 Réduction des mouvements

Avec prefers-reduced-motion: reduce :
- supprimer déplacements importants, zooms, parallaxe et rebonds ;
- remplacer les expansions par un changement statique ou un fondu sobre ;
- conserver le feedback fonctionnel avec un état, un texte ou une icône ;
- ne jamais faire dépendre une information de l'animation.

Ne pas utiliser flash, stroboscope ou oscillation continue.

---

## 13. Bibliothèque de micro-interactions propres à Oobega

Ces propositions forment un catalogue d'idées, pas une obligation de toutes les implémenter. Choisir selon la fréquence, le bénéfice utilisateur et le coût.

### 13.1 Favori — cœur qui confirme sans interrompre

Déclencheur : clic, clavier ou toucher. Le cœur se remplit, effectue une petite impulsion unique, puis revient à sa taille. Le rose peut signaler l'état sans colorer toute la carte. Utiliser aria-pressed et un nom accessible qui alterne entre « Ajouter aux favoris » et « Retirer des favoris ». Le second appui annule immédiatement ; aucun dialogue de confirmation.

### 13.2 Copier un nom de fichier — « Copié »

Après copie, l'icône devient brièvement une coche et un libellé « Copié » apparaît à proximité. Annoncer la réussite dans une région live polie. En cas d'échec, laisser le texte sélectionnable et fournir un message honnête.

### 13.3 Ajouter à une collection — la vignette rejoint sa pile

Une petite vignette peut glisser vers l'aperçu de la collection, puis le compteur change. Utiliser une version sans mouvement lorsque les animations sont réduites ou lors d'une action de masse. Fournir un retour textuel et, si pertinent, annuler.

### 13.4 Carte CC — aperçu vivant mais calme

Sur les appareils avec hover, une très légère élévation ou un micro-zoom peut améliorer la sensation de surface. Les actions secondaires peuvent apparaître, mais doivent aussi être disponibles au focus et au toucher. Ne jamais cacher une action indispensable derrière hover.

### 13.5 Recherche — suggestions ancrées au champ

Les suggestions apparaissent sous le champ et indiquent leur périmètre. Flèches pour naviguer, Enter pour choisir, Escape pour fermer. Conserver les filtres actifs et éviter une transition complète de la grille à chaque caractère. Historique local effaçable uniquement.

### 13.6 Filtres — sélection et résultat synchronisés

La puce, le compteur et la grille reflètent le même état. Le compteur change de façon discrète ; les cartes ne doivent pas entrer séquentiellement en scène par centaines. Les filtres actifs sont retirables individuellement.

### 13.7 Grille / liste — transition qui préserve le contexte

Lors du changement de présentation, conserver scroll, recherche, tri et filtres. Réorganiser sans déplacer brutalement le point de lecture. En mode réduction de mouvement, changer instantanément.

### 13.8 Carte vers détail — continuité d'objet

L'image peut s'agrandir vers la fiche, donnant la sensation d'examiner le même objet. À la fermeture, revenir vers la carte d'origine lorsque c'est possible. Conserver le focus et gérer Escape.

### 13.9 Scan de la bibliothèque — progression honnête

Afficher les fichiers traités et correspondances uniquement si les données sont calculées. Une nouvelle correspondance peut recevoir une brève mise en évidence unique. Prévoir annulation/récupération lorsque techniquement possible. Aucun pourcentage fictif, scintillement global ou faux compteur.

### 13.10 Chargement d'images — image qui prend sa place

Le placeholder conserve le ratio de l'image. L'image apparaît sans déplacer le contenu. En cas d'échec, afficher un fallback de catégorie et conserver le lien source.

### 13.11 Import / export — état et récupération

Montrer le statut réel, une progression mesurée si possible et un résultat final précis. Expliquer les champs importés/remplacés et préserver les données locales en cas d'erreur.

### 13.12 Hors ligne — statut discret

Un indicateur discret s'affiche près de la zone concernée. Les fonctions locales restent accessibles. Au retour du réseau, éviter une alerte bruyante sans action utile.

### 13.13 Menu contextuel de carte

Menu court, ancré sur la carte, réservé aux actions de cette fiche. Escape, clic extérieur et clavier doivent fonctionner. Actions destructives à la fin ; aucune action disponible ne doit être affichée comme active si elle ne peut pas être exécutée.

### 13.14 Signature de marque rare

Une micro-surprise peut reprendre une forme ou un accent de l'identité réelle Oobega lors d'une première sauvegarde, d'un état vide ou d'une réussite particulière. Ne pas inventer une mascotte, animer le logo en permanence ou faire jaillir des confettis à chaque clic. La signature doit être rare, courte, subtile et neutralisée avec prefers-reduced-motion.

---

## 14. Anti-patterns de mouvement et de finition

- Pas de boucle décorative, d'icône qui pulse sans déclencheur ou de cartes qui s'animent toutes au chargement.
- Pas de transition qui déplace le contenu sous le curseur ou fait perdre le focus.
- Pas d'animation de layout à chaque frappe.
- Pas de hover-only, zoom qui coupe le sujet ou geste caché sans alternative.
- Pas de toast pour chaque petite opération.
- Pas de dialogue modal pour une action réversible et anodine.
- Pas de son automatique ni de promesse de retour haptique non supporté par le navigateur.
- Pas de flash, stroboscope, secousse répétée ou parallaxe inutile.
- Pas d'animation qui bloque un clic ou retarde la tâche.
- Pas d'animation plus visible que l'information qu'elle confirme.
- Plus une action est répétée, plus son feedback doit être discret.

---

## 15. Audit visuel et vérification

### 15.1 Ordre causal de l'audit

1. hiérarchie ;
2. layout et espacement ;
3. typographie ;
4. couleur et contraste ;
5. profondeur ;
6. images et art direction ;
7. finition et micro-interactions.

Ne pas polir les ombres ou les animations si la structure est cassée.

### 15.2 Vérification réelle

Quand l'application peut être lancée :
- capture desktop (1280–1440 px), tablette (~768–1024 px) et mobile (375–390 px) ;
- vérifier l'absence de débordement horizontal ;
- comparer états vides et remplis ;
- tester titres longs, noms de créateurs, images manquantes et volumes réels ;
- parcourir au clavier ;
- tester focus, hover, pressed, disabled, loading, success et error ;
- respecter les préférences de réduction des mouvements ;
- tester au moins un lecteur d'écran lorsque le changement touche les composants interactifs ;
- vérifier les performances avec de vrais médias.

La lecture du code seul ne suffit pas à valider un rendu. Marquer explicitement comme non vérifiée toute observation qui ne vient que du code.

### 15.3 Audit anti-surdesign

Avant d'accepter un détail, demander :
- résout-il un problème ou clarifie-t-il une relation ?
- est-il distinctif pour Oobega ou simplement générique ?
- le contenu reste-t-il au premier plan ?
- peut-on le retirer sans perdre d'information ?
- est-il répété plus souvent que nécessaire ?
- dégrade-t-il l'accessibilité, la performance ou la stabilité ?

Si aucun bénéfice démontrable n'existe, retirer l'élément.

---

## 16. Checklist de livraison UI Oobega

### Structure et système
- [ ] Design system et contraintes techniques détectés avant le changement.
- [ ] Aucun token arbitraire ou nouvelle couleur sans justification.
- [ ] Hiérarchie primaire / secondaire / tertiaire explicite.
- [ ] Action principale clairement identifiable.
- [ ] Espacement interne/externe cohérent.
- [ ] Grille stable avec ruptures éditoriales intentionnelles seulement.

### Typographie et contenu
- [ ] Longueur de ligne et interlignage vérifiés.
- [ ] Titres et métadonnées correctement alignés.
- [ ] Labels concis, champs identifiés.
- [ ] Textes longs et noms inhabituels testés.
- [ ] Le sens reste lisible en niveaux de gris.

### Couleur, profondeur et images
- [ ] Contraste WCAG vérifié.
- [ ] États non encodés uniquement en couleur.
- [ ] Élévation cohérente.
- [ ] Images nettes, ratio stable, sujet non coupé.
- [ ] Alt, crédit, source et fallback corrects.
- [ ] Aucun média ou SVG distant arbitraire injecté.

### Interactions et mouvement
- [ ] Chaque contrôle possède focus/pressed/disabled appropriés.
- [ ] Chaque micro-interaction a un déclencheur et un retour clair.
- [ ] L'action reste immédiatement utilisable.
- [ ] Annulation/récupération prévue quand nécessaire.
- [ ] Hover complété par clavier et toucher.
- [ ] prefers-reduced-motion respecté.
- [ ] Aucun faux état, faux progrès ou fausse confirmation.

### Validation
- [ ] Rendu vérifié sur trois largeurs d'écran.
- [ ] Parcours clavier testé.
- [ ] États vides, chargement, erreur et hors ligne testés.
- [ ] Console sans erreur liée au changement.
- [ ] Tests automatiques et manuels rapportés séparément.
- [ ] Diff limité et réversible.

---

## 17. Références détaillées

### Refactoring UI
- [Skill GitHub — refactoring-ui-skill](https://github.com/edisonmbli/refactoring-ui-skill)
- [Attribution et limites de licence du skill](https://github.com/edisonmbli/refactoring-ui-skill/blob/main/ATTRIBUTION.md)
- [Livre Refactoring UI](https://www.refactoringui.com)

### Apple Human Interface Guidelines
- [Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles)
- [Motion](https://developer.apple.com/design/human-interface-guidelines/motion)
- [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)
- [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- [Searching](https://developer.apple.com/design/human-interface-guidelines/searching)
- [Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus)

### Livres EPUB et éditions officielles consultées
- [Designing for the Web — Mark Boulton](https://designingfortheweb.co.uk/) · CC BY-NC-ND 4.0.
- [Graphic Design and Print Production Fundamentals](https://opentextbc.ca/graphicdesign/) · CC BY 4.0, sauf mention contraire.
- [Web Design Primer](https://pressbooks.library.torontomu.ca/webdesign/) · CC BY 4.0, sauf mention contraire.
- [Web Accessibility for Developers](https://pressbooks.library.torontomu.ca/wafd/) · CC BY-SA 4.0, sauf mention contraire.

### Micro-interactions, animation et accessibilité
- [NN/G — Microinteractions in User Experience](https://www.nngroup.com/articles/microinteractions/)
- [NN/G — The Role of Animation and Motion in UX](https://www.nngroup.com/articles/animation-purpose-ux/)
- [NN/G — Executing UX Animations](https://www.nngroup.com/articles/animation-duration/)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [MDN — prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)

**Règle finale :** Oobega doit être immédiatement utilisable comme catalogue, mémorable par son identité et satisfaisant dans ses détails. La qualité vient d'abord de la hiérarchie, des contenus et des états fiables ; les micro-interactions donnent ensuite de la personnalité sans ralentir la personne.
