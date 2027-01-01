#!/usr/bin/env python3
"""Répare les titres d'affichage listés dans `scripts/title-fixes.json`.

Source : `scripts/title-fixes.json`, rempli par vérification (nom de fichier
corrompu, source d'origine). Le script est idempotent et ne touche ni au nom de
fichier ni aux autres champs.

Usage :
  python3 scripts/apply_title_fixes.py            # met à jour le catalogue
  python3 scripts/apply_title_fixes.py --dry-run  # rapport seulement
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FIXES = ROOT / "scripts" / "title-fixes.json"


def load_fixes(path=None):
    source = Path(path) if path else FIXES
    data = json.loads(source.read_text(encoding="utf-8"))
    rules = {}
    problems = []
    for record_id, entry in (data.get("fixes") or {}).items():
        if not isinstance(entry, dict):
            problems.append(f"{record_id} : objet attendu")
            continue
        title = str(entry.get("title") or "").strip()
        evidence = str(entry.get("evidence") or "").strip()
        if not str(record_id).strip() or not title or not evidence:
            problems.append(f"{record_id} : identifiant, titre et preuve requis")
            continue
        rules[str(record_id)] = {"title": title, "evidence": evidence}
    if problems:
        raise SystemExit("Entrées invalides dans scripts/title-fixes.json :\n  " + "\n  ".join(problems))
    return rules


def apply(record, rules):
    """Remplace le titre d'une fiche listée ; vrai si le titre change."""
    rule = rules.get(record.get("id"))
    if not rule or record.get("title") == rule["title"]:
        return False
    record["title"] = rule["title"]
    return True


def main(argv=None):
    parser = argparse.ArgumentParser(description="Répare les titres listés dans title-fixes.json")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args(argv)

    rules = load_fixes()
    total = 0
    missing = set(rules)
    for path in sorted((ROOT / "assets").glob("catalogue-[0-9][0-9].ndjson")):
        lines = path.read_text(encoding="utf-8").splitlines()
        out = []
        changed = 0
        for line in lines:
            if not line.strip():
                out.append(line)
                continue
            record = json.loads(line)
            missing.discard(record.get("id"))
            if apply(record, rules):
                out.append(json.dumps(record, ensure_ascii=False, separators=(",", ":")))
                changed += 1
            else:
                out.append(line)
        if changed:
            total += changed
            if not args.dry_run:
                path.write_text("\n".join(out) + "\n", encoding="utf-8", newline="")
    print(f"titres réparés : {total}")
    if missing:
        raise SystemExit("Fiches introuvables pour scripts/title-fixes.json : " + ", ".join(sorted(missing)))
    if not args.dry_run and total:
        print("catalogue mis à jour")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
