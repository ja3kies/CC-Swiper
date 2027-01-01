"""Nettoie les libellés d'annotation dans les titres du catalogue.

Retire les suffixes « — nom avec tirets », « — nom avec underscores »
et « — variante N » des titres lorsqu'ils ne font pas partie du vrai titre.

Auteur : Freebuff
"""

import json
import re
from pathlib import Path

# Patterns d'annotation à retirer (toujours en fin de titre, après "— ")
ANNOTATION_PATTERNS = [
    r" — nom avec tirets$",
    r" — nom avec underscores$",
    r" — variante 1$",
    r" — variante 2$",
    r" — variante 3$",
]


def clean_title(title: str) -> str:
    """Retire les annotations de titre si présentes."""
    if not title:
        return title
    cleaned = title
    for pattern in ANNOTATION_PATTERNS:
        cleaned = re.sub(pattern, "", cleaned)
    # Nettoyer les doubles espaces ou "— " restants
    cleaned = re.sub(r"\s+—\s*", " ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def process_catalogue_files():
    """Traite tous les fichiers NDJSON du catalogue."""
    data_dir = Path("assets")
    ndjson_files = sorted(data_dir.glob("catalogue-*.ndjson"))

    updated = 0
    for filepath in ndjson_files:
        lines = filepath.read_text(encoding="utf-8").splitlines()
        records = []
        for line in lines:
            line = line.strip()
            if line:
                records.append(json.loads(line))
        for record in records:
            old_title = record.get("title", "")
            new_title = clean_title(old_title)
            if new_title != old_title:
                record["title"] = new_title
                updated += 1
        # Rewrite the file
        filepath.write_text(
            "\n".join(json.dumps(record, ensure_ascii=False) for record in records)
            + "\n",
            encoding="utf-8",
        )

    return updated


def process_search_index():
    """Met à jour le search-index.json."""
    path = Path("assets/search-index.json")
    data = json.loads(path.read_text(encoding="utf-8"))

    updated = 0
    for record in data["records"]:
        old_title = record.get("title", "")
        new_title = clean_title(old_title)
        if new_title != old_title:
            record["title"] = new_title
            updated += 1

    path.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return updated


def main():
    """Point d'entrée du script."""
    count1 = process_catalogue_files()
    count2 = process_search_index()
    total = count1 + count2
    print(
        f"Titre(s) nettoyé(s) : {total} "
        f"({count1} dans les fichiers catalogue, {count2} dans search-index)"
    )


if __name__ == "__main__":
    main()
