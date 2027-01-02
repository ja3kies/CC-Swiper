# RULES.md — règles opérationnelles

Règles courtes, valables pour tout changement. La théorie et les sources sont dans [docs/DESIGN-THEORIE.md](docs/DESIGN-THEORIE.md). Les budgets sont dans [LIMITES.md](LIMITES.md). Le design est dans [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md).

## 1. Nommage technique

Toute feature, interaction, mouvement, animation, transition, composant, état et pattern porte son nom technique reconnu (UI, UX, ingénierie) dans le code : classes CSS, variables, fonctions, commentaires, identifiants.

- Exemples : `fade-through`, `crossfade`, `spring-ease`, `skeleton-reveal`, `view-transition`, `focus-visible`, `modal-dialog`, `toast-notification`, `dropdown-menu`, `progressive-disclosure`.
- Pas de nom vague (« anim », « move », « thing », « action ») à la place du nom technique.
- Un même concept garde le même nom dans tout le dépôt.
- Si le nom seul n'est pas clair, ajouter un commentaire à côté.

## 2. Prototype et préversion publique

Pour toute modification visible de l'interface et toute question de design :

1. **Prototyper d'abord** dans une branche, marqué `PROTOTYPE`, isolé du code de production, sans dépendance ni refonte lourde. Ne jamais fusionner le code du prototype.
2. **Publier une préversion** temporaire uniquement, jamais la production. Vérifier le rendu (Playwright, bureau) et donner l'URL exacte.
3. **Retirer après la revue** : dépublier, supprimer les fichiers de prototype et les captures.
4. **Reporter la décision** dans le code de production, retirer `PROTOTYPE`, monter la version du cache service worker si des assets changent.
5. **Garde-fous** : pas de service worker obsolète dans la préversion ; pas de production, pas de poussée sur `main`, pas de PR sans accord de Jan.

## 3. Casse des textes

Décision de Jan, 31/12/2026. Elle s'applique à l'interface, aux pages `catalogue/` et aux documents.

- **Libellés courts : majuscule au début de chaque mot.** Titres, onglets, boutons, en-têtes de tableau, filtres, badges, menus, étiquettes. Exemples : « Filtres Et Tri », « Ajouter Au Panier », « Télécharger Sur Seoul-Soul.Com ». Tous les mots prennent la majuscule, y compris les articles et les prépositions.
- **Phrases et paragraphes : casse phrase normale.** Une majuscule au début, le reste en minuscules. Exemples : les messages d'erreur, les aides, les descriptions, les textes de paragraphe.
- **Noms propres, pseudos de créateurs et titres de CC : jamais recasés.** Ils gardent leur écriture d'origine.
- Une seule règle dans le dépôt : cette section. Ne pas en ajouter une autre dans un autre document.

## 4. Réutilisation

- Chercher l'existant avant de coder : dépendances, composants et patterns déjà dans le dépôt, standards de plateforme, API natives.
- Ne pas réécrire un composant standard s'il peut être composé et adapté aux jetons Oobega.
- Ne pas ajouter de deuxième outil pour une fonction déjà couverte.
- Pas de dépendance nouvelle sans justification : maintenance, licence, accessibilité, poids, sécurité.
- La stack reste du HTML, du CSS et du JavaScript natifs, sans build. Les exceptions sont documentées dans la PR.
- Détail : [docs/DESIGN-THEORIE.md](docs/DESIGN-THEORIE.md).

## 5. Vérification avant de pousser

- Lancer les contrôles de `AGENTS.md` qui couvrent le changement (tests, manifeste, pages générées, cache des aperçus).
- Changement visible : test de fumée et contrôle de contraste AA (`node tests/contrast.mjs`).
- **Chaque modification de design se fait dans les deux thèmes (clair et sombre).** Avant de pousser, vérifier dans les deux thèmes : accessibilité (focus visible, cibles ≥ 44 px, lecteur d'écran) ; contraste WCAG AA ; saturation des couleurs ; adaptabilité (390 px, tablette, bureau).
- Un test qui échoue se corrige, ne se désactive pas.
- Les nombres du catalogue s'écrivent une seule fois, dans les compteurs générés, et la doc les lit. Interdit d'écrire un total à la main.
- Dire ce qui a été vérifié et ce qui ne l'a pas été.
- Après une poussée sur `main`, le workflow `Site en ligne` vérifie le site public.

## 6. Agents, skills et passation

- **Description de skill** : commencer par « use when… » et dire quand l'utiliser. Avec beaucoup de skills, seule une description courte reste visible.
- **Sans personne pour répondre** : prendre la réponse recommandée, l'écrire et continuer. Ne jamais relâcher un contrôle.
- **Règle dure** : un ordre, une donnée, une sécurité ou un test bloquant va dans un contrôle automatique (test, CI, script). Un document seul ne suffit pas.
- **Bilan ou passation** : deux sections, « Vérifié » et « Non vérifié ». Une ligne vérifiée donne la commande exacte et son résultat. Le reste est marqué « supposé », « rapporté » ou « inconnu ».

## 7. Prouver avant d'affirmer

- Toute affirmation factuelle porte une source : URL et citation courte.
- Sans preuve, le statut est « sans piste », pas « confirmé ».
- Un tableau de preuves ne contient pas de ligne « confirmé » sans URL.
- Dire ce qui n'a pas été vérifié et ce qui a été fait par supposition.
- Relire avant de dire que c'est fini : commande et résultat, ou « non vérifié ».
- Une recherche web non lancée ne produit pas de conclusion.

## 8. Travail et communication

- **Budget de dépense** : aucun appel payant (Firecrawl, API facturée) sans accord de Jan, et jamais au-delà du budget de la passe.
- **Propriété des fichiers et des branches** : chaque chantier possède sa branche et ses fichiers. Une branche neuve part de `main`, on ne pousse jamais sur la branche d'un autre chantier.
- **Droit de s'arrêter** : quand un lot ne rapporte plus rien, l'agent s'arrête et le dit, au lieu de continuer.
- **Petits lots finis** : un lot livré, vérifié, poussé, puis le suivant. Un lot complet vaut mieux qu'un gros lot à moitié fait.
- **Journal des décisions** : toute décision de Jan est notée avec sa date et sa raison, pour ne pas la redemander. Voir `docs/decisions.md`.
- **Droit de contredire** : si un agent voit une erreur ou une meilleure voie, il le dit tout de suite, même contre Jan.
- **Format de compte rendu fixe** : fait, preuves, non vérifié, ce qui reste à Jan. Rien d'autre. Voir `skills/preuve-et-rapport.md`.
- **Décisions à froid** : ce qui demande une décision de Jan et n'est pas urgent attend son réveil, dans le scratchpad.
- **Aucun chantier important à l'arrêt** : un chantier important n'a jamais zéro session. Dès qu'il s'arrête, Buffy le relance. Chantiers importants : aperçus, sources et pages CC, crédibilité du catalogue.