# AGENTS.md — CC-Swiper
- Lire DESIGN.md avant toute modification d'interface.
- Ne jamais déclarer un build ou un test réussi sans l'avoir exécuté.
- Ne jamais modifier le package source en place : exporter une copie.
- Considérer tout fichier DBPF comme une entrée non fiable; valider header, index, offsets, tailles et compression dans Rust.
- Garder les commandes Tauri étroites et typées; ne pas exposer de shell ou accès filesystem générique.
- Ne jamais injecter les données package dans innerHTML.
- Pour chaque changement du parseur, ajouter tests de limites, données malformées, compression et fixtures réelles.
- Pour chaque changement UI, vérifier clavier, focus, contrastes, responsive, reduced motion et états loading/error/success/empty.
