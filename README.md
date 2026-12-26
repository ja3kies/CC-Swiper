# Oobega — le petit monde de tes CC Sims 4

**Oobega** est une bibliothèque web statique, libre et consultable publiquement pour explorer un inventaire de CC et de mods des Sims 4. Le catalogue est public ; les miniatures importées, les correspondances avec ton dossier Mods, tes favoris et tes notes restent dans ton navigateur.

## Site public

**https://ja3kies.github.io/CC-Swiper/**

**Design system :** [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md) — palette, tokens, contrast et règles d’usage.

Le dépôt conserve pour le moment son identifiant historique `ja3kies/CC-Swiper` afin de ne pas interrompre l'URL GitHub Pages.

## Contenu public et données locales

- **Catalogue public :** 5 084 fiches, leurs noms de fichiers originaux, titres, catégories, créateurs, descriptions, statuts et liens vers les pages de contenu/créateurs.
- **Aperçus publics :** 90 fiches référencent actuellement 24 images distinctes créditées à CC Sims ou SEOULSOUL. Les images restent hébergées par leurs sources ; Oobega ne les re-téléverse pas. Les cartes indiquent le crédit et les fiches ouvrent la source de l'aperçu.
- **Données locales :** les miniatures importées depuis `localthumbcache.package`, les correspondances établies avec le dossier `Mods`, les favoris et les notes restent dans le navigateur qui les importe.
- **Jamais publiés par l'application :** fichiers `.package`, fichiers `.ts4script`, cache du jeu, favoris, notes et sauvegardes personnelles.

Les aperçus distants dépendent de la disponibilité des sites sources et de leur politique de diffusion d'images. Si une image ne se charge plus, Oobega affiche un emplacement de remplacement et conserve le lien vers la source. Pour faire retirer ou corriger un crédit, il faut contacter le propriétaire du site source ou modifier la fiche dans le catalogue.

Les 2 475 miniatures détectées dans le cache fourni (2 472 ressources CAS et 3 miniatures de corps) ne sont pas toutes associées à des noms de fichiers dans le dépôt public : la correspondance dépend du scan local du dossier `Mods`. Oobega ne prétend donc pas fournir une image pour chacune des 5 084 entrées.

## Fonctionnalités

- Recherche plein texte avec tri et filtres par catégorie, créateur et niveau de vérification.
- Favoris et notes sauvegardés localement dans IndexedDB.
- Import du cache du jeu et extraction des miniatures dans le navigateur.
- Scan local du dossier `Mods` pour reconnaître les fichiers et faire correspondre les miniatures aux identifiants DBPF.
- Export/import d'une sauvegarde JSON des favoris, notes et correspondances.
- Aperçus publics avec crédits et liens vers les sources ; profils créateurs, boutiques et pages Tumblr lorsqu'ils ont été identifiés.
- Service worker avec actualisation réseau et repli hors ligne pour les ressources du site.
- Aucun compte utilisateur, serveur applicatif, outil d'analyse, publicité ou framework distant.

## Utilisation locale des aperçus

Le site doit être servi en HTTP(S), et non ouvert directement avec `file://`.

Avec Python 3, depuis le dossier contenant `index.html` :

```bash
python -m http.server 8000
```

Puis ouvrir `http://localhost:8000` dans Chrome ou Edge sur ordinateur.

1. Importer `Documents/Electronic Arts/Les Sims 4/localthumbcache.package`.
2. Choisir ensuite le dossier `Mods` complet dans le sélecteur de dossier.
3. Les correspondances sont calculées dans le navigateur ; aucun fichier de jeu n'est téléversé.

Le sélecteur de dossier utilise l'API de sélection de dossiers de Chromium. Les fichiers originaux ne sont ni modifiés ni téléversés.

## Données et qualité

Le catalogue contient 5 084 noms de fichiers distincts. Les noms originaux `.package` et `.ts4script` sont conservés tels qu'ils figuraient dans l'inventaire source. Certaines métadonnées sont des pistes à vérifier plutôt que des informations confirmées. Un profil n'est ajouté que lorsqu'une destination publique a pu être identifiée ; les créateurs ambigus ne reçoivent pas de lien deviné.

Le contrôle automatisé `scripts/validate_catalogue.py` vérifie le nombre de fiches, l'unicité des identifiants et noms, les URL HTTPS, les crédits d'images et la présence des ressources du site. Il est lancé à chaque push ou pull request par GitHub Actions.

## Licence et droits

Le code d'Oobega est distribué sous licence MIT (voir `LICENSE`). La licence MIT ne s'applique pas aux créations, noms, marques, textes ou images des créateurs tiers. Ceux-ci restent soumis aux droits et conditions de leurs ayants droit. Oobega référence les sources et ne distribue aucun fichier `.package` de créateur.
## UI architecture and reuse-first decisions

Oobega remains a dependency-free static application served by GitHub Pages. Its interface uses browser-provided, accessible primitives wherever they cover the interaction: semantic buttons and form controls, native `<details>` disclosures, and `<dialog>` for the CC detail view. The toast uses the native Popover API with a class-based fallback for browsers without support. These platform components provide interaction and accessibility behavior without introducing a second UI runtime.

Domain-specific catalogue cards, Sims 4 DBPF parsing, IndexedDB persistence, and the local Mods/cache matching pipeline remain application code because they encode Oobega-specific behavior rather than generic UI controls. Do not replace them with a general-purpose component library.

Before adding a dependency, check whether a native browser primitive or an existing project utility already solves the need. Adopt shadcn/ui/Radix only as part of an intentional framework/build migration; the current static architecture has no npm toolchain and should not load a remote UI framework just to obtain standard controls.
