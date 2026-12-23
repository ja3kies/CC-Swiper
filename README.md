# CC Vault — catalogue public Sims 4

CC Vault est une application web statique et libre pour explorer un catalogue de CC et de mods des Sims 4.

## Activer le site public

Les fichiers sont déjà installés sur la branche `main` de ce dépôt. Il reste à activer GitHub Pages une seule fois :

1. Ouvrir [Settings → Pages](https://github.com/ja3kies/CC-Swiper/settings/pages).
2. Dans **Build and deployment**, choisir **Deploy from a branch**.
3. Sélectionner la branche `main` et le dossier `/(root)`.
4. Cliquer sur **Save**.

Après la publication, l'adresse du site sera :

**https://ja3kies.github.io/CC-Swiper/**

## Contenu public et données locales

- **Public :** les 5 084 noms de fichiers, titres, catégories, créateurs, descriptions, statuts et liens sources des six fichiers `assets/catalogue-*.ndjson`.
- **Local à chaque navigateur :** miniatures importées depuis `localthumbcache.package`, correspondances avec le dossier `Mods`, favoris et notes.
- **Non publié :** fichiers `.package`, fichiers `.ts4script`, cache du jeu et sauvegardes personnelles.

Les aperçus importés depuis le cache restent sur l'appareil qui les importe. Ils ne sont pas encore partagés avec les autres visiteurs. Pour que tout le monde voie les mêmes aperçus, il faudra préparer un lot d'images et de correspondances publiques, en respectant les droits des créateurs.

## Fonctionnalités

- Recherche plein texte dans l'inventaire.
- Filtres par catégorie, créateur et fiabilité des informations.
- Favoris et notes sauvegardés dans le navigateur.
- Import local du cache du jeu pour extraire les miniatures.
- Scan local du dossier `Mods` pour reconnaître les fichiers et faire correspondre les miniatures.
- Export/import d'une sauvegarde JSON des favoris, notes et correspondances.
- Application statique, sans compte utilisateur, serveur applicatif, publicité ni analytics.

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

Le cache analysé pour préparer le projet contient 2 472 ressources de miniatures CAS et 3 miniatures de corps. Il ne contient pas de miniatures Construction/Achat détectées ; il ne faut donc pas promettre un aperçu pour chaque entrée.

## Licence et droits

Le code de CC Vault est distribué sous licence MIT (voir `LICENSE`). Les fichiers du jeu, contenus personnalisés, noms, marques et images restent soumis aux droits de leurs ayants droit. Le dépôt ne contient pas les packages des créateurs.
