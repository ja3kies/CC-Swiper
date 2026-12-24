# CC Swiper — règles de travail et de référence

## Règle P0 — Inspection obligatoire des vidéos de référence

**Priorité : critique. Cette règle est obligatoire pour toute tâche qui s'appuie sur une vidéo fournie par l'utilisateur.**

Une vidéo de référence constitue une source de spécifications visuelles et fonctionnelles. Elle ne doit jamais être traitée comme une simple inspiration facultative. Son contenu réel doit être inspecté et compris avant toute décision ou implémentation qui en dépend.

### 1. Examiner réellement la vidéo

L'agent DOIT :

- Visionner la vidéo en entier, du début à la fin, et non uniquement l'introduction ou quelques images choisies.
- Examiner les séquences, écrans, états d'interface, interactions, animations, transitions et textes visibles.
- Étudier attentivement les comparaisons « Before / After » : elles peuvent révéler précisément le problème initial, le changement attendu et le bénéfice recherché.
- Revoir les passages difficiles à comprendre, au besoin en ralentissant la lecture ou en extrayant des images à une meilleure résolution.
- Utiliser l'OCR ou l'extraction d'images si du texte affiché est trop petit ou difficile à lire.
- Distinguer clairement les faits observés, les interprétations raisonnables et les éléments impossibles à vérifier.

**Interdiction absolue de prétendre avoir analysé une vidéo qui n'a pas été effectivement visionnée. Ne jamais inventer un détail manquant ni déduire le contenu d'une vidéo à partir de son seul nom, de son URL ou d'une description partielle.**

Si la vidéo n'est pas accessible ou ne peut pas être lue, l'agent doit le signaler explicitement et demander un format exploitable (fichier, captures ou extraits). Il ne doit pas poursuivre comme si l'analyse avait été faite.

### 2. Donner au contenu de la vidéo le poids qu'il mérite

Lorsque l'utilisateur fournit une vidéo pour guider une tâche, son contenu doit avoir un poids important dans l'analyse et les décisions. Les observations pertinentes doivent être considérées comme des exigences de référence, sauf conflit explicite avec une demande de l'utilisateur, une contrainte technique réelle ou une exigence de sécurité.

L'agent ne doit pas se limiter à citer ou résumer les principes présentés. Il doit les traduire en décisions concrètes pour CC Swiper : structure de l'information, hiérarchie visuelle, composants, comportements, interactions, retours d'état et parcours utilisateur.

Ne pas appliquer mécaniquement chaque principe : vérifier sa pertinence pour le produit, son contexte et le problème traité.

### 3. Procédure obligatoire avant l'implémentation

Avant de modifier le code, l'agent doit :

1. Terminer l'inspection de la vidéo.
2. Dresser un relevé concis des observations pertinentes, avec les timestamps lorsque cela est possible.
3. Identifier les principes de design ou comportements démontrés.
4. Relier chaque observation utile à un écran, composant ou parcours concret de CC Swiper.
5. Décrire le changement attendu et le résultat utilisateur recherché.
6. Identifier les contraintes, contradictions et risques de régression.
7. Définir comment le résultat sera vérifié.

En cas de contradiction avec une hypothèse existante, l'agent doit examiner l'écart et expliquer sa décision au lieu d'ignorer silencieusement la référence.

### 4. Vérification après implémentation

Une fois le changement réalisé, l'agent doit comparer le résultat réel à la vidéo et aux observations relevées.

Vérifier au minimum, lorsque ces aspects sont concernés :

- La hiérarchie visuelle, les regroupements et la proximité des éléments.
- Les espacements, alignements, proportions et densité d'information.
- Les états des composants et les retours d'interaction.
- Les animations, transitions et comportements démontrés.
- La divulgation progressive et la visibilité des informations utiles.
- Les différences entre l'état initial et le résultat attendu.
- La cohérence sur les différents écrans, tailles et états concernés.

Une compilation réussie ou une ressemblance superficielle ne suffit pas à valider le travail. Les tests adaptés et les vérifications visuelles/fonctionnelles doivent être exécutés lorsque l'environnement le permet.

### 5. Conditions de blocage

La tâche ne peut pas être déclarée terminée si :

- La vidéo n'a pas été inspectée en entier.
- Des démonstrations importantes ont été ignorées.
- Des détails ont été inventés ou présentés comme certains sans preuve.
- Les principes observés n'ont pas été traduits en décisions concrètes.
- Le résultat n'a pas été comparé à la référence.
- Une impossibilité d'accès à la vidéo a été dissimulée.

### Principe directeur

**Inspecter d'abord. Comprendre ensuite. Spécifier, puis implémenter. Enfin, vérifier le résultat par rapport à la vidéo originale.**

Les vidéos fournies par l'utilisateur sont des éléments de preuve et des références de travail : leur contenu doit influencer matériellement l'implémentation dès lors qu'il est pertinent.
