# Spec : aperçu de repli depuis le Tumblr du créateur

**Quand** : au build (GitHub Actions), jamais dans le navigateur.
**Entrée** : fiches sans `previewUrl` dont un lien `creator-profile` est un blog Tumblr.
**Traitement** : lire les posts originaux du blog (pas les reblogs), si `robots.txt` l’autorise ; chercher le nom du CC en mots entiers dans titre, slug et tags.
**Sortie** : première image du post → `previewUrl`, crédit, lien `preview-source`, entrée dans `preview-index.ndjson`.
**Sécurité** : aucun aperçu existant remplacé ; aucune correspondance, aucune image ; résultat proposé en PR, jamais poussé sur `main`.
