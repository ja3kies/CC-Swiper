# Recolorer (Rust)

Port Rust de la logique Recolorer du projet CC-Swiper (`assets/app.js`).

Le module `recolor` expose :

- `parse_dbf_index` — lecture de l'index DBPF d'un `.package`
- `extract_color_swatches` — détection des swatches de couleurs Sims 4
  (type `0x00B2D882`) et extraction de leur blob
- `apply_color_to_blob` / `apply_color_to_image` / `modify_color_bytes` —
  application d'une couleur `#RRGGBB` (tint image via le crate `image`,
  sinon remplacement des triplets RGB)
- `build_modified_package` — reconstruction d'un package DBPF où les
  ressources dont l'identifiant est présent dans la map modifiée sont
  remplacées.

## CLI

```
recolor <fichier.package> --list
recolor <fichier.package> --swatch <n> --color <hex> [--out <fichier>]
```

Exemple :

```
recolor monpackage.package --swatch 0 --color "#FF0000" --out recolore.package
```

`--list` affiche les nuances détectées (numéro, identifiant de ressource,
couleur détectée).

## Construire

```
cargo run -- <fichier.package> --list
```

## Tests

```
cargo test
```
