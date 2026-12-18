# CC Swiper — refonte Android native

## Intent

Reconstruire CC Swiper comme application Android native fiable pour découvrir, trier et organiser le contenu personnalisé des Sims 4 depuis un téléphone, avec un fonctionnement hors ligne et une connexion facultative au Mod Manager sur PC.

## Approches examinées

1. **Android natif + passerelle PC facultative — retenue.** Kotlin et Jetpack Compose pour l'application ; stockage local pour le catalogue et les décisions de l'utilisateur ; un protocole réseau documenté relie l'application au Mod Manager lorsqu'un PC est disponible. Le téléphone reste utile hors connexion.
2. **Application Android seule.** Plus simple à exploiter, mais elle ne peut pas scanner directement les dossiers privés du PC ni transférer le panier au Mod Manager sans service compagnon.
3. **Backend cloud.** Ajoute hébergement, comptes, synchronisation et traitement de données sans besoin confirmé ; écarté pour cette reconstruction locale et privée.

## Objectifs

- Parcourir les CC sous forme de cartes avec galerie et gestes : droite = like, gauche = dislike.
- Conserver likes, dislikes, favoris et panier après fermeture et hors ligne.
- Rechercher, filtrer et classer les contenus ; distinguer installé et non installé lorsque la source le permet.
- Importer/synchroniser un catalogue local et consulter CurseForge lorsque le réseau et une authentification valide sont disponibles.
- Se connecter explicitement au Mod Manager sur le réseau local, découvrir/configurer le serveur, vérifier la connexion et transférer le panier.
- Fournir des états de chargement, erreur, vide et hors ligne vérifiables ; éviter les données de démonstration présentées comme réelles.

## Hors périmètre initial

- Aucun compte utilisateur ni backend cloud.
- Aucun accès silencieux aux fichiers ou au réseau local.
- Aucun scan de dossiers PC directement depuis Android sans passerelle autorisée.
- Aucun secret CurseForge ou jeton d'accès intégré au dépôt ou à l'APK.
- Aucun portage de Sling/Jkop dans l'application native.

## Architecture retenue

- Application Android mono-module au départ, Kotlin, Jetpack Compose et Material 3.
- Architecture en couches légère : UI Compose, ViewModel/état d'écran, cas d'usage et sources de données ; pas de modules ou abstractions sans second besoin réel.
- Room comme source locale de vérité pour les métadonnées importées et les actions utilisateur ; DataStore pour les préférences.
- Accès réseau isolé derrière des clients de source ; WorkManager uniquement pour les synchronisations différées réellement nécessaires.
- Images chargées avec Coil ; les URI et caches restent distincts des métadonnées du catalogue.
- Contrat versionné et authentifié pour la passerelle Mod Manager ; sa compatibilité avec les anciens serveurs Python sera vérifiée avant tout remplacement.
- CurseForge : clé fournie/configurée hors du code, transport HTTPS et validation du contrat réel de l'API avant intégration.
- CI GitHub Actions pour compiler et tester, car le SDK Android local n'est pas disponible dans l'environnement Termux connu.

## Données et invariants

- Une entrée CC possède un identifiant stable par source, un nom, un créateur facultatif, une catégorie, des références d'images, une taille facultative, une progression facultative et une provenance.
- Les actions like/dislike/favori/panier sont persistées localement et ne dépendent pas de la disponibilité du réseau.
- L'état « installé » n'est affiché que lorsqu'une source fiable le confirme ; absence de données n'est pas équivalente à « non installé ».
- Les synchronisations sont idempotentes et ne doivent jamais effacer les décisions locales en cas d'erreur distante.
- Les clés et secrets ne sont jamais journalisés, versionnés ou embarqués dans l'APK.

## Préservation et migration

Les fichiers Sling, Jkop et Python existants restent des références d'audit et ne sont ni compilés ni supprimés par la refonte. Les endpoints et formats existants seront documentés par inspection avant toute compatibilité. Le prototype Kotlin actuel n'est pas repris : sa configuration et son activité sont non compilables.

## Première livraison

Un projet Android propre issu du starter Android officiel, avec identité d'application cohérente, navigation minimale, thème, modèle de données initial, persistance locale testée et pipeline CI. Cette livraison ne prétendra pas inclure les intégrations CurseForge ou Mod Manager tant que leurs contrats n'auront pas été vérifiés.

## Décisions laissées à l'implémentation

L'implémentation choisira les versions stables actuelles des outils Android à partir des sources officielles, fixera les versions et le catalogue Gradle, puis ajoutera uniquement les dépendances justifiées par les premiers cas d'usage. Les détails visuels seront développés autour du parcours de swipe sans inventer de contenu réel.
