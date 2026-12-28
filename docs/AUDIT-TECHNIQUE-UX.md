# Audit technique et UX — CC-Swiper

> État de référence : audit statique du dépôt et du parcours utilisateur réalisé le 28 décembre 2026 sur `feature/tsr-clipboard-integration`. Les constats viennent du code/configuration examinés. Les tests nécessitant Windows, un navigateur ou un compte TSR réel restent à effectuer.

## 1. Synthèse — risques critiques

### P0 — bloquants
- **Build Rust/Tauri incohérent** : `Cargo.toml` active `dialog-open` et `dialog-save`, mais `tauri.conf.json` désactive toute l'allowlist (`all: false`). Le contrôle CI Rust échoue avant les tests.
- **Application web non autonome** : le frontend appelle des commandes Tauri. Un build Vite réussi ne garantit pas le fonctionnement dans un navigateur ordinaire.
- **Risque de corruption DBPF** : détection/modification des couleurs par heuristique de triplets RGB dans des données binaires. Sans validation du type de ressource et fixtures DBPF réelles, des ressources arbitraires peuvent être altérées.
- **Persistance fragile** : un JSON illisible est silencieusement remplacé par une liste vide dans certains chemins ; la sauvegarde supprime l'ancien fichier avant renommage ; aucun verrou ne protège les écritures concurrentes.

### P1 — importants
- Le téléchargement TSR dépend d'endpoints AJAX et paramètres non documentés/stables, sans test de bout en bout avec session réelle.
- Délai fixe de 15 secondes sans progression ni adaptation à l'état réel du site.
- Plusieurs clics peuvent lancer des téléchargements concurrents/dupliqués.
- L'ajout à la file n'est pas confirmé avant de poursuivre le téléchargement.
- La réponse `ok` du Native Messaging Host n'est pas vérifiée avant suppression de l'association locale du téléchargement.
- Les téléchargements interrompus/échoués peuvent laisser des associations obsolètes.
- `mark_download` copie le fichier avant de vérifier l'existence de l'entrée : fichier orphelin possible.
- ZIP/RAR/7z sont acceptés mais aucune extraction ni installation Mods n'est prévue.
- Le watcher clipboard ne détecte pas les URLs intégrées dans du texte libre ; il traite les lignes entières et gère mal la ponctuation finale.
- L'événement `copy` lit uniquement `text/plain` et la sélection : l'URL réelle d'un lien HTML copié n'est pas garantie.
- La capture depuis la barre d'adresse dépend du watcher natif desktop.
- Les manifests et filtres ciblent `www.thesimsresource.com`, pas uniformément le domaine nu.
- Les sélecteurs DOM du créateur sont génériques et non validés sur les différentes pages TSR.
- Les fichiers téléchargés sont conservés dans le dossier Downloads du navigateur puis copiés dans CC-Swiper : doublons et espace disque supplémentaire.
- L'association fichier/item n'est pas robuste pour tous les noms et URLs CDN.
- Le flux AJAX ne gère pas explicitement toutes les erreurs de session, challenges, réponses inattendues et changements du site.

## 2. Données, concurrence et résilience
- Aucun verrou inter-processus sur le JSON de la file.
- Nom de fichier temporaire fixe : collisions possibles entre processus.
- Suppression du JSON original avant renommage : perte possible en cas de panne.
- Parsing masqué par `unwrap_or_default()` dans certains chemins.
- Opérations fichier et métadonnées non transactionnelles : fichiers orphelins/états incohérents possibles.
- Pas de sauvegarde/récupération du catalogue corrompu.
- Watcher clipboard dans un thread qui interroge le presse-papiers toutes les 800 ms ; arrêt/reprise Windows à tester.
- Concurrence entre fenêtres/processus et appels répétés au host non couverts.

## 3. Parcours utilisateur — défauts
### Installation et connexion
- Aucun indicateur de santé extension ↔ Native Messaging Host.
- Onboarding incomplet pour installer extension et host.
- Erreurs host absent, permissions ou extension non installée sans état dédié.

### Capture du lien et fiche
- Capture fragile des URLs dans texte libre, liens copiés et URLs ponctuées.
- Capture barre d'adresse uniquement si watcher desktop activé.
- Domaine nu non couvert de façon homogène.
- Succès de persistance pas toujours confirmé.
- Miniature collectée mais non affichée.
- Métadonnées créateur/catégorie basées sur sélecteurs non garantis.
- Pas de suppression, relance, correction, recherche, filtre ou tri de la file.

