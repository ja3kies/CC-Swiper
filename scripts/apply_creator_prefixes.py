#!/usr/bin/env python3
"""Attribue un créateur aux fiches sans page dont le nom de fichier porte un préfixe vérifié.

Source : `scripts/creator-prefixes.json`, rempli par vérification web puis contrôle
des noms dans le catalogue. Le script est idempotent : il ne change que les fiches
sans créateur (et sans page CC quand l'entrée le demande).

Usage :
  python3 scripts/apply_creator_prefixes.py            # met à jour le catalogue
  python3 scripts/apply_creator_prefixes.py --dry-run  # rapport seulement
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PREFIXES = ROOT / "scripts" / "creator-prefixes.json"
UNKNOWN = ("", "Non identifié")


def load_prefixes(path=None):
    source = Path(path) if path else PREFIXES
    data = json.loads(source.read_text(encoding="utf-8"))
    rules = {}
    problems = []
    for prefix, entry in (data.get("prefixes") or {}).items():
        if not isinstance(entry, dict):
            problems.append(f"{prefix} : objet attendu")
            continue
        creator = str(entry.get("creator") or "").strip()
        evidence = str(entry.get("evidence") or "").strip()
        if not str(prefix).strip() or not creator or not evidence:
            problems.append(f"{prefix} : préfixe, créateur et preuve requis")
            continue
        rules[str(prefix).casefold()] = {
            "creator": creator,
            "only_without_cc_page": bool(entry.get("only_without_cc_page")),
            "evidence": evidence,
        }
    if problems:
        raise SystemExit("Entrées invalides dans scripts/creator-prefixes.json :\n  " + "\n  ".join(problems))
    return rules


def has_cc_page(record):
    return any(link.get("kind") == "cc-page" for link in record.get("links") or [])


def match_prefix(filename, rules):
    name = str(filename or "").casefold()
    for prefix, rule in rules.items():
        if name.startswith(prefix):
            return rule
    return None


def apply(record, rules):
    """Assigne le créateur du préfixe à une fiche sans créateur ; renvoie vrai si elle change."""
    if record.get("creator") not in UNKNOWN:
        return False
    rule = match_prefix(record.get("filename"), rules)
    if not rule:
        return False
    if rule["only_without_cc_page"] and has_cc_page(record):
        return False
    record["creator"] = rule["creator"]
    if record.get("status") == "unknown":
        record["status"] = "lead"
    return True


def main(argv=None):
    parser = argparse.ArgumentParser(description="Attribue les créateurs par préfixe de fichier vérifié")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args(argv)

    rules = load_prefixes()
    total = 0
    per_creator = {}
    for path in sorted((ROOT / "assets").glob("catalogue-[0-9][0-9].ndjson")):
        lines = path.read_text(encoding="utf-8").splitlines()
        out = []
        changed = 0
        for line in lines:
            if not line.strip():
                out.append(line)
                continue
            record = json.loads(line)
            if apply(record, rules):
                out.append(json.dumps(record, ensure_ascii=False, separators=(",", ":")))
                changed += 1
                name = record["creator"]
                per_creator[name] = per_creator.get(name, 0) + 1
            else:
                out.append(line)
        if changed:
            total += changed
            if not args.dry_run:
                path.write_text("\n".join(out) + "\n", encoding="utf-8", newline="")
    print(f"fiches attribuées : {total}")
    for name, number in sorted(per_creator.items()):
        print(f"  {number:4}  {name}")
    if not args.dry_run and total:
        print("catalogue mis à jour")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
