# Audit de sécurité — 27/12/2026

Posture : attaquant qui contrôle un lien, une sauvegarde, une archive, un nom de fichier ou un mod. Revue faite par un seul agent ; ce n’est pas un audit indépendant.

| # | Attaque | Gravité | État |
|---|---|---|---|
| 1 | Sauvegarde piégée (`{"toString":1}`) : l’application plantait à chaque ouverture | Haute | Corrigé, reproduit puis retesté |
| 2 | « Bombe » ZIP de 0,3 Mo gonflée à 300 Mo avant d’être refusée (même risque dans le cache du jeu) | Haute | Corrigé : arrêt à la taille annoncée, 1 Go max |
| 3 | Le service worker effaçait les caches des autres sites de `ja3kies.github.io` | Moyenne | Corrigé |
| 4 | Mod `.ts4script` hostile : du code s’exécute avec le jeu | Haute | Avertissement avant installation ; impossible à analyser ici |
| 5 | Nom de fichier maquillé par caractères invisibles | Faible | Refusé |
| 6 | Cache hors ligne qui grossit avec des adresses `?…` | Faible | Corrigé |
| 7 | HTML injecté par une collection importée | — | Déjà bloqué (échappement + Trusted Types), retesté |
| 8 | Faux domaines (`pinterest.com.evil.io`, `curseforge.com@evil.io`) | — | Déjà rejetés |

## Reste ouvert

- **Origine partagée.** Tous les sites `ja3kies.github.io/*` partagent le même stockage : une page d’un autre de tes dépôts (ou une faille dedans) peut lire les jetons, le coffre et l’accès au dossier Mods d’Oobega. Remède : un nom de domaine réservé à Oobega.
- Les jetons sont stockés en clair dans le navigateur ; une extension peut les lire.
- Une image distante (couverture d’un favori) révèle ton adresse IP à son hébergeur.

## Vitesse

Recalcul de la bibliothèque : environ 55 ms → 10 ms (Node) grâce à la mise en mémoire des adresses et textes analysés.
