# Plan V11 — Ajouter un lien au coffre (30/12/2026)

## Constat (11 adresses essayées dans le navigateur)
- Patreon, Boosty, CurseForge, Tumblr avec `https://` : acceptées.
- Sans `https://` : refusées par le champ.
- Page illisible : carte « Sans titre ».
- Deux « Sans titre » du même créateur : faux doublon à 95 %.
- Le formulaire ne dit pas quels sites sont acceptés.

## Faire
1. `withScheme` : ajoute `https://` à une adresse qui ressemble à un domaine (adresse, page du créateur, lot).
2. Titre affiché de secours : « Page de X » ou « Lien Patreon » (la donnée enregistrée ne change pas).
3. « Sans titre » ne compte plus pour les doublons.
4. Libellé du champ : Patreon, Boosty, CurseForge, Tumblr…

## Résultat
- 11 adresses ajoutées dans le navigateur, avec et sans `https://` ; « bonjour » reste refusé.
- Non vérifié : lecture réelle des pages (réseau coupé pendant l’essai), Safari, Firefox.
