# CC Vault — analyse fonctionnelle de SnootySims

**Date d'observation :** 27 décembre 2026  
**Périmètre :** pages publiques de SnootySims et page publique de présentation de SnootySims Mod Manager.  
**Méthode :** observation boîte noire de l'interface, des parcours, des états et des informations publiquement visibles. Aucune tentative d'accès au code privé, aux endpoints internes, aux données de compte ou aux contenus protégés.

Cette étude identifie des mécanismes produit à réinterpréter pour CC Vault. Elle ne recommande pas de copier le code, les textes, les visuels, la marque ou les données de SnootySims.

## 1. Ce que fait le catalogue SnootySims

### 1.1 Découverte multi-catégories
Le site organise un vaste catalogue en grandes familles — Mods, Hair, Clothing, Skin & Body, Furniture & Decor, Themed CC, Makeup & Beauty — puis en sous-catégories très spécifiques. Les catégories et sous-catégories exposent des volumes de résultats, ce qui aide à comprendre l'étendue d'un rayon avant de l'ouvrir.

**À reprendre dans CC Vault**
- Une taxonomie hiérarchique adaptée au vocabulaire réel des Simmers.
- Des catégories secondaires accessibles depuis le catalogue, sans transformer la navigation en menu interminable.
- Des compteurs calculés à partir des données réellement disponibles.
- Des pages de collection éditoriales et des thèmes transversaux : cottagecore, Y2K, gothique, kawaii, etc.
- Des catégories locales supplémentaires pour CAS, Build/Buy, gameplay, scripts, overrides et contenus Tray lorsque les données le permettent.

### 1.2 Recherche avec périmètre explicite
La page Explore présente un champ de recherche et un sélecteur de périmètre : tout, fiches CC ou publications SnootySims. Elle propose également des filtres de style, notamment Maxis Match et Alpha, avec une action de réinitialisation.

**À reprendre**
- Une recherche unifiée avec périmètre explicite : toute la bibliothèque, catalogue distant, favoris, local installé, collections et sources connectées.
- Des filtres combinables, visibles et réinitialisables.
- Des filtres de style Maxis Match / Alpha, sans les confondre avec la catégorie fonctionnelle.
- Des filtres de provenance, disponibilité, format, état local et compatibilité lorsqu'ils sont connus.
- Une URL ou un état de recherche partageable/exportable lorsque cela respecte la confidentialité.

### 1.3 Mélange de découverte et historique
La page expose « New mix » et « Recently viewed ». Le premier relance une sélection de découverte ; le second permet de revenir vers les éléments consultés.

**À reprendre**
- Un flux « Découvrir » qui varie réellement les propositions, sans simplement mélanger les mêmes premiers résultats.
- Un historique local des éléments consultés.
- Des recommandations explicables par catégorie, tags, créateurs suivis ou collections, avec une option pour désactiver la personnalisation.
- La conservation de la requête et des filtres lors du retour depuis une fiche.

### 1.4 Cartes enrichies et fiches détaillées
Les entrées peuvent présenter un titre, un créateur, des tags, un style, une date, un nombre de fichiers, un format, une taille totale et une liste de fichiers partiellement dépliable. Certaines fiches représentent un pack contenant plusieurs fichiers, plutôt qu'un fichier isolé.

**À reprendre — priorité élevée**
- Distinguer clairement un **item**, un **pack/collection**, un **fichier téléchargeable** et une **référence web**.
- Afficher les métadonnées uniquement lorsqu'elles sont confirmées.
- Afficher les tags comme des filtres navigables.
- Montrer le nombre de fichiers, les formats et la taille quand ils sont connus.
- Déplier la liste des fichiers d'un pack sans quitter le catalogue.
- Proposer une fiche détaillée avec aperçu, créateur, source originale, description, tags, fichiers, statut local et historique des actions.
- Permettre de relier plusieurs fichiers installés à un même pack en conservant la provenance.

### 1.5 Provenance et destination de téléchargement
Les fiches distinguent l'hébergement SnootySims, Patreon ou d'autres sources, et présentent des chemins d'action différents selon le cas : téléchargement direct, saut vers Patreon, page de détails ou téléchargement soumis à des conditions d'accès.

