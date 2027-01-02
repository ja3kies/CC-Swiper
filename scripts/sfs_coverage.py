#!/usr/bin/env python3
"""Compte les fiches du catalogue couvertes par un bouton Télécharger SimFileShare."""
from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main() -> int:
    rows = []
    for path in sorted((ROOT / "assets").glob("catalogue-[0-9][0-9].ndjson")):
        for line in path.read_text(encoding="utf-8").splitlines():
            if line.strip():
                rows.append(json.loads(line))
    covered = [row for row in rows if isinstance(row.get("sfs"), dict) and str(row["sfs"].get("id") or "").isdigit()]
    sources = Counter(row["sfs"].get("source") for row in covered)
    archives = Counter(row["sfs"].get("format") or "zip" for row in covered if row["sfs"].get("archive"))
    ratio = (100 * len(covered) / len(rows)) if rows else 0
    print(f"Fiches avec bouton Télécharger : {len(covered)} / {len(rows)} ({ratio:.2f} %)")
    print(f"  fichier du créateur : {sources.get('creator', 0)}")
    print(f"  fichier d’un tiers : {sources.get('third-party', 0)}")
    print(f"  archives : {sum(archives.values())} ({', '.join(f'{k.upper()} {v}' for k, v in sorted(archives.items())) or 'aucune'})")
    print(f"  sans identifiant SFS (pas de bouton) : {len(rows) - len(covered)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
