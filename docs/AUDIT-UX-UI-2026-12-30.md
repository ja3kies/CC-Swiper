# Audit UX/UI — Oobega (CC Swiper)

- **Date :** 30 décembre 2026
- **Dépôt :** [ja3kies/CC-Swiper](https://github.com/ja3kies/CC-Swiper)
- **Branche auditée :** `main`
- **Commit audité :** `54ba4bc39787d619d47f42e527bbeadc56982021`
- **Périmètre :** interface publique, navigation, catalogue, fiches CC, coffre, Mes Mods, La cabine, réglages, responsive et accessibilité.
- **Méthode :** revue statique du HTML, CSS, modules UI et tests présents dans le dépôt, comparés à `RULES.md`, `DESIGN-SYSTEM.md` et aux critères WCAG 2.2 AA pertinents.
- **Limite :** cet audit est fondé sur le code. Aucun parcours n'a été exécuté dans un navigateur et aucune capture desktop/mobile n'a été prise pendant cette revue. Les problèmes de rendu indiqués comme « à vérifier » ne sont donc pas présentés comme des bugs reproduits.

## Synthèse

**Verdict : base UX solide, mais conformité incomplète sur les cibles tactiles, les parcours mobiles et la validation réelle.**

Oobega applique déjà plusieurs principes importants : navigation structurée, recherche et filtres, divulgation progressive, états vides contextualisés, boutons généralement dimensionnés à 44 px, focus visible, prise en charge de `prefers-reduced-motion`, libellés accessibles sur plusieurs commandes icon-only, et confirmations sur certaines opérations destructives.

Les écarts les plus importants ne nécessitent pas une refonte générale. Ils concernent surtout :
1. la barre de navigation mobile et les petites cibles tactiles ;
2. la densité de certains filtres et commandes ;
3. la robustesse des parcours clavier et des dialogues ;
4. la cohérence des retours d'état et de la récupération après erreur ;
5. l'absence de tests automatisés couvrant réellement les parcours UX sur plusieurs tailles d'écran.

## Échelle de priorité

- **P0 — Bloquant :** empêche une tâche essentielle ou crée un risque important d'erreur, de perte ou d'exclusion.
- **P1 — Élevé :** friction importante, problème d'accessibilité ou incohérence qui touche un parcours fréquent.
- **P2 — Moyen :** amélioration de clarté, de cohérence ou de confort.
- **À vérifier :** risque déduit du code, à confirmer par un test navigateur ou appareil réel.

Aucun P0 n'est confirmé par cette revue statique.

## Points positifs à préserver

| Domaine | Éléments observés | Principes respectés |
|---|---|---|
| Navigation | Liens nommés, état actif via `aria-current`, menus avec `aria-expanded`, fermeture avec Échap | Reconnaissance plutôt que mémorisation, cohérence |
| Recherche | Recherche globale, suggestions, recherche contextuelle dans les vues | Reconnaissance, Pareto |
| Catalogue | Aperçu, titre, créateur, état synthétique et fiche détaillée | Divulgation progressive, proximité |
| Filtres | Filtres regroupés, valeurs actives mises en évidence, remise à zéro | Similarité, visibilité de l'état |
| Actions | Boutons principaux et secondaires différenciés ; plusieurs boutons ont une hauteur minimale de 44 px | Hiérarchie, cibles tactiles |
| États vides | Messages distincts selon les vues du coffre, avec une action de sortie pertinente | Prévention des impasses, reconnaissance |
| Modales | Éléments natifs `dialog`, fermeture accessible, fond bloqué, gestion partielle du focus | Contrôle utilisateur |
| Mouvement | Règle globale `prefers-reduced-motion` et variantes statiques pour certains visuels | Accessibilité, confort |
| Sécurité UX | Confirmation avant certaines suppressions et avertissement avant installation de scripts | Prévention des erreurs |
| Design system | Jetons, typographies, couleurs, courbes et conventions documentés | Cohérence systémique |

Références principales : `RULES.md`, `DESIGN-SYSTEM.md`, `assets/styles.css`, `assets/js/ui/card.js`, `assets/js/ui/detail.js`, `assets/js/ui/mods.js`, `assets/js/ui/views.js`.

---

## Constats et recommandations

### UX-01 — Navigation mobile : cibles tactiles sous les 44 px recommandés

**Priorité : P1**

**Preuve dans le code**
- `assets/styles.css:311-314` : barre de navigation fixe en bas sur les écrans de moins de 860 px ; liens avec `padding: 10px 8px` et texte de 12 px.
- `assets/styles.css:338` : sous 420 px, texte réduit à 11 px et padding horizontal à 2 px.
- `index.html` : six destinations principales sont présentes dans cette barre.

**Pourquoi c'est un problème**
La hauteur calculée des liens est inférieure à la cible tactile de 44 × 44 px recommandée par WCAG 2.2 (critère 2.5.8, niveau AA) dans les cas ordinaires. La largeur devient également très réduite sur les petits écrans. Les destinations peuvent être difficiles à toucher sans viser précisément, notamment avec six liens côte à côte.

**Recommandation**
- Garantir une zone interactive d'au moins 44 px de haut et, autant que possible, 44 px de large.
- Sur les écrans étroits, préférer une navigation à cinq destinations prioritaires avec « Plus » ou un menu secondaire plutôt que de compresser six libellés.
- Garder les libellés visibles ou fournir un nom accessible explicite si une icône remplace un libellé.
- Vérifier les zones de sécurité iOS/Android avec `env(safe-area-inset-bottom)`.

**Critères d'acceptation**
- Aucun lien de navigation ne descend sous 44 × 44 CSS px, sauf exception WCAG justifiée par l'espacement.
- À 320, 360, 390 et 430 px, aucun chevauchement ni débordement horizontal.
- Tous les liens restent utilisables au clavier et au lecteur d'écran.

### UX-02 — Contrôles de filtre trop petits dans la boutique

**Priorité : P1**

**Preuve dans le code**
- `assets/styles.css:206-207` : les lignes de cases à cocher ont une hauteur minimale de 32 px.
- `assets/styles.css:143` : les chips, elles, ont une hauteur minimale de 44 px.

**Pourquoi c'est un problème**
Les cases à cocher de la boutique ont une zone d'activation plus petite que les autres contrôles de l'application. L'utilisateur doit viser la case de 18 px plutôt que toute la ligne.

**Recommandation**
- Passer les lignes de filtre à 44 px minimum.
- Faire occuper à la case et à son libellé toute la ligne cliquable.
- Conserver un espacement suffisant entre deux lignes afin d'éviter les activations accidentelles.

**Critères d'acceptation**
- Chaque ligne de filtre offre une zone d'activation de 44 px minimum.
- Le clic sur le texte active/désactive la case.
- L'état coché reste perceptible sans dépendre uniquement de la couleur.

### UX-03 — Navigation mobile trop dense : six destinations permanentes

**Priorité : P1 — à vérifier sur appareil**

**Preuve dans le code**
- `index.html` : Découvrir, Boutique, Cabine, Créateurs, Mon coffre et Mes Mods sont six liens de navigation.
- `assets/styles.css:311-314` et `338` : ces liens sont distribués sur une barre fixe, puis réduits à 11 px sur les écrans de 420 px ou moins.

**Pourquoi c'est un problème**
Même si les libellés restent visibles, six destinations simultanées réduisent l'espace disponible pour chacune et augmentent le coût de repérage. La compression visuelle peut rendre la barre fragile selon la langue, le zoom et la largeur réelle du viewport.

**Recommandation**
- Mesurer la largeur réelle des six libellés en français et en anglais.
- Déplacer les destinations moins fréquentes dans un menu « Plus » ou dans une section secondaire.
- Ne pas réduire davantage la police pour faire tenir les éléments.
- Préserver l'accès direct aux destinations les plus fréquentes.

**Critères d'acceptation**
- Test réussi à 320 px et avec zoom navigateur à 200 %.
- Pas de texte tronqué, de cible superposée ni de défilement horizontal involontaire.
- Ordre de tabulation logique.

### UX-04 — Dialogues : valider le cycle complet de focus et le retour au déclencheur

**Priorité : P1 — couverture de test insuffisante**

**Preuve dans le code**
- `index.html` : plusieurs dialogues natifs sont déclarés, dont `detailDialog`, `linkDialog`, `batchDialog`, `creatorDialog`, `collectionDialog`, `cartDialog` et `remoteDialog`.
- `assets/styles.css:272-282` : styles et dimensions des dialogues.
- `assets/app.js` : logique de restauration du focus après le rendu et fermeture.
- `assets/js/ui/detail.js:113-140` : restauration et synchronisation du focus de la fiche.

**Pourquoi c'est un problème**
Le code contient une gestion de focus, mais la revue statique ne prouve pas que chaque dialogue :
- place le focus au bon endroit à l'ouverture ;
- empêche le focus de sortir du dialogue ;
- revient au déclencheur exact à la fermeture ;
- conserve un ordre de tabulation logique après un rerender ;
- se comporte correctement avec Échap et les lecteurs d'écran.

**Recommandation**
Créer une suite de tests clavier commune à tous les dialogues. Utiliser les comportements natifs de `dialog.showModal()` lorsque possible, sans ajouter de gestion de focus redondante.

**Critères d'acceptation**
- Ouverture : focus placé sur le titre ou le premier contrôle pertinent.
- Tab / Maj+Tab : le focus reste dans le dialogue modal.
- Échap et bouton de fermeture : fermeture effective et retour au déclencheur.
- Aucun élément derrière le dialogue n'est activable pendant son ouverture.
- Test avec NVDA ou VoiceOver, en plus des tests automatisés.

### UX-05 — Certains états d'opération méritent une progression plus explicite

**Priorité : P2**

**Preuve dans le code**
- `assets/js/ui/mods.js:17-19` : fonction de progression.
- `assets/js/ui/mods.js:88-128` : installation de fichiers et progression.
- `assets/js/ui/connections.js:82-98` : import du cache et callback de progression.
- `assets/js/ui/card.js:54-57` : squelettes avec `aria-busy` et message de statut.

**Pourquoi c'est un problème**
Des retours de progression existent, ce qui est positif. Il faut toutefois vérifier que chaque opération longue annonce clairement son état, sa progression et son résultat, y compris lorsque le nombre total est inconnu ou qu'une partie des fichiers est ignorée.

**Recommandation**
- Uniformiser les états : préparation, en cours, terminé, terminé avec éléments ignorés, échec et annulé.
- Employer `role="status"` pour les messages non urgents et `role="alert"` uniquement pour les erreurs nécessitant une attention immédiate.
- Afficher les valeurs numériques quand elles sont fiables ; ne pas inventer de pourcentage.
- Proposer une action de récupération explicite en cas d'échec.

**Critères d'acceptation**
- Toute opération de plus d'une seconde fournit un retour perceptible.
- Le message final précise ce qui a été traité et ce qui a été ignoré.
- Les annonces ne se répètent pas à chaque mise à jour de progression.

### UX-06 — Les actions destructives ne suivent pas encore une convention unique

**Priorité : P2**

**Preuve dans le code**
- `assets/js/ui/mods.js:76` : confirmation avant retrait d'un lot de fichiers ; le texte précise qu'ils sont déplacés et non supprimés.
- `assets/js/ui/coffre.js:43-44` : confirmation de retrait d'un fichier du coffre, avec avertissement de perte possible de l'unique copie.
- `assets/js/ui/connections.js:440` : confirmation avant suppression des vignettes.
- `assets/js/ui/views.js:515-517` : suppression de collection rendue comme chip destructive.

**Pourquoi c'est un problème**
Les confirmations existent, mais le niveau de risque et la possibilité d'annulation varient. Un dialogue natif de confirmation est moins informatif qu'une confirmation contextualisée dans l'interface pour les opérations à conséquences importantes.

**Recommandation**
- Distinguer visuellement « retirer de la liste », « déplacer », « supprimer définitivement » et « effacer toutes les données ».
- Pour une action réversible, privilégier une action immédiate avec toast « Annuler » lorsque cela est techniquement sûr.
- Pour une perte irréversible, expliquer précisément les conséquences et nommer l'objet concerné.
- Éviter les confirmations systématiques pour les opérations sans risque réel.

**Critères d'acceptation**
- Le libellé décrit l'effet réel de l'action.
- La confirmation précise l'objet ou le nombre d'éléments concernés.
- Une voie de récupération est disponible lorsque l'opération est réversible.

### UX-07 — Les statuts des cartes reposent en partie sur un point coloré

**Priorité : P2**

**Preuve dans le code**
- `assets/js/ui/card.js:24-31` : priorité des états et indicateurs.
- `assets/js/ui/card.js:40` : statut textuel accompagné d'un point coloré.
- `assets/styles.css:215-225` : légende des losanges et couleurs des points d'état.

**Évaluation**
Le point coloré n'est pas le seul signal : le texte du statut est également rendu. C'est une bonne pratique. Il faut néanmoins vérifier que les états combinés ne deviennent pas ambigus, car `stateKey` réduit plusieurs propriétés à un état prioritaire unique.

**Recommandation**
- Conserver le libellé textuel.
- Vérifier que les états simultanés (désactivé/téléchargé/installé) sont compréhensibles et que l'ordre de priorité correspond au modèle mental de l'utilisateur.
- Ne pas ajouter de nouvelles couleurs sans légende et sans nom textuel.

**Critères d'acceptation**
- Chaque état a un libellé compréhensible sans couleur.
- Les combinaisons d'états ont une interprétation cohérente entre carte, fiche et Mes Mods.

### UX-08 — Les fiches CC peuvent être très denses sur mobile

**Priorité : P2 — à vérifier visuellement**

**Preuve dans le code**
- `assets/js/ui/detail.js:30-105` : fiche avec galerie, créateur, actions de téléchargement, quatre états, coffre, collections, fichiers, notes et liens.
- `assets/styles.css:283-300` : structure de la fiche et densité des sections.
- `assets/styles.css:322-324` : passage à une colonne et dialogue plein écran sur mobile.

**Pourquoi c'est un problème**
La fiche regroupe de nombreuses fonctions légitimes. Sur petit écran, leur succession peut produire une page très longue et rendre l'action principale moins évidente après défilement.

**Recommandation**
- Garder l'aperçu, le titre, le créateur et l'action principale dans le premier écran.
- Regrouper les fonctions secondaires en sections clairement nommées ; n'utiliser des accordéons que pour les sections réellement secondaires.
- Garder les actions de gestion du fichier près du fichier concerné.
- Éviter de transformer toutes les sections en cartes imbriquées.

**Critères d'acceptation**
- L'action principale est identifiable sans parcourir toute la fiche.
- Les sections secondaires sont scannables et les titres décrivent leur contenu.
- Le dialogue conserve un défilement fluide et un accès évident à la fermeture.

### UX-09 — Les animations sont nombreuses : vérifier la charge et la cohérence des mouvements

**Priorité : P2**

**Preuve dans le code**
- `assets/js/ui/views.js:43-100` : compteur animé et transition du hero.
- `assets/js/ui/views.js:117-160` : apparition des sections et gestion des rails.
- `assets/styles.css:331` : désactivation globale des animations et transitions en mode réduction des mouvements.
- `DESIGN-SYSTEM.md` : règles de mouvement partagées.

**Évaluation**
Le respect de `prefers-reduced-motion` est déjà présent. Le risque n'est donc pas l'absence de réduction, mais l'accumulation d'animations dans une même vue et leur utilité réelle.

**Recommandation**
- Réserver les mouvements les plus visibles aux changements d'état et à la navigation.
- Vérifier que les animations ne retardent pas une action ni ne masquent le contenu.
- Éviter de relancer les animations lors d'un simple changement de favori, de panier ou de filtre.
- Vérifier les performances sur mobile milieu de gamme.

**Critères d'acceptation**
- Les actions restent immédiatement disponibles pendant les animations.
- Les mises à jour locales ne rejouent pas inutilement les animations d'entrée.
- Le mode réduction des mouvements supprime les mouvements non essentiels.

### UX-10 — Cohérence du système de boutons et des commandes icon-only

**Priorité : P2**

**Preuve dans le code**
- `assets/styles.css:33-46` : style de base des boutons.
- `assets/js/ui/card.js:42-43` : boutons favoris et panier avec `aria-label`.
- `assets/js/ui/cabine.js:45-47` : commandes précédent/suivant avec noms accessibles.
- `assets/js/ui/detail.js:47` : commandes de galerie.

**Évaluation**
Les commandes icon-only observées possèdent généralement un nom accessible. Il reste à vérifier que les zones tactiles et les états de focus sont aussi bons que leurs libellés.

**Recommandation**
- Centraliser les tailles minimales des commandes icon-only dans des jetons CSS.
- Prévoir une zone d'activation de 44 × 44 px, même si l'icône visible est plus petite.
- Vérifier les états hover, focus-visible, active, pressed et disabled.
- Utiliser des libellés d'action cohérents : « Ajouter/Retirer », « Activer/Désactiver », « Installer/Désinstaller ».

**Critères d'acceptation**
- Les contrôles icon-only ont tous un nom accessible et une cible tactile suffisante.
- Un état ne dépend jamais uniquement d'une animation ou d'une couleur.
- Les états disabled sont visuellement distincts et ne ressemblent pas à des contrôles actifs.

### UX-11 — Recherche, filtres et contexte : préserver la visibilité des choix actifs

**Priorité : P2 — amélioration**

**Preuve dans le code**
- `assets/js/ui/views.js:421-477` : filtres de la boutique, mise en évidence des filtres actifs et chips récapitulatives.
- `assets/js/ui/views.js:501-533` : onglets, recherche et tri du coffre.

**Évaluation**
Le code fait déjà un effort pertinent de reconnaissance plutôt que mémorisation. Il faut vérifier que le résumé des filtres actifs est toujours visible sur mobile et que l'utilisateur peut retirer un filtre isolément sans perdre les autres.

**Recommandation**
- Conserver un résumé compact des filtres actifs au-dessus des résultats.
- Fournir un retrait individuel et une action globale « Tout effacer ».
- Afficher le nombre de résultats et le contexte de tri sans jargon technique.
- Conserver l'état dans l'URL afin de rendre les vues partageables et restaurables.

**Critères d'acceptation**
- Les filtres actifs restent visibles même lorsque le panneau de filtres est éloigné des résultats.
- Le retour navigateur restaure les filtres et le scroll de manière prévisible.
- L'utilisateur comprend pourquoi un résultat est affiché ou absent.

### UX-12 — Responsive : certains layouts à colonnes fixes nécessitent une validation

**Priorité : P2 — à vérifier visuellement**

**Preuve dans le code**
- `assets/styles.css:198-200` : boutique à deux colonnes, filtre de 280 px.
- `assets/styles.css:226` : filtre réduit à 240 px sous 1100 px.
- `assets/styles.css:311-324` : bascule en une colonne sous 860 px.
- `assets/styles.css:266` : connexions à colonnes fixes avant breakpoint mobile.

**Pourquoi c'est un risque**
Les breakpoints sont présents, mais les largeurs intermédiaires (860–1100 px), le zoom et les fenêtres étroites peuvent créer une zone de densité excessive. Le code seul ne permet pas de confirmer le rendu final.

**Recommandation**
- Tester les largeurs 320, 360, 390, 430, 768, 900, 1024, 1280 et 1440 px.
- Tester le zoom à 200 % et 400 % conformément aux scénarios WCAG pertinents.
- Contrôler les titres longs, les noms de créateurs, les boutons en groupe et les formulaires.
- Préférer `minmax(0, 1fr)`, le retour à la ligne et des breakpoints fondés sur le contenu plutôt que des largeurs fixes supplémentaires.

**Critères d'acceptation**
- Aucun scroll horizontal global à 320 px.
- Pas de texte coupé ou de bouton inaccessible.
- Les contenus restent lisibles à 200 % de zoom et à 400 % dans un viewport équivalent à 320 CSS px.

---

## Tests et couverture existants

Le dépôt contient déjà des tests de contraste et plusieurs tests unitaires / d'intégrité. C'est un socle utile, mais il ne faut pas confondre test de contraste avec audit d'accessibilité complet.

| Couverture | Présence repérée | Limite |
|---|---|---|
| Contraste | `tests/contrast.mjs` | Le script mesure texte, icônes et bordures dans les pages qu'il visite ; les arrière-plans en dégradé sont explicitement ignorés dans le calcul. |
| États et logique | Tests unitaires de catalogue, découverte, cabine, intégrité, liens et métadonnées | Ne vérifient pas le parcours réel au clavier ou au tactile. |
| Responsive | Règles CSS et breakpoints présents | Pas de preuve de tests systématiques multi-viewport dans cette revue. |
| Dialogues | Gestion de focus dans le code | Pas de suite de tests dédiée à tous les dialogues. |
| Lecteurs d'écran | Attributs ARIA présents dans plusieurs composants | Pas de preuve d'une validation NVDA / VoiceOver. |
| Mouvement | Règle `prefers-reduced-motion` | Pas de preuve de mesure des animations et de leur impact sur appareils réels. |

### Suite de tests recommandée

1. **Playwright responsive** : 320, 360, 390, 430, 768, 1024 et 1440 px ; vérifier débordement, cibles, visibilité et ordre des sections.
2. **Parcours clavier** : navigation globale, menus, recherche, fiche CC, ajout de lien, collections, panier, Mes Mods et réglages.
3. **Dialogues** : ouverture, focus initial, confinement, Échap, fermeture, retour au déclencheur.
4. **Accessibilité automatisée** : axe-core sur les vues principales et les dialogues, sans traiter le score comme une preuve suffisante.
5. **Contraste** : thèmes clair et sombre, états hover/focus/pressed/disabled, surfaces en dégradé vérifiées manuellement ou avec une méthode adaptée.
6. **Tactile** : appareil réel ou émulation tactile, avec contrôle des zones de 44 px et des gestes de défilement.
7. **Réduction des mouvements** : activer `prefers-reduced-motion: reduce` et vérifier qu'aucun contenu ou état ne dépend de l'animation.

## Plan de correction priorisé

| Lot | Constats | Travail | Priorité |
|---|---|---|---|
| 1 | UX-01, UX-02 | Corriger les cibles tactiles de navigation et de filtres | P1 |
| 2 | UX-03, UX-12 | Valider les breakpoints et simplifier la navigation mobile si nécessaire | P1/P2 |
| 3 | UX-04 | Tests clavier et lecteurs d'écran des dialogues | P1 |
| 4 | UX-05, UX-06 | Harmoniser progression, confirmations et annulation | P2 |
| 5 | UX-07, UX-10 | Audit de cohérence des états et contrôles icon-only | P2 |
| 6 | UX-08, UX-09, UX-11 | Affiner densité des fiches, animations et filtres actifs | P2 |

## Référentiel utilisé

- `RULES.md` — principes UX, charge cognitive, divulgation progressive, cohérence, retours d'état et règles typographiques.
- `DESIGN-SYSTEM.md` — jetons, typographie, couleurs, animations et composants.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) — notamment 1.4.3 Contraste minimum, 2.4.7 Focus visible, 2.4.11 Focus non masqué (minimum), 2.5.8 Taille de la cible (minimum), 3.3.1 Identification des erreurs et 4.1.3 Messages d'état.
- [W3C — Understanding Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).

## Conclusion

Oobega possède déjà une base visuelle et fonctionnelle structurée. Les priorités ne sont pas d'ajouter des effets ou des composants, mais de rendre les interactions mobiles plus confortables, de prouver le bon fonctionnement des dialogues au clavier et d'étendre les tests aux vrais parcours utilisateur.

**Ne pas lancer une refonte visuelle globale sur la base de cet audit statique.** Corriger d'abord les cibles tactiles, vérifier les parcours mobiles et les dialogues, puis réaliser une revue visuelle sur navigateur avec captures à plusieurs tailles d'écran.
