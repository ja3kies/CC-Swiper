# Oobega v2 — plan

Demande du 27/12/2026 : retrouver le nom Oobega, télécharger et stocker des fichiers depuis le site, renforcer la sécurité, refondre l’interface. Méthode : [ponytail 5.4.0](https://github.com/DietrichGebert/ponytail/releases/tag/v5.4.0) — le plus petit changement complet, sans dépendance.

## 1. Nom

- « CC Vault » redevient **Oobega** partout ; la mascotte d’origine (`assets/brand/`) revient.
- « Mon Vault » devient **Mon coffre** (l’adresse `#/vault` ne change pas).
- Dossiers : `Mods/Oobega` et `Mods/_Oobega retirés`. La branche n’a jamais été publiée : pas de migration.
- La base IndexedDB `cc-vault-local` garde son nom (c’est celui de l’Oobega d’origine : favoris et notes restent).

## 2. Télécharger et stocker des fichiers

Oobega **n’héberge pas** les fichiers des créateurs : pas le droit de les redistribuer, et le catalogue n’a aucun lien direct vers un fichier (vérifié).

- **Coffre de fichiers** : magasin IndexedDB `blobs` (base v3). Depuis une fiche, « Ajouter le fichier que j’ai » garde une copie (`.package`, `.ts4script`, `.zip`, 200 Mo max) dans le navigateur.
- **Bouton Télécharger** sur la fiche : la copie du coffre, ou le fichier du dossier suivi, est enregistrée sur l’appareil.
- Sans fichier : le bouton principal mène à la page officielle (« Télécharger chez … »). CurseForge garde son lien direct quand l’auteur l’autorise.
- Limites : la sauvegarde JSON ne contient pas les fichiers ; vider les données du navigateur efface le coffre (on demande un stockage persistant).

## 3. Sécurité

- **Injection SQL : sans objet.** Ni serveur ni base SQL. Le risque équivalent ici est l’injection HTML (XSS) : une page hostile lirait tes jetons et favoris.
- Gabarits échappés (déjà), plus **Trusted Types** : le navigateur refuse tout HTML hors de notre gabarit.
- CSP durcie (`default-src 'none'`), refus d’affichage dans un cadre d’un autre site.
- **Effacer mes données** dans Connexions (jetons, favoris, coffre ; jamais les fichiers Mods).
- Limites : GitHub Pages ne permet pas d’en-têtes HTTP ; les images distantes voient ton adresse IP (sans `Referer`) ; les jetons restent lisibles par qui a accès à ton profil de navigateur ou par une extension.

## 4. Interface

Références : univers Sims 4 (losange « gemme », pastilles rondes façon créateur de Sim — sans logo ni élément officiel EA), fonctionnement Zalando, couleurs de la mascotte, et le DESIGN.md « Discord » de getdesign.md (fond indigo, bandes dégradées, un seul vert pour l’action principale).

| Jeton | Valeur | Usage |
|---|---|---|
| nuit | `#141044` | en-tête, bandes |
| violet | `#4f35d2` | action, liens |
| turquoise | `#14c4bd` | univers Sims, dégradés |
| gemme | `#c6f226` | bouton principal, état installé |
| rose | `#e0338a` | favoris |
| brume | `#f4f3ff` | fond |

- **Façon Zalando** : rayons en barre sous l’en-tête, filtres en pastilles au-dessus de la grille, fiche à deux colonnes avec gros bouton, cœur sur chaque carte.
- **Façon Sims** : pastilles de rayon rondes, losange pour marquer l’état, mascotte qui flotte.
- **Micro-interactions** : cœur qui éclate, image qui zoome, losange qui tourne, transition entre pages (View Transitions). Tout s’arrête avec « réduire les animations ».
- **Originalité — La cabine** (`#/cabine`) : une tenue tirée au sort (cheveux, vêtement, chaussures, accessoire, maquillage) ; on verrouille ce qu’on aime, on relance le reste, on garde la tenue en collection.

## Ordre

1. Nom. 2. Sécurité. 3. Coffre et téléchargement. 4. Interface. 5. La cabine. 6. Tests, captures, documentation.

## État

Étapes 1 à 6 faites le 27/12/2026. Vérifié dans Chrome (ordinateur et 390 px) : tenue verrouillée, téléchargement depuis le coffre, effacement des données. Non vérifié : Safari, Firefox, vrais fichiers du jeu, API distantes.

## Pas fait ici

Comptes, serveur, hébergement de fichiers, OAuth.