### Téléchargement et après
- Pas de progression claire pendant le délai TSR.
- Pas de garde anti double-clic/concurrence.
- Erreurs droits/session/challenge sans reprise guidée.
- États attente, préparation, téléchargement, échec, téléchargé et importé incomplets.
- Copie locale peut échouer après téléchargement navigateur sans reprise fiable.
- Archives non extraites ; pas de détection `.package`/`.ts4script`, installation Mods, déduplication, sauvegarde ou rollback.
- Chemin de fichier non actionnable ; pas d'action ouvrir dossier.
- Pas de réparation/reprise après téléchargement incomplet.

## 4. Interface et accessibilité
- Branding incohérent : « Recolor Studio », « Mod Manager » et « Recolor Studio » alors que TSR devient central.
- Pas de navigation claire entre bibliothèque, file TSR, recoloration et installation.
- `#clipboard-watch` sans style de base cohérent.
- Miniatures absentes des cartes TSR.
- Liens sans états hover/focus visibles partout.
- Progression et erreurs insuffisamment contextualisées.
- État vide sans guide d'installation extension/host.
- Pas de thème sombre.
- Largeur minimale Tauri de 760 px limitant les petites fenêtres.
- Pas de favicon ni Open Graph.
- Logo en `href="#"` sans vraie navigation.
- `label` employé comme texte décoratif plutôt que label de champ associé.
- Boutons swatch sans `aria-pressed`.
- Dropzone avec rôle bouton : vérifier clavier et annonces lecteur d'écran.
- `aria-live` partagé entre recoloration et TSR, statuts susceptibles de s'écraser.
- Pas de `aria-describedby` pour expliquer la dropzone.
- Miniatures non rendues, donc aucun texte alternatif associé.

## 5. Contraste WCAG AA
Cible texte courant : 4,5:1.

| Premier plan | Fond | Contraste | Résultat |
|---|---|---:|---|
| `#77776D` | `#F7F5F0` | 4,15:1 | Échec |
| `#85897F` | `#F7F6F1` | 3,30:1 | Échec |
| `#4D8A35` | `#F7F5F0` | 3,85:1 | Échec |
| `#FFFFFF` | `#4D8A35` | 4,20:1 | Échec |
| `#356A27` | `#EAF3E4` | 5,69:1 | Réussite |

## 6. Déploiement, CI et compatibilité
- Build Vite frontend : réussi lors de l'audit.
- Syntaxe JS extension : vérifiée avec succès.
- Tests Rust : bloqués par incohérence Cargo/Tauri avant exécution.
- Clippy : non exécuté après échec précédent.
- Déploiement Cloudflare de la PR signalé en échec ; aucun aperçu confirmé.
- GitHub Pages existant correspond à l'ancienne version, pas à la nouvelle app.
- Vite ne définit pas de base adaptée au sous-chemin `/CC-Swiper/` ; références absolues `/style.css` et `/main.js` risquent de casser sur Pages.
- L'interface actuelle dépend de Tauri et n'est pas un site autonome sans adaptation.

## 7. Tests manquants
- Intégration Native Messaging : framing, messages invalides, host absent, réponses d'erreur.
- Watcher clipboard Windows : URLs multiples, texte libre, ponctuation, changements rapides, presse-papiers inaccessible.
- Tests JS de capture DOM, permissions, service worker, téléchargements et reprises.
- E2E Playwright Chrome et Firefox.
- Parcours TSR réel : session connectée/expirée, challenge, accès refusé, item indisponible.
- Fixtures DBPF réelles, non-régression et round-trip.
- Concurrence et récupération après corruption/panne du catalogue.
- Tests accessibilité, responsive et inspection visuelle.
- Installation/compilation Windows propre et vérification registre Native Messaging.

## 8. Plan de correction priorisé
### A — fiabiliser clipboard TSR
- Extraire les URLs depuis texte libre, lignes multiples et ponctuation.
- Couvrir domaine nu et `www` dans manifests/filtres.
- Confirmer chaque opération Native Messaging et gérer les erreurs.
- Conserver/rejouer les échecs d'association téléchargement.
- Empêcher doubles téléchargements et rendre le délai visible.
- Ajouter tests unitaires URL/messages host.

### B — protéger les données
- Signaler explicitement les JSON corrompus au lieu de repartir à vide.
- Écriture atomique sans supprimer l'original avant remplacement.
- Verrou et noms temporaires uniques.
- Vérifier l'entrée avant copie du fichier.
- Récupération et tests de panne.

### C — build et sécurité
- Aligner features Tauri et allowlist.
- Valider les ressources DBPF et supprimer toute mutation heuristique non sûre.
- Ajouter fixtures et tests round-trip.