**À reprendre**
- Un badge de provenance/hébergement distinct du nom de la plateforme de découverte.
- Des actions qui reflètent la destination réelle : ouvrir la source, accéder à la page du créateur, télécharger un fichier direct ou suivre un assistant.
- L'affichage explicite des conditions d'accès (compte, adhésion, Early Access, lien externe), sans prétendre contourner ces conditions.
- Une trace de la source originale et de l'URL de téléchargement distincte.
- Un statut « lien vérifié le… » uniquement si une vérification réelle a eu lieu.

### 1.6 Créateurs et curation
Le site met en avant des créateurs, propose des pages « More by this creator », des listes thématiques et des collections éditoriales.

**À reprendre**
- Des pages/profils créateurs avec leurs liens officiels et leurs contenus reliés.
- Des créateurs suivis et une section « nouveautés des créateurs suivis ».
- Des collections curatoriales pouvant regrouper plusieurs sources.
- Une séparation entre créateur original, site qui référence l'item et hébergeur du fichier.

## 2. Ce que fait SnootySims Mod Manager

La page publique du Mod Manager décrit une application Windows qui complète le catalogue web. Les fonctionnalités annoncées dans la bêta observée sont :

| Fonction | Mécanisme observable/documenté | Adaptation CC Vault |
|---|---|---|
| Découvrir et installer | Parcourir SnootySims dans l'application ; installer certains téléchargements directs ou suivre un assistant pour les sites créateurs. | Un navigateur de sources intégré, mais avec une politique d'intégration par domaine et des étapes de téléchargement explicites. |
| Organiser | Rechercher par nom, créateur et catégorie ; ajouter/modifier ses tags. | Tags personnels en plus des tags de catalogue, recherche combinée et collections. |
| Doublons | Comparer les doublons détectés et leurs chemins ; choisir quelle copie garder avant désactivation/suppression. | Détection exacte par hash, groupes de copies et opérations réversibles ; distinguer doublon exact et conflit de ressources DBPF. |
| Méthode 50/50 | Parcours guidé par rounds pour isoler un CC problématique ; l'utilisateur teste dans le jeu et l'application garde la trace. | Assistant de diagnostic qui mémorise les lots testés, les exclusions et les résultats sans prétendre diagnostiquer automatiquement le jeu. |
| Gestion de collection | Aperçus, sélection multiple, activation/désactivation ; import de packages, scripts et archives ZIP/RAR. | Vue locale visuelle, sélection multiple, activation/désactivation, import contrôlé et opérations avec aperçu/confirmation. |

La page conseille aussi de sauvegarder Mods et Saves, de fermer le jeu avant toute modification des Mods, et de garder tous les fichiers de l'application portable ensemble.

**Conséquence produit :** CC Vault doit traiter les opérations locales comme des opérations sensibles. Il faut détecter si le jeu est en cours d'exécution lorsque c'est techniquement possible, avertir avant modification, privilégier la désactivation réversible, conserver les chemins d'origine et proposer une sauvegarde/restauration.

## 3. Concepts à intégrer au modèle de données

Ne pas stocker toutes les informations dans un unique objet « CC ». Les sources décrivent des entités différentes.

- **CatalogItem** : fiche normalisée d'un CC ou mod, avec titre, description, catégorie, tags, style et créateur.
- **Creator** : identité du créateur, liens officiels, sources et items associés.
- **Collection** : ensemble éditorial ou personnel d'items.
- **SourceReference** : page où l'item a été découvert ou référencé.
- **DownloadSource** : destination réelle du fichier, plateforme d'hébergement, type de lien, restrictions et état de vérification.
- **RemoteFile** : fichier annoncé dans un pack, avec nom, extension, taille et URL lorsqu'elles sont publiquement disponibles.
- **LocalFile** : fichier présent dans le Mods folder, son chemin, taille, dates et hash.
- **PackageResource** : ressources DBPF analysées, identifiants TGI et métadonnées extraites.
- **PreviewAsset** : image, miniature du cache local ou image distante, avec source, crédit, droits/conditions, date de vérification et niveau de confiance.
- **UserState** : favoris, historique, notes, tags personnels, collections et état d'installation.
- **IntegrationConnection** : compte/service connecté, permissions accordées, état de synchronisation et dernière synchronisation.

