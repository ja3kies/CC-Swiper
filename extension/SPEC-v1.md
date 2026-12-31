# Cahier des charges — extension « Garder dans Oobega » v1

## Sites couverts (v1)

The Sims Resource, Patreon, Tumblr, CurseForge, Nexus Mods, Pinterest, SimsFinds, Sims 4 Finds, Sims4Mods, Mods The Sims, SimFileShare.

## Ce qu'elle envoie

Pour une page item : URL, titre, image de couverture, créateur, page du créateur, avatar du créateur, description (600 car. max), URL source (Pinterest).

Pour une page créateur : URL, nom, avatar (utilisé comme couverture).

Pour un lot : liste d'URLs avec titre et image.

## Ce qu'elle ne fait jamais

- Télécharger un fichier.
- Contourner une attente, une publicité ou un paywall.
- Envoyer sans validation : l'utilisateur confirme dans Oobega.
- Lire des données hors des pages visitées.

## Parcours d'installation

1. Chrome/Edge : `chrome://extensions` → Mode développeur → « Charger l'extension non empaquetée » → dossier `extension/`.
2. Firefox : `about:debugging#/runtime/this-firefox` → « Charger un module temporaire » → `manifest.json` (à refaire après redémarrage).
3. L'adresse d'Oobega est la constante `APP` en haut de `content.js`.

## Limites connues

- Sélecteurs dépendants de la structure des sites ; peuvent casser sans préavis.
- Pages dynamiques (SPA) : la détection peut être incomplète au premier rendu.
- Aucun téléchargement : les fichiers restent chez le créateur.
- UI bilingue FR/EN en v1, selon la langue du navigateur (chrome.i18n/_locales).

## Tests manuels requis sur les vrais sites

- Ouvrir le panneau sur une page item de chaque site : titre, créateur, image détectés.
- Ouvrir sur une page créateur : nom et avatar détectés.
- Page où rien n'est détecté : message clair affiché, bouton « Garder cette page » toujours utilisable (envoie au moins l'URL).
- Lot : cocher plusieurs liens, envoyer, confirmer dans Oobega.
- Tumblr : naviguer entre deux blogs sans recharger : le panneau se met à jour.
- Pinterest : défiler pour charger plus de pins, puis ouvrir le panneau.
- Vérifier qu'aucun téléchargement ni requête réseau supplémentaire n'est déclenché par l'extension.