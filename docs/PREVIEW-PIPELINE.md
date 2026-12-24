# Oobega — pipeline d'aperçus

## État livré

Le dépôt contient un index NDJSON construit à partir des références d'aperçus déjà présentes dans les six fichiers catalogue. Le script scripts/build_preview_index.py est **offline** : il ne télécharge aucune page, ne visite aucun site créateur et ne télécharge aucune image.

L'index conserve, par fiche, l'identifiant, l'URL de l'image déjà référencée, le texte alternatif, le crédit, le lien de provenance, les domaines, la méthode de création et un état explicite :

- confidence: unverified-existing-reference
- reviewStatus: not-rechecked
- checkedAt: null

Ces valeurs sont intentionnelles. Une référence déjà présente dans le catalogue n'est pas une nouvelle vérification technique, une autorisation de crawl ou une preuve de droit de republication.

## Pourquoi l'extraction distante reste désactivée

La matrice de sources de docs/OOBEGA-RESEARCH-REFERENCES.md classe Tumblr en « API officielle uniquement », Patreon et The Sims Resource en « link-out only », CurseForge en « no unofficial crawler » et les domaines CC Sims/SEOULSOUL comme nécessitant une revue explicite par domaine. Les liens existants ne constituent pas une autorisation.

Aucun adaptateur réseau n'est donc activé. Pour ouvrir cette possibilité plus tard, il faudra consigner pour chaque domaine une autorisation ou une voie API documentée, les conditions d'utilisation, la politique robots, les limites de requêtes, les règles de conservation/suppression, les hôtes média permis et les obligations d'attribution. Le critère de pilote réel sur plusieurs domaines demeure **bloqué** jusqu'à cette revue.

## Commandes

Depuis la racine du dépôt :

    python3 scripts/build_preview_index.py
    python3 scripts/build_preview_index.py --check
    python3 scripts/test_build_preview_index.py

La génération est déterministe et atomique. --check compare l'index existant au catalogue sans écrire de fichier. Le script valide HTTPS, l'absence d'identifiants dans les URL, les ports, les hôtes d'images existants autorisés, les crédits, les textes alternatifs et les pages sources. Il ne valide pas la disponibilité actuelle des images.

## Utilisation par l'interface

L'interface charge l'index same-origin et ne l'utilise que si l'identifiant, l'URL d'image, le texte alternatif et le crédit sont valides. Si l'index est manquant, invalide ou indisponible, elle conserve le comportement de repli sur les champs historiques du catalogue. Les aperçus locaux issus du cache du jeu restent prioritaires.

Le service worker met en cache l'index avec les autres ressources statiques. Aucun nouveau champ n'est ajouté à IndexedDB et aucune donnée personnelle locale n'est intégrée à l'index.

## Limites et risques résiduels

- Les images restent hébergées par les sites sources et peuvent disparaître ou changer.
- Le build ne vérifie pas les droits de réutilisation, la disponibilité réseau ou l'identité visuelle de chaque image.
- Les domaines d'images actuellement référencés ne sont pas automatiquement autorisés à être crawlés.
- Une future extraction réseau devra ajouter des tests de redirects/SSRF/DNS, robots/403/429, tailles, délais, types MIME, parse HTML hostile et attribution avant toute activation.