### D — UX
- Clarifier architecture/navigation.
- Afficher miniature, créateur, statut et progression.
- Ajouter recherche, filtres, suppression, relance et ouverture dossier.
- Ajouter onboarding et diagnostic de connexion.
- Corriger contraste, focus, sémantique et responsive.

### E — import Sims 4
- Extraire les archives avec limites de sécurité (taille, chemins, traversal).
- Détecter `.package` et `.ts4script`.
- Prévisualiser, dédupliquer, sauvegarder et installer avec rollback.
- Tester sur un dossier Mods de test.

## 9. Limites
Revue statique du code et des résultats CI disponibles au moment de la rédaction. Les comportements dépendant du compte TSR, différences Chrome/Firefox, installation Windows, rendu visuel réel et manipulation de vrais DBPF nécessitent des essais dans leurs environnements. Ces points ne sont pas considérés comme validés.

## 10. Corrections vérifiées — session du 28 décembre 2026

Cette section remplace les constats correspondants des sections 1 à 7 lorsque le statut indique « corrigé et vérifié ». Les comportements dépendant de Tauri, d'un navigateur réel ou d'un compte TSR restent non vérifiés ici.

### Corrigé et vérifié
- **CI Rust (icône Windows manquante)** : `icons/icon.ico` et les PNG d'application sont générés par `scripts/generate_icons.py`, déclarés dans `tauri.conf.json` (`bundle.icon`). Le contournement `TAURI_CONFIG` qui désactivait le bundle a été retiré du workflow. Vérifié : `cargo test --lib` et `cargo clippy --all-targets -- -D warnings` passent ; le build frontend et les vérifications JS/manifests/icônes passent.
- **Parsing TSR** : extraction limitée au chemin (requête/fragment ignorés), rejet des ports non standard, de l'userinfo, des domaines ressemblants et des identifiants non numériques ou nuls, support `/id/`, `/itemId/`, `/downloads/details/.../id/` et `/downloads/<n>` hérité, ponctuation de copie (dont guillemets français). Couvert par des tests unitaires.
- **Native Messaging** : validation des types et champs, limites de taille (URL, titre, créateur, catégorie, chemin, frame 1 Mio), URL de miniature http(s) uniquement, JSON malformé signalé par une réponse structurée sans arrêt du host, erreur de cadrage signalée puis sortie propre, type inconnu refusé. Tests de framing, messages invalides et aller-retour `download_completed`.
- **Stockage Rust** : chemins injectables pour les tests, verrou inter-processus conservé, écriture atomique conservée, JSON corrompu signalé sans écrasement, déduplication qui complète les métadonnées manquantes, refus des fichiers vides/illisibles/non pris en charge, nom de destination unique sans écrasement, suppression de la copie si la persistance échoue, retrait d'une entrée sans suppression du fichier téléchargé. Tests : corruption, concurrence (8 threads), transitions de `mark_download`, suppression.
- **Extension** : validation des messages et de l'URL de téléchargement (https uniquement), garde anti-double téléchargement (mémoire + `chrome.storage.local`), association supprimée uniquement après confirmation du host, association conservée en cas d'échec du host, reprise des associations au démarrage/rechargement (`onStartup`, `onInstalled`), nettoyage sur téléchargement interrompu, détection des URLs `/downloads/<n>` et ponctuation de copie étendue.
- **UI boîte de réception TSR** : miniatures (CSP restreinte aux domaines TSR/simsresource), recherche, filtre par statut, tri (récents/anciens/titre), action Retirer (sans suppression du fichier), état d'erreur explicite, compteur d'ID dans les métadonnées, état de détection du connecteur natif (manifeste installé — pas un test de connexion en direct), bouton surveillance avec `aria-pressed`, contrastes texte principal et bouton primaire ajustés (≈5,9:1 et ≈6,5:1), focus visible, `prefers-reduced-motion`, libellés de champs et `aria-describedby`.
- **Dépôt** : le dossier `target/` n'est plus suivi par git (déjà dans `.gitignore`).

### Encore non vérifié / reste à faire
- Exécution réelle du binaire Tauri (interface, CSP, miniatures distantes chargées) sous Windows avec MSVC : non testée dans cette session.
- Parcours réel Chrome/Firefox + TSR : tickets, délais, téléchargements, association de fichiers.
- Extraction sécurisée des archives, installation dans le dossier Mods, aperçu/confirmation : **non implémentées**.
- CI GitHub Actions : doit être relancée après push pour confirmer le build MSVC réel.
