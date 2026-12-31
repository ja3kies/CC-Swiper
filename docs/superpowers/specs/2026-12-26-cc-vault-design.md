# CC Vault : conception produit et technique

> Mise à jour du 27/12/2026 : le produit s’appelle de nouveau Oobega et l’interface a changé ; voir [PLAN-OOBEGA-V2](../../archive/PLAN-OOBEGA-V2.md). Ce document reste la trace de la première version.

Date : 26 décembre 2026. Base : Oobega (`main`, 8d479a2).

## Intention
Une seule bibliothèque pour les CC Sims 4 : ce qu'on a repéré en ligne et ce qui est dans le dossier Mods.
Chaque fiche dit honnêtement où elle en est, avec quatre repères indépendants :
**Inspiration · Source connue · Téléchargé · Installé**.

Non-objectifs : héberger des fichiers de créateurs, contourner une restriction d'un site, remplacer S4MM.

## Existant (audit)
- Application statique sans build, JS natif, IndexedDB `cc-vault-local` v1 (`thumbs`, `matches`, `prefs`).
- 5 084 fiches ; **90 seulement ont un aperçu public**. Le design doit donc être beau sans image.
- Scan Mods par `<input webkitdirectory>` : les fichiers hors catalogue sont ignorés, les noms en double écartés.
- Outil « Recolorer » : remplace des octets dans des textures DDS (type `0x00B2D882`), en-tête compris.
  Le fichier exporté est corrompu. **Retiré** ; défaut reproduit à la main (l’en-tête `DDS ` ressort en octets `C8`).

## Intégrations (recherche du 26/12/2026)

| Plateforme | Possible | Limite | Choix |
|---|---|---|---|
| CurseForge | API REST, recherche, catégories, vignettes, auteurs, `downloadUrl` | Clé personnelle non partageable ; **mise en cache interdite** ; interdiction de concurrencer CurseForge ; certains auteurs désactivent le téléchargement tiers ; CORS non vérifié | Clé saisie par l'utilisateur, appels directs, rien n'est conservé hors URL et identifiant |
| Nexus Mods | GraphQL v2 public en lecture, sans clé | Liens de fichiers réservés au Premium ; CORS non vérifié | Parcours en lecture, téléchargement sur le site |
| The Sims Resource | Aucune API publique | Pas de collecte automatisée | Liens sortants ; une URL TSR collée donne titre et identifiant |
| Raindrop.io | REST, CORS annoncé, jeton de test | OAuth exige un `client_secret` (donc un serveur) | Jeton de test personnel, lecture seule |
| Pinterest | Rien d'exploitable depuis un navigateur pour les épingles d'autrui | Une image n'est pas un CC | Une épingle reste une **Inspiration** tant qu'aucune page source n'est liée (détectée dans la note/l'extrait, ou collée) |
| Dossier Mods | File System Access (Chrome/Edge sur ordinateur) | Pas de détection automatique depuis le web | Choix manuel mémorisé ; chemins usuels affichés |
| localthumbcache | DBPF ; vignettes JFIF + masque `ALFA` | La correspondance passe par les identifiants CASP/COBJ du fichier | Réutilise le lecteur existant, ajoute la transparence |
| S4MM | Aucune API | Désactive en changeant l'extension (déclaration de l'auteur, bêta 2021) | Même dossier, pas de base concurrente ; `.off` et `.disabled` reconnus ; CC Vault n'agit que sur demande |

Conséquence à connaître : les conditions CurseForge interdisent les produits qui le concurrencent, directement ou non.
Pour une diffusion publique, demander leur accord avant de promouvoir ce connecteur.

## Architecture : trois options
1. **Statique, sans serveur (retenu).** Garde GitHub Pages et l'existant ; secrets chez l'utilisateur. Limites : CORS, pas d'OAuth, Chromium pour écrire sur disque.
2. Petit proxy serveur. Permet OAuth et la résolution de pages, mais ajoute hébergement et secrets, et CurseForge interdit le cache et le partage de clé.
3. Application Tauri. Détection automatique et pas de CORS, mais réécriture, installeurs et signature. À reconsidérer si le CORS bloque CurseForge.

Modules ES sans dépendance : `core/` (pur, testé sous Node), `connectors/`, `ui/`.

## Architecture de l'information
`Découvrir` · `Boutique` · `Créateurs` · `Mon Vault` · `Mes Mods`, plus `Connexions`.
Collections, favoris et téléchargements sont des vues de Mon Vault. Les sources externes sont des onglets de la Boutique.

## Données (IndexedDB v2, ajout seul)
`thumbs`, `matches`, `prefs` inchangés. Nouveaux : `entries` (liens ajoutés), `files` (scan Mods/téléchargements),
`collections`, `handles`, `journal`. Les jetons ne figurent jamais dans la sauvegarde exportée.

## Règles de sécurité des fichiers
Jamais d'écrasement, jamais de suppression définitive. Installer copie dans `Mods/CC Vault/`.
Désactiver ajoute `.disabled`. Retirer déplace dans `Mods/_CC Vault retirés/` avec `.disabled`.
Un déplacement = copie, vérification SHA-256, puis suppression de l'original. Chaque action est journalisée et annulable.

## Système visuel
Boutique éditoriale. Signature : les fiches sans image deviennent des **affiches d'étiquette** (teinte selon le créateur,
nom en grand) et un **ourlet à quatre segments** dit l'état.
- Couleurs : encre `#111C47`, fond `#F3F5FC`, cobalt `#2B50D8` (action), vert `#0D7A52` (installé),
  soleil `#FFC53D` (téléchargé), orchidée `#8B52D1` (inspiration), rose `#D9336F` (favori).
- Typo : Anton (titres, affiches), DM Sans (interface), auto-hébergées.
- Espacement 4/8/12/16/24/40/64. Rayons : 2 px images, 999 px pastilles.
- Mouvement : 160 ms, seulement en réponse à une action ; `prefers-reduced-motion` respecté.

## Ordre de réalisation
1. Noyau testé (DBPF, liens, bibliothèque, opérations fichiers). 2. Interface. 3. Connecteurs. 4. Vérification rendue.
