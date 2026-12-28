#!/usr/bin/env python3
"""Ajoute aux fiches les pages de CC vérifiées de scripts/cc-pages.json. Relançable sans doublon.

Une fiche reçoit le lien si le créateur est le même et si son titre est le nom de la pièce,
suivi au plus d'une variante (« Hair », « V2 », « A », « (No Strands) »). Les accessoires
et recolorations gardent leur fiche sans lien : la page n'est pas prouvée pour eux.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def pattern(piece):
    return re.compile(rf"{re.escape(piece)}( Hair)?( V\d+)?( [AB])?( \([^)]*\))*", re.IGNORECASE)


def apply(record, entries):
    """Ajoute le lien à la fiche ; renvoie True si la fiche a changé."""
    if any(link["kind"] == "cc-page" for link in record.get("links", [])):
        return False
    for entry in entries:
        if record.get("creator") == entry["creator"] and pattern(entry["piece"]).fullmatch(record.get("title", "")):
            link = {"label": "Page du CC", "url": entry["url"], "kind": "cc-page"}
            record["links"] = [link, *record.get("links", [])]
            return True
    return False


def main():
    entries = json.loads((ROOT / "scripts" / "cc-pages.json").read_text(encoding="utf-8"))
    total = 0
    for path in sorted((ROOT / "assets").glob("catalogue-*.ndjson")):
        lines = path.read_text(encoding="utf-8").split("\n")
        changed = 0
        for index, line in enumerate(lines):
            if not line.strip():
                continue
            record = json.loads(line)
            if apply(record, entries):
                lines[index] = json.dumps(record, ensure_ascii=False, separators=(",", ":"))
                changed += 1
        if changed:
            path.write_text("\n".join(lines), encoding="utf-8", newline="")
            total += changed
    print(f"{total} fiches complétées")


if __name__ == "__main__":
    sys.exit(main())