Les relations doivent permettre à un même item d'avoir plusieurs fichiers locaux, plusieurs références web, plusieurs sources de téléchargement et plusieurs aperçus.

## 4. Priorités recommandées

### P0 — cœur de CC Vault
1. Catalogue visuel avec recherche, filtres combinables et taxonomy.
2. Fiches riches distinguant item, pack, fichiers et source.
3. Pages créateurs et navigation par tags.
4. Favoris, collections personnelles et historique récemment consulté.
5. Bibliothèque locale unifiée avec statut découvert / sauvegardé / téléchargé / installé / désactivé.
6. Aperçus du cache local et correspondances Mods, en conservant les données sur l'appareil.
7. Import/export et sauvegarde des données personnelles.
8. Gestion locale réversible, chemins exacts, doublons et sélection multiple.

### P1 — outils avancés de gestion
1. Détection de doublons exacts via hash.
2. Détection de conflits DBPF avec preuves et niveaux de confiance distincts.
3. Assistant 50/50 avec historique des rounds.
4. Tags personnels, collections intelligentes et créateurs suivis.
5. Import d'archives avec extraction sécurisée et aperçu du contenu.
6. Assistant de téléchargement par source, uniquement pour les flux autorisés et techniquement pris en charge.

### P2 — écosystème et intégrations
1. CurseForge, via API officielle et conditions applicables.
2. Raindrop.io via OAuth et API, pour importer les favoris et résoudre les liens source.
3. TSR et Nexus Mods, avec les possibilités réellement autorisées.
4. Import de liens Pinterest/Raindrop comme références d'inspiration, sans les confondre avec un fichier CC disponible.
5. Interopérabilité S4MM, après étude des formats et workflows exposés.

## 5. Règles d'intégration et limites

- Ne pas contourner les paywalls, connexions, restrictions d'accès, mécanismes anti-bot ou limites de téléchargement.
- Ne pas automatiser l'extraction d'un site sans vérifier ses conditions, robots, permissions, quotas et règles d'attribution.
- Préférer les API officielles, flux publics, liens directs fournis par les créateurs et imports initiés par l'utilisateur.
- Ne pas re-héberger les images de créateurs par défaut ; conserver URL, crédit et provenance.
- Ne pas supposer qu'un fichier PACKAGE contient une miniature représentative.
- Ne pas déduire qu'un item est installé uniquement à partir d'un nom de fichier approximatif.
- Ne pas présenter un doublon de nom comme un doublon binaire : comparer les hash.
- Ne pas présenter une collision DBPF comme un conflit de gameplay certain.
- Ne jamais supprimer ou remplacer silencieusement des fichiers.
- Distinguer les informations vérifiées, déclarées par une source, inférées et inconnues.

## 6. Direction UX à retenir

S'inspirer des mécanismes, pas de l'habillage de SnootySims :

- Une vraie expérience de boutique éditoriale pour la découverte.
- Une vue bibliothèque plus dense et opérationnelle pour les fichiers installés.
- Des fiches produit qui font le pont entre la découverte en ligne et les fichiers locaux.
- Des pages créateurs et collections qui facilitent l'exploration.
- Un historique de navigation et une découverte renouvelable.
- Des actions adaptées à la provenance réelle du téléchargement.
- Un assistant de diagnostic qui accompagne l'utilisateur sans masquer les risques.

Le résultat doit conserver l'identité visuelle propre de CC Vault et ne doit pas reproduire les textes, images, logos, composants propriétaires ou la structure exacte de SnootySims.

## 7. Sources publiques observées

- SnootySims — [Accueil et catalogue](https://snootysims.com/)
- SnootySims — [Explore Furniture & Decor](https://snootysims.com/explore-build-buy/)
- SnootySims — [Archives Custom Content](https://snootysims.com/cc/custom-content/)
- SnootySims — [Présentation du Mod Manager](https://snootysims.com/snootysims-mod-manager/)
- SnootySims — [À propos et valeurs de crédit des créateurs](https://snootysims.com/snootysims-about-us/)

Les fonctionnalités du Mod Manager sont celles décrites sur sa page publique de présentation, pas une inspection de son binaire ou de son code interne. Les détails d'implémentation du site restent inconnus lorsqu'ils ne sont pas exposés publiquement.
