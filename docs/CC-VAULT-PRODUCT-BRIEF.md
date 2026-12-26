# CC Vault — brief produit et contrat d'évolution

**Dépôt :** `ja3kies/CC-Swiper`  
**Branche de travail :** `feat/cc-vault-product-foundation`  
**Base :** branche `fix/rust-tauri-design-system` (travail Tauri/Rust existant)  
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
