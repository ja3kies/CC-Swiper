# CC Vault — catalogue public Sims 4

CC Vault est une application web statique et libre pour explorer un catalogue de CC et de mods des Sims 4.

## Déploiement public sur GitHub Pages

Le dépôt de destination est : https://github.com/ja3kies/CC-Swiper

1. Décompresser cette archive.
2. Ouvrir le dépôt GitHub ci-dessus et choisir **Add file → Upload files**.
3. Téléverser **le contenu de ce dossier à la racine du dépôt** : `index.html`, `assets/`, `sw.js`, `manifest.webmanifest`, `.nojekyll`, `LICENSE`, etc. Il ne faut pas téléverser le dossier parent qui contient ces fichiers.
4. Committer les changements sur la branche `main`.
5. Dans **Settings → Pages**, choisir **Deploy from a branch**, puis `main` et `/(root)`, et enregistrer.
6. Après la publication GitHub Pages, l'adresse du site sera : https://ja3kies.github.io/CC-Swiper/

GitHub Pages publie le site sur Internet. Le dépôt et le site seront consultables publiquement.

## Ce qui est public et ce qui reste local

- **Public :** les 5 084 noms de fichiers, titres, catégories, créateurs, descriptions, statuts et liens sources contenus dans les six fichiers `assets/catalogue-*.ndjson`.
- **Local à chaque navigateur :** les miniatures importées depuis `localthumbcache.package`, les correspondances établies avec le dossier `Mods`, les favoris et les notes.
- **Non inclus dans cette archive :** les fichiers `.package`, les fichiers `.ts4script`, ton cache du jeu et les images extraites de ce cache.

Important : dans cette version, les aperçus importés restent dans le navigateur qui les importe. Ils ne sont pas publiés pour les autres visiteurs. Pour qu'un visiteur voie les mêmes aperçus sans importer son propre cache et son dossier Mods, il faudra générer puis ajouter un lot d'images et de correspondances publiques. Ne publie pas d'images dont tu ne disposes pas des droits nécessaires.

## Fonctionnalités

- Recherche plein texte dans l'inventaire.
- Filtres par catégorie, créateur et fiabilité des informations.
- Favoris et notes sauvegardés dans le navigateur.
- Import du cache du jeu pour extraire les miniatures localement.
- Scan local du dossier `Mods` pour reconnaître les fichiers et faire correspondre les miniatures.
- Export/import d'une sauvegarde JSON des favoris, notes et correspondances.
- Interface statique, sans compte, sans serveur applicatif, sans analytics, sans publicité et sans dépendance distante.

## Utilisation locale des aperçus

Le site doit être servi en HTTP(S), et non ouvert directement avec `file://`.

Avec Python 3, depuis le dossier contenant `index.html` :

```bash
python -m http.server 8000
```

Puis ouvrir `http://localhost:8000` dans Chrome ou Edge.

1. Importer `Documents/Electronic Arts/Les Sims 4/localthumbcache.package`.
2. Choisir ensuite le dossier `Mods` complet dans le sélecteur de dossier.
3. Les correspondances sont calculées dans le navigateur ; aucun fichier de jeu n'est téléversé.

Le sélecteur de dossier requiert un navigateur de bureau basé sur Chromium. Les fichiers originaux ne sont ni modifiés ni téléversés.

## Inventaire de départ

Le catalogue contient 5 084 noms de fichiers distincts. Les noms originaux `.package` et `.ts4script` sont conservés tels qu'ils figuraient dans l'inventaire source. Certaines métadonnées sont des pistes à vérifier plutôt que des informations confirmées.

Le cache fourni pour la préparation contient 2 472 ressources de miniatures CAS et 3 miniatures de corps. Il ne contient pas de miniatures Construction/Achat détectées ; il ne faut donc pas promettre un aperçu pour chaque entrée.

## Licence et droits

Le dépôt et le site sont publics : tout visiteur peut consulter le catalogue et télécharger le code. Le code de CC Vault est distribué sous licence MIT (voir `LICENSE`). Les fichiers du jeu, les contenus personnalisés, les noms et marques des créateurs ainsi que leurs images restent soumis aux droits de leurs ayants droit. Le dépôt ne contient pas les packages des créateurs.