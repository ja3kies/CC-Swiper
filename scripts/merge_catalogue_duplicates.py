#!/usr/bin/env python3
"""Fusionne les fiches en double listées dans `scripts/catalogue-duplicates.json`.

La fiche « keep » reste ; les liens utiles, l'aperçu et les champs d'aperçu
manquants de la fiche supprimée sont reportés sur elle. Le script est idempotent :
une fiche déjà supprimée n'est plus touchée.

Usage :
  python3 scripts/merge_catalogue_duplicates.py            # met à jour le catalogue
  python3 scripts/merge_catalogue_duplicates.py --dry-run  # rapport seulement
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = ROOT / "scripts" / "catalogue-duplicates.json"
PREVIEW_FIELDS = ("previewUrl", "previewAlt", "previewCredit")


def load_merges(path=None):
    source = Path(path) if path else CONFIG
    data = json.loads(source.read_text(encoding="utf-8"))
    merges = {}
    problems = []
    for remove_id, entry in (data.get("merges") or {}).items():
        if not isinstance(entry, dict):
            problems.append(f"{remove_id} : objet attendu")
            continue
        keep = str(entry.get("keep") or "").strip()
        evidence = str(entry.get("evidence") or "").strip()
        if not str(remove_id).strip() or not keep or not evidence or keep == remove_id:
            problems.append(f"{remove_id} : fiche gardée, identifiant distinct et preuve requis")
            continue
        merges[str(remove_id)] = {"keep": keep, "evidence": evidence}
    for remove_id, entry in merges.items():
        if entry["keep"] in merges:
            problems.append(f"{remove_id} : la fiche gardée {entry['keep']} est aussi supprimée")
    if problems:
        raise SystemExit("Entrées invalides dans scripts/catalogue-duplicates.json :\n  " + "\n  ".join(problems))
    return merges


def merge_into(keep, removed):
    """Reporte sur `keep` les liens et l'aperçu utiles de `removed` ; vrai si `keep` change."""
    changed = False
    for field in PREVIEW_FIELDS:
        if not keep.get(field) and removed.get(field):
            keep[field] = removed[field]
            changed = True
    links = keep.setdefault("links", [])
    seen_urls = {link.get("url") for link in links}
    has_cc_page = any(link.get("kind") == "cc-page" for link in links)
    for link in removed.get("links") or []:
        if not isinstance(link, dict):
            continue
        if link.get("kind") == "cc-page" and has_cc_page:
            continue
        if link.get("url") in seen_urls:
            continue
        links.append(dict(link))
        seen_urls.add(link.get("url"))
        if link.get("kind") == "cc-page":
            has_cc_page = True
        changed = True
    return changed


def main(argv=None):
    parser = argparse.ArgumentParser(description="Fusionne les fiches en double vérifiées")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args(argv)

    merges = load_merges()
    chunks = []
    records = {}
    for path in sorted((ROOT / "assets").glob("catalogue-[0-9][0-9].ndjson")):
        lines = path.read_text(encoding="utf-8").splitlines()
        chunks.append((path, lines))
        for line in lines:
            if line.strip():
                record = json.loads(line)
                records[record["id"]] = record

    for remove_id, entry in merges.items():
        if entry["keep"] not in records:
            raise SystemExit(f"Fiche gardée introuvable pour {remove_id} : {entry['keep']}")

    removed_ids = set()
    touched = set()
    rows = []
    for remove_id, entry in merges.items():
        if remove_id not in records:
            continue
        removed = records[remove_id]
        keep = records[entry["keep"]]
        if merge_into(keep, removed):
            touched.add(entry["keep"])
        removed_ids.add(remove_id)
        rows.append((remove_id, entry["keep"]))

    print(f"fiches fusionnées : {len(removed_ids)}")
    for remove_id, keep_id in rows:
        print(f"  {remove_id} → {keep_id}")
    if args.dry_run:
        return 0
    if not removed_ids:
        return 0

    for path, lines in chunks:
        out = []
        changed = False
        for line in lines:
            if not line.strip():
                out.append(line)
                continue
            record_id = json.loads(line)["id"]
            if record_id in removed_ids:
                changed = True
                continue
            if record_id in touched:
                out.append(json.dumps(records[record_id], ensure_ascii=False, separators=(",", ":")))
                changed = True
            else:
                out.append(line)
        if changed:
            path.write_text("\n".join(out) + "\n", encoding="utf-8", newline="")
    print("catalogue mis à jour")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
