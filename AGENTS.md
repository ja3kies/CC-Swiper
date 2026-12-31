# Checklist de session CC-Swiper

## Au début

- Lire `README.md`, puis le guide thématique lié au sujet : [design](docs/design.md), [catalogue](docs/catalogue.md), [workflow](docs/workflow.md) ou [déploiement](docs/DEPLOIEMENT.md). Lire [PRD](docs/PRD.md) pour le contexte produit et [sécurité](docs/SECURITE.md) pour les changements concernés. **Pourquoi :** les détails restent dans un document maintenable par sujet plutôt que dans une consigne de session longue.
- Avant toute modification de code, examiner les fichiers et règles de tests que le changement touche ; vérifier que les commandes ci-dessous existent avant de les citer ou de les lancer. **Pourquoi :** les contrôles documentés doivent correspondre au dépôt et aux fichiers modifiés.
- Respecter le périmètre du pôle assigné ; le Pôle Documentation modifie uniquement la documentation et ses contrôles, pas les onglets ni le code du site. **Pourquoi :** une contribution reste limitée au sujet annoncé.

## Vérifications disponibles

- `node --test tests/*.test.mjs` — tests Node.
- `python3 -m unittest discover -s scripts -p 'test_*.py'` — tests Python.
- `python3 scripts/build_seo.py --check` — sorties SEO générées.
- `python3 scripts/build_catalogue_manifest.py --check` — manifeste du catalogue.
- `python3 scripts/cache_previews.py --check` — cache local des aperçus.
- `python3 scripts/validate_catalogue.py` — données et liens du catalogue.
- `node tests/contrast.mjs` — contraste du thème sombre (Playwright requis).

**Pourquoi :** ces commandes sont définies par les scripts du dépôt ou exécutées par `.github/workflows/validate.yml`; les contrôles navigateur ont besoin de Playwright et Chromium.

## Règles non négociables

- Un sujet = une PR ; ne pas fusionner soi-même. **Pourquoi :** la revue doit porter sur un changement cohérent et rester indépendante de son auteur.
- Utiliser Tabler Icons pour les icônes de l’interface. **Pourquoi :** le sprite local et le style outline donnent une iconographie cohérente sans CDN.
- Respecter l’identité typographique : Futura pour les éléments de marque ; dans l’interface actuelle, Poppins pour les titres et DM Sans pour le texte. **Pourquoi :** la typographie de marque doit rester distincte des polices d’interface.
- Pour les libellés courts, mettre une majuscule à chaque mot ; pour les textes, conserver une phrase normale. **Pourquoi :** les libellés suivent la règle de titre du projet tandis que les textes restent lisibles comme des phrases.
- Le thème sombre doit respecter WCAG AA : contraste du texte d’au moins 4,5:1 et des icônes, bordures et indicateurs de focus d’au moins 3:1. **Pourquoi :** les états et contenus restent perceptibles dans le thème sombre.
- Appliquer les consignes du pôle concerné et consulter son guide avant de changer une règle. **Pourquoi :** le détail reste proche du sujet et ne se contredit pas entre documents.

## Règles par pôle

- Documentation : `docs/workflow.md`.
- Design : `docs/design.md`.
- Catalogue : `docs/catalogue.md`.
- Déploiement : `docs/DEPLOIEMENT.md`.

`CLAUDE.md` n’est pas présent ; si un jour il est ajouté, il doit rester bref et pointer vers les mêmes guides.
