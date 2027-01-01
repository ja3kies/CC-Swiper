# Inbox des données externes

`patreon-previews.json` : liste d’objets, un par post Patreon dont l’aperçu manque dans le catalogue.

Champs obligatoires : `creator`, `postTitle`, `postUrl`, `imageUrl`, `publishedAt`.

Le script `scripts/apply_patreon_previews.py` attache l’image au fichier de la fiche si le créateur et le titre correspondent strictement ; les cas ambigus sont journalisés, jamais devinés.
