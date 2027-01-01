#!/usr/bin/env python3
"""Fusionne les noms de créateur en double d'après `scripts/creator-aliases.json`.

Un alias dont la clé est un nom du catalogue est un doublon certain : le script
renomme ses fiches vers le nom canonique (la cible de l'alias). Il est idempotent :
une fiche déjà renommée n'est plus touchée.

Usage :
  python3 scripts/merge_creators.py            # met à jour le catalogue
  python3 scripts/merge_creators.py --dry-run  # rapport seulement
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from enrich_creator_profiles import load_aliases

ROOT = Path(__file__).resolve().parents[1]


def apply(record, aliases):
    """Renomme le créateur d'un doublon vers son nom canonique ; vrai si la fiche change."""
    name = record.get("creator")
    target = (aliases.get(name) or {}).get("creator")
    if not target or target == name:
        return False
    record["creator"] = target
    return True


def main(argv=None):
    parser = argparse.ArgumentParser(description="Fusionne les créateurs en double")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args(argv)

    aliases = load_aliases()
    total = 0
    per_alias = {}
    for path in sorted((ROOT / "assets").glob("catalogue-[0-9][0-9].ndjson")):
        lines = path.read_text(encoding="utf-8").splitlines()
        out = []
        changed = 0
        for line in lines:
            if not line.strip():
                out.append(line)
                continue
            record = json.loads(line)
            old = record.get("creator")
            if apply(record, aliases):
                out.append(json.dumps(record, ensure_ascii=False, separators=(",", ":")))
                changed += 1
                key = (old, record["creator"])
                per_alias[key] = per_alias.get(key, 0) + 1
            else:
                out.append(line)
        if changed:
            total += changed
            if not args.dry_run:
                path.write_text("\n".join(out) + "\n", encoding="utf-8", newline="")
    print(f"fiches fusionnées : {total}")
    for (old, new), number in sorted(per_alias.items()):
        print(f"  {number:4}  {old} → {new}")
    if not args.dry_run and total:
        print("catalogue mis à jour")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
