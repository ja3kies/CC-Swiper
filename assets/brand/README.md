# Kit logo Oobega

| Fichier | Usage |
|---|---|
| `oobega-mark.svg` | Symbole seul (en-tête du site) |
| `oobega-logo.svg` / `oobega-logo-dark.svg` | Logo complet, fond clair / fond foncé (texte en tracés) |
| `../icon.svg`, `oobega-icon-192.png`, `-512.png` | Favicon et icône d'application |
| `oobega-maskable-512.png`, `oobega-apple-180.png` | Icônes Android et iOS |
| `oobega-og.png` | Image de partage 1200×630 |
| `emotes/emote-*.svg` | Émoticônes de la mascotte, tracées depuis les dessins de référence : `bookmark` (favoris, collection), `error` (panne), `filter` (filtre sans résultat), `refresh` (attente, chargement), `searching` (recherche sans résultat), `settings` (dossier Mods, clé CurseForge), `success` (rien à faire), `upload` (coffre vide, ajout) |

Couleurs : Deep Indigo `#170B42`, Purple Hub `#6324E6`, Lime Plumbob `#96FF00`, Electric Cyan `#00E5FF`, Soft Background `#F8F9FC`.
Texte du logo : tracés fixes (dessinés à l'origine en Poppins Bold, inchangés). La typographie du site est Bricolage Grotesque, DM Sans et JetBrains Mono. Le lime ne s'emploie pas en texte sur fond clair (prendre `#4C8A00`).

Le logo est produit par `python3 scripts/build_brand.py`. Les émoticônes viennent des SVG de référence (`oobega-emotes`) ; on ne les régénère pas. Le mouvement léger est fait en CSS (`.state-emote`), coupé par « réduire les animations ».

Micro-animations : `emote-error-spin.svg` (le plumbob tourne sur lui-même, 2,8 s par tour) et `emote-refresh-spin.svg` (la boucle tenue dans les mains tourne, 1,4 s par tour) sont écrits par `python3 scripts/build_emotes_anim.py` (`--check` vérifie sans écrire) à partir des originaux : mêmes tracés, mêmes couleurs, seul un groupe CSS tourne autour du centre du plumbob ou de la boucle. Le site les charge par `<picture>` quand « réduire les animations » n'est pas actif ; sinon il affiche l'image fixe.
