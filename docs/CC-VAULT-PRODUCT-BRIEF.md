# CC Vault — brief produit et contrat d'évolution

**Dépôt :** `ja3kies/CC-Swiper`  
**Branche de travail :** `feat/cc-vault-app-shell`  
**Base :** branche `feat/cc-vault-product-foundation` (PR #8, fondation produit)  
**Statut :** fondation produit et recherche ; aucune intégration externe n'est déclarée implémentée par ce document.

## 1. Vision

CC Vault est une application desktop Windows locale-first pour découvrir, collectionner et gérer le Custom Content des Sims 4. Elle réunit une boutique de découverte multi-sources et une bibliothèque locale opérationnelle.

L'expérience doit donner la sensation d'un catalogue premium / online shop, tout en conservant la précision et la sûreté d'un outil de gestion de fichiers. Le produit ne doit pas devenir un dashboard générique ni une copie de SnootySims.

## 2. Produit et périmètre

### Espaces fonctionnels
- **Discover** : catalogue distant normalisé, nouveautés, collections éditoriales, tags et créateurs.
- **My Vault** : favoris, collections, historique, références Raindrop/Pinterest, éléments à retrouver.
- **My Mods** : scan local, aperçu, chemins, état activé/désactivé, doublons, tags personnels et actions réversibles.
- **Downloads** : éléments téléchargés, source, progression, intégrité, erreurs et reprise.
- **Creator pages** : contenus reliés, liens officiels, plateformes et collections.
- **Studio** : outils techniques sur les packages, dont Recolor Studio existant.
- **Connections** : sources connectées, permissions, synchronisation et statut.
- **Settings** : jeu détecté, chemins, sauvegarde, confidentialité et préférences.

Les noms et la navigation définitifs pourront évoluer après validation du flux principal. Ne pas créer un écran distinct pour chaque fonction si une vue intégrée est plus claire.

## 3. Référence SnootySims : mécanismes à adapter

- Taxonomie à plusieurs niveaux avec sous-catégories.
- Recherche avec choix de périmètre et filtres de style Maxis Match / Alpha.
- Mix de découverte et historique récemment consulté.
- Cartes de contenu riches en tags et métadonnées.
- Distinction entre item, pack, fichiers contenus, hébergeur et page source.
- Liste de fichiers dépliable dans une fiche pack.
- Pages créateurs, liens « plus de ce créateur » et collections thématiques.
- Parcours de téléchargement différents selon l'hébergement et les conditions d'accès.
- Dans le Mod Manager : recherche, tags personnalisés, doublons avec chemins, sélection multiple, activation/désactivation et assistant 50/50.

Détails et limites : [CC-VAULT-SNOOTYSIMS-RESEARCH.md](./CC-VAULT-SNOOTYSIMS-RESEARCH.md).

## 4. Principes d'architecture

- Conserver Tauri/Rust comme socle desktop sur cette branche.
- Réutiliser le parseur DBPF et le Recolor Studio ; en faire un outil de CC Vault, pas l'identité entière du produit.
- Garder les opérations filesystem étroites, typées et contrôlées côté Rust.
- Ne jamais exposer une commande shell générique au frontend.
- Ne jamais modifier un package original en place.
- Les données personnelles, scans, favoris, notes, chemins et collections restent locaux par défaut.
- Les intégrations réseau sont isolées derrière des adaptateurs de source.
- Les API keys et tokens ne sont jamais intégrés dans le frontend ou le dépôt.
- Une source externe ne peut déclarer un téléchargement « prêt » que si l'URL et l'accès ont été réellement validés.
- Les opérations locales doivent être réversibles et traçables.

## 5. Modèle de contenu

Distinguer au minimum :
- `CatalogItem` : contenu logique ;
- `Creator` : auteur/créateur ;
- `Collection` : collection éditoriale ou personnelle ;
- `SourceReference` : page où le contenu a été trouvé ;
- `DownloadSource` : destination de téléchargement et conditions ;
- `RemoteFile` : fichier distant annoncé ;
- `LocalFile` : fichier détecté sur le disque ;
- `PackageResource` : ressource DBPF ;
- `PreviewAsset` : image distante ou miniature locale avec provenance ;
- `UserState` : favoris, historique, notes, tags et état local ;
- `IntegrationConnection` : autorisations et état de synchronisation.

Ne pas implémenter une abstraction générique complète avant d'avoir au moins deux cas d'usage réels qui la justifient. Le modèle doit rester simple et évoluer avec les sources prises en charge.

## 6. Priorisation

### P0 — expérience unifiée locale
- Architecture de navigation et shell CC Vault.
- Catalogue visuel et recherche/filtrage.
- Fiches item/pack et provenance.
- My Vault : favoris, collections, historique.
- My Mods : import/scan, aperçu, correspondance et statut.
- Sauvegarde/restauration et opérations réversibles.
- Réintégration de Recolor Studio comme outil.

### P1 — outils de gestion
- Détection de doublons exacts par hash.
- Tags personnalisés et opérations en lot.
- Activation/désactivation avec sauvegarde et vérification.
- Assistant 50/50.
- Import sécurisé ZIP/RAR.
- Détection de conflits DBPF expliquée et non présentée comme une certitude de panne.

### P2 — sources connectées
- CurseForge (API officielle).
- Raindrop.io (OAuth/API ; liens Pinterest et pages CC).
- TSR.
- Nexus Mods.
- Interopérabilité S4MM.

Chaque intégration doit faire l'objet d'une fiche de faisabilité fondée sur sa documentation officielle, ses conditions et ses capacités actuelles. Aucun scraping de contournement.

## 7. Direction visuelle

**Thèse :** une boutique de CC éditoriale qui se transforme naturellement en bibliothèque personnelle et en atelier de gestion.

- Univers Sims reconnaissable par ses couleurs et ses détails, mais identité originale.
- Palette sémantique plumbob/vert, rose expressif, lime en accent rare, bleu/violet/orange pour les catégories uniquement si utiles ; neutres chauds et encre profonde.
- Les images de CC sont le contenu principal ; ne pas enfermer chaque item dans des cartes identiques et épaisses.
- Grilles éditoriales et bandeaux de collection pour Discover ; vue dense et filtrable pour My Mods.
- Typographie contemporaine, tailles lisibles, alignements précis.
- Navigation et contrôles standard, cohérents et accessibles.
- Mouvement discret et utile ; respecter reduced motion.
- États vides, chargement, erreur, succès et absence d'aperçu conçus dès le départ.
- Pas de fausses images, faux créateurs, faux compteurs ou faux statuts de téléchargement dans les vues de production.

## 8. Sécurité et confiance

- Tout package, archive, nom de fichier, chemin et métadonnée externe est une entrée non fiable.
- Valider DBPF, offsets, tailles, compression et limites en Rust.
- Ne pas injecter de données externes dans `innerHTML`.
- Détecter les doublons exacts par hash cryptographique ; les similitudes de nom restent des suggestions.
- Ne jamais supprimer automatiquement les doublons.
- Fermer ou avertir si le jeu est ouvert avant toute modification du dossier Mods, lorsque l'état peut être détecté.
- Proposer backup, dry-run, confirmation, journal d'opération et restauration.
- Préserver les droits et crédits des créateurs ; ne pas re-héberger leurs images ou redistribuer leurs fichiers sans autorisation.
- Respecter les restrictions d'accès et les conditions des plateformes.

## 9. Méthode d'implémentation

1. Lire `AGENTS.md`, `DESIGN.md`, le code, les tests et les PR en cours.
2. Établir le comportement actuel et exécuter les vérifications de base.
3. Découper P0 en tranches verticales réellement utilisables.
4. Pour chaque tranche : contrat, test de régression, implémentation minimale, audit de diff et preuve de fonctionnement.
5. Vérifier l'interface rendue sur Windows, les tailles de fenêtre pertinentes, clavier, focus, contraste et reduced motion.
6. Ne pas fusionner de PR, déployer ou écraser une branche existante sans autorisation.

## 10. Définition de « terminé »

Une fonction n'est terminée que si son parcours réel marche, ses états sont traités, ses données survivent au redémarrage si nécessaire, les erreurs sont récupérables, les tests appropriés passent et le rendu réel a été inspecté.

Une intégration sans authentification, source, test réel ou traitement d'erreur n'est pas terminée. Une maquette statique ne compte pas comme une fonctionnalité.


## 11. Contrat global des interactions

Cette section transforme les principes UX du brief en comportements vérifiables. Elle s'applique aux écrans déjà fonctionnels comme aux espaces à construire. Une interaction ne compte pas comme implémentée parce qu'un contrôle est dessiné : elle doit produire l'effet annoncé, gérer l'échec et rester utilisable au clavier et avec les technologies d'assistance.

### 11.1 Références de conception à grande échelle

Réutiliser des conventions apprises par les utilisateurs dans des produits établis, sans copier leur identité visuelle ni leurs détails propriétaires :

- **Google Photos** — référence pour une bibliothèque visuelle à très grande échelle : sélection d'éléments, actions sur une sélection, navigation entre aperçu et collection. Google indiquait plus de 1,5 milliard d'utilisateurs mensuels en mai 2025. Source : https://blog.google/products-and-platforms/products/photos/google-photos-10-years-tips-tricks/
- **Pinterest** — référence pour la découverte visuelle, l'enregistrement d'idées et l'organisation en collections. Pinterest déclarait 619 millions d'utilisateurs actifs mensuels au T4 2025. Source : https://www.sec.gov/Archives/edgar/data/1506293/000150629326000019/q4-25xpressrelease.htm
- **Notion** — référence pour les collections, le déplacement et la réorganisation de contenus ; Notion annonçait 100 millions d'utilisateurs en septembre 2024. Source : https://www.notion.com/blog/100-million-of-you
- **Apple Human Interface Guidelines — Gestures / Accessibility / Drag and Drop** — référence normative pour les gestes standard, les alternatives accessibles et les retours du glisser-déposer. Sources : https://developer.apple.com/design/human-interface-guidelines/gestures/ · https://developer.apple.com/design/human-interface-guidelines/accessibility/ · https://developer.apple.com/design/human-interface-guidelines/drag-and-drop/
- **Material Design — Gestures / Selection** — référence pour les interactions tactiles courantes, la sélection par appui prolongé et le réordonnancement par glisser-déposer. Sources : https://m3.material.io/foundations/interaction/gestures · https://m1.material.io/patterns/selection.html

Les chiffres d'audience servent uniquement à justifier le choix de produits de référence ; ils ne prouvent pas à eux seuls la qualité d'un motif UX. Les comportements retenus doivent aussi respecter les conventions de plateforme, les tests utilisateurs et les contraintes de CC Vault.

### 11.2 Règles transversales obligatoires

1. **Une action, un résultat explicite.** Chaque commande a un libellé ou nom accessible, un état actif/inactif pertinent et un résultat observable.
2. **Pas de geste exclusif.** Toute action importante accessible par swipe, long press ou drag doit aussi exister dans un contrôle visible ou un menu accessible au clavier.
3. **Pas de conflit de gestes.** Un swipe horizontal sur une ligne ne doit pas intercepter le scroll vertical ; un drag ne doit pas déclencher l'ouverture de l'élément.
4. **Retour immédiat, vérité différée.** Afficher loading/progress pendant le travail ; annoncer le succès uniquement après confirmation réelle. Les erreurs restent visibles et récupérables.
5. **Destructif et réversible.** Préférer Undo / corbeille / désactivation réversible. Demander confirmation seulement pour une action réellement risquée ou difficile à restaurer.
6. **Sélection cohérente.** Tap/clic ouvre ou active ; long press ou mode Sélection permet la sélection multiple ; la barre d'actions groupées apparaît seulement lorsqu'au moins un élément est sélectionné.
7. **Clavier et pointeur.** Toutes les actions essentielles ont un chemin clavier ; focus visible, ordre logique, raccourcis non conflictuels et menus accessibles par clic secondaire lorsque pertinent.
8. **Touch targets et mouvement.** Cibles tactiles confortables, animation utile et liée au geste, respect de reduced motion.
9. **État persistant.** Favoris, collections, tags, historique et préférences survivent au redémarrage lorsqu'ils sont annoncés comme enregistrés.
10. **Pas de faux affordance.** Aucun bouton décoratif, aucune action simulée, aucun compteur ou état de synchronisation inventé.

### 11.3 Matrice des interactions par espace

| Espace | Interactions attendues |
|---|---|
| Discover | Tap/clic pour ouvrir une fiche ; favori/enregistrer ; swipe pour révéler les actions secondaires si le layout le justifie ; filtres combinables ; reset filtres ; navigation créateur/tag ; menu contextuel ; copier le lien source ; conserver recherche, filtres et scroll au retour. |
| My Vault | Sélection simple et multiple ; long press pour entrer en mode sélection sur tactile ; Ctrl/Cmd+clic ou cases à cocher sur desktop ; créer/renommer/dupliquer/supprimer une collection ; drag & drop pour réordonner ; déplacer des éléments entre collections ; Undo après retrait/suppression ; copier/exporter une collection. |
| My Mods | Sélection multiple ; actions groupées ; activation/désactivation ; déplacer vers un dossier ; révéler dans l'Explorateur ; copier nom/chemin/hash ; menus contextuels ; tri et filtres ; drag & drop uniquement pour les opérations réellement prises en charge ; confirmation, sauvegarde et Undo pour les opérations de fichiers. |
| Downloads | Pause/reprise/annulation quand le transport le permet ; retry après erreur ; ouvrir la source ; révéler le fichier local ; copier URL/chemin ; supprimer de l'historique sans supprimer le fichier ; progression et erreur par téléchargement. |
| Fiche CC / pack | Galerie tap/clic, navigation clavier et aperçu ; copier nom, identifiant, source et URL ; enregistrer/retirer ; ouvrir le créateur ; développer/réduire les fichiers du pack ; associer/délier un fichier local ; partager/exporter les références. |
| Studio | Ouvrir/remplacer un package ; sélectionner un nuancier au clavier ; copier l'identifiant de ressource et la couleur HEX ; annuler/rétablir les changements ; réinitialiser ; exporter une copie ; drag & drop avec validation de type ; erreurs de fichier récupérables. |
| Navigation globale | Focus visible ; raccourcis documentés ; retour/fermeture cohérents ; restauration du focus après dialogue ; menus accessibles au clavier ; états actifs annoncés ; aucune action disponible uniquement au survol. |

### 11.4 Roadmap d'implémentation — lots de cinq

Les lots sont limités à cinq changements fonctionnels. Chaque item doit inclure son implémentation, ses états d'erreur/chargement/succès, ses tests et une vérification de non-régression avant de passer au lot suivant.

#### Lot 1 — Studio : interactions immédiates
- [ ] **I-01 — Navigation clavier des nuanciers :** flèches haut/bas, Home/End, Enter/Space ; focus et sélection annoncés ; la souris reste fonctionnelle.
- [ ] **I-02 — Copier l'identifiant de ressource :** action visible et accessible depuis le nuancier sélectionné ; feedback de succès/échec.
- [ ] **I-03 — Copier la couleur HEX :** action visible près de la couleur active ; copie de la valeur réellement appliquée.
- [ ] **I-04 — Undo/Redo couleur :** annuler/rétablir les modifications de couleur sans toucher au package source ; historique réinitialisé lors du changement de nuancier/package.
- [ ] **I-05 — Raccourcis Studio :** ouvrir un package, exporter, Undo et Redo ; ne pas détourner les raccourcis de saisie dans les champs.

#### Lot 2 — Sélection et actions groupées
- [ ] **I-06 — Mode de sélection multi-éléments** dans My Vault et My Mods.
- [ ] **I-07 — Barre d'actions contextuelles** avec nombre sélectionné et actions réellement disponibles.
- [ ] **I-08 — Sélection clavier desktop** (Ctrl/Cmd+clic, Shift+clic lorsque l'ordre est défini).
- [ ] **I-09 — Long press tactile** pour entrer en mode sélection, sans déclencher le clic d'ouverture.
- [ ] **I-10 — Désélection / Tout sélectionner / Inverser la sélection** avec états annoncés.

#### Lot 3 — Actions contextuelles et gestes
- [ ] **I-11 — Menu contextuel** par clic secondaire, clavier et menu tactile.
- [ ] **I-12 — Swipe pour révéler les actions** sur les lignes adaptées ; actions également disponibles sans swipe.
- [ ] **I-13 — Drag & drop de réorganisation** avec poignée, aperçu de destination et annonce clavier alternative.
- [ ] **I-14 — Déplacement entre collections** avec feedback et conservation de l'ordre.
- [ ] **I-15 — Copier les métadonnées et URL** depuis fiches, cartes et menus.

#### Lot 4 — Gestion sûre des fichiers
- [ ] **I-16 — Undo pour désactivation/déplacement/retrait** avec journal de l'opération.
- [ ] **I-17 — Corbeille ou restauration** pour les suppressions gérées par CC Vault.
- [ ] **I-18 — Révéler dans l'Explorateur et copier le chemin**.
- [ ] **I-19 — Drag & drop d'import** avec validation des extensions, tailles et erreurs.
- [ ] **I-20 — Confirmation conditionnelle et détection du jeu ouvert** avant opérations risquées sur Mods.

#### Lot 5 — Feedback, navigation et accessibilité
- [ ] **I-21 — Système unifié de feedback** (loading, progress, success, warning, error).
- [ ] **I-22 — Restauration du focus** après dialogue, navigation et fermeture de fiche.
- [ ] **I-23 — Raccourcis clavier globaux** sans collision avec champs et raccourcis système.
- [ ] **I-24 — Reduced motion et feedback haptique** uniquement sur plateformes compatibles.
- [ ] **I-25 — Audit WCAG 2.2 AA** des noms, contrastes, cibles, focus, clavier et annonces.

### 11.5 Critères de sortie de chaque item

Un item ne passe à « terminé » que si :
- le parcours nominal et au moins un cas d'échec sont testés ;
- l'action fonctionne avec souris/tactile et clavier selon le contexte ;
- l'état visuel et l'état accessible restent synchronisés ;
- aucune action voisine ou navigation existante ne régresse ;
- la persistance est vérifiée si elle est promise ;
- les tests automatisés pertinents passent et le parcours rendu est inspecté sur Windows ;
- le document est mis à jour avec la preuve, les limites et le commit correspondant.

Les lots ne sont pas des objectifs de volume : si une dépendance ou un test bloque un item, le signaler et ne pas le remplacer par une fausse implémentation.
