# Skill : preuve et rapport honnête

Use when an agent answers a question, writes a report, or claims a task is done in the Oobega repository.

## Répondre avec une preuve

- Toute affirmation factuelle porte une source : URL et citation courte.
- Sans preuve, le statut est « sans piste », pas « confirmé ».
- Un tableau de preuves ne contient pas de ligne « confirmé » sans URL.
- Une recherche web non lancée ne produit pas de conclusion.
- Dire ce qui n'a pas été vérifié et ce qui a été fait par supposition.

## Rapport honnête en français

- Deux sections : « Vérifié » et « Non vérifié ».
- Une ligne vérifiée donne la commande exacte et son résultat.
- Le reste est marqué « supposé », « rapporté » ou « inconnu ».
- Phrases courtes, une idée par phrase. Pas de jargon sans explication.

## Gabarit de compte rendu

Fait, preuves, non vérifié, ce qui reste à Jan. Rien d'autre.

- **Fait** : ce qui a été changé.
- **Preuves** : commande exacte et résultat.
- **Non vérifié** : ce qui n'a pas été testé, marqué « supposé », « rapporté » ou « inconnu ».
- **Ce qui reste à Jan** : décisions ou actions attendues de Jan.

## Relire avant de dire que c'est fini

- Relire le diff et le rapport avant de conclure.
- Lancer les contrôles : `node --test tests/*.test.mjs`, `python3 -m unittest discover -s scripts -p 'test_*.py'`, `python3 scripts/check_avant_push.py --check`.
- Si un contrôle échoue, le corriger, ne pas le désactiver.
- Ne jamais dire « c'est fini » sans avoir lancé les contrôles.

Voir aussi `RULES.md` §7 et `AGENTS.md`.