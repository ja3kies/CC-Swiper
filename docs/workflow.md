# Workflow de contribution et documentation

## Début et périmètre

Lire `README.md`, puis `AGENTS.md` et le guide du sujet avant d’agir. Vérifier les références avec `rg` et les fichiers réels avant d’ajouter une consigne.

Le dépôt utilise une seule branche de référence, `main`. Une PR porte un seul sujet et ne doit pas être fusionnée par son auteur. Ne pas pousser directement sur `main` pour une contribution qui doit être revue.

## Rédiger les consignes

- Garder `AGENTS.md` bref : ordre de lecture, vérifications, règles non négociables et liens vers les guides.
- Mettre les règles durables dans `docs/` selon leur sujet. Décrire chaque règle avec une courte raison, pour que les prochains contributeurs sachent quel problème elle prévient.
- Ne dupliquer une règle que si un résumé est utile ; dans ce cas, le résumé pointe vers sa source de vérité.
- Conserver les plans datés et les notes de recherche comme archives, et ne pas les présenter comme consignes à jour sans les vérifier.
- Décrire les commandes telles qu’elles existent dans les scripts ou workflows. Distinguer les contrôles locaux, les dépendances requises et les tâches qui nécessitent le réseau.

**Pourquoi :** les consignes courtes sont plus faciles à suivre et les guides thématiques limitent les divergences.

## Contrôle des modifications documentaires

- Vérifier tous les liens relatifs aux fichiers du dépôt.
- Rechercher les commandes citées et les confirmer dans `.github/workflows/`, les scripts ou les tests.
- Relire les documents modifiés ensemble pour éviter qu’un résumé contredise le guide détaillé.
- Garder une seule PR par sujet et demander une revue avant toute fusion.

**Pourquoi :** la documentation est utile uniquement si ses liens, commandes et règles correspondent à l’état du dépôt.
