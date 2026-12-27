# CC Vault

Découvrir, ranger et installer ses CC des Sims 4. Site statique, sans compte ni serveur : tout reste dans le navigateur.

Anciennement « Oobega ». Projet libre, sans lien avec Electronic Arts, Maxis ni les plateformes citées.

## Ce que ça fait

- **Découvrir / Boutique / Créateurs** : catalogue public de 5 084 fiches (90 avec image), avec liens vers les pages d’origine.
- **Mon Vault** : favoris, liens ajoutés, collections, notes. États distincts : inspiration, page connue, téléchargé, installé.
- **Mes Mods** : parcourir le dossier, installer `.package`, `.ts4script`, `.zip`, désactiver, retirer, annuler, trouver les doublons.
- **Connexions** : Raindrop, CurseForge, import des vignettes de `localthumbcache.package`, sauvegarde.

## Sécurité des fichiers

Jamais d’écrasement ni de suppression définitive. Un fichier retiré va dans `Mods/_CC Vault retirés`. Ferme le jeu avant de déplacer des fichiers. Sims 4 Mod Manager utilise le même dossier : n’agis pas avec les deux en même temps.

## Limites

- Écrire dans le dossier Mods demande Chrome ou Edge sur ordinateur. Ailleurs : lecture seule.
- Le navigateur ne trouve pas le dossier Mods seul : tu le choisis.
- **Raindrop** : jeton de test personnel, pas d’OAuth (il faudrait un serveur).
- **CurseForge** : ta propre clé. Leurs conditions interdisent de stocker les données et de publier un produit concurrent : demande leur accord avant de diffuser l’application.
- **Nexus Mods** : recherche publique seulement.
- **The Sims Resource** : pas d’API, liens seulement.
- Les appels réels à Raindrop, CurseForge et Nexus **n’ont pas encore été testés** (réseau bloqué pendant le développement). Le navigateur peut les refuser (CORS).
- Vignettes et fichiers testés avec des données de synthèse, pas avec un vrai jeu.

## Développement

```bash
python3 -m http.server 8000
node --test tests/*.test.mjs
python3 scripts/validate_catalogue.py
```

Aucune dépendance, aucune étape de build. Conception : [docs/superpowers/specs](./docs/superpowers/specs/).

## Droits

Code sous licence MIT (`LICENSE`). Elle ne couvre ni les créations, ni les images, ni les marques des créateurs tiers. Polices Anton et DM Sans sous OFL (`assets/fonts`).
